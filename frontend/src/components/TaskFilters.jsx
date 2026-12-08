import { Search, SlidersHorizontal } from 'lucide-react';
import { CATEGORIES, PRIORITIES } from '../utils/taskHelpers';

export default function TaskFilters({ filters, onChange }) {
  const update = (key, value) => {
    onChange((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <search className="tf-card p-3.5 sm:p-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Search */}
        <div>
          <label htmlFor="task-search" className="visually-hidden">
            Search tasks
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#8C7A72] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              id="task-search"
              type="search"
              value={filters.search}
              onChange={(e) => update('search', e.target.value)}
              placeholder="Search tasks..."
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="tf-input !pl-9"
            />
          </div>
        </div>

        {/* Category Filter */}
        <div>
          <label htmlFor="filter-category" className="visually-hidden">
            Filter by category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => update('category', e.target.value)}
            className="tf-select"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Priority Filter */}
        <div>
          <label htmlFor="filter-priority" className="visually-hidden">
            Filter by priority
          </label>
          <select
            id="filter-priority"
            value={filters.priority}
            onChange={(e) => update('priority', e.target.value)}
            className="tf-select"
          >
            <option value="All">All Priorities</option>
            {PRIORITIES.map((pri) => (
              <option key={pri} value={pri}>
                {pri} Priority
              </option>
            ))}
          </select>
        </div>

        {/* Sort */}
        <div className="flex items-center gap-2">
          <SlidersHorizontal
            aria-hidden="true"
            className="w-4 h-4 text-[#8C7A72] shrink-0 hidden sm:block"
          />
          <label htmlFor="sort-tasks" className="visually-hidden">
            Sort tasks
          </label>
          <select
            id="sort-tasks"
            value={filters.sortBy}
            onChange={(e) => update('sortBy', e.target.value)}
            className="tf-select"
          >
            <option value="deadline-asc">Deadline (Earliest)</option>
            <option value="deadline-desc">Deadline (Latest)</option>
            <option value="priority-desc">Priority (High to Low)</option>
            <option value="newest">Newest First</option>
          </select>
        </div>
      </div>
    </search>
  );
}
