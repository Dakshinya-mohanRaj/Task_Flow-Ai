import cron from 'node-cron';
import { env } from '../config/env.js';
import { SUPPORTED_CRON_INTERVALS } from '../middleware/validate.js';
import { runReminderSweep } from '../services/reminderService.js';

let scheduledTask = null;
let activeState = {
  active: false,
  schedule: env.reminderCronSchedule,
  checkIntervalMinutes: 15,
  lastRunAt: null,
  lastResult: null,
};

export function intervalMinutesToCron(minutes) {
  const num = Number(minutes);
  if (num === 60) return '0 * * * *';
  if (num === 30) return '*/30 * * * *';
  if (num === 15) return '*/15 * * * *';
  return null;
}

export function stopReminderCron() {
  if (scheduledTask) {
    scheduledTask.stop();
    if (typeof scheduledTask.destroy === 'function') {
      scheduledTask.destroy();
    }
    scheduledTask = null;
  }
  activeState = {
    ...activeState,
    active: false,
  };
}

export function startReminderCron({
  intervalMinutes,
  enabled = true,
  sweepFn = runReminderSweep,
} = {}) {
  stopReminderCron();

  const normalizedInterval = SUPPORTED_CRON_INTERVALS.includes(Number(intervalMinutes))
    ? Number(intervalMinutes)
    : 15;

  const mappedCron = intervalMinutesToCron(normalizedInterval);
  const schedule = mappedCron || (cron.validate(env.reminderCronSchedule) ? env.reminderCronSchedule : '*/15 * * * *');

  if (!enabled) {
    activeState = {
      ...activeState,
      active: false,
      schedule,
      checkIntervalMinutes: normalizedInterval,
    };
    console.log('[ReminderCron] Reminders disabled in settings; scheduler paused.');
    return null;
  }

  scheduledTask = cron.schedule(schedule, async () => {
    try {
      const result = await sweepFn();
      activeState = {
        ...activeState,
        lastRunAt: new Date().toISOString(),
        lastResult: result,
      };
      if (!result.skipped && (result.sentCount > 0 || result.failedCount > 0)) {
        console.log(
          `[ReminderCron] Sweep finished: ${result.sentCount} sent, ${result.failedCount} failed.`
        );
      }
    } catch (err) {
      activeState = {
        ...activeState,
        lastRunAt: new Date().toISOString(),
        lastResult: { error: err.message },
      };
      console.error('[ReminderCron] Sweep error:', err.message);
    }
  });

  activeState = {
    ...activeState,
    active: true,
    schedule,
    checkIntervalMinutes: normalizedInterval,
  };

  console.log(
    `[ReminderCron] Scheduled deadline checks (${schedule}, every ${normalizedInterval}m)`
  );
  return scheduledTask;
}

export function rescheduleReminderCron(options = {}) {
  return startReminderCron(options);
}

export function getReminderCronStatus() {
  return { ...activeState };
}
