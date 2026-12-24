import { Menu, Download, RefreshCw, Database, Cloud } from 'lucide-react';
import { getExportCsvUrl } from '../services/api';

const PAGE_TITLES = {
  overview: 'Dashboard Overview',
  analysis: 'Cost Analysis',
  budgets: 'Budget Management',
  ai: 'AI Insights',
  settings: 'Connection & Settings',
};

export default function TopBar({
  activePage,
  range,
  onRangeChange,
  source,
  cacheHit,
  loading,
  onRefresh,
  onOpenSidebar,
}) {
  const isAws = source === 'aws';

  return (
    <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSidebar}
          className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">
            {PAGE_TITLES[activePage] || 'CloudCost Watch'}
          </h1>
          <div className="flex items-center gap-2 mt-0.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${
                isAws
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              {isAws ? <Cloud className="w-3 h-3" /> : <Database className="w-3 h-3" />}
              {isAws ? 'AWS Connected' : 'Demo Data'}
            </span>
            {cacheHit && (
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Cached
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <select
          value={range}
          onChange={(e) => onRangeChange(e.target.value)}
          className="px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          aria-label="Date range"
        >
          <option value="7d">Last 7 days</option>
          <option value="14d">Last 14 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
        </select>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50"
          title="Refresh data"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>

        <a
          href={getExportCsvUrl({ range })}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
        >
          <Download className="w-4 h-4" />
          <span className="hidden sm:inline">Export CSV</span>
        </a>
      </div>
    </header>
  );
}
