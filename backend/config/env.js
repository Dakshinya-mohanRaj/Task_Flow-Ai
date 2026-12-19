import 'dotenv/config';

const rawGroqModel = (process.env.GROQ_MODEL || '').trim();
const rawSmtpHost = (process.env.SMTP_HOST || '').trim();
const rawSmtpPass = (process.env.SMTP_PASS || '').trim();

export function normalizeSmtpPass(pass, host) {
  const trimmed = String(pass || '').trim();
  if (String(host || '').trim().toLowerCase() === 'smtp.gmail.com') {
    return trimmed.replace(/\s+/g, '');
  }
  return trimmed;
}

export const env = {
  nodeEnv: (process.env.NODE_ENV || 'development').trim(),
  port: Number(process.env.PORT) || 5001,
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  groqApiKey: (process.env.GROQ_API_KEY || '').trim(),
  groqModel:
    rawGroqModel && !rawGroqModel.startsWith('your_')
      ? rawGroqModel
      : 'openai/gpt-oss-120b',
  firebaseProjectId: (process.env.FIREBASE_PROJECT_ID || '').trim(),
  firebaseClientEmail: (process.env.FIREBASE_CLIENT_EMAIL || '').trim(),
  firebasePrivateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  googleApplicationCredentials: (process.env.GOOGLE_APPLICATION_CREDENTIALS || '').trim(),
  firestoreEmulatorHost: (process.env.FIRESTORE_EMULATOR_HOST || '').trim(),
  // Resend (preferred for production - HTTPS API, no SMTP ports)
  resendApiKey: (process.env.RESEND_API_KEY || '').trim(),
  emailFrom: (process.env.EMAIL_FROM || '').trim(),
  // SMTP (optional fallback for local/dev or legacy setups)
  smtpHost: rawSmtpHost,
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: (process.env.SMTP_USER || '').trim(),
  smtpPass: normalizeSmtpPass(rawSmtpPass, rawSmtpHost),
  smtpFrom: (process.env.SMTP_FROM || process.env.SMTP_USER || '').trim(),
  reminderCronSchedule: (process.env.REMINDER_CRON_SCHEDULE || '*/15 * * * *').trim(),
  defaultRecipientEmail: (process.env.DEFAULT_RECIPIENT_EMAIL || '').trim(),
  defaultTimezone: (process.env.DEFAULT_TIMEZONE || 'Asia/Kolkata').trim(),
};

export function isGroqConfigured() {
  return Boolean(env.groqApiKey && !env.groqApiKey.startsWith('your_'));
}

export function isResendConfigured() {
  return Boolean(env.resendApiKey && !env.resendApiKey.startsWith('your_'));
}

export function isSmtpConfigured() {
  return Boolean(
    env.smtpHost &&
      env.smtpUser &&
      env.smtpPass &&
      !env.smtpUser.startsWith('your_') &&
      !env.smtpPass.startsWith('your_')
  );
}

export function isEmailConfigured() {
  return isResendConfigured() || isSmtpConfigured();
}

export function getEmailProvider() {
  if (isResendConfigured()) return 'resend';
  if (isSmtpConfigured()) return 'smtp';
  return 'none';
}
