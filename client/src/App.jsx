import { useCallback, useEffect, useState } from 'react';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import OverviewPage from './pages/OverviewPage';
import CostAnalysisPage from './pages/CostAnalysisPage';
import BudgetsPage from './pages/BudgetsPage';
import AiInsightsPage from './pages/AiInsightsPage';
import SettingsPage from './pages/SettingsPage';
import { fetchCostSummary } from './services/api';

export default function App() {
  const [activePage, setActivePage] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [range, setRange] = useState('30d');
  const [analysisService, setAnalysisService] = useState('ALL');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchCostSummary({ range });
      setSummary(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Unable to connect to FinOpsly API.'
      );
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activePage={activePage}
        onSelect={setActivePage}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activePage={activePage}
          range={range}
          onRangeChange={setRange}
          source={summary?.source || 'demo'}
          cacheHit={summary?.cacheHit}
          loading={loading}
          onRefresh={loadSummary}
          onOpenSidebar={() => setSidebarOpen(true)}
          alerts={summary?.alerts || []}
          onNavigate={setActivePage}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {error && (
            <div className="mb-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              {error}
            </div>
          )}

          {summary?.fallbackReason && (
            <div className="mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
              AWS Cost Explorer fallback active: {summary.fallbackReason}. Displaying Demo Data.
            </div>
          )}

          {loading && !summary ? (
            <div className="flex items-center justify-center py-20 text-sm text-slate-500">
              Loading cloud cost analytics...
            </div>
          ) : (
            <>
              {activePage === 'overview' && (
                <OverviewPage summary={summary} onNavigate={setActivePage} />
              )}
              {activePage === 'analysis' && (
                <CostAnalysisPage
                  range={range}
                  availableServices={summary?.availableServices || []}
                  selectedService={analysisService}
                  onServiceChange={setAnalysisService}
                />
              )}
              {activePage === 'budgets' && (
                <BudgetsPage
                  availableServices={summary?.availableServices || []}
                  onBudgetChanged={loadSummary}
                  onInspectService={(svc) => {
                    setAnalysisService(svc || 'ALL');
                    setActivePage('analysis');
                  }}
                />
              )}
              {activePage === 'ai' && <AiInsightsPage />}
              {activePage === 'settings' && (
                <SettingsPage onCacheCleared={loadSummary} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
