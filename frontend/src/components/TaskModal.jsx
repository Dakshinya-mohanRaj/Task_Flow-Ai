import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { CATEGORIES, PRIORITIES, STATUSES } from '../utils/taskHelpers';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'Personal',
  priority: 'Medium',
  deadline: '',
  status: 'Pending',
};

export default function TaskModal({
  isOpen,
  initialTask = null,
  onClose,
  onSave,
}) {
  const dialogRef = useRef(null);
  const titleInputRef = useRef(null);
  const headingId = useId();
  const titleErrId = useId();

  const [form, setForm] = useState(() =>
    initialTask
      ? {
          title: initialTask.title || '',
          description: initialTask.description || '',
          category: initialTask.category || 'Personal',
          priority: initialTask.priority || 'Medium',
          deadline: initialTask.deadline || '',
          status: initialTask.status || 'Pending',
        }
      : EMPTY_FORM
  );
  const [titleTouched, setTitleTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => {
        titleInputRef.current?.focus();
      });
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback light-dismiss for browsers without closedby="any" (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const onPointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const titleTrimmed = form.title.trim();
  const showTitleError = titleTouched && titleTrimmed.length === 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTitleTouched(true);
    setSubmitError('');

    if (!titleTrimmed) {
      titleInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        ...form,
        title: titleTrimmed,
        description: form.description.trim(),
      });
      onClose();
    } catch (err) {
      setSubmitError(err?.message || 'Unable to save task. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={headingId}
      onClose={onClose}
      className="taskflow-dialog"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#F0E5DC]">
          <h1 id={headingId} className="text-lg font-bold text-[#493B35]">
            {initialTask ? 'Edit Task' : 'Create New Task'}
          </h1>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close modal"
            className="p-2 rounded-xl border border-[#F0E5DC] text-[#6A5A53] hover:bg-[#FFF0E9] hover:text-[#493B35] min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
          >
            <X aria-hidden="true" className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          {submitError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FDECEC] border border-[#F8CECE] text-sm text-[#A83838]"
            >
              {submitError}
            </div>
          )}

          <div>
            <label
              htmlFor="task-modal-title"
              className="block text-sm font-medium text-[#493B35] mb-1.5"
            >
              Task Title <span aria-hidden="true" className="text-[#A83838]">*</span>
            </label>
            <input
              ref={titleInputRef}
              id="task-modal-title"
              name="title"
              type="text"
              required
              value={form.title}
              aria-invalid={showTitleError ? 'true' : 'false'}
              aria-describedby={showTitleError ? titleErrId : undefined}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, title: e.target.value }));
              }}
              onBlur={() => setTitleTouched(true)}
              placeholder="e.g., Complete Java assignment"
              className={`tf-input ${showTitleError ? 'user-invalid-fallback' : ''}`}
            />
            {showTitleError && (
              <p id={titleErrId} className="text-xs text-[#A83838] mt-1.5 font-medium">
                Please enter a task title before saving.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-modal-description"
              className="block text-sm font-medium text-[#493B35] mb-1.5"
            >
              Description
            </label>
            <textarea
              id="task-modal-description"
              name="description"
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Add notes, checklist details, or links..."
              className="tf-textarea resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="task-modal-category"
                className="block text-sm font-medium text-[#493B35] mb-1.5"
              >
                Category
              </label>
              <select
                id="task-modal-category"
                name="category"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
                className="tf-select"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-modal-priority"
                className="block text-sm font-medium text-[#493B35] mb-1.5"
              >
                Priority
              </label>
              <select
                id="task-modal-priority"
                name="priority"
                value={form.priority}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, priority: e.target.value }))
                }
                className="tf-select"
              >
                {PRIORITIES.map((pri) => (
                  <option key={pri} value={pri}>
                    {pri}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="task-modal-deadline"
                className="block text-sm font-medium text-[#493B35] mb-1.5"
              >
                Deadline
              </label>
              <input
                id="task-modal-deadline"
                name="deadline"
                type="date"
                value={form.deadline}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, deadline: e.target.value }))
                }
                className="tf-input"
              />
            </div>

            {initialTask && (
              <div>
                <label
                  htmlFor="task-modal-status"
                  className="block text-sm font-medium text-[#493B35] mb-1.5"
                >
                  Status
                </label>
                <select
                  id="task-modal-status"
                  name="status"
                  value={form.status}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, status: e.target.value }))
                  }
                  className="tf-select"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#F0E5DC] flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="px-4 py-2.5 rounded-xl border border-[#F0E5DC] bg-white hover:bg-[#FFF8F3] text-[#493B35] font-medium text-sm min-h-[44px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#E99B83] hover:bg-[#DF886D] disabled:opacity-60 text-[#493B35] font-semibold text-sm min-h-[44px] cursor-pointer"
            >
              {submitting
                ? 'Saving...'
                : initialTask
                  ? 'Save Changes'
                  : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
