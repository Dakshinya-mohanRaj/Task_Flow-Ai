import { BarChart3 } from 'lucide-react';

export default function WeeklyProgressChart({ stats }) {
  const maxVal = Math.max(
    1,
    ...stats.weeklyData.map((d) => Math.max(d.completed, d.due))
  );

  return (
    <section className="tf-card p-5" aria-labelledby="weekly-progress-heading">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#FFF0E9] flex items-center justify-center">
            <BarChart3 aria-hidden="true" className="w-4 h-4 text-[#B55C43]" />
          </div>
          <div>
            <h2
              id="weekly-progress-heading"
              className="text-base font-semibold text-[#493B35]"
            >
              Weekly Productivity
            </h2>
            <p className="text-xs text-[#78665E]">
              Tasks due vs. completed over the past 7 days
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#78665E]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#E99B83]" />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#F0E5DC]" />
            Scheduled Due
          </span>
        </div>
      </div>

      {/* Visual bar chart */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-3 items-end h-36 pt-4">
        {stats.weeklyData.map((item) => {
          const completedHeight = Math.round((item.completed / maxVal) * 100);
          const dueHeight = Math.round((item.due / maxVal) * 100);

          return (
            <div
              key={item.date}
              className="flex flex-col items-center gap-2 h-full justify-end min-w-0"
            >
              <div className="w-full flex items-end justify-center gap-1 h-24">
                <div
                  title={`${item.completed} completed on ${item.date}`}
                  className="w-2.5 sm:w-4 bg-[#E99B83] rounded-t-md transition-all duration-300"
                  style={{ height: `${Math.max(item.completed > 0 ? 16 : 4, completedHeight)}%` }}
                />
                <div
                  title={`${item.due} due on ${item.date}`}
                  className="w-2.5 sm:w-4 bg-[#F0E5DC] rounded-t-md transition-all duration-300"
                  style={{ height: `${Math.max(item.due > 0 ? 16 : 4, dueHeight)}%` }}
                />
              </div>
              <span className="text-[10px] sm:text-[11px] font-medium text-[#78665E] truncate max-w-full">
                {item.day}
              </span>
            </div>
          );
        })}
      </div>

      {/* Completion Bar */}
      <div className="mt-4 pt-4 border-t border-[#F0E5DC] flex items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-medium text-[#493B35]">Overall Progress</span>
            <span className="font-semibold text-[#B55C43]">
              {stats.completionRate}% ({stats.completed}/{stats.total})
            </span>
          </div>
          <div className="h-2 w-full bg-[#FFF0E9] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#E99B83] rounded-full transition-all duration-300"
              style={{ width: `${stats.completionRate}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
