import {
  BellRing,
  Calendar,
  Check,
  Pencil,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_STYLES,
  PRIORITY_STYLES,
  getDeadlineMeta,
} from '../utils/taskHelpers';

const DEADLINE_TONE_CLASSES = {
  overdue: 'text-[#A83838] bg-[#FDECEC]',
  today: 'text-[#9A5B13] bg-[#FFF4E5]',
  soon: 'text-[#9E4E37] bg-[#FFF0E9]',
  upcoming: 'text-[#6A5A53] bg-[#F7F3EF]',
  completed: 'text-[#78665E] bg-[#F7F3EF]',
  neutral: 'text-[#78665E] bg-[#F7F3EF]',
};

export default function TaskCard({
  task,
  onToggleComplete,
  onEdit,
  onDelete,
  compact = false,
}) {
  const isCompleted = task.status === 'Completed';
  const deadlineMeta = getDeadlineMeta(task);

  return (
    <article
      className={`tf-card tf-card-interactive p-3.5 sm:p-4 flex items-start justify-between gap-2.5 sm:gap-3 min-w-0 ${
        isCompleted ? 'opacity-80' : ''
      }`}
    >
      <div className="flex items-start gap-2 sm:gap-3 min-w-0 flex-1">
        {/* 44x44 touch target wrapping a 24x24 visual checkbox */}
        <button
          type="button"
          onClick={() => onToggleComplete(task)}
          aria-pressed={isCompleted}
          aria-label={
            isCompleted
              ? `Mark "${task.title}" as pending`
              : `Mark "${task.title}" as completed`
          }
          className="-ml-2 -mt-2 w-11 h-11 flex items-center justify-center shrink-0 rounded-xl cursor-pointer group"
        >
          <span
            className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors ${
              isCompleted
                ? 'bg-[#E99B83] border-[#E99B83] text-[#493B35]'
                : 'bg-white border-[#D6C6BA] group-hover:border-[#E99B83] text-transparent'
            }`}
          >
            <Check aria-hidden="true" className="w-3.5 h-3.5 stroke-[2.5]" />
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <h3
            className={`text-sm sm:text-base font-semibold text-[#493B35] break-words ${
              isCompleted ? 'line-through text-[#8C7A72]' : ''
            }`}
          >
            {task.title}
          </h3>

          {!compact && task.description && (
            <p className="text-xs sm:text-sm text-[#78665E] mt-1 line-clamp-2 break-words">
              {task.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-2">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] sm:text-xs font-medium border ${
                CATEGORY_STYLES[task.category] || CATEGORY_STYLES.Others
              }`}
            >
              {task.category}
            </span>

            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] sm:text-xs font-medium border ${
                PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
              }`}
            >
              {task.priority}
            </span>

            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] sm:text-xs font-medium ${
                DEADLINE_TONE_CLASSES[deadlineMeta.tone]
              }`}
            >
              <Calendar aria-hidden="true" className="w-3 h-3 shrink-0" />
              <span>{deadlineMeta.label}</span>
            </span>

            {task.reminderSent && (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] sm:text-xs font-medium bg-[#FFF0E9] text-[#9E4E37]"
                title="Reminder email sent"
              >
                <BellRing aria-hidden="true" className="w-3 h-3 shrink-0" />
                <span>Reminded</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onEdit(task)}
          aria-label={`Edit task ${task.title}`}
          className="p-2 rounded-xl border border-[#F0E5DC] text-[#6A5A53] hover:text-[#493B35] hover:bg-[#FFF0E9] transition-colors cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
        >
          <Pencil aria-hidden="true" className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onDelete(task)}
          aria-label={`Delete task ${task.title}`}
          className="p-2 rounded-xl border border-[#F0E5DC] text-[#8C7A72] hover:text-[#A83838] hover:bg-[#FDECEC] hover:border-[#F8CECE] transition-colors cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
        >
          <Trash2 aria-hidden="true" className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
}
