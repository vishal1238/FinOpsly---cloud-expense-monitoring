import { awsCostProvider } from '../providers/awsCostProvider.js';
import { getCacheStatus } from '../services/cacheService.js';

export async function getAwsStatus(_req, res, next) {
  try {
    const status = await awsCostProvider.getStatus();
    res.json({
      ...status,
      groqConfigured: Boolean(process.env.GROQ_API_KEY?.trim()),
      groqModel: process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile',
      cache: getCacheStatus(),
    });
  } catch (err) {
    next(err);
  }
}
