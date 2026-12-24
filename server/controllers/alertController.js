import { fetchCostRecords } from '../providers/costProviderFactory.js';
import { listBudgets } from '../services/budgetStore.js';
import { detectAnomalies, evaluateBudgetAlerts } from '../services/costAnalyticsService.js';

export async function getAlerts(req, res, next) {
  try {
    const { mode = 'auto' } = req.query;
    const [{ records, source }, budgets] = await Promise.all([
      fetchCostRecords({ mode }),
      listBudgets(),
    ]);

    const budgetAlerts = evaluateBudgetAlerts(budgets, records, source);
    const anomalyAlerts = detectAnomalies(records, source);

    res.json({
      source,
      count: budgetAlerts.length + anomalyAlerts.length,
      alerts: [...budgetAlerts, ...anomalyAlerts],
    });
  } catch (err) {
    next(err);
  }
}
