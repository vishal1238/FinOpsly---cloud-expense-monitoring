import { mockCostProvider } from './mockCostProvider.js';
import { awsCostProvider } from './awsCostProvider.js';

/**
 * Selects AWS Cost Explorer if configured and requested, otherwise Demo provider.
 * If AWS fails at runtime, falls back gracefully to Demo Mode with an error flag.
 */
export async function fetchCostRecords(options = {}) {
  const { mode = 'auto', ...filters } = options;
  const shouldUseAws = mode === 'aws' || (mode === 'auto' && awsCostProvider.isConfigured());

  if (shouldUseAws && awsCostProvider.isConfigured()) {
    try {
      const result = await awsCostProvider.getCostRecords(filters);
      return { ...result, fallbackReason: null };
    } catch (err) {
      console.warn(`[CostProvider] AWS fetch failed, falling back to Demo Mode: ${err.message}`);
      const demo = await mockCostProvider.getCostRecords(filters);
      return { ...demo, fallbackReason: err.message };
    }
  }

  const demo = await mockCostProvider.getCostRecords(filters);
  return { ...demo, fallbackReason: null };
}
