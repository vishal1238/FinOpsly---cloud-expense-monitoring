import {
  listBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
} from '../services/budgetStore.js';
import { fetchCostRecords } from '../providers/costProviderFactory.js';
import { invalidateCache } from '../services/cacheService.js';

export async function getBudgets(req, res, next) {
  try {
    const { mode = 'auto' } = req.query;
    const [budgets, { records, source }] = await Promise.all([
      listBudgets(),
      fetchCostRecords({ mode }),
    ]);

    const enriched = budgets.map((b) => {
      const spent = Number(
        records
          .filter(
            (r) => r.month === b.month && (b.service === 'ALL' || r.service === b.service)
          )
          .reduce((s, r) => s + r.amount, 0)
          .toFixed(2)
      );
      const utilizationPercent =
        b.limit > 0 ? Number(((spent / b.limit) * 100).toFixed(2)) : 0;

      return {
        ...b,
        spent,
        utilizationPercent,
        status:
          utilizationPercent >= 100
            ? 'exceeded'
            : utilizationPercent >= 80
              ? 'warning'
              : 'healthy',
      };
    });

    res.json({ source, budgets: enriched });
  } catch (err) {
    next(err);
  }
}

export async function addBudget(req, res, next) {
  try {
    const { name, month, limit, service = 'ALL' } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'ValidationError', message: 'Budget name is required.' });
    }
    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Month must be in YYYY-MM format.',
      });
    }
    const numericLimit = Number(limit);
    if (!Number.isFinite(numericLimit) || numericLimit <= 0) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Budget limit must be a positive number.',
      });
    }

    const created = await createBudget({
      name: name.trim(),
      month,
      limit: numericLimit,
      service: service.trim() || 'ALL',
    });

    await invalidateCache('cloudcost:');
    return res.status(201).json(created);
  } catch (err) {
    return next(err);
  }
}

export async function editBudget(req, res, next) {
  try {
    const { id } = req.params;
    const updates = {};
    if (req.body.name !== undefined) {
      if (!String(req.body.name).trim()) {
        return res.status(400).json({ error: 'ValidationError', message: 'Name cannot be empty.' });
      }
      updates.name = String(req.body.name).trim();
    }
    if (req.body.month !== undefined) {
      if (!/^\d{4}-\d{2}$/.test(req.body.month)) {
        return res.status(400).json({
          error: 'ValidationError',
          message: 'Month must be in YYYY-MM format.',
        });
      }
      updates.month = req.body.month;
    }
    if (req.body.limit !== undefined) {
      const numericLimit = Number(req.body.limit);
      if (!Number.isFinite(numericLimit) || numericLimit <= 0) {
        return res.status(400).json({
          error: 'ValidationError',
          message: 'Limit must be a positive number.',
        });
      }
      updates.limit = numericLimit;
    }
    if (req.body.service !== undefined) {
      updates.service = String(req.body.service).trim() || 'ALL';
    }

    const updated = await updateBudget(id, updates);
    if (!updated) {
      return res.status(404).json({ error: 'NotFound', message: 'Budget not found.' });
    }

    await invalidateCache('cloudcost:');
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
}

export async function removeBudget(req, res, next) {
  try {
    const { id } = req.params;
    const deleted = await deleteBudget(id);
    if (!deleted) {
      return res.status(404).json({ error: 'NotFound', message: 'Budget not found.' });
    }

    await invalidateCache('cloudcost:');
    return res.json({ deleted: true, id });
  } catch (err) {
    return next(err);
  }
}
