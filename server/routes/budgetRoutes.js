import { Router } from 'express';
import {
  getBudgets,
  addBudget,
  editBudget,
  removeBudget,
} from '../controllers/budgetController.js';

const router = Router();

router.get('/', getBudgets);
router.post('/', addBudget);
router.put('/:id', editBudget);
router.delete('/:id', removeBudget);

export default router;
