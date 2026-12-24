import { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Download,
  RefreshCw,
  Database,
  Cloud,
  Bell,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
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
  alerts = [],
  onNavigate,
}) {
  const isAws = source === 'aws';
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const hasCritical = alerts.some((a) => a.severity === 'critical');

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
            {PAGE_TITLES[activePage] || 'FinOpsly'}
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

        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            aria-label="Notifications"
            title="Budget & Anomaly Notifications"
          >
            <Bell className="w-4 h-4" />
            {alerts.length > 0 && (
              <span
                className={`absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center ${
                  hasCritical ? 'bg-rose-600' : 'bg-amber-500'
                }`}
              >
                {alerts.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">
                  Notifications ({alerts.length})
                </span>
                {onNavigate && (
                  <button
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigate('budgets');
                    }}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Manage Budgets
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {alerts.length === 0 ? (
                  <div className="p-4 flex items-center gap-2.5 text-xs text-slate-500">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>All monthly budgets are below the 80% threshold.</span>
                  </div>
                ) : (
                  alerts.map((alert, idx) => {
                    const isCrit = alert.severity === 'critical';
                    return (
                      <div
                        key={alert.id || idx}
                        className={`p-3.5 flex items-start gap-2.5 ${
                          isCrit ? 'bg-rose-50/50' : 'bg-amber-50/40'
                        }`}
                      >
                        {isCrit ? (
                          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900">{alert.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5">{alert.message}</p>
                          {alert.date && (
                            <p className="text-[11px] text-slate-400 mt-1">{alert.date}</p>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
