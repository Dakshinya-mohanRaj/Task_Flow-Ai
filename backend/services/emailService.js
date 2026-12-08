import nodemailer from 'nodemailer';
import { env, isSmtpConfigured } from '../config/env.js';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createTransporter() {
  if (!isSmtpConfigured()) {
    const err = new Error(
      'SMTP credentials are not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in backend/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  return nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpSecure,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

export function mapSmtpError(err) {
  const code = err?.code || '';
  const responseCode = err?.responseCode;
  const msg = err?.message || '';

  if (code === 'EAUTH' || responseCode === 535 || /535-5\.7\.8|Invalid login/i.test(msg)) {
    const mapped = new Error(
      'SMTP authentication failed (535). For Gmail SMTP, enable 2-Step Verification and use a 16-character Google App Password in SMTP_PASS.'
    );
    mapped.statusCode = 401;
    return mapped;
  }

  if (
    ['ECONNECTION', 'ESOCKET', 'ETIMEDOUT', 'ENOTFOUND', 'ECONNREFUSED'].includes(code)
  ) {
    const mapped = new Error(
      'Unable to connect to the SMTP server. Verify SMTP_HOST, SMTP_PORT, and network access.'
    );
    mapped.statusCode = 503;
    return mapped;
  }

  if (code === 'EENVELOPE' || responseCode === 550 || responseCode === 553) {
    const mapped = new Error(
      'SMTP server rejected the sender or recipient email address.'
    );
    mapped.statusCode = 400;
    return mapped;
  }

  return err;
}

export async function verifySmtpConnection() {
  const transporter = createTransporter();
  try {
    await transporter.verify();
    return { ok: true };
  } catch (err) {
    throw mapSmtpError(err);
  }
}

export async function sendTaskReminderEmail({ recipient, task, type }) {
  const transporter = createTransporter();
  const isOverdue = type === 'overdue';
  const subject = isOverdue
    ? `[TaskFlow AI] Overdue Task: "${task.title}"`
    : `[TaskFlow AI] Upcoming Deadline: "${task.title}" (${task.deadline})`;

  const safeTitle = escapeHtml(task.title);
  const safeDesc = escapeHtml(task.description || 'No additional notes.');
  const safeCategory = escapeHtml(task.category);
  const safePriority = escapeHtml(task.priority);
  const safeDeadline = escapeHtml(task.deadline || 'No deadline');

  const text = [
    `TaskFlow AI Reminder (${isOverdue ? 'Overdue' : 'Upcoming Deadline'})`,
    '',
    `Task: ${task.title}`,
    `Category: ${task.category}`,
    `Priority: ${task.priority}`,
    `Deadline: ${task.deadline}`,
    task.description ? `Notes: ${task.description}` : '',
    '',
    'Log in to TaskFlow AI to mark this task as completed or update its schedule.',
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family: Inter, system-ui, sans-serif; background:#FFFAF5; padding:24px; color:#493B35;">
      <div style="max-width:540px; margin:0 auto; background:#FFFFFF; border:1px solid #F0E5DC; border-radius:16px; padding:24px;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
          <span style="font-size:12px; font-weight:700; letter-spacing:0.04em; text-transform:uppercase; color:${isOverdue ? '#A83838' : '#B55C43'};">
            ${isOverdue ? 'Overdue Task Alert' : 'Upcoming Task Deadline'}
          </span>
          <span style="font-size:11px; padding:3px 10px; border-radius:999px; background:#FFF0E9; color:#493B35; font-weight:600;">
            TaskFlow AI
          </span>
        </div>
        <h1 style="margin:0 0 10px; font-size:20px; color:#493B35;">${safeTitle}</h1>
        <p style="margin:0 0 16px; font-size:14px; color:#78665E;">${safeDesc}</p>
        <table style="width:100%; border-collapse:collapse; font-size:13px; background:#FFFAF5; border-radius:12px;">
          <tr><td style="padding:8px 12px; font-weight:600; color:#493B35;">Category</td><td style="padding:8px 12px; color:#6A5A53;">${safeCategory}</td></tr>
          <tr><td style="padding:8px 12px; font-weight:600; color:#493B35;">Priority</td><td style="padding:8px 12px; color:#6A5A53;">${safePriority}</td></tr>
          <tr><td style="padding:8px 12px; font-weight:600; color:#493B35;">Deadline</td><td style="padding:8px 12px; color:#6A5A53;">${safeDeadline}</td></tr>
        </table>
      </div>
    </div>
  `;

  try {
    const info = await transporter.sendMail({
      from: env.smtpFrom || env.smtpUser,
      to: recipient,
      subject,
      text,
      html,
    });
    return { subject, messageId: info?.messageId || null };
  } catch (err) {
    throw mapSmtpError(err);
  }
}

export async function sendTestEmail(recipient) {
  const transporter = createTransporter();
  const subject = '[TaskFlow AI] Email Reminder Configuration Test';

  const text =
    'Success! Your TaskFlow AI SMTP email reminder settings are configured and accepted by the SMTP server.';
  const html = `
    <div style="font-family: Inter, system-ui, sans-serif; background:#FFFAF5; padding:24px; color:#493B35;">
      <div style="max-width:540px; margin:0 auto; background:#FFFFFF; border:1px solid #F0E5DC; border-radius:16px; padding:24px;">
        <p style="margin:0 0 8px; font-size:12px; font-weight:700; text-transform:uppercase; color:#B55C43;">
          TaskFlow AI Automation
        </p>
        <h1 style="margin:0 0 10px; font-size:20px; color:#493B35;">SMTP Test Accepted</h1>
        <p style="margin:0; font-size:14px; color:#78665E;">
          Your TaskFlow AI automated task deadline reminder pipeline successfully authenticated and submitted this test message.
        </p>
      </div>
    </div>
  `;

  try {
    const info = await transporter.sendMail({
      from: env.smtpFrom || env.smtpUser,
      to: recipient,
      subject,
      text,
      html,
    });
    return { subject, messageId: info?.messageId || null };
  } catch (err) {
    throw mapSmtpError(err);
  }
}
