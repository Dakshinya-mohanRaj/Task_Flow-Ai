import {
  validateAiTextBody,
  validateTaskPayload,
} from '../middleware/validate.js';
import { extractTasksFromNaturalLanguage } from '../services/groqService.js';
import * as taskService from '../services/taskService.js';

export async function getTasks(req, res, next) {
  try {
    const tasks = await taskService.listTasks(req.query);
    res.json({ tasks });
  } catch (err) {
    next(err);
  }
}

export async function getTaskById(req, res, next) {
  try {
    const task = await taskService.getTaskById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    res.json({ task });
  } catch (err) {
    next(err);
  }
}

export async function createTask(req, res, next) {
  try {
    const validation = validateTaskPayload(req.body || {});
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.errors.join(' '),
        details: validation.errors,
      });
    }
    const task = await taskService.createTask(validation.data);
    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
}

export async function updateTask(req, res, next) {
  try {
    const validation = validateTaskPayload(req.body || {}, { isUpdate: true });
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.errors.join(' '),
        details: validation.errors,
      });
    }
    if (Object.keys(validation.data).length === 0) {
      return res.status(400).json({ error: 'No valid fields provided for update.' });
    }

    const task = await taskService.updateTask(req.params.id, validation.data);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    res.json({ task });
  } catch (err) {
    next(err);
  }
}

export async function deleteTask(req, res, next) {
  try {
    const deleted = await taskService.deleteTask(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
}

export async function completeTask(req, res, next) {
  try {
    const requestedStatus = req.body?.status;
    const task = await taskService.toggleTaskComplete(req.params.id, requestedStatus);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    res.json({ task });
  } catch (err) {
    next(err);
  }
}

export async function aiCreateTask(req, res, next) {
  try {
    const validation = validateAiTextBody(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const extracted = await extractTasksFromNaturalLanguage(validation.text);

    // If caller explicitly passed save: true, persist all clear tasks immediately.
    if (validation.save) {
      const clearTasks = extracted.tasks.filter((t) => !t.needsClarification);
      if (clearTasks.length > 0 && clearTasks.length === extracted.tasks.length) {
        const savedTasks = await Promise.all(
          clearTasks.map((item) => taskService.createTask(item))
        );
        return res.status(201).json({
          tasks: savedTasks,
          saved: true,
        });
      }
    }

    res.json({
      tasks: extracted.tasks,
      saved: false,
    });
  } catch (err) {
    next(err);
  }
}
