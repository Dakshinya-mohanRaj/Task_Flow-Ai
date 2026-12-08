import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  aiCreateTaskApi,
  createTaskApi,
  deleteTaskApi,
  fetchAiSuggestionsApi,
  fetchHealth,
  fetchReminderHistoryApi,
  fetchSettingsApi,
  fetchTasks,
  saveSettingsApi,
  sendTestReminderApi,
  toggleCompleteApi,
  updateTaskApi,
} from '../services/api';
import { computeTaskStats } from '../utils/taskHelpers';

const DEFAULT_SETTINGS = {
  userName: 'Workspace User',
  recipientEmail: '',
  enableReminders: true,
  remindBeforeHours: 24,
  remindOnOverdue: true,
  checkIntervalMinutes: 60,
  timezone: 'Asia/Kolkata',
};

export function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [schedulerStatus, setSchedulerStatus] = useState(null);
  const [serviceStatus, setServiceStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWorkspaceData = useCallback(async () => {
    const [healthRes, settingsRes] = await Promise.all([
      fetchHealth().catch(() => null),
      fetchSettingsApi().catch(() => ({ settings: DEFAULT_SETTINGS })),
    ]);

    const [tasksRes, historyRes] = await Promise.all([
      fetchTasks(),
      fetchReminderHistoryApi().catch(() => ({ history: [] })),
    ]);

    return {
      services: healthRes?.services || null,
      scheduler: settingsRes?.scheduler || healthRes?.services?.scheduler || null,
      settings: settingsRes?.settings
        ? { ...DEFAULT_SETTINGS, ...settingsRes.settings }
        : DEFAULT_SETTINGS,
      tasks: Array.isArray(tasksRes?.tasks) ? tasksRes.tasks : [],
      reminders: Array.isArray(historyRes?.history) ? historyRes.history : [],
    };
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await loadWorkspaceData();
      if (data.services) setServiceStatus(data.services);
      if (data.scheduler) setSchedulerStatus(data.scheduler);
      setSettings(data.settings);
      setTasks(data.tasks);
      setReminders(data.reminders);
    } catch (err) {
      setError(err?.message || 'Failed to load tasks from the server.');
    } finally {
      setLoading(false);
    }
  }, [loadWorkspaceData]);

  useEffect(() => {
    let active = true;
    loadWorkspaceData()
      .then((data) => {
        if (!active) return;
        if (data.services) setServiceStatus(data.services);
        if (data.scheduler) setSchedulerStatus(data.scheduler);
        setSettings(data.settings);
        setTasks(data.tasks);
        setReminders(data.reminders);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Failed to load tasks from the server.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadWorkspaceData]);

  const createTask = useCallback(async (taskInput) => {
    const res = await createTaskApi(taskInput);
    const created = res.task;
    setTasks((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateTask = useCallback(async (id, updates) => {
    const res = await updateTaskApi(id, updates);
    const updated = res.task;
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    return updated;
  }, []);

  const deleteTask = useCallback(async (id) => {
    await deleteTaskApi(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleComplete = useCallback(async (task) => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    const res = await toggleCompleteApi(task.id, nextStatus);
    const updated = res.task;
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    return updated;
  }, []);

  const parseAiTask = useCallback(async (text) => {
    return aiCreateTaskApi(text);
  }, []);

  const fetchAiSuggestions = useCallback(async () => {
    return fetchAiSuggestionsApi();
  }, []);

  const saveSettings = useCallback(async (newSettings) => {
    const res = await saveSettingsApi(newSettings);
    const saved = { ...DEFAULT_SETTINGS, ...(res.settings || newSettings) };
    setSettings(saved);
    if (res.scheduler) {
      setSchedulerStatus(res.scheduler);
    }
    return saved;
  }, []);

  const refreshReminderHistory = useCallback(async () => {
    const historyRes = await fetchReminderHistoryApi();
    setReminders(Array.isArray(historyRes?.history) ? historyRes.history : []);
    return historyRes?.history || [];
  }, []);

  const sendTestReminder = useCallback(
    async (recipientEmail) => {
      try {
        return await sendTestReminderApi(recipientEmail || settings.recipientEmail);
      } finally {
        const historyRes = await fetchReminderHistoryApi().catch(() => null);
        if (historyRes?.history) {
          setReminders(historyRes.history);
        }
      }
    },
    [settings.recipientEmail]
  );

  const stats = useMemo(() => computeTaskStats(tasks), [tasks]);

  return {
    tasks,
    stats,
    reminders,
    settings,
    schedulerStatus,
    serviceStatus,
    loading,
    error,
    setError,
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
  };
}
