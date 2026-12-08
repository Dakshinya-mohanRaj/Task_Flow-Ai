import {
  AlertCircle,
  Check,
  Loader2,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { CATEGORIES, PRIORITIES } from '../utils/taskHelpers';

const SAMPLE_PROMPTS = [
  'I need to complete my React assignment tomorrow and prepare for my Java aptitude test next Monday.',
  'Schedule dentist checkup on 2026-12-12, medium priority.',
  'Review quarterly budget notes soon for work.',
];

function makeDraftKey() {
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function AiTaskInput({ onParseTask, onConfirmSave }) {
  const inputId = useId();
  const formRef = useRef(null);
  const [prompt, setPrompt] = useState('');
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [drafts, setDrafts] = useState([]);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) {
      setError('Please describe the task you want to create.');
      return;
    }

    setError('');
    setParsing(true);
    try {
      const result = await onParseTask(trimmed);
      const rawTasks = Array.isArray(result?.tasks)
        ? result.tasks
        : result?.task
          ? [
              {
                ...result.task,
                needsClarification: Boolean(result.needsClarification),
                clarificationQuestion: result.clarificationQuestion || '',
              },
            ]
          : [];

      if (rawTasks.length === 0) {
        setError('Could not extract task details. Try adding a clearer description.');
        return;
      }

      setDrafts(
        rawTasks.map((t) => ({
          _key: makeDraftKey(),
          title: t.title || '',
          description: t.description || '',
          category: CATEGORIES.includes(t.category) ? t.category : 'Others',
          priority: PRIORITIES.includes(t.priority) ? t.priority : 'Medium',
          deadline: t.deadline || '',
          status: 'Pending',
          needsClarification: Boolean(t.needsClarification),
          clarificationQuestion: t.clarificationQuestion || '',
        }))
      );
    } catch (err) {
      setError(err?.message || 'AI task extraction failed. Please try again.');
    } finally {
      setParsing(false);
    }
  };

  // IME-safe Enter-to-submit
  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (event.isComposing || event.keyCode === 229) {
        return;
      }
      formRef.current?.requestSubmit();
    }
  };

  const updateDraft = (key, field, value) => {
    setDrafts((prev) =>
      prev.map((d) => {
        if (d._key !== key) return d;
        const next = { ...d, [field]: value };
        if (field === 'deadline' && value) {
          next.needsClarification = false;
          next.clarificationQuestion = '';
        }
        return next;
      })
    );
  };

  const removeDraft = (key) => {
    setDrafts((prev) => prev.filter((d) => d._key !== key));
  };

  const handleSaveSingle = async (draft) => {
    if (!draft.title.trim()) {
      setError('Task title cannot be empty.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onConfirmSave([
        {
          title: draft.title.trim(),
          description: (draft.description || '').trim(),
          category: draft.category,
          priority: draft.priority,
          deadline: draft.deadline || '',
          status: 'Pending',
        },
      ]);
      setDrafts((prev) => {
        const remaining = prev.filter((d) => d._key !== draft._key);
        if (remaining.length === 0) setPrompt('');
        return remaining;
      });
    } catch (err) {
      setError(err?.message || 'Failed to save task.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmAll = async (e) => {
    e.preventDefault();
    if (drafts.length === 0) return;

    const invalid = drafts.find((d) => !d.title.trim());
    if (invalid) {
      setError('Every extracted task must have a title before saving.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onConfirmSave(
        drafts.map((d) => ({
          title: d.title.trim(),
          description: (d.description || '').trim(),
          category: d.category,
          priority: d.priority,
          deadline: d.deadline || '',
          status: 'Pending',
        }))
      );
      setDrafts([]);
      setPrompt('');
    } catch (err) {
      setError(err?.message || 'Failed to save tasks.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      className="tf-card p-4 sm:p-5"
      aria-labelledby="ai-task-creator-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#FFF0E9] flex items-center justify-center shrink-0">
            <Sparkles aria-hidden="true" className="w-4 h-4 text-[#B55C43]" />
          </div>
          <div>
            <h2
              id="ai-task-creator-heading"
              className="text-base font-semibold text-[#493B35]"
            >
              AI Task Assistant
            </h2>
            <p className="text-xs text-[#78665E]">
              Enter one or more tasks naturally and review editable drafts before saving
            </p>
          </div>
        </div>
      </div>

      <form ref={formRef} onSubmit={handleAnalyze} className="space-y-3">
        <div>
          <label htmlFor={inputId} className="visually-hidden">
            Describe your tasks in natural language
          </label>
          <textarea
            id={inputId}
            rows={2}
            value={prompt}
            onChange={(e) => {
              setPrompt(e.target.value);
              if (error) setError('');
            }}
            onKeyDown={handleKeyDown}
            placeholder='Try: "I need to complete my React assignment tomorrow and prepare for my Java aptitude test next Monday."'
            className="tf-textarea resize-y"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {SAMPLE_PROMPTS.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setPrompt(sample);
                  setError('');
                }}
                className="text-xs px-2.5 py-1.5 rounded-full bg-[#FFFAF5] hover:bg-[#FFF0E9] border border-[#F0E5DC] text-[#6A5A53] transition-colors cursor-pointer"
              >
                Example {idx + 1}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={parsing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E99B83] hover:bg-[#DF886D] disabled:opacity-60 text-[#493B35] font-semibold text-sm transition-colors cursor-pointer min-h-[44px]"
          >
            {parsing ? (
              <>
                <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
                <span>Analyzing...</span>
              </>
            ) : (
              <>
                <Wand2 aria-hidden="true" className="w-4 h-4" />
                <span>Extract Tasks</span>
              </>
            )}
          </button>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-3 p-3 rounded-xl bg-[#FDECEC] border border-[#F8CECE] text-sm text-[#A83838] flex items-start gap-2"
        >
          <AlertCircle aria-hidden="true" className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {drafts.length > 0 && (
        <form onSubmit={handleConfirmAll} className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#B55C43]">
              Review & Confirm ({drafts.length}{' '}
              {drafts.length === 1 ? 'Draft' : 'Drafts'})
            </p>
            <button
              type="button"
              onClick={() => setDrafts([])}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#78665E] hover:text-[#493B35] cursor-pointer"
            >
              <X aria-hidden="true" className="w-3.5 h-3.5" />
              <span>Discard All</span>
            </button>
          </div>

          <div className="space-y-3">
            {drafts.map((draft, index) => (
              <div
                key={draft._key}
                className="p-3.5 sm:p-4 rounded-xl bg-[#FFFAF5] border border-[#E99B83]/60 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#493B35]">
                    Draft #{index + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {drafts.length > 1 && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSaveSingle(draft)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFF0E9] hover:bg-[#E99B83] text-xs font-semibold text-[#493B35] cursor-pointer"
                      >
                        <Check aria-hidden="true" className="w-3.5 h-3.5" />
                        <span>Save</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeDraft(draft._key)}
                      aria-label={`Remove draft ${index + 1}`}
                      className="p-1.5 rounded-lg text-[#78665E] hover:text-[#A83838] hover:bg-[#FDECEC] cursor-pointer"
                    >
                      <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {draft.needsClarification && (
                  <div className="p-2.5 rounded-xl bg-[#FFF4E5] border border-[#F9DFB8] text-xs text-[#9A5B13] flex items-start gap-2">
                    <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {draft.clarificationQuestion ||
                        'The deadline date is ambiguous. Please pick an exact date or leave blank.'}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor={`ai-draft-title-${draft._key}`}
                      className="block text-xs font-medium text-[#493B35] mb-1"
                    >
                      Title
                    </label>
                    <input
                      id={`ai-draft-title-${draft._key}`}
                      type="text"
                      required
                      value={draft.title}
                      onChange={(e) =>
                        updateDraft(draft._key, 'title', e.target.value)
                      }
                      className="tf-input"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`ai-draft-category-${draft._key}`}
                      className="block text-xs font-medium text-[#493B35] mb-1"
                    >
                      Category
                    </label>
                    <select
                      id={`ai-draft-category-${draft._key}`}
                      value={draft.category}
                      onChange={(e) =>
                        updateDraft(draft._key, 'category', e.target.value)
                      }
                      className="tf-select"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`ai-draft-priority-${draft._key}`}
                      className="block text-xs font-medium text-[#493B35] mb-1"
                    >
                      Priority
                    </label>
                    <select
                      id={`ai-draft-priority-${draft._key}`}
                      value={draft.priority}
                      onChange={(e) =>
                        updateDraft(draft._key, 'priority', e.target.value)
                      }
                      className="tf-select"
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`ai-draft-deadline-${draft._key}`}
                      className="block text-xs font-medium text-[#493B35] mb-1"
                    >
                      Deadline (optional)
                    </label>
                    <input
                      id={`ai-draft-deadline-${draft._key}`}
                      type="date"
                      value={draft.deadline || ''}
                      onChange={(e) =>
                        updateDraft(draft._key, 'deadline', e.target.value)
                      }
                      className="tf-input"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`ai-draft-desc-${draft._key}`}
                      className="block text-xs font-medium text-[#493B35] mb-1"
                    >
                      Notes
                    </label>
                    <input
                      id={`ai-draft-desc-${draft._key}`}
                      type="text"
                      value={draft.description || ''}
                      onChange={(e) =>
                        updateDraft(draft._key, 'description', e.target.value)
                      }
                      placeholder="Optional details"
                      className="tf-input"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setDrafts([])}
              className="px-3.5 py-2 rounded-xl border border-[#F0E5DC] bg-white text-xs font-medium text-[#493B35] hover:bg-[#FFF8F3] min-h-[42px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E99B83] hover:bg-[#DF886D] disabled:opacity-60 text-xs font-semibold text-[#493B35] min-h-[42px] cursor-pointer"
            >
              <Check aria-hidden="true" className="w-3.5 h-3.5" />
              <span>
                {saving
                  ? 'Saving...'
                  : drafts.length > 1
                    ? `Confirm & Save All (${drafts.length})`
                    : 'Confirm & Save Task'}
              </span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
