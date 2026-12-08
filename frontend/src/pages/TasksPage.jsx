import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import TaskFilters from '../components/TaskFilters';
import TaskList from '../components/TaskList';
import { sortAndFilterTasks } from '../utils/taskHelpers';

const PAGE_COPY = {
  all: {
    title: 'All Tasks',
    subtitle: 'View, filter, and organize every task in your workspace',
    statusFilter: 'All',
    emptyTitle: 'No tasks yet',
    emptyDescription: 'Create your first task manually or with the AI Assistant.',
  },
  pending: {
    title: 'Pending Tasks',
    subtitle: 'Focus on active tasks waiting for completion',
    statusFilter: 'Pending',
    emptyTitle: 'No pending tasks',
    emptyDescription: 'Great job! Every scheduled task has been completed.',
  },
  completed: {
    title: 'Completed Tasks',
    subtitle: 'Review finished tasks and track your progress',
    statusFilter: 'Completed',
    emptyTitle: 'No completed tasks yet',
    emptyDescription: 'Check off a pending task to see it appear here.',
  },
};

export default function TasksPage({
  mode = 'all',
  tasks,
  onOpenNewTask,
  onToggleComplete,
  onEditTask,
  onDeleteTask,
}) {
  const copy = PAGE_COPY[mode] || PAGE_COPY.all;

  const [filters, setFilters] = useState({
    category: 'All',
    priority: 'All',
    search: '',
    sortBy: 'deadline-asc',
  });

  const filteredTasks = useMemo(
    () =>
      sortAndFilterTasks(tasks, {
        ...filters,
        status: copy.statusFilter,
      }),
    [tasks, filters, copy.statusFilter]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#493B35]">
            {copy.title}
          </h1>
          <p className="text-sm text-[#78665E] mt-0.5">{copy.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onOpenNewTask}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E99B83] hover:bg-[#DF886D] text-[#493B35] font-semibold text-sm transition-colors cursor-pointer min-h-[44px] shadow-xs"
        >
          <Plus aria-hidden="true" className="w-4 h-4" />
          <span>New Task</span>
        </button>
      </div>

      <TaskFilters filters={filters} onChange={setFilters} />

      <div className="flex items-center justify-between text-xs text-[#78665E] px-1">
        <span>
          Showing <strong className="text-[#493B35]">{filteredTasks.length}</strong>{' '}
          {filteredTasks.length === 1 ? 'task' : 'tasks'}
        </span>
      </div>

      <TaskList
        tasks={filteredTasks}
        onToggleComplete={onToggleComplete}
        onEdit={onEditTask}
        onDelete={onDeleteTask}
        onOpenNewTask={mode !== 'completed' ? onOpenNewTask : undefined}
        emptyTitle={copy.emptyTitle}
        emptyDescription={copy.emptyDescription}
      />
    </div>
  );
}
