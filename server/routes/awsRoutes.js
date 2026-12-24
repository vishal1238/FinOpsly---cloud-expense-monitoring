import { Router } from 'express';
import { getAwsStatus } from '../controllers/awsController.js';

const router = Router();

router.get('/status', getAwsStatus);

export default router;
