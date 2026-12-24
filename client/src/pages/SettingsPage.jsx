import { useEffect, useState } from 'react';
import { Cloud, Database, Cpu, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { fetchAwsStatus, invalidateCostCache } from '../services/api';

export default function SettingsPage({ onCacheCleared }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cacheMsg, setCacheMsg] = useState('');

  async function loadStatus() {
    setLoading(true);
    try {
      const data = await fetchAwsStatus();
      setStatus(data);
    } catch {
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStatus();
  }, []);

  async function handleClearCache() {
    setCacheMsg('');
    try {
      const res = await invalidateCostCache();
      setCacheMsg(`Cleared ${res.invalidated} cached key(s).`);
      onCacheCleared?.();
    } catch {
      setCacheMsg('Failed to clear cache.');
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Integration Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
            <Cloud className="w-4 h-4 text-indigo-600" />
            AWS Cost Explorer
          </div>
          <p className="mt-2 text-xs text-slate-600">
            {loading
              ? 'Checking status...'
              : status?.connected
                ? `Connected (${status.region})`
                : 'Not connected — using Demo Mode'}
          </p>
          <div className="mt-3 flex items-center gap-1.5 text-xs font-medium">
            {status?.connected ? (
              <span className="text-emerald-700 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Live AWS Data
              </span>
            ) : (
              <span className="text-amber-700 inline-flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Demo Mode Active
              </span>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
            <Cpu className="w-4 h-4 text-indigo-600" />
            Groq AI Service
          </div>
          <p className="mt-2 text-xs text-slate-600">
            Model: {status?.groqModel || 'llama-3.3-70b-versatile'}
          </p>
          <div className="mt-3 text-xs font-medium">
            {status?.groqConfigured ? (
              <span className="text-emerald-700 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> API Key Configured
              </span>
            ) : (
              <span className="text-amber-700 inline-flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Set GROQ_API_KEY in server/.env
              </span>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
            <Database className="w-4 h-4 text-indigo-600" />
            Redis Cache
          </div>
          <p className="mt-2 text-xs text-slate-600">
            TTL: {status?.cache?.ttlSeconds ?? 420}s
          </p>
          <div className="mt-3 flex items-center justify-between">
            <span
              className={`text-xs font-medium ${
                status?.cache?.available ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {status?.cache?.available ? 'Connected' : 'Fallback (No Redis)'}
            </span>
            <button
              onClick={handleClearCache}
              className="text-xs font-medium text-indigo-600 hover:underline inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" /> Invalidate
            </button>
          </div>
          {cacheMsg && <p className="mt-1.5 text-[11px] text-slate-500">{cacheMsg}</p>}
        </div>
      </div>

      {/* AWS Configuration Guide */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Connect Optional AWS Account (Backend-Only Credentials)
          </h2>
          <button
            onClick={loadStatus}
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            Re-check Connection
          </button>
        </div>

        <p className="text-sm text-slate-600">
          For security, AWS credentials are never stored in or sent to the React
          frontend. To switch from Demo Mode to live AWS Cost Explorer billing data:
        </p>

        <ol className="list-decimal list-inside space-y-2 text-sm text-slate-700">
          <li>
            Create an IAM user in AWS with read-only{' '}
            <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">
              ce:GetCostAndUsage
            </code>{' '}
            permission.
          </li>
          <li>
            Add your credentials to{' '}
            <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">
              server/.env
            </code>
            :
          </li>
        </ol>

        <pre className="bg-slate-900 text-slate-100 rounded-lg p-4 text-xs overflow-x-auto">
{`AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key_id
AWS_SECRET_ACCESS_KEY=your_secret_access_key`}
        </pre>

        <ol start={3} className="list-decimal list-inside space-y-2 text-sm text-slate-700">
          <li>
            Restart the backend server. The dashboard will automatically detect the
            credentials and switch the badge from <strong>Demo Data</strong> to{' '}
            <strong>AWS Connected</strong>.
          </li>
        </ol>
      </div>
    </div>
  );
}
