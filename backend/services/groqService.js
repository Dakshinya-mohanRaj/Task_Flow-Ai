import { env, isGroqConfigured } from '../config/env.js';
import {
  CATEGORIES,
  PRIORITIES,
  isValidISODate,
} from '../middleware/validate.js';

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

function getLocalTodayContext() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(now);
  return {
    iso: `${y}-${m}-${d}`,
    weekday,
  };
}

function stripJsonCodeFences(text) {
  const trimmed = String(text || '').trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function createApiError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function callGroqChatCompletion({ systemPrompt, userPrompt, temperature = 0.1 }) {
  if (!isGroqConfigured()) {
    throw createApiError(
      'Groq API key is not configured. Set GROQ_API_KEY in backend/.env.',
      503
    );
  }

  let response;
  try {
    response = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.groqApiKey}`,
      },
      body: JSON.stringify({
        model: env.groqModel,
        temperature,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(25000),
    });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw createApiError('Groq AI request timed out. Please try again.', 504);
    }
    throw createApiError(
      'Unable to reach Groq API. Please check your network connection and try again.',
      503
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const apiMsg = payload?.error?.message || '';
    const apiCode = payload?.error?.code || '';

    if (response.status === 401 || response.status === 403 || apiCode === 'invalid_api_key') {
      throw createApiError(
        'Invalid Groq API key or unauthorized access. Verify GROQ_API_KEY in backend/.env.',
        401
      );
    }
    if (response.status === 429 || apiCode === 'rate_limit_exceeded') {
      throw createApiError(
        'Groq API rate limit reached. Please wait a moment and try again.',
        429
      );
    }
    if (
      response.status === 404 ||
      apiCode === 'model_not_found' ||
      apiCode === 'model_decommissioned' ||
      /model/i.test(apiMsg)
    ) {
      throw createApiError(
        `Groq model "${env.groqModel}" is unavailable or invalid. Update GROQ_MODEL in backend/.env.`,
        400
      );
    }

    throw createApiError(
      apiMsg || `Groq API request failed with status ${response.status}.`,
      response.status >= 400 && response.status < 600 ? response.status : 502
    );
  }

  const content = payload?.choices?.[0]?.message?.content;
  if (!content || typeof content !== 'string') {
    throw createApiError('Groq AI returned an empty response. Please retry.', 502);
  }

  try {
    return JSON.parse(stripJsonCodeFences(content));
  } catch {
    throw createApiError('Groq AI returned malformed JSON. Please retry.', 502);
  }
}

export function validateSingleExtractedTask(raw) {
  if (!raw || typeof raw !== 'object') {
    throw createApiError('AI returned an invalid task item.', 502);
  }

  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!title) {
    throw createApiError('AI extraction failed to produce a valid task title.', 502);
  }

  const category = CATEGORIES.includes(raw.category) ? raw.category : 'Others';
  const priority = PRIORITIES.includes(raw.priority) ? raw.priority : 'Medium';

  let deadline = typeof raw.deadline === 'string' ? raw.deadline.trim() : '';
  let needsClarification = Boolean(raw.needsClarification);
  let clarificationQuestion =
    typeof raw.clarificationQuestion === 'string'
      ? raw.clarificationQuestion.trim()
      : '';

  if (deadline && !isValidISODate(deadline)) {
    deadline = '';
    needsClarification = true;
    if (!clarificationQuestion) {
      clarificationQuestion =
        'Could you clarify the exact deadline date (YYYY-MM-DD)?';
    }
  }

  return {
    title: title.slice(0, 200),
    description:
      typeof raw.description === 'string'
        ? raw.description.trim().slice(0, 1000)
        : '',
    category,
    priority,
    deadline,
    status: 'Pending',
    needsClarification,
    clarificationQuestion,
  };
}

export function validateExtractedTasksJson(raw) {
  if (!raw || typeof raw !== 'object') {
    throw createApiError('AI returned a non-object JSON payload.', 502);
  }

  const rawList = Array.isArray(raw.tasks)
    ? raw.tasks
    : raw.title
      ? [raw]
      : [];

  if (rawList.length === 0) {
    throw createApiError('AI did not extract any tasks from your input.', 502);
  }

  const tasks = rawList.map((item) => validateSingleExtractedTask(item));
  return { tasks };
}

export async function extractTasksFromNaturalLanguage(text) {
  const today = getLocalTodayContext();

  const systemPrompt = [
    'You are a strict JSON task-extraction engine for TaskFlow AI.',
    'Always respond with a single valid JSON object matching this exact structure:',
    '{',
    '  "tasks": [',
    '    {',
    '      "title": "string",',
    '      "description": "string",',
    `      "category": "${CATEGORIES.join(' | ')}",`,
    `      "priority": "${PRIORITIES.join(' | ')}",`,
    '      "deadline": "YYYY-MM-DD or empty string",',
    '      "status": "Pending",',
    '      "needsClarification": false,',
    '      "clarificationQuestion": "string"',
    '    }',
    '  ]',
    '}',
  ].join('\n');

  const userPrompt = [
    `Today's local date is ${today.weekday}, ${today.iso}.`,
    'Extract one or more distinct structured tasks from the user input below.',
    'Rules:',
    '1. If the user mentions multiple tasks (e.g., connected by "and", commas, or separate sentences), split them into separate task objects in the "tasks" array.',
    '2. Extract a clean, concise task title for each task (remove filler phrases like "I need to" or "It is very important").',
    `3. Choose "category" strictly from: ${CATEGORIES.join(', ')}.`,
    `4. Choose "priority" strictly from: ${PRIORITIES.join(', ')}.`,
    '5. For "deadline": resolve unambiguous dates relative to today (such as "today", "tomorrow", "next Monday", "this Friday", or explicit dates) in YYYY-MM-DD format.',
    '6. NEVER invent a deadline if the user did not mention any date or timeframe (leave "deadline" as "" and "needsClarification" as false).',
    '7. If the user gave an ambiguous date/timeframe (e.g., "soon", "later", "sometime", "next week", "early next month"), leave "deadline" as "" and set "needsClarification": true with a short "clarificationQuestion".',
    '8. Always set "status" to "Pending".',
    '',
    `User input: """${text}"""`,
  ].join('\n');

  const parsed = await callGroqChatCompletion({
    systemPrompt,
    userPrompt,
    temperature: 0.1,
  });

  return validateExtractedTasksJson(parsed);
}

