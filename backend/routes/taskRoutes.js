import { Router } from 'express';
import * as taskController from '../controllers/taskController.js';

const router = Router();

router.post('/ai-create', taskController.aiCreateTask);
router.post('/', taskController.createTask);
router.get('/', taskController.getTasks);
router.get('/:id', taskController.getTaskById);
router.put('/:id', taskController.updateTask);
router.delete('/:id', taskController.deleteTask);
router.patch('/:id/complete', taskController.completeTask);

export default router;
