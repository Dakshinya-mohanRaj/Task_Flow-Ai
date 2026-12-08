import {
  Bell,
  CheckCircle2,
  Loader2,
  Mail,
  RefreshCw,
  Send,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { formatTimestampDisplay } from '../utils/taskHelpers';

export default function ReminderHistoryPage({
  reminders,
  settings,
  onSendTestReminder,
  onRefreshHistory,
  onNavigateSettings,
}) {
  const [sendingTest, setSendingTest] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleTest = async () => {
    if (sendingTest || !onSendTestReminder) return;
    setSendingTest(true);
    try {
      await onSendTestReminder();
    } finally {
      setSendingTest(false);
    }
  };

  const handleRefresh = async () => {
    if (refreshing || !onRefreshHistory) return;
    setRefreshing(true);
    try {
      await onRefreshHistory();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#493B35]">
            Reminder History
          </h1>
          <p className="text-sm text-[#78665E] mt-0.5">
            Audit automated email reminders sent for upcoming and overdue deadlines
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!settings.recipientEmail && (
            <button
              type="button"
              onClick={onNavigateSettings}
              className="px-3.5 py-2.5 rounded-xl border border-[#F0E5DC] bg-white hover:bg-[#FFF8F3] text-xs font-semibold text-[#493B35] min-h-[44px] cursor-pointer"
            >
              Configure Email
            </button>
          )}
          {onRefreshHistory && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#F0E5DC] bg-white hover:bg-[#FFF8F3] disabled:opacity-60 text-xs font-semibold text-[#493B35] min-h-[44px] cursor-pointer"
            >
              <RefreshCw
                aria-hidden="true"
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
              />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleTest}
            disabled={sendingTest || !onSendTestReminder}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E99B83] hover:bg-[#DF886D] disabled:opacity-60 text-[#493B35] font-semibold text-sm min-h-[44px] cursor-pointer"
          >
            {sendingTest ? (
              <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
            ) : (
              <Send aria-hidden="true" className="w-4 h-4" />
            )}
            <span>{sendingTest ? 'Sending...' : 'Send Test Email'}</span>
          </button>
        </div>
      </div>

      <section className="tf-card overflow-hidden" aria-label="Reminder delivery log">
        {reminders.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF0E9] flex items-center justify-center mx-auto mb-3">
              <Bell aria-hidden="true" className="w-6 h-6 text-[#B55C43]" />
            </div>
            <h2 className="text-base font-semibold text-[#493B35]">
              No reminders sent yet
            </h2>
            <p className="text-sm text-[#78665E] mt-1 max-w-md mx-auto">
              Configure your recipient email in Settings to receive automated deadline alerts.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Compact Card List (avoids horizontal scrolling) */}
            <ul className="md:hidden divide-y divide-[#F0E5DC]" role="list">
              {reminders.map((entry) => {
                const isSent = entry.status === 'Sent';
                return (
                  <li key={entry.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <Mail
                          aria-hidden="true"
                          className="w-4 h-4 text-[#B55C43] shrink-0 mt-0.5"
                        />
                        <p className="text-sm font-semibold text-[#493B35] break-words">
                          {entry.emailSubject}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border shrink-0 ${
                          isSent
                            ? 'bg-[#ECF9F1] text-[#286B47] border-[#CCEAD9]'
                            : 'bg-[#FDECEC] text-[#A83838] border-[#F8CECE]'
                        }`}
                      >
                        {isSent ? (
                          <CheckCircle2 aria-hidden="true" className="w-3 h-3" />
                        ) : (
                          <XCircle aria-hidden="true" className="w-3 h-3" />
                        )}
                        <span>{entry.status}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#78665E] pl-6">
                      <span className="truncate">{entry.recipient}</span>
                      <span>{formatTimestampDisplay(entry.sentAt)}</span>
                    </div>
                    {!isSent && entry.error && (
                      <p className="text-xs text-[#A83838] bg-[#FDECEC] rounded-lg px-2.5 py-1.5 ml-6 break-words">
                        {entry.error}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* Tablet & Desktop Semantic Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <caption className="visually-hidden">
                  Automated email reminder delivery history
                </caption>
                <thead>
                  <tr className="bg-[#FFFAF5] border-b border-[#F0E5DC] text-xs font-semibold text-[#78665E]">
                    <th scope="col" className="py-3 px-4">
                      Email Subject
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Recipient
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Sent At
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E5DC] text-sm">
                  {reminders.map((entry) => {
                    const isSent = entry.status === 'Sent';
                    return (
                      <tr key={entry.id} className="hover:bg-[#FFFAF5]/70">
                        <td className="py-3.5 px-4 font-medium text-[#493B35]">
                          <div className="flex items-start gap-2">
                            <Mail
                              aria-hidden="true"
                              className="w-4 h-4 text-[#B55C43] shrink-0 mt-0.5"
                            />
                            <div className="min-w-0">
                              <p>{entry.emailSubject}</p>
                              {!isSent && entry.error && (
                                <p className="text-xs text-[#A83838] font-normal mt-0.5 break-words">
                                  {entry.error}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[#6A5A53]">
                          {entry.recipient}
                        </td>
                        <td className="py-3.5 px-4 text-[#78665E] whitespace-nowrap">
                          {formatTimestampDisplay(entry.sentAt)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                              isSent
                                ? 'bg-[#ECF9F1] text-[#286B47] border-[#CCEAD9]'
                                : 'bg-[#FDECEC] text-[#A83838] border-[#F8CECE]'
                            }`}
                          >
                            {isSent ? (
                              <CheckCircle2 aria-hidden="true" className="w-3 h-3" />
                            ) : (
                              <XCircle aria-hidden="true" className="w-3 h-3" />
                            )}
                            <span>{entry.status}</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
