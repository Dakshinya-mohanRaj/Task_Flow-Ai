import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getReminderCronStatus,
  startReminderCron,
} from './automation/reminderCron.js';
import { env, getEmailProvider, isEmailConfigured, isGroqConfigured } from './config/env.js';
import { getFirestoreStatusMessage, isFirestoreConfigured } from './config/firebase.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import aiRoutes from './routes/aiRoutes.js';
import reminderRoutes from './routes/reminderRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import { getSettings } from './services/reminderService.js';

const CAPACITOR_ORIGINS = [
  'capacitor://localhost',
  'http://localhost',
  'https://localhost',
];

const VITE_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176',
  'http://localhost:5177',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5175',
  'http://127.0.0.1:5176',
  'http://127.0.0.1:5177',
];

function normalizeOrigin(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed || trimmed === '*') return '';
  // Origins must not include a trailing slash or path; normalize defensively.
  return trimmed.replace(/\/+$/, '');
}

export function getAllowedOrigins(nodeEnv = env.nodeEnv) {
  const configuredOrigins = env.frontendOrigin
    .split(',')
    .map((o) => normalizeOrigin(o))
    .filter(Boolean);

  const isProduction = nodeEnv === 'production';

  return Array.from(
    new Set([
      ...configuredOrigins,
      ...CAPACITOR_ORIGINS.map(normalizeOrigin),
      ...(isProduction ? [] : VITE_DEV_ORIGINS.map(normalizeOrigin)),
    ])
  );
}

export function createApp() {
  const app = express();
  const allowedOrigins = getAllowedOrigins();

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        const err = new Error(`CORS policy blocked origin: ${origin}`);
        err.statusCode = 403;
        return callback(err);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (req, res) => {
    res.json({
      ok: true,
      services: {
        firestore: {
          configured: isFirestoreConfigured(),
          status: getFirestoreStatusMessage(),
        },
        groq: {
          configured: isGroqConfigured(),
          model: env.groqModel,
        },
        email: {
          configured: isEmailConfigured(),
          provider: getEmailProvider(),
        },
        smtp: {
          configured: isEmailConfigured(),
          provider: getEmailProvider(),
        },
        scheduler: getReminderCronStatus(),
      },
    });
  });

  app.use('/api/tasks', taskRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/reminders', reminderRoutes);
  app.use('/api/settings', settingsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === currentFile) {
  const app = createApp();
  const server = app.listen(env.port, async () => {
    console.log(`[TaskFlow AI] Backend listening on http://localhost:${env.port}`);
    if (!isFirestoreConfigured()) {
      console.warn(`[TaskFlow AI] Warning: ${getFirestoreStatusMessage()}`);
    }
    if (!isGroqConfigured()) {
      console.warn('[TaskFlow AI] Warning: GROQ_API_KEY is not configured.');
    }
    if (!isEmailConfigured()) {
      console.warn('[TaskFlow AI] Warning: Email is not configured (set RESEND_API_KEY + EMAIL_FROM, or SMTP vars).');
    }
    try {
      const settings = await getSettings();
      startReminderCron({
        intervalMinutes: settings.checkIntervalMinutes,
        enabled: settings.enableReminders,
      });
    } catch {
      startReminderCron();
    }
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[TaskFlow AI] Port ${env.port} is already in use. Update PORT in backend/.env and frontend/vite.config.js.`
      );
      process.exit(1);
    }
    throw err;
  });
}
