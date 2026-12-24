import { fetchCostRecords } from '../providers/costProviderFactory.js';
import { listBudgets } from '../services/budgetStore.js';
import { computeDashboardSummary } from '../services/costAnalyticsService.js';
import {
  analyzeCostsWithAI,
  generateRecommendationsWithAI,
  explainAnomaliesWithAI,
} from '../services/aiService.js';

async function getVerifiedSummary(mode = 'auto', startDate, endDate) {
  const { source, records: allRecords } = await fetchCostRecords({ mode });
  const filteredRecords = allRecords.filter((r) => {
    if (startDate && r.date < startDate) return false;
    if (endDate && r.date > endDate) return false;
    return true;
  });
  const budgets = await listBudgets();

  return computeDashboardSummary({
    allRecords,
    filteredRecords,
    budgets,
    startDate,
    endDate,
    source,
  });
}

export async function analyzeCosts(req, res, next) {
  try {
    const { mode = 'auto', startDate, endDate } = req.body || {};
    const summary = await getVerifiedSummary(mode, startDate, endDate);
    const result = await analyzeCostsWithAI(summary);

    res.json({
      source: summary.source,
      model: result.model,
      analysis: result.content,
      verifiedMetrics: {
        totalSpend: summary.kpis.totalSpend,
        currentMonthSpend: summary.kpis.currentMonthSpend,
        previousMonthSpend: summary.kpis.previousMonthSpend,
        monthOverMonthChange: summary.kpis.monthOverMonthChange,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getRecommendations(req, res, next) {
  try {
    const { mode = 'auto', startDate, endDate } = req.body || {};
    const summary = await getVerifiedSummary(mode, startDate, endDate);
    const result = await generateRecommendationsWithAI(summary);

    res.json({
      source: summary.source,
      model: result.model,
      recommendations: result.content,
      topServices: summary.serviceBreakdown.slice(0, 5),
    });
  } catch (err) {
    next(err);
  }
}

export async function explainAnomalies(req, res, next) {
  try {
    const { mode = 'auto', startDate, endDate } = req.body || {};
    const summary = await getVerifiedSummary(mode, startDate, endDate);
    const anomalies = summary.alerts.filter((a) => a.type === 'anomaly');

    if (anomalies.length === 0) {
      return res.json({
        source: summary.source,
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        explanation: 'No significant cost anomalies were detected in the selected period.',
        anomalies: [],
      });
    }

    const result = await explainAnomaliesWithAI(summary);
    return res.json({
      source: summary.source,
      model: result.model,
      explanation: result.content,
      anomalies,
    });
  } catch (err) {
    return next(err);
  }
}
