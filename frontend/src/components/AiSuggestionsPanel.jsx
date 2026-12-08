import { AlertCircle, ArrowRight, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PRIORITY_STYLES } from '../utils/taskHelpers';

export default function AiSuggestionsPanel({
  tasks,
  onFetchSuggestions,
  onSelectTask,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadSuggestions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await onFetchSuggestions();
      setData(res);
    } catch (err) {
      setError(err?.message || 'Unable to generate schedule suggestions.');
    } finally {
      setLoading(false);
    }
  }, [onFetchSuggestions]);

  useEffect(() => {
    const pendingCount = tasks.filter((t) => t.status === 'Pending').length;
    if (pendingCount === 0) {
      return;
    }

    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError('');
        }
        return onFetchSuggestions();
      })
      .then((res) => {
        if (active) {
          setData(res);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || 'Unable to generate schedule suggestions.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tasks, onFetchSuggestions]);

  const hasPending = tasks.some((t) => t.status === 'Pending');

  return (
    <section
      className="tf-card p-4 sm:p-5"
      aria-labelledby="ai-suggestions-heading"
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#FFF0E9] flex items-center justify-center shrink-0">
            <Sparkles aria-hidden="true" className="w-4 h-4 text-[#B55C43]" />
          </div>
          <div className="min-w-0">
            <h2
              id="ai-suggestions-heading"
              className="text-base font-semibold text-[#493B35]"
            >
              AI Schedule Suggestions
            </h2>
            <p className="text-xs text-[#78665E]">
              Recommended execution order (deadlines are never changed automatically)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadSuggestions}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#F0E5DC] bg-[#FFFAF5] hover:bg-[#FFF0E9] disabled:opacity-60 text-xs font-medium text-[#493B35] cursor-pointer min-h-[38px] shrink-0"
        >
          <RefreshCw
            aria-hidden="true"
            className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
          />
          <span>{loading ? 'Loading...' : 'Refresh'}</span>
        </button>
      </div>

      {loading && !data && (
        <div className="py-6 flex items-center justify-center gap-2 text-sm text-[#78665E]">
          <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
          <span>Analyzing priorities, deadlines, and workload...</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-[#FDECEC] border border-[#F8CECE] text-xs text-[#A83838] flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadSuggestions}
            disabled={loading}
            className="px-2.5 py-1 rounded-lg bg-white border border-[#F8CECE] font-semibold text-[#A83838] hover:bg-[#FFF8F8] cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && !data && (
        <p className="text-sm text-[#78665E] bg-[#FFFAF5] border border-[#F0E5DC] rounded-xl px-3.5 py-3">
          {hasPending
            ? 'Click Refresh to generate AI priority suggestions.'
            : 'No pending tasks to prioritize right now.'}
        </p>
      )}

      {data && hasPending && (
        <div className="space-y-3">
          <p className="text-sm text-[#493B35] bg-[#FFF0E9]/60 border border-[#F0E5DC] rounded-xl px-3.5 py-2.5">
            {data.summary}
          </p>

          {data.suggestions?.length > 0 && (
            <ol className="space-y-2">
              {data.suggestions.map((item, idx) => (
                <li
                  key={item.taskId || idx}
                  className="p-3 rounded-xl bg-[#FFFAF5] border border-[#F0E5DC] flex items-start justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-[#E99B83] text-[#493B35] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {item.rank || idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#493B35] break-words">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#78665E] mt-0.5">
                        {item.reason}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.isOverdue && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full border font-medium bg-[#FDECEC] text-[#A83838] border-[#F8CECE]">
                        Overdue
                      </span>
                    )}
                    {item.priority && (
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${
                          PRIORITY_STYLES[item.priority] || PRIORITY_STYLES.Medium
                        }`}
                      >
                        {item.priority}
                      </span>
                    )}
                    {onSelectTask && item.taskId && (
                      <button
                        type="button"
                        onClick={() => onSelectTask(item.taskId)}
                        aria-label={`Inspect task ${item.title}`}
                        className="p-1.5 rounded-lg text-[#78665E] hover:text-[#493B35] hover:bg-[#FFF0E9] cursor-pointer"
                      >
                        <ArrowRight aria-hidden="true" className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}
