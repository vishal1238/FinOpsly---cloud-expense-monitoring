import {
  DollarSign,
  Calendar,
  TrendingUp,
  Wallet,
  Gauge,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import KpiCard from '../components/KpiCard';
import AlertList from '../components/AlertList';
import { formatCurrency } from '../services/api';

const CHART_COLORS = [
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#64748b',
];

export default function OverviewPage({ summary, onNavigate }) {
  if (!summary) return null;

  const {
    kpis,
    dailyTrend = [],
    serviceBreakdown = [],
    periodComparison,
    alerts = [],
  } = summary;

  const comparisonData = periodComparison
    ? [
        { name: 'Previous Period', amount: periodComparison.previousTotal },
        { name: 'Selected Period', amount: periodComparison.currentTotal },
      ]
    : [];

  const utilization = kpis.budgetUtilizationPercent || 0;
  const utilizationAccent =
    utilization >= 100 ? 'rose' : utilization >= 80 ? 'amber' : 'emerald';

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <KpiCard
          title="Total Cloud Spend"
          value={formatCurrency(kpis.totalSpend)}
          subtitle={`${summary.startDate} to ${summary.endDate}`}
          icon={DollarSign}
          accent="indigo"
        />
        <KpiCard
          title="Current Month"
          value={formatCurrency(kpis.currentMonthSpend)}
          trend={kpis.monthOverMonthChange}
          subtitle="vs last month"
          icon={Calendar}
          accent="indigo"
        />
        <KpiCard
          title="Previous Month"
          value={formatCurrency(kpis.previousMonthSpend)}
          subtitle={summary.previousMonth}
          icon={TrendingUp}
          accent="slate"
        />
        <KpiCard
          title="Monthly Budget"
          value={
            kpis.monthlyBudgetLimit > 0
              ? formatCurrency(kpis.monthlyBudgetLimit)
              : 'Not set'
          }
          subtitle={summary.currentMonth}
          icon={Wallet}
          accent="emerald"
        />
        <KpiCard
          title="Budget Utilization"
          value={`${utilization}%`}
          subtitle={
            utilization >= 100
              ? 'Budget exceeded'
              : utilization >= 80
                ? 'Approaching limit'
                : 'Within budget'
          }
          icon={Gauge}
          accent={utilizationAccent}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Spending Trend */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Daily Spending Trend
              </h2>
              <p className="text-xs text-slate-500">
                Aggregate cloud cost across all services
              </p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrend}>
                <defs>
                  <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => v.slice(5)}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  formatter={(value) => [formatCurrency(value), 'Spend']}
                  labelFormatter={(label) => `Date: ${label}`}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#4f46e5"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#spendGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Service Breakdown Pie */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Cost by AWS Service
          </h2>
          <p className="text-xs text-slate-500 mb-3">
            Share of spend in selected range
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={serviceBreakdown}
                  dataKey="total"
                  nameKey="service"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {serviceBreakdown.map((entry, idx) => (
                    <Cell
                      key={entry.service}
                      fill={CHART_COLORS[idx % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5 max-h-28 overflow-y-auto">
            {serviceBreakdown.slice(0, 5).map((svc, idx) => (
              <div
                key={svc.service}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                    }}
                  />
                  <span className="text-slate-700 truncate">{svc.service}</span>
                </div>
                <span className="font-medium text-slate-900">
                  {svc.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Period Comparison + Top Services + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Period Comparison */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Period Comparison
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Selected range vs prior equal window (
            {periodComparison?.changePercent > 0 ? '+' : ''}
            {periodComparison?.changePercent ?? 0}%)
          </p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Bar dataKey="amount" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Expensive Services */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Top Expensive Services
            </h2>
            <button
              onClick={() => onNavigate('analysis')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              Details <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {serviceBreakdown.slice(0, 5).map((svc) => (
              <div
                key={svc.service}
                className="py-2.5 flex items-center justify-between text-sm"
              >
                <div>
                  <p className="font-medium text-slate-800">{svc.service}</p>
                  <p className="text-xs text-slate-500">
                    {svc.percentage}% of total
                  </p>
                </div>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(svc.total)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Cost Alerts & AI CTA */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Cost Alerts
              </h2>
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {alerts.length}
              </span>
            </div>
            <div className="max-h-56 overflow-y-auto pr-1">
              <AlertList alerts={alerts.slice(0, 4)} />
            </div>
          </div>

          <button
            onClick={() => onNavigate('ai')}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-sm font-medium transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            Analyze Spend & Anomalies with Groq AI
          </button>
        </div>
      </div>
    </div>
  );
}
