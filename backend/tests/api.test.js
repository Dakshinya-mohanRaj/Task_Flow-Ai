import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import {
  getReminderCronStatus,
  intervalMinutesToCron,
  rescheduleReminderCron,
  stopReminderCron,
} from '../automation/reminderCron.js';
import { env, normalizeSmtpPass } from '../config/env.js';
import {
  getFirestoreStatusMessage,
  isFirestoreConfigured,
  loadServiceAccountFromFile,
  RENDER_SECRET_PATH,
} from '../config/firebase.js';
import {
  isValidISODate,
  validateAiTextBody,
  validateSettingsPayload,
  validateTaskPayload,
} from '../middleware/validate.js';
import { createApp, getAllowedOrigins } from '../server.js';
import {
  _resetResendClientForTests,
  _setResendClientForTests,
  mapResendError,
  mapSmtpError,
  sendTaskReminderEmail,
  sendTestEmail,
} from '../services/emailService.js';
import {
  validateExtractedTasksJson,
  validateScheduleSuggestionsJson,
} from '../services/groqService.js';
import {
  evaluateTaskReminder,
  getLocalTodayISO,
  runReminderSweep,
  zonedWallTimeToEpochMs,
} from '../services/reminderService.js';

describe('Validation helpers', () => {
  it('validates ISO calendar dates and optional HH:mm times accurately', () => {
    assert.equal(isValidISODate(''), true);
    assert.equal(isValidISODate('2026-12-07'), true);
    assert.equal(isValidISODate('2026-12-08T18:30'), true);
    assert.equal(isValidISODate('2026-12-08T25:00'), false);
    assert.equal(isValidISODate('2026-02-30'), false);
    assert.equal(isValidISODate('12/07/2026'), false);
  });

  it('validates task payloads', () => {
    const good = validateTaskPayload({
      title: 'Complete Java assignment',
      category: 'Education',
      priority: 'High',
      deadline: '2026-12-07',
    });
    assert.equal(good.valid, true);
    assert.equal(good.data.status, 'Pending');

    const bad = validateTaskPayload({
      title: '',
      category: 'InvalidCat',
      priority: 'Urgent',
      deadline: '2026-02-31',
    });
    assert.equal(bad.valid, false);
    assert.equal(bad.errors.length, 4);
  });

  it('validates AI prompt input', () => {
    assert.equal(validateAiTextBody({ text: '' }).valid, false);
    assert.equal(validateAiTextBody({ text: 'Study algorithms tomorrow' }).valid, true);
  });

  it('validates settings payload including supported cron intervals and timezone', () => {
    assert.equal(validateSettingsPayload({ recipientEmail: 'not-an-email' }).valid, false);
    assert.equal(validateSettingsPayload({ checkIntervalMinutes: 17 }).valid, false);
    assert.equal(validateSettingsPayload({ timezone: 'Mars/Olympus' }).valid, false);
    assert.equal(
      validateSettingsPayload({
        recipientEmail: 'user@example.com',
        remindBeforeHours: 24,
        checkIntervalMinutes: 60,
        timezone: 'Asia/Kolkata',
      }).valid,
      true
    );
  });
});

