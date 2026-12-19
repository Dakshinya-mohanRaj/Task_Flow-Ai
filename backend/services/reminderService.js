import { env } from '../config/env.js';
import { getDb, isFirestoreConfigured } from '../config/firebase.js';
import { sendTaskReminderEmail, sendTestEmail } from './emailService.js';

const HISTORY_COLLECTION = 'reminderHistory';
const SETTINGS_COLLECTION = 'settings';
const SETTINGS_DOC_ID = 'default';

export const DEFAULT_SETTINGS = {
  userName: 'Workspace User',
  recipientEmail: env.defaultRecipientEmail || '',
  enableReminders: true,
  remindBeforeHours: 24,
  remindOnOverdue: true,
  checkIntervalMinutes: 60,
  timezone: env.defaultTimezone || 'Asia/Kolkata',
};

let sweepInProgress = false;

/**
 * Formats a Date into calendar date & wall-clock components in the target IANA timezone.
 */
export function getZonedParts(date = new Date(), timeZone = 'Asia/Kolkata') {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((p) => [p.type, p.value])
  );

  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
    isoDate: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

export function getLocalTodayISO(now = new Date(), timeZone = DEFAULT_SETTINGS.timezone) {
  return getZonedParts(now, timeZone).isoDate;
}

/**
 * Converts a wall-clock string ("YYYY-MM-DDTHH:mm" or "YYYY-MM-DDTHH:mm:ss") in a given
 * IANA timezone into exact UTC epoch milliseconds, independent of OS process timezone.
 */
export function zonedWallTimeToEpochMs(wallTimeStr, timeZone = 'Asia/Kolkata') {
  const match = String(wallTimeStr).match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/
  );
  if (!match) return Number.NaN;

  const targetUtcGuess = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4]),
    Number(match[5]),
    Number(match[6] || 0)
  );

  // Two-pass offset refinement handles DST transitions cleanly
  let candidate = targetUtcGuess;
  for (let i = 0; i < 2; i++) {
    const zp = getZonedParts(new Date(candidate), timeZone);
    const asUtc = Date.UTC(zp.year, zp.month - 1, zp.day, zp.hour, zp.minute, zp.second);
    const diff = targetUtcGuess - asUtc;
    candidate += diff;
    if (diff === 0) break;
  }

  return candidate;
}

/**
 * Determines whether a task needs an 'upcoming' or 'overdue' reminder right now.
 * - Never triggers reminders for completed tasks or tasks without a deadline.
 * - Supports both date-only ("YYYY-MM-DD") and time-specific ("YYYY-MM-DDTHH:mm") deadlines.
 * - Evaluates all deadlines in settings.timezone (defaults to Asia/Kolkata).
 */
export function evaluateTaskReminder(task, settings = DEFAULT_SETTINGS, now = new Date()) {
  if (!task || task.status === 'Completed' || !task.deadline) {
    return null;
  }

  const timeZone = settings.timezone || DEFAULT_SETTINGS.timezone || 'Asia/Kolkata';
  const leadHours = Number(settings.remindBeforeHours) || 24;
  const deadline = String(task.deadline).trim();

  // Case 1: Time-specific deadline (YYYY-MM-DDTHH:mm)
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(deadline)) {
    const deadlineMs = zonedWallTimeToEpochMs(deadline, timeZone);
    if (Number.isNaN(deadlineMs)) return null;

    const diffHours = (deadlineMs - now.getTime()) / (1000 * 60 * 60);
    if (diffHours < 0) {
      return settings.remindOnOverdue && !task.overdueReminderSent ? 'overdue' : null;
    }
    if (!task.reminderSent && diffHours <= leadHours) {
      return 'upcoming';
    }
    return null;
  }

  // Case 2: Date-only deadline (YYYY-MM-DD)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
    return null;
  }

  const todayISO = getLocalTodayISO(now, timeZone);

  if (todayISO > deadline) {
    return settings.remindOnOverdue && !task.overdueReminderSent ? 'overdue' : null;
  }

  if (task.reminderSent) {
    return null;
  }

  // If due today, compare against end of due day (23:59:59) in user's timezone
  // If due on a future date, compare against start of due day (00:00:00) so 24h lead fires the day before
  const boundaryStr =
    todayISO === deadline ? `${deadline}T23:59:59` : `${deadline}T00:00:00`;
  const boundaryMs = zonedWallTimeToEpochMs(boundaryStr, timeZone);
  if (Number.isNaN(boundaryMs)) return null;

  const hoursRemaining = (boundaryMs - now.getTime()) / (1000 * 60 * 60);
  if (hoursRemaining >= 0 && hoursRemaining <= leadHours) {
    return 'upcoming';
  }

  return null;
}

export async function getSettings() {
  if (!isFirestoreConfigured()) {
    return { ...DEFAULT_SETTINGS };
  }
  const db = getDb();
  const doc = await db.collection(SETTINGS_COLLECTION).doc(SETTINGS_DOC_ID).get();
  if (!doc.exists) {
    return { ...DEFAULT_SETTINGS };
  }
  return { ...DEFAULT_SETTINGS, ...doc.data() };
}

