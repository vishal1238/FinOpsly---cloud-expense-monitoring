import { Router } from 'express';
import {
  getCosts,
  getCostSummary,
  getCostServices,
  invalidateCostCache,
} from '../controllers/costController.js';

const router = Router();

router.get('/', getCosts);
router.get('/summary', getCostSummary);
router.get('/services', getCostServices);
router.post('/cache/invalidate', invalidateCostCache);

export default router;
