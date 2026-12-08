import { ArrowRight, CalendarClock, Plus } from 'lucide-react';
import AiSuggestionsPanel from '../components/AiSuggestionsPanel';
import AiTaskInput from '../components/AiTaskInput';
import StatsGrid from '../components/StatsGrid';
import TaskCard from '../components/TaskCard';
import WeeklyProgressChart from '../components/WeeklyProgressChart';

export default function DashboardPage({
  tasks,
  stats,
  onNavigate,
  onOpenNewTask,
  onToggleComplete,
  onEditTask,
  onDeleteTask,
  onParseAiTask,
  onConfirmAiTask,
  onFetchSuggestions,
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#493B35]">
            Dashboard
          </h1>
          <p className="text-sm text-[#78665E] mt-0.5">
            Track your tasks, deadlines, and AI-powered daily focus
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewTask}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E99B83] hover:bg-[#DF886D] text-[#493B35] font-semibold text-sm transition-colors cursor-pointer min-h-[44px] shadow-xs"
        >
          <Plus aria-hidden="true" className="w-4 h-4" />
          <span>Add Task</span>
        </button>
      </div>

      <StatsGrid stats={stats} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 space-y-6">
          <AiTaskInput
            onParseTask={onParseAiTask}
            onConfirmSave={onConfirmAiTask}
          />

          <section
            className="tf-card p-5"
            aria-labelledby="upcoming-deadlines-heading"
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#FFF0E9] flex items-center justify-center">
                  <CalendarClock
                    aria-hidden="true"
                    className="w-4 h-4 text-[#B55C43]"
                  />
                </div>
                <div>
                  <h2
                    id="upcoming-deadlines-heading"
                    className="text-base font-semibold text-[#493B35]"
                  >
                    Upcoming Deadlines
                  </h2>
                  <p className="text-xs text-[#78665E]">
                    Pending tasks ordered by nearest due date
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('pending')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#B55C43] hover:text-[#493B35] cursor-pointer"
              >
                <span>View all</span>
                <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
              </button>
            </div>

            {stats.upcomingDeadlines.length === 0 ? (
              <p className="text-sm text-[#78665E] py-4 text-center">
                No upcoming deadlines right now. You are all caught up.
              </p>
            ) : (
              <ul className="space-y-2.5" role="list">
                {stats.upcomingDeadlines.map((task) => (
                  <li key={task.id}>
                    <TaskCard
                      task={task}
                      compact
                      onToggleComplete={onToggleComplete}
                      onEdit={onEditTask}
                      onDelete={onDeleteTask}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="xl:col-span-5 space-y-6">
          <AiSuggestionsPanel
            tasks={tasks}
            onFetchSuggestions={onFetchSuggestions}
            onSelectTask={(id) => {
              const target = tasks.find((t) => t.id === id);
              if (target) onEditTask(target);
            }}
          />

          <WeeklyProgressChart stats={stats} />
        </div>
      </div>
    </div>
  );
}
