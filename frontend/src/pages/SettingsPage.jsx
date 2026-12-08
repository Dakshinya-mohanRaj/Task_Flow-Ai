import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  Save,
  Send,
  XCircle,
} from 'lucide-react';
import { useId, useState } from 'react';

const TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Asia/Dubai',
  'Asia/Singapore',
];

export default function SettingsPage({
  settings,
  schedulerStatus,
  serviceStatus,
  onSaveSettings,
  onSendTestReminder,
}) {
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const emailHintId = useId();
  const emailErrId = useId();

  const busy = saving || testing;

  const emailInvalid =
    emailTouched &&
    form.recipientEmail.trim() !== '' &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.recipientEmail.trim());

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setEmailTouched(true);
    setFeedback(null);
    if (emailInvalid) return;

    setSaving(true);
    try {
      await onSaveSettings({
        ...form,
        recipientEmail: form.recipientEmail.trim(),
      });
      setFeedback({
        type: 'success',
        message: 'Reminder preferences and cron schedule updated.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to save preferences.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (busy) return;
    setEmailTouched(true);
    setFeedback(null);
    if (!form.recipientEmail.trim() || emailInvalid) return;

    setTesting(true);
    try {
      await onSaveSettings({
        ...form,
        recipientEmail: form.recipientEmail.trim(),
      });
      if (onSendTestReminder) {
        const res = await onSendTestReminder(form.recipientEmail.trim());
        setFeedback({
          type: 'success',
          message:
            res?.message ||
            'Test email accepted by SMTP server. Check Reminder History and your inbox.',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to send test email.',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#493B35]">
          Settings
        </h1>
        <p className="text-sm text-[#78665E] mt-0.5">
          Configure your single-user profile and automated email reminder preferences
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="tf-card p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[#F0E5DC]">
          <div className="w-8 h-8 rounded-lg bg-[#FFF0E9] flex items-center justify-center shrink-0">
            <Mail aria-hidden="true" className="w-4 h-4 text-[#B55C43]" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#493B35]">
              Email Reminder Automation
            </h2>
            <p className="text-xs text-[#78665E]">
              Used by the scheduled job to notify you before task deadlines
            </p>
          </div>
        </div>

        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`p-3 rounded-xl border text-xs sm:text-sm flex items-start gap-2 ${
              feedback.type === 'error'
                ? 'bg-[#FDECEC] border-[#F8CECE] text-[#A83838]'
                : 'bg-[#ECF9F1] border-[#CCEAD9] text-[#286B47]'
            }`}
          >
            {feedback.type === 'error' ? (
              <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="settings-user-name"
            className="block text-sm font-medium text-[#493B35] mb-1.5"
          >
            Display Name
          </label>
          <input
            id="settings-user-name"
            type="text"
            value={form.userName || ''}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, userName: e.target.value }))
            }
            placeholder="Workspace User"
            className="tf-input"
          />
        </div>

        <div>
          <label
            htmlFor="settings-email"
            className="block text-sm font-medium text-[#493B35] mb-1"
          >
            Reminder Recipient Email
          </label>
          <span id={emailHintId} className="block text-xs text-[#78665E] mb-1.5">
            Format: you@example.com
          </span>
          <input
            id="settings-email"
            type="email"
            autoComplete="email"
            value={form.recipientEmail || ''}
            aria-invalid={emailInvalid ? 'true' : 'false'}
            aria-describedby={emailInvalid ? `${emailHintId} ${emailErrId}` : emailHintId}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, recipientEmail: e.target.value }))
            }
            onBlur={() => setEmailTouched(true)}
            placeholder="you@example.com"
            className={`tf-input ${emailInvalid ? 'user-invalid-fallback' : ''}`}
          />
          {emailInvalid && (
            <p id={emailErrId} className="text-xs text-[#A83838] mt-1.5 font-medium">
              Enter a valid email address in the format you@example.com.
            </p>
          )}
        </div>

        <fieldset className="space-y-3 pt-1">
          <legend className="text-sm font-medium text-[#493B35] mb-2">
            Notification Preferences
          </legend>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.enableReminders)}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, enableReminders: e.target.checked }))
              }
              className="w-4 h-4 accent-[#E99B83]"
            />
            <span className="text-sm text-[#493B35]">
              Enable automated deadline email reminders
            </span>
          </label>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.remindOnOverdue)}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, remindOnOverdue: e.target.checked }))
              }
              className="w-4 h-4 accent-[#E99B83]"
            />
            <span className="text-sm text-[#493B35]">
              Send alert when a pending task becomes overdue
            </span>
          </label>
        </fieldset>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="settings-lead-hours"
              className="block text-sm font-medium text-[#493B35] mb-1.5"
            >
              Remind Before Deadline
            </label>
            <select
              id="settings-lead-hours"
              value={form.remindBeforeHours ?? 24}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  remindBeforeHours: Number(e.target.value),
                }))
              }
              className="tf-select"
            >
              <option value={6}>6 hours before</option>
              <option value={12}>12 hours before</option>
              <option value={24}>24 hours before (1 day)</option>
              <option value={48}>48 hours before (2 days)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-interval"
              className="block text-sm font-medium text-[#493B35] mb-1.5"
            >
              Cron Check Frequency
            </label>
            <select
              id="settings-interval"
              value={form.checkIntervalMinutes ?? 60}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  checkIntervalMinutes: Number(e.target.value),
                }))
              }
              className="tf-select"
            >
              <option value={15}>Every 15 minutes</option>
              <option value={30}>Every 30 minutes</option>
              <option value={60}>Every hour</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="settings-timezone"
              className="block text-sm font-medium text-[#493B35] mb-1.5"
            >
              Time Zone
            </label>
            <select
              id="settings-timezone"
              value={form.timezone || 'Asia/Kolkata'}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  timezone: e.target.value,
                }))
              }
              className="tf-select"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>
        </div>

        {schedulerStatus && (
          <div className="p-3 rounded-xl bg-[#FFFAF5] border border-[#F0E5DC] text-xs text-[#6A5A53] flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#493B35]">
              <Clock aria-hidden="true" className="w-3.5 h-3.5 text-[#B55C43]" />
              <span>
                Scheduler:{' '}
                {schedulerStatus.active
                  ? `Active (every ${schedulerStatus.checkIntervalMinutes} min · ${schedulerStatus.schedule})`
                  : 'Paused (reminders disabled)'}
              </span>
            </span>
          </div>
        )}

        <div className="pt-4 border-t border-[#F0E5DC] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleTest}
            disabled={busy || !form.recipientEmail.trim() || !onSendTestReminder}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#F0E5DC] bg-[#FFFAF5] hover:bg-[#FFF0E9] disabled:opacity-50 text-sm font-medium text-[#493B35] min-h-[44px] cursor-pointer"
          >
            {testing ? (
              <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
            ) : (
              <Send aria-hidden="true" className="w-4 h-4" />
            )}
            <span>{testing ? 'Sending Test...' : 'Send Test Email'}</span>
          </button>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E99B83] hover:bg-[#DF886D] disabled:opacity-60 text-sm font-semibold text-[#493B35] min-h-[44px] cursor-pointer"
          >
            {saving ? (
              <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
            ) : (
              <Save aria-hidden="true" className="w-4 h-4" />
            )}
            <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
          </button>
        </div>
      </form>

      {serviceStatus && (
        <section className="tf-card p-5 space-y-3" aria-label="Backend service health">
          <h2 className="text-sm font-semibold text-[#493B35]">
            Backend Integration Status
          </h2>
          <ul className="space-y-2 text-xs text-[#6A5A53]">
            {[
              { key: 'firestore', label: 'Firebase Firestore' },
              { key: 'groq', label: 'Groq AI API' },
              { key: 'smtp', label: 'SMTP Email (Nodemailer)' },
            ].map((item) => {
              const ok = Boolean(serviceStatus[item.key]?.configured);
              return (
                <li key={item.key} className="flex items-center justify-between gap-2">
                  <span>{item.label}</span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-medium border ${
                      ok
                        ? 'bg-[#ECF9F1] text-[#286B47] border-[#CCEAD9]'
                        : 'bg-[#FFF4E5] text-[#9A5B13] border-[#F9DFB8]'
                    }`}
                  >
                    {ok ? (
                      <CheckCircle2 aria-hidden="true" className="w-3 h-3" />
                    ) : (
                      <XCircle aria-hidden="true" className="w-3 h-3" />
                    )}
                    <span>{ok ? 'Configured' : 'Needs .env setup'}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
