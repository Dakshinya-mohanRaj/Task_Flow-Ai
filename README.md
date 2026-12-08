# TaskFlow AI – AI-Powered Smart Task Management & Automation

TaskFlow AI is a beginner-friendly, full-stack smart task management web application. Users can enter tasks in natural language, review AI-extracted structured tasks (powered by Google Gemini), organize tasks across categories and priorities in Firebase Cloud Firestore, view productivity statistics, and receive automated email reminders via Nodemailer and `node-cron`.

## Key Features

- **Dashboard & Progress Analytics:** Live counts for total, pending, completed, and overdue tasks, completion percentage, upcoming deadlines, and a 7-day productivity chart.
- **Natural-Language Multi-Task AI Extraction:** Enter one or more tasks in plain English; Google Gemini splits and extracts titles, categories, priorities, and deadlines into editable drafts without inventing missing dates and flags ambiguous timeframes for clarification.
- **AI Schedule Suggestions:** Recommends which pending tasks to tackle first based on overdue status, deadline proximity, priority, and workload without automatically altering deadlines or statuses.
- **Full Task Management:** Create, edit, complete, delete, search, filter (by category/priority), and sort (by deadline, priority, newest) across All, Pending, and Completed views.
- **Automated Email Reminders:** Configurable recipient email, lead-time hours, and overdue alerts checked every 15 minutes via `node-cron`, with Nodemailer HTML templates, duplicate-prevention tracking, and Reminder History logs.
- **Mobile-First, PWA & Capacitor Ready:** Responsive from `360px` mobile to `1440px` desktop with a collapsible sidebar, mobile bottom navigation bar + swipeable drawer, bottom-sheet modals, PWA manifest/service worker, and Capacitor configuration.

## Technology Stack

- **Frontend:** React 19, Vite, JavaScript, Tailwind CSS v4, Lucide React icons
- **Backend:** Node.js, Express.js 5
- **AI:** Groq API (OpenAI-compatible `https://api.groq.com/openai/v1` with JSON mode)
- **Database:** Firebase Cloud Firestore (`firebase-admin`)
- **Automation:** `node-cron` + `nodemailer`

## Folder Structure

```text
Task_Flow-Ai/
├── frontend/
│   ├── public/
│   │   ├── icons/                # 192x192 & 512x512 PWA PNG icons
│   │   ├── manifest.webmanifest  # PWA manifest
│   │   └── sw.js                 # App-shell service worker
│   ├── src/
│   │   ├── components/           # Sidebar, StatsGrid, TaskModal, AiTaskInput, AiSuggestionsPanel, etc.
│   │   ├── pages/                # DashboardPage, TasksPage, AiAssistantPage, ReminderHistoryPage, SettingsPage
│   │   ├── services/             # api.js (REST client)
│   │   ├── hooks/                # useTasks.js (state & API orchestration)
│   │   ├── utils/                # taskHelpers.js, platform.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── capacitor.config.json
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── config/                   # env.js, firebase.js
│   ├── controllers/              # taskController.js, aiController.js, reminderController.js
│   ├── routes/                   # taskRoutes.js, aiRoutes.js, reminderRoutes.js, settingsRoutes.js
│   ├── services/                 # taskService.js, geminiService.js, emailService.js, reminderService.js
│   ├── automation/               # reminderCron.js
│   ├── middleware/               # validate.js, errorHandler.js
│   ├── tests/                    # api.test.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## Setup & Installation

### 1. Prerequisites

- Node.js 20+ and npm
- A Firebase project with Cloud Firestore enabled
- A Google Gemini API key (Google AI Studio)
- SMTP credentials (such as Gmail App Password, Mailtrap, or Resend SMTP)

### 2. Firebase Configuration

1. Open **Firebase Console → Project Settings → Service Accounts**.
2. Click **Generate new private key** and save the downloaded JSON file as:
   `backend/service-account.json`
3. In **Firestore Database → Rules**, prevent unauthorized direct public client access (all reads/writes go through the Express Admin SDK backend):
   ```text
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read, write: if false;
       }
     }
   }
   ```
4. Never commit `backend/service-account.json` or `.env` files to Git (both are excluded in `.gitignore`).

### 3. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your values:

| Variable | Description |
| :--- | :--- |
| `PORT` | Backend port (`5001` by default on macOS to avoid AirPlay Receiver on `5000`) |
| `FRONTEND_ORIGIN` | Allowed CORS origin (`http://localhost:5173`) |
| `GOOGLE_APPLICATION_CREDENTIALS` | Path to service account JSON (`./service-account.json`) |
| `FIREBASE_PROJECT_ID` / `CLIENT_EMAIL` / `PRIVATE_KEY` | Alternative env-var credentials when not using a JSON file |
| `FIRESTORE_EMULATOR_HOST` | Optional local emulator host (e.g. `127.0.0.1:8080`) |
| `GROQ_API_KEY` | Groq API key (backend only) |
| `GROQ_MODEL` | Groq model ID (e.g., `openai/gpt-oss-120b`) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` | SMTP server host, port (`587` or `465`), and TLS flag (`false` or `true`) |
| `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | SMTP login credentials and sender address |
| `REMINDER_CRON_SCHEDULE` | Cron schedule (default: `*/15 * * * *` — every 15 minutes) |
| `DEFAULT_RECIPIENT_EMAIL` | Optional fallback recipient email |

