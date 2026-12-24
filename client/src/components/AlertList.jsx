import { AlertTriangle, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function AlertList({ alerts = [] }) {
  if (!alerts.length) {
    return (
      <div className="flex items-center gap-2.5 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>No active cost anomalies or budget threshold alerts.</span>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {alerts.map((alert, idx) => {
        const isCritical = alert.severity === 'critical';
        return (
          <div
            key={alert.id || idx}
            className={`flex items-start gap-3 p-3.5 rounded-lg border text-sm ${
              isCritical
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            {isCritical ? (
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{alert.title}</p>
                <span className="text-xs opacity-75 shrink-0">{alert.date}</span>
              </div>
              <p className="mt-0.5 text-xs opacity-90">{alert.message}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
