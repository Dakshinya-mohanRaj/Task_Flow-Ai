export const CATEGORIES = ['Education', 'Personal', 'Work', 'Health', 'Others'];
export const PRIORITIES = ['High', 'Medium', 'Low'];
export const STATUSES = ['Pending', 'Completed'];

export const CATEGORY_STYLES = {
  Education: 'bg-[#EEF4FF] text-[#355796] border-[#D7E4FC]',
  Personal: 'bg-[#FFF0E9] text-[#9E4E37] border-[#F7D7CA]',
  Work: 'bg-[#F4F0FF] text-[#5B4591] border-[#E1D8FC]',
  Health: 'bg-[#ECF9F1] text-[#286B47] border-[#CCEAD9]',
  Others: 'bg-[#F7F3EF] text-[#66564E] border-[#E6DCD4]',
};

export const PRIORITY_STYLES = {
  High: 'bg-[#FDECEC] text-[#A83838] border-[#F8CECE]',
  Medium: 'bg-[#FFF4E5] text-[#9A5B13] border-[#F9DFB8]',
  Low: 'bg-[#F2F7F4] text-[#3B6E52] border-[#D5E6DC]',
};

/**
 * Returns today's local date in YYYY-MM-DD format.
 */
export function getLocalTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns a date offset by `days` from local today in YYYY-MM-DD format.
 */
export function addDaysToTodayISO(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Checks if a pending task's deadline (YYYY-MM-DD) is strictly before today.
 */
export function isTaskOverdue(task) {
  if (!task || task.status === 'Completed' || !task.deadline) return false;
  if (task.deadline.includes('T')) {
    const parsed = new Date(task.deadline);
    return !Number.isNaN(parsed.getTime()) && parsed.getTime() < Date.now();
  }
  return task.deadline < getLocalTodayISO();
}

/**
 * Computes human-readable deadline label and tone.
 */
export function getDeadlineMeta(task) {
  if (!task.deadline) {
    return { label: 'No deadline', tone: 'neutral' };
  }

  const today = getLocalTodayISO();
  const tomorrow = addDaysToTodayISO(1);
  const datePart = task.deadline.slice(0, 10);

  if (task.status === 'Completed') {
    return { label: formatDateDisplay(task.deadline), tone: 'completed' };
  }

  if (isTaskOverdue(task)) {
    return { label: `Overdue · ${formatDateDisplay(task.deadline)}`, tone: 'overdue' };
  }
  if (datePart === today) {
    return {
      label: task.deadline.includes('T')
        ? `Today · ${task.deadline.slice(11, 16)}`
        : 'Due Today',
      tone: 'today',
    };
  }
  if (datePart === tomorrow) {
    return {
      label: task.deadline.includes('T')
        ? `Tomorrow · ${task.deadline.slice(11, 16)}`
        : 'Due Tomorrow',
      tone: 'soon',
    };
  }

  return { label: formatDateDisplay(task.deadline), tone: 'upcoming' };
}

export function formatDateDisplay(isoDate) {
  if (!isoDate) return '—';
  const [datePart, timePart] = String(isoDate).split('T');
  const parts = datePart.split('-');
  if (parts.length !== 3) return isoDate;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return isoDate;
  const formatted = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
  return timePart ? `${formatted} ${timePart.slice(0, 5)}` : formatted;
}

export function formatTimestampDisplay(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/**
 * Computes dashboard & progress metrics from a task array.
 */
export function computeTaskStats(tasks) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'Completed').length;
  const pending = tasks.filter((t) => t.status === 'Pending').length;
  const overdue = tasks.filter((t) => isTaskOverdue(t)).length;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  const upcomingDeadlines = tasks
    .filter((t) => t.status === 'Pending' && t.deadline)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 5);

  // Build 7-day productivity summary (past 6 days + today)
  const weeklyData = [];
  for (let i = 6; i >= 0; i--) {
    const dayISO = addDaysToTodayISO(-i);
    const dateObj = new Date();
    dateObj.setDate(dateObj.getDate() - i);
    const label = new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(dateObj);

    const completedOnDay = tasks.filter(
      (t) => t.status === 'Completed' && t.updatedAt && t.updatedAt.slice(0, 10) === dayISO
    ).length;

    const dueOnDay = tasks.filter((t) => t.deadline === dayISO).length;

    weeklyData.push({
      day: label,
      date: dayISO,
      completed: completedOnDay,
      due: dueOnDay,
    });
  }

  return {
    total,
    pending,
    completed,
    overdue,
    completionRate,
    upcomingDeadlines,
    weeklyData,
  };
}

const PRIORITY_WEIGHT = { High: 3, Medium: 2, Low: 1 };

export function sortAndFilterTasks(tasks, filters) {
  const {
    status = 'All',
    category = 'All',
    priority = 'All',
    search = '',
    sortBy = 'deadline-asc',
  } = filters;

  const query = search.trim().toLowerCase();

  const filtered = tasks.filter((task) => {
    if (status !== 'All' && task.status !== status) return false;
    if (category !== 'All' && task.category !== category) return false;
    if (priority !== 'All' && task.priority !== priority) return false;
    if (query) {
      const hay = `${task.title} ${task.description || ''} ${task.category}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === 'deadline-asc') {
      if (!a.deadline && !b.deadline) return 0;
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return a.deadline.localeCompare(b.deadline);
    }
    if (sortBy === 'deadline-desc') {
      if (!a.deadline && !b.deadline) return 0;
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return b.deadline.localeCompare(a.deadline);
    }
    if (sortBy === 'priority-desc') {
      return (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0);
    }
    if (sortBy === 'newest') {
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    }
    return 0;
  });
}
