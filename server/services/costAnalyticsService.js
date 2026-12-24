function round2(n) {
  return Number((n || 0).toFixed(2));
}

function getMonthStrings() {
  const now = new Date();
  const currentMonth = now.toISOString().slice(0, 7);
  const prevDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const previousMonth = prevDate.toISOString().slice(0, 7);
  return { currentMonth, previousMonth };
}

export function buildDailyTrend(records) {
  const byDate = new Map();
  for (const rec of records) {
    const prev = byDate.get(rec.date) || { date: rec.date, total: 0 };
    prev.total = round2(prev.total + rec.amount);
    byDate.set(rec.date, prev);
  }
  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export function buildServiceBreakdown(records, previousRecords = []) {
  const currentMap = new Map();
  let grandTotal = 0;

  for (const rec of records) {
    grandTotal += rec.amount;
    currentMap.set(rec.service, (currentMap.get(rec.service) || 0) + rec.amount);
  }

  const prevMap = new Map();
  for (const rec of previousRecords) {
    prevMap.set(rec.service, (prevMap.get(rec.service) || 0) + rec.amount);
  }

  return Array.from(currentMap.entries())
    .map(([service, total]) => {
      const prevTotal = prevMap.get(service) || 0;
      const changePercent =
        prevTotal > 0 ? round2(((total - prevTotal) / prevTotal) * 100) : null;
      return {
        service,
        total: round2(total),
        previousTotal: round2(prevTotal),
        percentage: grandTotal > 0 ? round2((total / grandTotal) * 100) : 0,
        changePercent,
      };
    })
    .sort((a, b) => b.total - a.total);
}

/**
 * Splits filtered records into two halves or compares against previous month
 * to provide a clean period comparison for charts.
 */
export function buildPeriodComparison(allRecords, startDate, endDate) {
  if (!startDate || !endDate) {
    const { currentMonth, previousMonth } = getMonthStrings();
    const currentTotal = round2(
      allRecords.filter((r) => r.month === currentMonth).reduce((s, r) => s + r.amount, 0)
    );
    const previousTotal = round2(
      allRecords.filter((r) => r.month === previousMonth).reduce((s, r) => s + r.amount, 0)
    );
    const changePercent =
      previousTotal > 0 ? round2(((currentTotal - previousTotal) / previousTotal) * 100) : 0;
    return {
      currentLabel: currentMonth,
      previousLabel: previousMonth,
      currentTotal,
      previousTotal,
      changePercent,
    };
  }

  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  const spanDays = Math.max(1, Math.round((end - start) / 86400000) + 1);

  const prevEnd = new Date(start);
  prevEnd.setUTCDate(prevEnd.getUTCDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setUTCDate(prevStart.getUTCDate() - (spanDays - 1));

  const prevStartStr = prevStart.toISOString().slice(0, 10);
  const prevEndStr = prevEnd.toISOString().slice(0, 10);

  const currentTotal = round2(
    allRecords
      .filter((r) => r.date >= startDate && r.date <= endDate)
      .reduce((s, r) => s + r.amount, 0)
  );
  const previousTotal = round2(
    allRecords
      .filter((r) => r.date >= prevStartStr && r.date <= prevEndStr)
      .reduce((s, r) => s + r.amount, 0)
  );
  const changePercent =
    previousTotal > 0 ? round2(((currentTotal - previousTotal) / previousTotal) * 100) : 0;

  return {
    currentLabel: `${startDate} to ${endDate}`,
    previousLabel: `${prevStartStr} to ${prevEndStr}`,
    currentTotal,
    previousTotal,
    changePercent,
  };
}

/**
 * Rule-based anomaly detection:
 * 1) Daily total spike >= 35% above trailing 7-day average.
 * 2) Service 7-day spend jump >= 25% vs prior 7-day window.
 */
export function detectAnomalies(records, source = 'demo') {
  const alerts = [];
  const daily = buildDailyTrend(records);

  for (let i = 7; i < daily.length; i++) {
    const windowSlice = daily.slice(i - 7, i);
    const avg = windowSlice.reduce((s, d) => s + d.total, 0) / windowSlice.length;
    const current = daily[i];
    if (avg > 0 && current.total >= avg * 1.35) {
      const changePercent = round2(((current.total - avg) / avg) * 100);
      alerts.push({
        id: `anomaly-day-${current.date}`,
        type: 'anomaly',
        severity: changePercent >= 60 ? 'critical' : 'warning',
        title: `Daily spend spike on ${current.date}`,
        message: `Total daily spend reached $${current.total.toFixed(2)}, which is ${changePercent}% above the trailing 7-day average ($${avg.toFixed(2)}).`,
        service: 'ALL',
        date: current.date,
        amount: current.total,
        baselineAmount: round2(avg),
        changePercent,
        source,
      });
    }
  }

  // Service-level 7-day window comparison
  if (daily.length >= 14) {
    const recentStart = daily[daily.length - 7].date;
    const priorStart = daily[daily.length - 14].date;
    const priorEnd = daily[daily.length - 8].date;

    const recentBySvc = new Map();
    const priorBySvc = new Map();

    for (const r of records) {
      if (r.date >= recentStart) {
        recentBySvc.set(r.service, (recentBySvc.get(r.service) || 0) + r.amount);
      } else if (r.date >= priorStart && r.date <= priorEnd) {
        priorBySvc.set(r.service, (priorBySvc.get(r.service) || 0) + r.amount);
      }
    }

    for (const [service, recentTotal] of recentBySvc.entries()) {
      const priorTotal = priorBySvc.get(service) || 0;
      if (priorTotal > 10 && recentTotal >= priorTotal * 1.25) {
        const changePercent = round2(((recentTotal - priorTotal) / priorTotal) * 100);
        alerts.push({
          id: `anomaly-svc-${service}`,
          type: 'anomaly',
          severity: changePercent >= 50 ? 'critical' : 'warning',
          title: `${service} 7-day cost increase`,
          message: `${service} spend over the last 7 days ($${recentTotal.toFixed(2)}) is ${changePercent}% higher than the prior 7 days ($${priorTotal.toFixed(2)}).`,
          service,
          date: daily[daily.length - 1].date,
          amount: round2(recentTotal),
          baselineAmount: round2(priorTotal),
          changePercent,
          source,
        });
      }
    }
  }

  return alerts.sort((a, b) => b.date.localeCompare(a.date));
}

export function evaluateBudgetAlerts(budgets, records, source = 'demo') {
  const alerts = [];
  const today = new Date().toISOString().slice(0, 10);

  for (const b of budgets) {
    const spent = round2(
      records
        .filter(
          (r) => r.month === b.month && (b.service === 'ALL' || r.service === b.service)
        )
        .reduce((s, r) => s + r.amount, 0)
    );
    const utilization = b.limit > 0 ? round2((spent / b.limit) * 100) : 0;

    if (utilization >= 100) {
      alerts.push({
        id: `budget-100-${b._id || b.name}`,
        type: 'budget_100',
        severity: 'critical',
        title: `Budget exceeded: ${b.name}`,
        message: `Spending for ${b.month} (${b.service}) reached $${spent.toFixed(2)} (${utilization}% of $${b.limit.toFixed(2)} limit).`,
        service: b.service,
        date: today,
        amount: spent,
        changePercent: utilization,
        source,
      });
    } else if (utilization >= 80) {
      alerts.push({
        id: `budget-80-${b._id || b.name}`,
        type: 'budget_80',
        severity: 'warning',
        title: `Budget threshold (80%) reached: ${b.name}`,
        message: `Spending for ${b.month} (${b.service}) is at $${spent.toFixed(2)} (${utilization}% of $${b.limit.toFixed(2)} limit).`,
        service: b.service,
        date: today,
        amount: spent,
        changePercent: utilization,
        source,
      });
    }
  }

  return alerts;
}

export function computeDashboardSummary({ allRecords, filteredRecords, budgets, startDate, endDate, source }) {
  const { currentMonth, previousMonth } = getMonthStrings();

  const totalSpend = round2(filteredRecords.reduce((s, r) => s + r.amount, 0));
  const currentMonthSpend = round2(
    allRecords.filter((r) => r.month === currentMonth).reduce((s, r) => s + r.amount, 0)
  );
  const previousMonthSpend = round2(
    allRecords.filter((r) => r.month === previousMonth).reduce((s, r) => s + r.amount, 0)
  );
  const monthOverMonthChange =
    previousMonthSpend > 0
      ? round2(((currentMonthSpend - previousMonthSpend) / previousMonthSpend) * 100)
      : 0;

  // Primary monthly budget (current month, ALL services, or first matching)
  const activeBudget =
    budgets.find((b) => b.month === currentMonth && b.service === 'ALL') ||
    budgets.find((b) => b.month === currentMonth) ||
    budgets[0] ||
    null;

  const monthlyBudgetLimit = activeBudget ? round2(activeBudget.limit) : 0;
  const budgetUtilizationPercent =
    monthlyBudgetLimit > 0 ? round2((currentMonthSpend / monthlyBudgetLimit) * 100) : 0;

  const dailyTrend = buildDailyTrend(filteredRecords);
  const periodComparison = buildPeriodComparison(allRecords, startDate, endDate);

  // Previous period records for service delta
  const prevMonthRecords = allRecords.filter((r) => r.month === previousMonth);
  const serviceBreakdown = buildServiceBreakdown(filteredRecords, prevMonthRecords);

  const anomalies = detectAnomalies(allRecords, source);
  const budgetAlerts = evaluateBudgetAlerts(budgets, allRecords, source);

  return {
    source,
    currentMonth,
    previousMonth,
    kpis: {
      totalSpend,
      currentMonthSpend,
      previousMonthSpend,
      monthOverMonthChange,
      monthlyBudgetLimit,
      budgetUtilizationPercent,
    },
    dailyTrend,
    serviceBreakdown,
    periodComparison,
    alerts: [...budgetAlerts, ...anomalies].slice(0, 12),
  };
}
