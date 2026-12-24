import { fetchCostRecords } from '../providers/costProviderFactory.js';
import { getCache, setCache, invalidateCache, getCacheStatus } from '../services/cacheService.js';
import {
  computeDashboardSummary,
  buildServiceBreakdown,
} from '../services/costAnalyticsService.js';
import { listBudgets } from '../services/budgetStore.js';

function resolveDateRange(query) {
  const { startDate, endDate, range } = query;
  if (startDate && endDate) {
    return { startDate, endDate };
  }

  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  const start = new Date(end);

  const daysMap = { '7d': 6, '14d': 13, '30d': 29, '60d': 59, '90d': 89 };
  const offset = daysMap[range] ?? 29;
  start.setUTCDate(end.getUTCDate() - offset);

  return {
    startDate: startDate || start.toISOString().slice(0, 10),
    endDate: endDate || end.toISOString().slice(0, 10),
  };
}

function toCsv(records) {
  const header = 'date,month,service,amount,currency,region';
  const rows = records.map(
    (r) =>
      `${r.date},${r.month},"${String(r.service).replace(/"/g, '""')}",${r.amount},${r.currency || 'USD'},${r.region || 'us-east-1'}`
  );
  return [header, ...rows].join('\n');
}

export async function getCosts(req, res, next) {
  try {
    const { service, mode = 'auto', format } = req.query;
    const { startDate, endDate } = resolveDateRange(req.query);
    const cacheKey = `cloudcost:costs:${mode}:${startDate}:${endDate}:${service || 'ALL'}`;

    let result = await getCache(cacheKey);
    let cacheHit = true;

    if (!result) {
      cacheHit = false;
      result = await fetchCostRecords({ mode, startDate, endDate, service });
      await setCache(cacheKey, result);
    }

    if (format === 'csv') {
      const csv = toCsv(result.records);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="cloudcost-${startDate}-to-${endDate}.csv"`
      );
      return res.send(csv);
    }

    return res.json({
      source: result.source,
      fallbackReason: result.fallbackReason,
      cacheHit,
      startDate,
      endDate,
      count: result.records.length,
      records: result.records,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getCostSummary(req, res, next) {
  try {
    const { service, mode = 'auto' } = req.query;
    const { startDate, endDate } = resolveDateRange(req.query);
    const cacheKey = `cloudcost:summary:${mode}:${startDate}:${endDate}:${service || 'ALL'}`;

    let cached = await getCache(cacheKey);
    if (cached) {
      return res.json({ ...cached, cacheHit: true, cache: getCacheStatus() });
    }

    // Fetch 90 days for month-over-month, anomalies, and period comparison
    const fullEnd = new Date();
    const fullStart = new Date();
    fullStart.setUTCDate(fullEnd.getUTCDate() - 89);

    const { source, records: allRecords, fallbackReason } = await fetchCostRecords({
      mode,
      startDate: fullStart.toISOString().slice(0, 10),
      endDate: fullEnd.toISOString().slice(0, 10),
    });

    const filteredRecords = allRecords.filter((r) => {
      if (r.date < startDate || r.date > endDate) return false;
      if (service && service !== 'ALL' && r.service !== service) return false;
      return true;
    });

    const budgets = await listBudgets();
    const summary = computeDashboardSummary({
      allRecords,
      filteredRecords,
      budgets,
      startDate,
      endDate,
      source,
    });

    const payload = {
      ...summary,
      startDate,
      endDate,
      fallbackReason,
      availableServices: Array.from(new Set(allRecords.map((r) => r.service))).sort(),
    };

    await setCache(cacheKey, payload);
    return res.json({ ...payload, cacheHit: false, cache: getCacheStatus() });
  } catch (err) {
    return next(err);
  }
}

export async function getCostServices(req, res, next) {
  try {
    const { mode = 'auto' } = req.query;
    const { startDate, endDate } = resolveDateRange(req.query);
    const cacheKey = `cloudcost:services:${mode}:${startDate}:${endDate}`;

    let cached = await getCache(cacheKey);
    if (cached) {
      return res.json({ ...cached, cacheHit: true });
    }

    const { source, records, fallbackReason } = await fetchCostRecords({
      mode,
      startDate,
      endDate,
    });

    const services = buildServiceBreakdown(records);
    const payload = {
      source,
      fallbackReason,
      startDate,
      endDate,
      services,
    };

    await setCache(cacheKey, payload);
    return res.json({ ...payload, cacheHit: false });
  } catch (err) {
    return next(err);
  }
}

export async function invalidateCostCache(_req, res) {
  const deleted = await invalidateCache('cloudcost:');
  res.json({ invalidated: deleted, cache: getCacheStatus() });
}
