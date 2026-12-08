import { Router } from 'express';
import {
  getReminderHistory,
  sendTestReminder,
} from '../controllers/reminderController.js';

const router = Router();

router.get('/history', getReminderHistory);
router.post('/test', sendTestReminder);

export default router;
