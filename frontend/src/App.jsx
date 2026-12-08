import { AlertCircle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from './components/ConfirmDialog';
import Sidebar from './components/Sidebar';
import TaskModal from './components/TaskModal';
import ToastBanner from './components/ToastBanner';
import { useTasks } from './hooks/useTasks';
import AiAssistantPage from './pages/AiAssistantPage';
import DashboardPage from './pages/DashboardPage';
import ReminderHistoryPage from './pages/ReminderHistoryPage';
import SettingsPage from './pages/SettingsPage';
import TasksPage from './pages/TasksPage';

const PAGE_TITLES = {
  dashboard: 'Dashboard | TaskFlow AI',
  all: 'All Tasks | TaskFlow AI',
  pending: 'Pending Tasks | TaskFlow AI',
  completed: 'Completed Tasks | TaskFlow AI',
  'ai-assistant': 'AI Assistant | TaskFlow AI',
  reminders: 'Reminder History | TaskFlow AI',
  settings: 'Settings | TaskFlow AI',
};

export default function App() {
  const {
    tasks,
    stats,
    reminders,
    settings,
    schedulerStatus,
    serviceStatus,
    loading,
    error,
    refreshAll,
    refreshReminderHistory,
    createTask,
    updateTask,
    deleteTask,
    toggleComplete,
    parseAiTask,
    fetchAiSuggestions,
    saveSettings,
    sendTestReminder,
  } = useTasks();

  const [currentPage, setCurrentPage] = useState('dashboard');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    document.title = PAGE_TITLES[currentPage] || 'TaskFlow AI';
  }, [currentPage]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(id);
  }, [toast]);

  const handleOpenNewTask = () => {
    setEditingTask(null);
    setModalOpen(true);
  };

  const handleEditTask = (task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const handleSaveTaskModal = async (formData) => {
    if (editingTask) {
      await updateTask(editingTask.id, formData);
      showToast('Task updated.');
    } else {
      await createTask(formData);
      showToast('Task created.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    const title = deletingTask.title;
    try {
      await deleteTask(deletingTask.id);
      setDeletingTask(null);
      showToast(`Deleted "${title}".`);
    } catch (err) {
      showToast(err?.message || 'Failed to delete task.', 'error');
    }
  };

  const handleToggleComplete = async (task) => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      await toggleComplete(task);
      showToast(
        nextStatus === 'Completed'
          ? `Completed "${task.title}".`
          : `Moved "${task.title}" back to pending.`
      );
    } catch (err) {
      showToast(err?.message || 'Failed to update task status.', 'error');
    }
  };

  const handleConfirmAiTask = async (draftsOrSingle) => {
    const items = Array.isArray(draftsOrSingle) ? draftsOrSingle : [draftsOrSingle];
    for (const item of items) {
      await createTask(item);
    }
    showToast(
      items.length === 1
        ? `Added "${items[0].title}" from AI extraction.`
        : `Added ${items.length} tasks from AI extraction.`
    );
  };

  const handleSaveSettings = async (newSettings) => {
    try {
      await saveSettings(newSettings);
      showToast('Preferences saved.');
    } catch (err) {
      showToast(err?.message || 'Failed to save preferences.', 'error');
      throw err;
    }
  };

  const handleSendTestReminder = async (emailOverride) => {
    try {
      const res = await sendTestReminder(emailOverride);
      showToast(res?.message || 'Test reminder email accepted by SMTP server.');
      return res;
    } catch (err) {
      showToast(err?.message || 'Failed to send test email.', 'error');
      throw err;
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFAF5] text-[#493B35] flex flex-col lg:flex-row">
      <a
        href="#main-content"
        className="visually-hidden fixed top-3 left-3 z-50 px-4 py-2 rounded-xl bg-white border border-[#E99B83] text-sm font-semibold text-[#493B35] shadow-md"
      >
        Skip to main content
      </a>

      <Sidebar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        counts={stats}
        onOpenNewTask={handleOpenNewTask}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 min-w-0 px-3.5 py-4 pb-24 sm:px-6 lg:px-8 lg:py-7 lg:pb-8 max-w-7xl w-full mx-auto"
      >
        {error && (
          <div
            role="alert"
            className="mb-5 p-4 rounded-2xl bg-[#FDECEC] border border-[#F8CECE] text-[#A83838] flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm">
              <AlertCircle aria-hidden="true" className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Backend Connection Notice</p>
                <p className="text-xs sm:text-sm mt-0.5">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={refreshAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#F8CECE] text-xs font-semibold text-[#A83838] hover:bg-[#FFF8F8] cursor-pointer min-h-[38px]"
            >
              <RefreshCw aria-hidden="true" className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {loading && tasks.length === 0 && !error ? (
          <div className="tf-card p-10 text-center text-sm text-[#78665E]">
            Loading your TaskFlow AI workspace...
          </div>
        ) : (
          <>
            {currentPage === 'dashboard' && (
              <DashboardPage
                tasks={tasks}
                stats={stats}
                onNavigate={setCurrentPage}
                onOpenNewTask={handleOpenNewTask}
                onToggleComplete={handleToggleComplete}
                onEditTask={handleEditTask}
                onDeleteTask={setDeletingTask}
                onParseAiTask={parseAiTask}
                onConfirmAiTask={handleConfirmAiTask}
                onFetchSuggestions={fetchAiSuggestions}
              />
            )}

            {(currentPage === 'all' ||
              currentPage === 'pending' ||
              currentPage === 'completed') && (
              <TasksPage
                mode={currentPage}
                tasks={tasks}
                onOpenNewTask={handleOpenNewTask}
                onToggleComplete={handleToggleComplete}
                onEditTask={handleEditTask}
                onDeleteTask={setDeletingTask}
              />
            )}

            {currentPage === 'ai-assistant' && (
              <AiAssistantPage
                tasks={tasks}
                onParseAiTask={parseAiTask}
                onConfirmAiTask={handleConfirmAiTask}
                onFetchSuggestions={fetchAiSuggestions}
                onEditTask={handleEditTask}
              />
            )}

            {currentPage === 'reminders' && (
              <ReminderHistoryPage
                reminders={reminders}
                settings={settings}
                onSendTestReminder={handleSendTestReminder}
                onRefreshHistory={refreshReminderHistory}
                onNavigateSettings={() => setCurrentPage('settings')}
              />
            )}

            {currentPage === 'settings' && (
              <SettingsPage
                key={`${settings.recipientEmail}-${settings.remindBeforeHours}-${settings.checkIntervalMinutes}-${settings.timezone}-${settings.enableReminders}-${settings.remindOnOverdue}`}
                settings={settings}
                schedulerStatus={schedulerStatus}
                serviceStatus={serviceStatus}
                onSaveSettings={handleSaveSettings}
                onSendTestReminder={handleSendTestReminder}
              />
            )}
          </>
        )}
      </main>

      {modalOpen && (
        <TaskModal
          key={editingTask ? editingTask.id : 'new-task'}
          isOpen={modalOpen}
          initialTask={editingTask}
          onClose={() => {
            setModalOpen(false);
            setEditingTask(null);
          }}
          onSave={handleSaveTaskModal}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deletingTask)}
        title="Delete Task"
        message={
          deletingTask
            ? `Are you sure you want to delete "${deletingTask.title}"? This action cannot be undone.`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingTask(null)}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
