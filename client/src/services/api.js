import axios from 'axios';

const rawApiBase = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const apiBaseUrl = rawApiBase
  ? rawApiBase.endsWith('/api')
    ? rawApiBase
    : `${rawApiBase}/api`
  : '/api';

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 20000,
});

export function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

export async function fetchCostSummary(params = {}) {
  const { data } = await api.get('/costs/summary', { params });
  return data;
}

export async function fetchCosts(params = {}) {
  const { data } = await api.get('/costs', { params });
  return data;
}

export async function fetchCostServices(params = {}) {
  const { data } = await api.get('/costs/services', { params });
  return data;
}

export function getExportCsvUrl(params = {}) {
  const search = new URLSearchParams({ ...params, format: 'csv' });
  return `${apiBaseUrl}/costs?${search.toString()}`;
}

export async function invalidateCostCache() {
  const { data } = await api.post('/costs/cache/invalidate');
  return data;
}

export async function fetchBudgets() {
  const { data } = await api.get('/budgets');
  return data;
}

export async function createBudget(payload) {
  const { data } = await api.post('/budgets', payload);
  return data;
}

export async function updateBudget(id, payload) {
  const { data } = await api.put(`/budgets/${id}`, payload);
  return data;
}

export async function deleteBudget(id) {
  const { data } = await api.delete(`/budgets/${id}`);
  return data;
}

export async function fetchAlerts() {
  const { data } = await api.get('/alerts');
  return data;
}

export async function analyzeCostsAI(payload = {}) {
  const { data } = await api.post('/ai/analyze', payload);
  return data;
}

export async function fetchRecommendationsAI(payload = {}) {
  const { data } = await api.post('/ai/recommendations', payload);
  return data;
}

export async function explainAnomaliesAI(payload = {}) {
  const { data } = await api.post('/ai/anomalies', payload);
  return data;
}

export async function fetchAwsStatus() {
  const { data } = await api.get('/aws/status');
  return data;
}
