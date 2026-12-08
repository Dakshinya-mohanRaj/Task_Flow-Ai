import { Router } from 'express';
import { getAiSuggestions } from '../controllers/aiController.js';

const router = Router();

router.post('/suggestions', getAiSuggestions);

export default router;
