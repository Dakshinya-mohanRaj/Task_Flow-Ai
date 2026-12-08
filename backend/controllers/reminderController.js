import {
  getReminderCronStatus,
  rescheduleReminderCron,
} from '../automation/reminderCron.js';
import { validateSettingsPayload } from '../middleware/validate.js';
import * as reminderService from '../services/reminderService.js';

export async function getReminderHistory(req, res, next) {
  try {
    const history = await reminderService.listReminderHistory();
    res.json({ history });
  } catch (err) {
    next(err);
  }
}

export async function sendTestReminder(req, res, next) {
  try {
    const record = await reminderService.triggerTestReminder(req.body?.recipientEmail);
    res.json({
      message: `Test email accepted by SMTP server for ${record.recipient}.`,
      record,
    });
  } catch (err) {
    next(err);
  }
}

export async function getSettings(req, res, next) {
  try {
    const settings = await reminderService.getSettings();
    res.json({
      settings,
      scheduler: getReminderCronStatus(),
    });
  } catch (err) {
    next(err);
  }
}

export async function saveSettings(req, res, next) {
  try {
    const validation = validateSettingsPayload(req.body || {});
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.errors.join(' '),
        details: validation.errors,
      });
    }
    const settings = await reminderService.updateSettings(validation.data);
    rescheduleReminderCron({
      intervalMinutes: settings.checkIntervalMinutes,
      enabled: settings.enableReminders,
    });
    res.json({
      settings,
      scheduler: getReminderCronStatus(),
    });
  } catch (err) {
    next(err);
  }
}
