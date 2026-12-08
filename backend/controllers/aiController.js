import { generateScheduleSuggestions } from '../services/groqService.js';
import * as taskService from '../services/taskService.js';

export async function getAiSuggestions(req, res, next) {
  try {
    const tasks = Array.isArray(req.body?.tasks)
      ? req.body.tasks
      : await taskService.listTasks({ status: 'Pending' });

    const result = await generateScheduleSuggestions(tasks);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