export async function updateSettings(updates) {
  const db = getDb();
  const ref = db.collection(SETTINGS_COLLECTION).doc(SETTINGS_DOC_ID);
  const existing = await getSettings();
  const merged = {
    ...existing,
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  await ref.set(merged, { merge: true });
  return merged;
}

export async function listReminderHistory(limit = 100) {
  const db = getDb();
  const snapshot = await db.collection(HISTORY_COLLECTION).get();
  const items = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  items.sort((a, b) => (b.sentAt || '').localeCompare(a.sentAt || ''));
  return items.slice(0, limit);
}

export async function recordReminderHistory(entry) {
  const db = getDb();
  const ref = db.collection(HISTORY_COLLECTION).doc();
  const record = {
    id: ref.id,
    taskId: entry.taskId,
    taskTitle: entry.taskTitle || '',
    recipient: entry.recipient,
    emailSubject: entry.emailSubject,
    sentAt: new Date().toISOString(),
    status: entry.status,
    type: entry.type || 'upcoming',
    ...(entry.error ? { error: entry.error } : {}),
  };
  await ref.set(record);
  return record;
}

async function hasAlreadySentReminder(taskId, type, deadline = '') {
  const db = getDb();
  const snap = await db
    .collection(HISTORY_COLLECTION)
    .where('taskId', '==', taskId)
    .get();
  return snap.docs.some((doc) => {
    const data = doc.data();
    if (data.type !== type || data.status !== 'Sent') return false;
    // If the task's deadline was later edited, allow a reminder for the new deadline
    if (data.taskDeadline && deadline && data.taskDeadline !== deadline) return false;
    return true;
  });
}

export async function runReminderSweep(deps = {}) {
  if (sweepInProgress) {
    return { skipped: true, reason: 'Reminder sweep already running', sentCount: 0 };
  }

  if (!isFirestoreConfigured() && !deps.db) {
    return { skipped: true, reason: 'Firestore not configured', sentCount: 0 };
  }

  sweepInProgress = true;
  try {
    const settings = deps.settings || (await getSettings());
    if (!settings.enableReminders || !settings.recipientEmail) {
      return {
        skipped: true,
        reason: !settings.enableReminders
          ? 'Reminders disabled in settings'
          : 'Recipient email not configured',
        sentCount: 0,
      };
    }

    const db = deps.db || getDb();
    const pendingSnap = await db
      .collection('tasks')
      .where('status', '==', 'Pending')
      .get();

    const sendMailFn = deps.sendTaskReminderEmail || sendTaskReminderEmail;
    const checkDupFn = deps.hasAlreadySentReminder || hasAlreadySentReminder;
    const recordHistoryFn = deps.recordReminderHistory || recordReminderHistory;

    let sentCount = 0;
    let failedCount = 0;
    const now = deps.now || new Date();

    for (const doc of pendingSnap.docs) {
      const task = { id: doc.id, ...doc.data() };
      const reminderType = evaluateTaskReminder(task, settings, now);
      if (!reminderType) continue;

      const duplicate = await checkDupFn(task.id, reminderType, task.deadline);
      if (duplicate) {
        await doc.ref.update({
          reminderSent: true,
          ...(reminderType === 'overdue' ? { overdueReminderSent: true } : {}),
        });
        continue;
      }

      try {
        const { subject } = await sendMailFn({
          recipient: settings.recipientEmail,
          task,
          type: reminderType,
        });

        await doc.ref.update({
          reminderSent: true,
          ...(reminderType === 'overdue' ? { overdueReminderSent: true } : {}),
          updatedAt: new Date().toISOString(),
        });

        await recordHistoryFn({
          taskId: task.id,
          taskTitle: task.title,
          taskDeadline: task.deadline,
          recipient: settings.recipientEmail,
          emailSubject: subject,
          status: 'Sent',
          type: reminderType,
        });

        sentCount++;
      } catch (err) {
        failedCount++;
        await recordHistoryFn({
          taskId: task.id,
          taskTitle: task.title,
          taskDeadline: task.deadline,
          recipient: settings.recipientEmail,
          emailSubject: `[TaskFlow AI] ${reminderType === 'overdue' ? 'Overdue' : 'Deadline'} Reminder: "${task.title}"`,
          status: 'Failed',
          type: reminderType,
          error: err.message,
        });
      }
    }

    return { skipped: false, sentCount, failedCount };
  } finally {
    sweepInProgress = false;
  }
}

export async function triggerTestReminder(recipientOverride) {
  const settings = await getSettings();
  const recipient = (recipientOverride || settings.recipientEmail || '').trim();

  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    const err = new Error(
      'Please provide a valid recipient email address in Settings before sending a test reminder.'
    );
    err.statusCode = 400;
    throw err;
  }

  try {
    const { subject } = await sendTestEmail(recipient);
    const historyRecord = await recordReminderHistory({
      taskId: 'test-reminder',
      taskTitle: 'Email Configuration Test',
      recipient,
      emailSubject: subject,
      status: 'Sent',
      type: 'test',
    });
    return historyRecord;
  } catch (err) {
    if (isFirestoreConfigured()) {
      await recordReminderHistory({
        taskId: 'test-reminder',
        taskTitle: 'Email Configuration Test',
        recipient,
        emailSubject: '[TaskFlow AI] Email Reminder Configuration Test',
        status: 'Failed',
        type: 'test',
        error: err.message,
      });
    }
    throw err;
  }
}
