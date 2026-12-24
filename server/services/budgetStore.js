import { Budget } from '../models/Budget.js';
import { isDBConnected } from '../config/db.js';
import { ensureDemoDataSeeded, getDefaultDemoBudget } from '../data/seedDemoData.js';

let memoryBudgets = null;

function getMemoryBudgets() {
  if (!memoryBudgets) {
    memoryBudgets = [
      {
        _id: 'demo-budget-1',
        ...getDefaultDemoBudget(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
  }
  return memoryBudgets;
}

export async function listBudgets() {
  if (isDBConnected()) {
    await ensureDemoDataSeeded();
    return Budget.find().sort({ month: -1, createdAt: -1 }).lean();
  }
  return getMemoryBudgets();
}

export async function createBudget(data) {
  if (isDBConnected()) {
    const created = await Budget.create(data);
    return created.toObject();
  }
  const item = {
    _id: `mem-${Date.now()}`,
    alertThresholds: [80, 100],
    service: 'ALL',
    ...data,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  getMemoryBudgets().unshift(item);
  return item;
}

export async function updateBudget(id, data) {
  if (isDBConnected()) {
    return Budget.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean();
  }
  const list = getMemoryBudgets();
  const idx = list.findIndex((b) => String(b._id) === String(id));
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...data, updatedAt: new Date().toISOString() };
  return list[idx];
}

export async function deleteBudget(id) {
  if (isDBConnected()) {
    return Budget.findByIdAndDelete(id).lean();
  }
  const list = getMemoryBudgets();
  const idx = list.findIndex((b) => String(b._id) === String(id));
  if (idx === -1) return null;
  const [removed] = list.splice(idx, 1);
  return removed;
}
