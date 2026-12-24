import { CostRecord } from '../models/CostRecord.js';
import { Budget } from '../models/Budget.js';
import { isDBConnected } from '../config/db.js';

const SERVICES = [
  { name: 'Amazon EC2', baseDaily: 48, variance: 9, region: 'us-east-1' },
  { name: 'Amazon RDS', baseDaily: 27, variance: 4, region: 'us-east-1' },
  { name: 'Amazon S3', baseDaily: 14, variance: 2.5, region: 'us-east-1' },
  { name: 'AWS Lambda', baseDaily: 8.5, variance: 2.2, region: 'us-east-1' },
  { name: 'Amazon CloudFront', baseDaily: 7.2, variance: 1.8, region: 'global' },
  { name: 'Amazon EBS', baseDaily: 6.4, variance: 0.9, region: 'us-east-1' },
  { name: 'Amazon CloudWatch', baseDaily: 3.8, variance: 0.8, region: 'us-east-1' },
];

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

/**
 * Deterministic pseudo-random helper so demo data is realistic and reproducible.
 */
function seededNoise(dayIndex, serviceIndex) {
  const x = Math.sin((dayIndex + 1) * 12.9898 + (serviceIndex + 1) * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function generateDemoRecords(days = 90) {
  const records = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const dateStr = formatDate(d);
    const monthStr = dateStr.slice(0, 7);
    const dayOfWeek = d.getUTCDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    // Slight upward trend over 90 days
    const growthFactor = 1 + ((days - 1 - i) / days) * 0.14;

    SERVICES.forEach((svc, svcIdx) => {
      const noise = (seededNoise(i, svcIdx) - 0.5) * 2 * svc.variance;
      const weekendFactor = isWeekend && svc.name === 'Amazon EC2' ? 0.86 : 1;

      let amount = (svc.baseDaily * growthFactor * weekendFactor) + noise;

      // Inject realistic, verifiable anomalies in recent days for demonstration
      if (i === 3 && svc.name === 'Amazon EC2') {
        amount *= 1.85; // Recent EC2 compute spike
      }
      if (i === 2 && svc.name === 'Amazon RDS') {
        amount *= 1.55; // Recent RDS IOPS/storage spike
      }
      if (i === 18 && svc.name === 'AWS Lambda') {
        amount *= 2.1; // Earlier Lambda invocation spike
      }

      records.push({
        date: dateStr,
        month: monthStr,
        service: svc.name,
        amount: Number(Math.max(0.5, amount).toFixed(2)),
        currency: 'USD',
        region: svc.region,
        source: 'demo',
      });
    });
  }

  return records;
}

export function getDefaultDemoBudget() {
  const currentMonth = new Date().toISOString().slice(0, 7);
  return {
    name: 'Monthly AWS Production Budget',
    month: currentMonth,
    limit: 3600,
    service: 'ALL',
    alertThresholds: [80, 100],
  };
}

export async function ensureDemoDataSeeded() {
  if (!isDBConnected()) return false;

  const existingCount = await CostRecord.countDocuments({ source: 'demo' });
  if (existingCount === 0) {
    const records = generateDemoRecords(90);
    await CostRecord.insertMany(records);
    console.log(`[Seed] Inserted ${records.length} demo cost records into MongoDB.`);
  }

  const budgetCount = await Budget.countDocuments();
  if (budgetCount === 0) {
    await Budget.create(getDefaultDemoBudget());
    console.log('[Seed] Inserted default monthly budget into MongoDB.');
  }

  return true;
}
