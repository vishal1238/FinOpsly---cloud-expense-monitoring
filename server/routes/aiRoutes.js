import { Router } from 'express';
import {
  analyzeCosts,
  getRecommendations,
  explainAnomalies,
} from '../controllers/aiController.js';

const router = Router();

router.post('/analyze', analyzeCosts);
router.post('/recommendations', getRecommendations);
router.post('/anomalies', explainAnomalies);

export default router;