export function validateScheduleSuggestionsJson(raw, pendingTasks, todayISO) {
  if (!raw || typeof raw !== 'object') {
    throw createApiError('AI returned a non-object suggestions payload.', 502);
  }

  const pendingMap = new Map(pendingTasks.map((t) => [t.id, t]));
  const validatedSuggestions = Array.isArray(raw.suggestions)
    ? raw.suggestions
        .filter((item) => item && pendingMap.has(item.taskId))
        .slice(0, 5)
        .map((item, idx) => {
          const task = pendingMap.get(item.taskId);
          return {
            taskId: task.id,
            title: task.title,
            priority: task.priority,
            deadline: task.deadline || '',
            isOverdue: Boolean(task.deadline && task.deadline < todayISO),
            rank: idx + 1,
            reason:
              typeof item.reason === 'string' && item.reason.trim()
                ? item.reason.trim()
                : `${task.priority} priority task`,
          };
        })
    : [];

  return {
    summary:
      typeof raw.summary === 'string' && raw.summary.trim()
        ? raw.summary.trim()
        : `Prioritizing ${pendingTasks.length} pending tasks by deadline and urgency.`,
    suggestions: validatedSuggestions,
  };
}

export async function generateScheduleSuggestions(tasks) {
  const pendingTasks = tasks.filter((t) => t.status === 'Pending');

  if (pendingTasks.length === 0) {
    return {
      summary: 'You have no pending tasks. Add a task to receive AI schedule recommendations.',
      suggestions: [],
    };
  }

  const today = getLocalTodayContext();

  const compactTasks = pendingTasks.map((t) => ({
    id: t.id,
    title: t.title,
    category: t.category,
    priority: t.priority,
    deadline: t.deadline || 'None',
    isOverdue: Boolean(t.deadline && t.deadline < today.iso),
  }));

  const overdueCount = compactTasks.filter((t) => t.isOverdue).length;

  const systemPrompt = [
    'You are a strict JSON task-scheduling assistant for TaskFlow AI.',
    'Always respond with a single valid JSON object matching this exact structure:',
    '{',
    '  "summary": "Brief 1-2 sentence overview of what to focus on first.",',
    '  "suggestions": [',
    '    {',
    '      "taskId": "exact id from input",',
    '      "title": "task title",',
    '      "rank": 1,',
    '      "reason": "short explanation"',
    '    }',
    '  ]',
    '}',
  ].join('\n');

  const userPrompt = [
    `Today's date is ${today.weekday}, ${today.iso}.`,
    `Workload: ${pendingTasks.length} pending task(s), including ${overdueCount} overdue task(s).`,
    'Recommend which pending tasks should be completed first based on overdue status, deadline proximity, priority (High > Medium > Low), and overall workload.',
    'Return up to 5 ordered task suggestions using ONLY the exact "id" values provided below as "taskId". Never invent tasks and never suggest altering deadlines or statuses automatically.',
    '',
    JSON.stringify(compactTasks, null, 2),
  ].join('\n');

  const parsed = await callGroqChatCompletion({
    systemPrompt,
    userPrompt,
    temperature: 0.2,
  });

  return validateScheduleSuggestionsJson(parsed, pendingTasks, today.iso);
}