Start the backend server:

```bash
npm run dev
```

Verify at `http://localhost:5001/api/health`.

### 4. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser. In development, Vite proxies `/api` requests to `http://localhost:5001`.

### 5. Email Reminder Setup

1. Open **Settings** in TaskFlow AI.
2. Enter your **Reminder Recipient Email**, choose your lead time (`6`, `12`, `24`, or `48` hours) and overdue toggle, and click **Save Preferences**.
3. Click **Send Test Email** to verify live SMTP delivery via Nodemailer.

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Reports Firestore, Gemini, and SMTP configuration readiness |
| `GET` | `/api/tasks` | Lists tasks (optional `status`, `category`, `priority` query filters) |
| `GET` | `/api/tasks/:id` | Retrieves a single task by ID |
| `POST` | `/api/tasks` | Validates and creates a task in Firestore |
| `PUT` | `/api/tasks/:id` | Updates a task in Firestore |
| `DELETE` | `/api/tasks/:id` | Deletes a task from Firestore |
| `PATCH` | `/api/tasks/:id/complete` | Toggles or sets task status (`Pending` / `Completed`) |
| `POST` | `/api/tasks/ai-create` | Extracts one or more structured task drafts from natural language via Gemini |
| `POST` | `/api/ai/suggestions` | Generates AI prioritization recommendations for pending tasks |
| `GET` | `/api/reminders/history` | Returns email reminder delivery logs (`Sent` / `Failed`) |
| `POST` | `/api/reminders/test` | Sends a real test email via Nodemailer and records history |
| `GET` | `/api/settings` | Fetches single-user reminder preferences |
| `PUT` | `/api/settings` | Updates single-user reminder preferences |

## Firestore Collections

- **`tasks`**: `id`, `title`, `description`, `category`, `priority`, `deadline`, `status`, `reminderSent`, `overdueReminderSent`, `createdAt`, `updatedAt`
- **`reminderHistory`**: `id`, `taskId`, `taskTitle`, `recipient`, `emailSubject`, `sentAt`, `status`, `type`, `error` (when failed)
- **`settings`**: single document `default` storing `userName`, `recipientEmail`, `enableReminders`, `remindBeforeHours`, `remindOnOverdue`, `checkIntervalMinutes`

## Testing & Verification

```bash
# Backend unit & API tests
cd backend && npm test

# Frontend lint & production build
cd frontend && npm run lint && npm run build
```

- **Responsive Breakpoints:** Verified at `360px`, `390px`, `768px`, `1024px`, and `1440px` widths with zero horizontal overflow.

## Deployment & Capacitor Notes

- **Backend:** Deploy `backend/` to Render, Railway, Cloud Run, or Fly.io with all `backend/.env` variables configured in the host's secret manager and `FRONTEND_ORIGIN` set to your deployed frontend URL.
- **Frontend:** Deploy `frontend/` to Vercel, Netlify, or Firebase Hosting (`npm run build` outputs to `dist/`) with `VITE_API_URL` pointing to your deployed backend `/api` URL.
- **Capacitor (Future Mobile Packaging):** [capacitor.config.json](frontend/capacitor.config.json) is preconfigured with `webDir: "dist"`. When packaging native iOS/Android apps later, set `VITE_API_URL` to your hosted backend URL before running `npm run build`.
