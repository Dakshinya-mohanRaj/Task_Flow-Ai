import { Router } from 'express';
import { getSettings, saveSettings } from '../controllers/reminderController.js';

const router = Router();

router.get('/', getSettings);
router.put('/', saveSettings);

export default router;
