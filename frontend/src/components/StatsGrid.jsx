import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ListTodo,
  TrendingUp,
} from 'lucide-react';

export default function StatsGrid({ stats }) {
  const cards = [
    {
      label: 'Total Tasks',
      value: stats.total,
      icon: ListTodo,
      badgeBg: 'bg-[#FFF0E9]',
      iconColor: 'text-[#B55C43]',
    },
    {
      label: 'Pending',
      value: stats.pending,
      icon: Clock,
      badgeBg: 'bg-[#FFF4E5]',
      iconColor: 'text-[#9A5B13]',
    },
    {
      label: 'Completed',
      value: stats.completed,
      icon: CheckCircle2,
      badgeBg: 'bg-[#ECF9F1]',
      iconColor: 'text-[#286B47]',
    },
    {
      label: 'Overdue',
      value: stats.overdue,
      icon: AlertTriangle,
      badgeBg: 'bg-[#FDECEC]',
      iconColor: 'text-[#A83838]',
    },
    {
      label: 'Completion',
      value: `${stats.completionRate}%`,
      icon: TrendingUp,
      badgeBg: 'bg-[#EEF4FF]',
      iconColor: 'text-[#355796]',
      spanFullOnMobile: true,
    },
  ];

  return (
    <section aria-label="Task statistics">
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2.5 sm:gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`tf-card tf-card-interactive p-3.5 sm:p-4 flex items-center justify-between gap-2.5 min-w-0 ${
                card.spanFullOnMobile ? 'col-span-2 sm:col-span-1' : ''
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#78665E] truncate">
                  {card.label}
                </p>
                <p className="text-xl sm:text-2xl font-bold text-[#493B35] mt-0.5 sm:mt-1">
                  {card.value}
                </p>
              </div>
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl shrink-0 flex items-center justify-center ${card.badgeBg}`}
              >
                <Icon aria-hidden="true" className={`w-4 h-4 sm:w-5 sm:h-5 ${card.iconColor}`} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
