export const CATEGORIES = ['Education', 'Personal', 'Work', 'Health', 'Others'];
export const PRIORITIES = ['High', 'Medium', 'Low'];
export const STATUSES = ['Pending', 'Completed'];
export const SUPPORTED_CRON_INTERVALS = [15, 30, 60];

export function isValidISODate(value) {
  if (value === '' || value === null || value === undefined) return true;
  if (typeof value !== 'string') return false;

  // Support YYYY-MM-DD or YYYY-MM-DDTHH:mm
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
  if (!match) return false;

  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  ) {
    return false;
  }

  if (match[4] !== undefined) {
    const hh = Number(match[4]);
    const mm = Number(match[5]);
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return false;
  }

  return true;
}

export function isValidTimeZone(tz) {
  if (typeof tz !== 'string' || !tz.trim()) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz.trim() });
    return true;
  } catch {
    return false;
  }
}

export function validateTaskPayload(body, { isUpdate = false } = {}) {
  const errors = [];
  const data = {};

  if (!isUpdate || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length === 0) {
      errors.push('title is required and must be a non-empty string.');
    } else if (body.title.trim().length > 200) {
      errors.push('title must be 200 characters or fewer.');
    } else {
      data.title = body.title.trim();
    }
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      errors.push('description must be a string.');
    } else if (body.description.length > 2000) {
      errors.push('description must be 2000 characters or fewer.');
    } else {
      data.description = body.description.trim();
    }
  } else if (!isUpdate) {
    data.description = '';
  }

  if (body.category !== undefined) {
    if (!CATEGORIES.includes(body.category)) {
      errors.push(`category must be one of: ${CATEGORIES.join(', ')}.`);
    } else {
      data.category = body.category;
    }
  } else if (!isUpdate) {
    data.category = 'Others';
  }

  if (body.priority !== undefined) {
    if (!PRIORITIES.includes(body.priority)) {
      errors.push(`priority must be one of: ${PRIORITIES.join(', ')}.`);
    } else {
      data.priority = body.priority;
    }
  } else if (!isUpdate) {
    data.priority = 'Medium';
  }

  if (body.deadline !== undefined) {
    if (!isValidISODate(body.deadline)) {
      errors.push('deadline must be an empty string or valid YYYY-MM-DD (or YYYY-MM-DDTHH:mm) date.');
    } else {
      data.deadline = body.deadline || '';
    }
  } else if (!isUpdate) {
    data.deadline = '';
  }

  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) {
      errors.push(`status must be one of: ${STATUSES.join(', ')}.`);
    } else {
      data.status = body.status;
    }
  } else if (!isUpdate) {
    data.status = 'Pending';
  }

  return { valid: errors.length === 0, errors, data };
}

export function validateAiTextBody(body) {
  if (!body || typeof body.text !== 'string' || body.text.trim().length === 0) {
    return {
      valid: false,
      error: 'text is required and must be a non-empty natural language prompt.',
    };
  }
  if (body.text.trim().length > 1000) {
    return {
      valid: false,
      error: 'text must be 1000 characters or fewer.',
    };
  }
  return { valid: true, text: body.text.trim(), save: Boolean(body.save) };
}

export function validateSettingsPayload(body) {
  const errors = [];
  const data = {};

  if (body.userName !== undefined) {
    if (typeof body.userName !== 'string') {
      errors.push('userName must be a string.');
    } else {
      data.userName = body.userName.trim().slice(0, 80) || 'Workspace User';
    }
  }

  if (body.recipientEmail !== undefined) {
    if (typeof body.recipientEmail !== 'string') {
      errors.push('recipientEmail must be a string.');
    } else {
      const trimmed = body.recipientEmail.trim();
      if (trimmed !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        errors.push('recipientEmail must be a valid email address.');
      } else {
        data.recipientEmail = trimmed;
      }
    }
  }

  if (body.enableReminders !== undefined) {
    data.enableReminders = Boolean(body.enableReminders);
  }

  if (body.remindOnOverdue !== undefined) {
    data.remindOnOverdue = Boolean(body.remindOnOverdue);
  }

  if (body.remindBeforeHours !== undefined) {
    const hours = Number(body.remindBeforeHours);
    if (!Number.isFinite(hours) || hours < 1 || hours > 168) {
      errors.push('remindBeforeHours must be between 1 and 168.');
    } else {
      data.remindBeforeHours = hours;
    }
  }

  if (body.checkIntervalMinutes !== undefined) {
    const mins = Number(body.checkIntervalMinutes);
    if (!SUPPORTED_CRON_INTERVALS.includes(mins)) {
      errors.push(
        `checkIntervalMinutes must be one of: ${SUPPORTED_CRON_INTERVALS.join(', ')}.`
      );
    } else {
      data.checkIntervalMinutes = mins;
    }
  }

  if (body.timezone !== undefined) {
    if (!isValidTimeZone(body.timezone)) {
      errors.push('timezone must be a valid IANA time zone (e.g., Asia/Kolkata).');
    } else {
      data.timezone = body.timezone.trim();
    }
  }

  return { valid: errors.length === 0, errors, data };
}
