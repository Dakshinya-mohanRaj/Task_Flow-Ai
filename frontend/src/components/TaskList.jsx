import { CheckCircle2, Plus } from 'lucide-react';
import TaskCard from './TaskCard';

export default function TaskList({
  tasks,
  onToggleComplete,
  onEdit,
  onDelete,
  onOpenNewTask,
  emptyTitle = 'No tasks match your filters',
  emptyDescription = 'Try clearing your search or create a new task to get started.',
}) {
  if (!tasks.length) {
    return (
      <div className="tf-card p-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#FFF0E9] flex items-center justify-center mx-auto mb-3">
          <CheckCircle2 aria-hidden="true" className="w-6 h-6 text-[#B55C43]" />
        </div>
        <h3 className="text-base font-semibold text-[#493B35]">{emptyTitle}</h3>
        <p className="text-sm text-[#78665E] mt-1 max-w-md mx-auto">
          {emptyDescription}
        </p>
        {onOpenNewTask && (
          <button
            type="button"
            onClick={onOpenNewTask}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E99B83] hover:bg-[#DF886D] text-[#493B35] font-semibold text-sm transition-colors cursor-pointer min-h-[44px]"
          >
            <Plus aria-hidden="true" className="w-4 h-4" />
            <span>Create Task</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <ul className="space-y-3" role="list">
      {tasks.map((task) => (
        <li key={task.id}>
          <TaskCard
            task={task}
            onToggleComplete={onToggleComplete}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        </li>
      ))}
    </ul>
  );
}
