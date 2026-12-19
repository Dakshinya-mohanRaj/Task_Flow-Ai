import { getApiBaseUrl } from '../utils/platform';

const API_BASE = getApiBaseUrl();

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  let response;

  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch (err) {
    // Browser throws TypeError on network failures and CORS blocks; preserve context.
    const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
    throw new Error(
      `Unable to reach the TaskFlow AI backend at ${API_BASE}. Check that the backend is running and that CORS allows this site origin.${detail}`
    );
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    throw new Error(data?.error || `Request failed with status ${response.status}.`);
  }

  return data;
}

export function fetchHealth() {
  return request('/health');
}

export function fetchTasks() {
  return request('/tasks');
}

export function createTaskApi(payload) {
  return request('/tasks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateTaskApi(id, payload) {
  return request(`/tasks/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteTaskApi(id) {
  return request(`/tasks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function toggleCompleteApi(id, status) {
  return request(`/tasks/${encodeURIComponent(id)}/complete`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function aiCreateTaskApi(text) {
  return request('/tasks/ai-create', {
    method: 'POST',
    body: JSON.stringify({ text, save: false }),
  });
}

export function fetchAiSuggestionsApi() {
  return request('/ai/suggestions', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function fetchReminderHistoryApi() {
  return request('/reminders/history');
}

export function sendTestReminderApi(recipientEmail) {
  return request('/reminders/test', {
    method: 'POST',
    body: JSON.stringify({ recipientEmail }),
  });
}

export function fetchSettingsApi() {
  return request('/settings');
}

export function saveSettingsApi(settings) {
  return request('/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}
