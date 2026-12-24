import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server.js';

let server;
let baseUrl;

test.before(async () => {
  // Ensure clean demo/no-key test environment
  delete process.env.AWS_ACCESS_KEY_ID;
  delete process.env.AWS_SECRET_ACCESS_KEY;
  delete process.env.GROQ_API_KEY;

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/health returns ok in demo mode', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.mode, 'demo');
});

test('GET /api/costs returns demo records and supports service filter', async () => {
  const res = await fetch(`${baseUrl}/api/costs?range=30d&service=Amazon%20EC2`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.source, 'demo');
  assert.ok(body.records.length > 0);
  assert.ok(body.records.every((r) => r.service === 'Amazon EC2'));
});

test('GET /api/costs?format=csv returns CSV attachment', async () => {
  const res = await fetch(`${baseUrl}/api/costs?range=7d&format=csv`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /text\/csv/);
  const text = await res.text();
  assert.ok(text.startsWith('date,month,service,amount,currency,region'));
});

test('GET /api/costs/summary works without AWS or Redis and returns KPIs + alerts', async () => {
  const res = await fetch(`${baseUrl}/api/costs/summary?range=30d`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.source, 'demo');
  assert.ok(body.kpis.totalSpend > 0);
  assert.ok(Array.isArray(body.dailyTrend));
  assert.ok(Array.isArray(body.serviceBreakdown));
  assert.ok(Array.isArray(body.alerts));
});

test('GET /api/costs/services returns service breakdown', async () => {
  const res = await fetch(`${baseUrl}/api/costs/services?range=30d`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(body.services.length >= 5);
});

test('Budget CRUD and validation work end-to-end', async () => {
  const currentMonth = new Date().toISOString().slice(0, 7);

  // Validation error on empty name
  const badRes = await fetch(`${baseUrl}/api/budgets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: '', month: currentMonth, limit: 100 }),
  });
  assert.equal(badRes.status, 400);

  // Create budget
  const createRes = await fetch(`${baseUrl}/api/budgets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Test EC2 Budget',
      month: currentMonth,
      limit: 500,
      service: 'Amazon EC2',
    }),
  });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.ok(created._id);

  // Update budget
  const updateRes = await fetch(`${baseUrl}/api/budgets/${created._id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ limit: 900 }),
  });
  assert.equal(updateRes.status, 200);
  const updated = await updateRes.json();
  assert.equal(updated.limit, 900);

  // Delete budget
  const delRes = await fetch(`${baseUrl}/api/budgets/${created._id}`, {
    method: 'DELETE',
  });
  assert.equal(delRes.status, 200);
});

test('GET /api/alerts returns budget and anomaly alerts', async () => {
  const res = await fetch(`${baseUrl}/api/alerts`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(Array.isArray(body.alerts));
  assert.ok(body.alerts.length > 0);
});

test('POST /api/ai/analyze returns friendly 503 when GROQ_API_KEY is missing', async () => {
  const res = await fetch(`${baseUrl}/api/ai/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.match(body.message, /GROQ_API_KEY/i);
});

test('GET /api/aws/status reports demo mode and never leaks credentials', async () => {
  const res = await fetch(`${baseUrl}/api/aws/status`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.configured, false);
  assert.equal(body.mode, 'demo');
  assert.equal(body.accessKeyId, undefined);
  assert.equal(body.secretAccessKey, undefined);
});
