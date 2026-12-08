import {
  Bell,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  ListTodo,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'all', label: 'All Tasks', icon: ListTodo },
  { id: 'pending', label: 'Pending Tasks', icon: Clock },
  { id: 'completed', label: 'Completed Tasks', icon: CheckCircle2 },
  { id: 'ai-assistant', label: 'AI Assistant', icon: Sparkles },
  { id: 'reminders', label: 'Reminder History', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_BOTTOM_ITEMS = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'all', label: 'Tasks', icon: ListTodo },
  { id: 'ai-assistant', label: 'AI', icon: Sparkles },
  { id: 'reminders', label: 'Alerts', icon: Bell },
];

function NavList({
  currentPage,
  onNavigate,
  counts,
  collapsed = false,
  onItemSelect,
}) {
  return (
    <ul className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = currentPage === item.id;
        const count =
          item.id === 'all'
            ? counts.total
            : item.id === 'pending'
              ? counts.pending
              : item.id === 'completed'
                ? counts.completed
                : null;

        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => {
                onNavigate(item.id);
                if (onItemSelect) onItemSelect();
              }}
              aria-current={active ? 'page' : undefined}
              aria-label={collapsed ? item.label : undefined}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center ${
                collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
              } gap-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer min-h-[44px] ${
                active
                  ? 'bg-[#FFF0E9] text-[#493B35] border border-[#E99B83]/50 shadow-xs'
                  : 'text-[#6A5A53] hover:bg-[#FFF8F3] hover:text-[#493B35] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  aria-hidden="true"
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#B55C43]' : 'text-[#8C7A72]'
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && count !== null && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                    active
                      ? 'bg-[#E99B83] text-[#493B35]'
                      : 'bg-[#F7EFEA] text-[#6A5A53]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default function Sidebar({
  currentPage,
  onNavigate,
  counts,
  onOpenNewTask,
}) {
  const drawerRef = useRef(null);
  const scrollerRef = useRef(null);
  const sheetRef = useRef(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  useEffect(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!drawer || !scroller || !sheet) return;

    const visibleThreshold = 1 / Math.max(window.innerWidth, 320);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && drawer.open) {
          drawer.close();
          setDrawerOpen(false);
        } else if (entry.intersectionRatio === 1) {
          setDrawerOpen(true);
        }
      },
      { root: drawer, threshold: [visibleThreshold, 1] }
    );

    observer.observe(sheet);

    const handleScroll = () => {
      if (!CSS.supports('animation-timeline: scroll()') && sheet.offsetWidth > 0) {
        const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / sheet.offsetWidth));
        drawer.style.setProperty('--drawer-backdrop', String(ratio));
      }
    };

    scroller.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      observer.disconnect();
      scroller.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const openDrawer = async () => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !scroller) return;

    if (!drawer.open) {
      drawer.showModal();
    }

    if (!CSS.supports('scroll-initial-target', 'nearest')) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' });
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r))
      );
    }

    scroller.scrollTo({ left: 0, behavior: 'auto' });
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !scroller) return;
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
  };

  const handleDrawerCancel = (event) => {
    if (event.cancelable) {
      event.preventDefault();
      closeDrawer();
    }
  };

  const handleDrawerClick = (event) => {
    if (sheetRef.current && !sheetRef.current.contains(event.target)) {
      closeDrawer();
    }
  };

  const isDrawerOnlyRoute =
    currentPage === 'pending' ||
    currentPage === 'completed' ||
    currentPage === 'settings';

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 bg-white border-r border-[#F0E5DC] min-h-screen sticky top-0 h-screen transition-[width] duration-200 ${
          desktopCollapsed ? 'lg:w-[76px]' : 'lg:w-64'
        }`}
      >
        <div
          className={`p-4 border-b border-[#F0E5DC] flex items-center ${
            desktopCollapsed ? 'justify-center' : 'justify-between'
          } gap-2`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FFF0E9] border border-[#E99B83]/60 flex items-center justify-center shrink-0">
              <Sparkles aria-hidden="true" className="w-5 h-5 text-[#B55C43]" />
            </div>
            {!desktopCollapsed && (
              <div className="min-w-0">
                <p className="font-bold text-base tracking-tight text-[#493B35] truncate">
                  TaskFlow AI
                </p>
                <p className="text-xs text-[#78665E] truncate">Smart Task Planner</p>
              </div>
            )}
          </div>

          {!desktopCollapsed && (
            <button
              type="button"
              onClick={() => setDesktopCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="p-1.5 rounded-lg text-[#78665E] hover:text-[#493B35] hover:bg-[#FFF0E9] cursor-pointer"
            >
              <PanelLeftClose aria-hidden="true" className="w-4 h-4" />
            </button>
          )}
        </div>

        {desktopCollapsed && (
          <div className="pt-3 px-3 flex justify-center">
            <button
              type="button"
              onClick={() => setDesktopCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="p-2 rounded-xl text-[#78665E] hover:text-[#493B35] hover:bg-[#FFF0E9] cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <PanelLeftOpen aria-hidden="true" className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="p-3 sm:p-4">
          <button
            type="button"
            onClick={onOpenNewTask}
            aria-label={desktopCollapsed ? 'Create new task' : undefined}
            title={desktopCollapsed ? 'New Task' : undefined}
            className={`w-full flex items-center justify-center gap-2 ${
              desktopCollapsed ? 'px-2' : 'px-4'
            } py-2.5 rounded-xl bg-[#E99B83] hover:bg-[#DF886D] text-[#493B35] font-semibold text-sm transition-colors cursor-pointer min-h-[44px] shadow-xs`}
          >
            <Plus aria-hidden="true" className="w-4 h-4 shrink-0" />
            {!desktopCollapsed && <span>New Task</span>}
          </button>
        </div>

        <nav aria-label="Primary" className="flex-1 px-3 pb-4 overflow-y-auto">
          <NavList
            currentPage={currentPage}
            onNavigate={onNavigate}
            counts={counts}
            collapsed={desktopCollapsed}
          />
        </nav>

        {!desktopCollapsed && (
          <div className="p-4 border-t border-[#F0E5DC]">
            <div className="rounded-xl bg-[#FFFAF5] border border-[#F0E5DC] p-3">
              <p className="text-xs font-semibold text-[#493B35]">
                Daily Completion
              </p>
              <p className="text-xs text-[#78665E] mt-0.5">
                {counts.completed} of {counts.total} tasks done ({counts.completionRate}%)
              </p>
              <div className="mt-2 h-1.5 w-full bg-[#F0E5DC] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#E99B83] rounded-full transition-all duration-300"
                  style={{ width: `${counts.completionRate}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile & Tablet Compact Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#F0E5DC] pt-safe">
        <div className="px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={openDrawer}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              className="p-2 rounded-xl border border-[#F0E5DC] bg-[#FFFAF5] text-[#493B35] hover:bg-[#FFF0E9] min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer shrink-0"
            >
              <Menu aria-hidden="true" className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#FFF0E9] border border-[#E99B83]/60 flex items-center justify-center shrink-0">
                <Sparkles aria-hidden="true" className="w-4 h-4 text-[#B55C43]" />
              </div>
              <span className="font-bold text-sm sm:text-base text-[#493B35] truncate">
                TaskFlow AI
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenNewTask}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E99B83] hover:bg-[#DF886D] text-[#493B35] font-semibold text-xs sm:text-sm min-h-[44px] cursor-pointer shrink-0"
          >
            <Plus aria-hidden="true" className="w-4 h-4" />
            <span>Add Task</span>
          </button>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-sm border-t border-[#F0E5DC] pb-safe"
      >
        <ul className="grid grid-cols-5 items-stretch max-w-xl mx-auto">
          {MOBILE_BOTTOM_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full h-full min-h-[54px] py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
                    active
                      ? 'text-[#B55C43] bg-[#FFF0E9]/50'
                      : 'text-[#78665E] hover:text-[#493B35]'
                  }`}
                >
                  <Icon aria-hidden="true" className="w-5 h-5" />
                  <span className="truncate max-w-full">{item.label}</span>
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={openDrawer}
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              className={`w-full h-full min-h-[54px] py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
                isDrawerOnlyRoute
                  ? 'text-[#B55C43] bg-[#FFF0E9]/50'
                  : 'text-[#78665E] hover:text-[#493B35]'
              }`}
            >
              <Menu aria-hidden="true" className="w-5 h-5" />
              <span>More</span>
            </button>
          </li>
        </ul>
      </nav>

      {/* Mobile Swipeable Navigation Drawer (<dialog>) */}
      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-label="Navigation menu"
        className="mobile-drawer"
        onCancel={handleDrawerCancel}
        onClick={handleDrawerClick}
      >
        <div ref={scrollerRef} className="mobile-drawer-scroller">
          <nav
            ref={sheetRef}
            aria-label="Mobile navigation"
            className="mobile-drawer-sheet p-4"
          >
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#F0E5DC]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#FFF0E9] border border-[#E99B83]/60 flex items-center justify-center">
                  <Sparkles aria-hidden="true" className="w-4 h-4 text-[#B55C43]" />
                </div>
                <div>
                  <p className="font-bold text-sm text-[#493B35]">TaskFlow AI</p>
                  <p className="text-[11px] text-[#78665E]">Smart Planner</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close navigation menu"
                autoFocus
                className="p-2 rounded-xl border border-[#F0E5DC] text-[#493B35] hover:bg-[#FFF0E9] min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <NavList
                currentPage={currentPage}
                onNavigate={onNavigate}
                counts={counts}
                onItemSelect={closeDrawer}
              />
            </div>

            <div className="pt-4 mt-4 border-t border-[#F0E5DC]">
              <div className="rounded-xl bg-[#FFFAF5] border border-[#F0E5DC] p-3">
                <p className="text-xs font-semibold text-[#493B35]">
                  Progress ({counts.completionRate}%)
                </p>
                <p className="text-xs text-[#78665E] mt-0.5">
                  {counts.completed} of {counts.total} tasks completed
                </p>
              </div>
            </div>
          </nav>
        </div>
      </dialog>
    </>
  );
}