describe('Firebase configuration safety', () => {
  it('reports configuration status without throwing on import', () => {
    const configured = isFirestoreConfigured();
    const status = getFirestoreStatusMessage();
    assert.equal(typeof configured, 'boolean');
    assert.equal(typeof status, 'string');
    assert.equal(RENDER_SECRET_PATH, '/etc/secrets/service-account.json');
  });

  it('validates malformed and incomplete service account JSON files safely', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-sa-test-'));
    try {
      const badJsonPath = path.join(tmpDir, 'bad.json');
      fs.writeFileSync(badJsonPath, '{not-valid-json');
      const badRes = loadServiceAccountFromFile(badJsonPath);
      assert.equal(badRes.ok, false);
      assert.match(badRes.error, /not valid JSON/i);

      const incompletePath = path.join(tmpDir, 'incomplete.json');
      fs.writeFileSync(incompletePath, JSON.stringify({ project_id: 'demo' }));
      const incRes = loadServiceAccountFromFile(incompletePath);
      assert.equal(incRes.ok, false);
      assert.match(incRes.error, /missing required fields/i);

      const validPath = path.join(tmpDir, 'valid.json');
      fs.writeFileSync(
        validPath,
        JSON.stringify({
          project_id: 'demo-proj',
          client_email: 'sa@demo-proj.iam.gserviceaccount.com',
          private_key: '-----BEGIN PRIVATE KEY-----\nTEST\n-----END PRIVATE KEY-----\n',
        })
      );
      const validRes = loadServiceAccountFromFile(validPath);
      assert.equal(validRes.ok, true);
      assert.equal(validRes.serviceAccount.project_id, 'demo-proj');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('Groq AI JSON validation', () => {
  it('extracts and validates multiple tasks without inventing deadlines', () => {
    const res = validateExtractedTasksJson({
      tasks: [
        {
          title: 'Complete React assignment',
          description: '',
          category: 'Education',
          priority: 'High',
          deadline: '2026-12-08',
          status: 'Pending',
          needsClarification: false,
          clarificationQuestion: '',
        },
        {
          title: 'Prepare for Java aptitude test',
          description: '',
          category: 'Education',
          priority: 'Medium',
          deadline: '',
          status: 'Pending',
          needsClarification: false,
          clarificationQuestion: '',
        },
      ],
    });
    assert.equal(res.tasks.length, 2);
    assert.equal(res.tasks[0].title, 'Complete React assignment');
    assert.equal(res.tasks[0].deadline, '2026-12-08');
    assert.equal(res.tasks[1].deadline, '');
    assert.equal(res.tasks[1].needsClarification, false);
  });

  it('flags invalid deadline dates from AI for clarification', () => {
    const res = validateExtractedTasksJson({
      tasks: [
        {
          title: 'Finish report',
          category: 'Work',
          priority: 'Medium',
          deadline: 'next-friday',
          needsClarification: false,
        },
      ],
    });
    assert.equal(res.tasks[0].deadline, '');
    assert.equal(res.tasks[0].needsClarification, true);
  });

  it('rejects empty task lists', () => {
    assert.throws(() => validateExtractedTasksJson({ tasks: [] }));
  });

  it('validates schedule suggestions against pending tasks only', () => {
    const pending = [
      { id: 't1', title: 'Task 1', priority: 'High', deadline: '2026-12-06' },
      { id: 't2', title: 'Task 2', priority: 'Medium', deadline: '2026-12-10' },
    ];
    const res = validateScheduleSuggestionsJson(
      {
        summary: 'Focus on overdue Task 1 first.',
        suggestions: [
          { taskId: 't1', title: 'Task 1', rank: 1, reason: 'Overdue high priority' },
          { taskId: 'fake-id', title: 'Ghost', rank: 2, reason: 'Invalid' },
        ],
      },
      pending,
      '2026-12-07'
    );
    assert.equal(res.suggestions.length, 1);
    assert.equal(res.suggestions[0].taskId, 't1');
    assert.equal(res.suggestions[0].isOverdue, true);
  });
});

describe('Timezone & deadline reminder evaluation (Asia/Kolkata)', () => {
  const settings = {
    enableReminders: true,
    remindBeforeHours: 24,
    remindOnOverdue: true,
    timezone: 'Asia/Kolkata',
  };

  it('computes Asia/Kolkata calendar date accurately across UTC midnight boundary', () => {
    // 2026-12-08T19:00:00Z == 2026-12-09 00:30:00 IST
    const utcEvening = new Date('2026-12-08T19:00:00Z');
    assert.equal(getLocalTodayISO(utcEvening, 'Asia/Kolkata'), '2026-12-09');
    assert.equal(getLocalTodayISO(utcEvening, 'UTC'), '2026-12-08');
  });

  it('converts wall-clock IST timestamps to exact UTC epoch ms', () => {
    const ms = zonedWallTimeToEpochMs('2026-12-08T18:00', 'Asia/Kolkata');
    assert.equal(new Date(ms).toISOString(), '2026-12-08T12:30:00.000Z');
  });

  it('never reminds completed tasks or tasks without deadlines', () => {
    const now = new Date('2026-12-08T08:00:00Z'); // 13:30 IST
    assert.equal(
      evaluateTaskReminder(
        { status: 'Completed', deadline: '2026-12-08', reminderSent: false },
        settings,
        now
      ),
      null
    );
    assert.equal(
      evaluateTaskReminder(
        { status: 'Pending', deadline: '', reminderSent: false },
        settings,
        now
      ),
      null
    );
  });

  it('reminds tasks approaching deadline within lead time and skips far-future tasks', () => {
    const now = new Date('2026-12-08T08:30:00Z'); // 14:00 IST on Dec 8
    // Due tomorrow (Dec 9 00:00 IST is 10h away <= 24h lead)
    assert.equal(
      evaluateTaskReminder(
        { status: 'Pending', deadline: '2026-12-09', reminderSent: false },
        settings,
        now
      ),
      'upcoming'
    );
    // Due Dec 10 (34h away > 24h lead)
    assert.equal(
      evaluateTaskReminder(
        { status: 'Pending', deadline: '2026-12-10', reminderSent: false },
        settings,
        now
      ),
      null
    );
    // Due today with 6h lead time at 14:00 IST (9h59m before 23:59:59) -> waits
    assert.equal(
      evaluateTaskReminder(
        { status: 'Pending', deadline: '2026-12-08', reminderSent: false },
        { ...settings, remindBeforeHours: 6 },
        now
      ),
      null
    );
  });

  it('supports time-specific deadlines (YYYY-MM-DDTHH:mm) in Asia/Kolkata', () => {
    const now = new Date('2026-12-08T08:30:00Z'); // 14:00 IST
    assert.equal(
      evaluateTaskReminder(
        { status: 'Pending', deadline: '2026-12-08T18:00', reminderSent: false },
        { ...settings, remindBeforeHours: 6 },
        now
      ),
      'upcoming'
    );
    assert.equal(
      evaluateTaskReminder(
        { status: 'Pending', deadline: '2026-12-08T12:00', overdueReminderSent: false },
        settings,
        now
      ),
      'overdue'
    );
  });

  it('respects remindOnOverdue toggle and prevents duplicate reminders', () => {
    const now = new Date('2026-12-08T08:30:00Z');
    assert.equal(
      evaluateTaskReminder(
        { status: 'Pending', deadline: '2026-12-07', overdueReminderSent: false },
        settings,
        now
      ),
      'overdue'
    );
    assert.equal(
      evaluateTaskReminder(
        { status: 'Pending', deadline: '2026-12-07', overdueReminderSent: false },
        { ...settings, remindOnOverdue: false },
        now
      ),
      null
    );
    assert.equal(
      evaluateTaskReminder(
        { status: 'Pending', deadline: '2026-12-07', overdueReminderSent: true },
        settings,
        now
      ),
      null
    );
    assert.equal(
      evaluateTaskReminder(
        { status: 'Pending', deadline: '2026-12-08', reminderSent: true },
        settings,
        now
      ),
      null
    );
  });
});

describe('Automated reminder sweep (isolated mock DB & mailer)', () => {
  it('handles multiple due tasks, skips duplicates, and logs Sent/Failed without throwing', async () => {
    const taskDocs = [
      {
        id: 't-upcoming',
        data: () => ({
          title: 'Submit assignment',
          category: 'Education',
          priority: 'High',
          deadline: '2026-12-09',
          status: 'Pending',
          reminderSent: false,
        }),
        updates: [],
        ref: {
          update(u) {
            taskDocs[0].updates.push(u);
            return Promise.resolve();
          },
        },
      },
      {
        id: 't-fail-smtp',
        data: () => ({
          title: 'Call bank',
          category: 'Personal',
          priority: 'Medium',
          deadline: '2026-12-07',
          status: 'Pending',
          overdueReminderSent: false,
        }),
        updates: [],
        ref: {
          update(u) {
            taskDocs[1].updates.push(u);
            return Promise.resolve();
          },
        },
      },
      {
        id: 't-already-logged',
        data: () => ({
          title: 'Duplicate guard task',
          category: 'Work',
          priority: 'Low',
          deadline: '2026-12-08',
          status: 'Pending',
          reminderSent: false,
        }),
        updates: [],
        ref: {
          update(u) {
            taskDocs[2].updates.push(u);
            return Promise.resolve();
          },
        },
      },
    ];

    const mockDb = {
      collection: () => ({
        where: () => ({
          get: async () => ({ docs: taskDocs }),
        }),
      }),
    };

    const recordedHistory = [];
    const sentEmails = [];

    const result = await runReminderSweep({
      db: mockDb,
      now: new Date('2026-12-08T08:30:00Z'), // 14:00 IST
      settings: {
        recipientEmail: 'tester@example.com',
        enableReminders: true,
        remindBeforeHours: 24,
        remindOnOverdue: true,
        timezone: 'Asia/Kolkata',
      },
      hasAlreadySentReminder: async (taskId) => taskId === 't-already-logged',
      sendTaskReminderEmail: async ({ task, type }) => {
        if (task.id === 't-fail-smtp') {
          throw new Error('Simulated SMTP outage');
        }
        sentEmails.push({ id: task.id, type });
        return { subject: `[TaskFlow AI] ${task.title}` };
      },
      recordReminderHistory: async (entry) => {
        recordedHistory.push(entry);
        return entry;
      },
    });

    assert.equal(result.skipped, false);
    assert.equal(result.sentCount, 1);
    assert.equal(result.failedCount, 1);
    assert.equal(sentEmails.length, 1);
    assert.equal(sentEmails[0].id, 't-upcoming');
    assert.equal(taskDocs[0].updates[0].reminderSent, true);
    assert.equal(taskDocs[1].updates.length, 0); // failed task stays unsent
    assert.equal(taskDocs[2].updates[0].reminderSent, true); // duplicate synced
    assert.equal(recordedHistory.find((h) => h.taskId === 't-upcoming')?.status, 'Sent');
    assert.equal(recordedHistory.find((h) => h.taskId === 't-fail-smtp')?.status, 'Failed');
  });
});

describe('Cron frequency mapping and rescheduling', () => {
  it('maps supported intervals to cron expressions', () => {
    assert.equal(intervalMinutesToCron(15), '*/15 * * * *');
    assert.equal(intervalMinutesToCron(30), '*/30 * * * *');
    assert.equal(intervalMinutesToCron(60), '0 * * * *');
    assert.equal(intervalMinutesToCron(17), null);
  });

  it('reschedules cleanly and pauses when disabled', () => {
    rescheduleReminderCron({ intervalMinutes: 60, enabled: true });
    let status = getReminderCronStatus();
    assert.equal(status.active, true);
    assert.equal(status.schedule, '0 * * * *');
    assert.equal(status.checkIntervalMinutes, 60);

    rescheduleReminderCron({ intervalMinutes: 30, enabled: true });
    status = getReminderCronStatus();
    assert.equal(status.active, true);
    assert.equal(status.schedule, '*/30 * * * *');
    assert.equal(status.checkIntervalMinutes, 30);

    rescheduleReminderCron({ intervalMinutes: 30, enabled: false });
    status = getReminderCronStatus();
    assert.equal(status.active, false);

    stopReminderCron();
  });
});

describe('SMTP error mapping', () => {
  it('strips spaces from Gmail App Passwords only', () => {
    assert.equal(normalizeSmtpPass('abcd efgh ijkl mnop', 'smtp.gmail.com'), 'abcdefghijklmnop');
    assert.equal(normalizeSmtpPass('pass word', 'smtp.custom.org'), 'pass word');
  });

  it('maps auth, connection, and envelope errors to clear HTTP statuses', () => {
    const authErr = mapSmtpError({ code: 'EAUTH', responseCode: 535, message: 'Invalid login' });
    assert.equal(authErr.statusCode, 401);

    const netErr = mapSmtpError({ code: 'ETIMEDOUT', message: 'Timeout' });
    assert.equal(netErr.statusCode, 503);

    const envErr = mapSmtpError({ code: 'EENVELOPE', responseCode: 550, message: 'Bad address' });
    assert.equal(envErr.statusCode, 400);
  });
});

describe('Resend email delivery (mocked)', () => {
  const originalKey = env.resendApiKey;
  const originalFrom = env.emailFrom;

  after(() => {
    env.resendApiKey = originalKey;
    env.emailFrom = originalFrom;
    _resetResendClientForTests();
  });

  it('maps Resend errors to safe HTTP statuses', () => {
    const auth = mapResendError({ statusCode: 401, message: 'Unauthorized' });
    assert.equal(auth.statusCode, 502);
    assert.match(auth.message, /RESEND_API_KEY/);

    const bad = mapResendError({ statusCode: 403, message: 'You can only send testing emails to your own email address' });
    assert.equal(bad.statusCode, 400);
    assert.match(bad.message, /rejected/i);
  });

  it('sends test email successfully via Resend client', async () => {
    env.resendApiKey = 're_test_mock_key';
    env.emailFrom = 'TaskFlow AI <onboarding@resend.dev>';
    let captured = null;
    _setResendClientForTests({
      emails: {
        send: async (payload) => {
          captured = payload;
          return { data: { id: 're_mock_123' }, error: null };
        },
      },
    });

    const result = await sendTestEmail('user@example.com');
    assert.equal(result.provider, 'resend');
    assert.equal(result.messageId, 're_mock_123');
    assert.equal(captured.to, 'user@example.com');
    assert.equal(captured.from, 'TaskFlow AI <onboarding@resend.dev>');
    assert.match(captured.subject, /Configuration Test/);
  });

  it('surfaces Resend delivery failure', async () => {
    env.resendApiKey = 're_test_mock_key';
    env.emailFrom = 'TaskFlow AI <onboarding@resend.dev>';
    _setResendClientForTests({
      emails: {
        send: async () => ({
          data: null,
          error: { statusCode: 403, message: 'You can only send testing emails to your own email address' },
        }),
      },
    });

    await assert.rejects(
      () => sendTestEmail('someoneelse@example.com'),
      (err) => err.statusCode === 400 && /rejected/i.test(err.message)
    );
  });

  it('sends task reminder via Resend with preserved template content', async () => {
    env.resendApiKey = 're_test_mock_key';
    env.emailFrom = 'TaskFlow AI <onboarding@resend.dev>';
    let captured = null;
    _setResendClientForTests({
      emails: {
        send: async (payload) => {
          captured = payload;
          return { data: { id: 're_mock_456' }, error: null };
        },
      },
    });

    const result = await sendTaskReminderEmail({
      recipient: 'user@example.com',
      task: { title: 'Pay bills', description: '', category: 'Personal', priority: 'High', deadline: '2026-12-20' },
      type: 'upcoming',
    });
    assert.equal(result.provider, 'resend');
    assert.equal(result.messageId, 're_mock_456');
    assert.match(captured.subject, /Upcoming Deadline/);
    assert.match(captured.html, /Pay bills/);
  });
});

describe('Express API routes', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('GET /api/health returns service configuration state including scheduler', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.ok(data.services.firestore);
    assert.ok(data.services.groq);
    assert.ok(data.services.email);
    assert.equal(typeof data.services.email.configured, 'boolean');
    assert.ok(data.services.smtp); // backward-compat shape
    assert.ok(data.services.scheduler);
  });

  it('POST /api/tasks rejects invalid body with 400', async () => {
    const res = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '' }),
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.ok(data.error);
  });

  it('POST /api/tasks/ai-create rejects empty prompt with 400', async () => {
    const res = await fetch(`${baseUrl}/api/tasks/ai-create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '   ' }),
    });
    assert.equal(res.status, 400);
  });

  it('POST /api/reminders/test rejects missing email with 400', async () => {
    const res = await fetch(`${baseUrl}/api/reminders/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipientEmail: 'invalid' }),
    });
    assert.equal(res.status, 400);
  });

  it('returns 404 for unknown API routes', async () => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(res.status, 404);
  });

  it('allows CORS preflight OPTIONS for Vite dev ports 5173-5177 and Capacitor origins', async () => {
    for (const origin of [
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:5175',
      'http://localhost:5176',
      'http://localhost:5177',
      'capacitor://localhost',
    ]) {
      const res = await fetch(`${baseUrl}/api/tasks/ai-create`, {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'Content-Type',
        },
      });
      assert.equal(res.status, 204);
      assert.equal(res.headers.get('access-control-allow-origin'), origin);
    }
  });

  it('blocks untrusted origins with 403 and excludes dev ports in production', async () => {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://evil.example.com' },
    });
    assert.equal(res.status, 403);

    const prodOrigins = getAllowedOrigins('production');
    assert.equal(prodOrigins.includes('http://localhost:5175'), false);
    assert.equal(prodOrigins.includes('capacitor://localhost'), true);
  });
});
