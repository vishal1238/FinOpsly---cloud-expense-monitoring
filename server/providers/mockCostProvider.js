import { CostRecord } from '../models/CostRecord.js';
import { isDBConnected } from '../config/db.js';
import { ensureDemoDataSeeded, generateDemoRecords } from '../data/seedDemoData.js';

let inMemoryFallbackRecords = null;

function filterRecords(records, { startDate, endDate, service }) {
  return records.filter((rec) => {
    if (startDate && rec.date < startDate) return false;
    if (endDate && rec.date > endDate) return false;
    if (service && service !== 'ALL' && rec.service !== service) return false;
    return true;
  });
}

export const mockCostProvider = {
  name: 'demo',

  async getCostRecords({ startDate, endDate, service } = {}) {
    if (isDBConnected()) {
      await ensureDemoDataSeeded();
      const query = { source: 'demo' };
      if (startDate || endDate) {
        query.date = {};
        if (startDate) query.date.$gte = startDate;
        if (endDate) query.date.$lte = endDate;
      }
      if (service && service !== 'ALL') {
        query.service = service;
      }

      const docs = await CostRecord.find(query)
        .sort({ date: 1, service: 1 })
        .select('date month service amount currency region -_id')
        .lean();

      return {
        source: 'demo',
        records: docs,
      };
    }

    // Graceful fallback when MongoDB is not running locally
    if (!inMemoryFallbackRecords) {
      inMemoryFallbackRecords = generateDemoRecords(90);
    }

    const filtered = filterRecords(inMemoryFallbackRecords, {
      startDate,
      endDate,
      service,
    });

    return {
      source: 'demo',
      records: filtered.map(({ date, month, service: svc, amount, currency, region }) => ({
        date,
        month,
        service: svc,
        amount,
        currency,
        region,
      })),
    };
  },
};
