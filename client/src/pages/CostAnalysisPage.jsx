import { useEffect, useState } from 'react';
import { Download, Filter } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  fetchCosts,
  fetchCostServices,
  formatCurrency,
  getExportCsvUrl,
} from '../services/api';

export default function CostAnalysisPage({
  range,
  availableServices = [],
  selectedService: controlledService,
  onServiceChange,
}) {
  const [localService, setLocalService] = useState(controlledService || 'ALL');
  const selectedService = controlledService !== undefined ? controlledService : localService;
  const setSelectedService = onServiceChange || setLocalService;
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [records, setRecords] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const params = {
          range,
          ...(startDate && endDate ? { startDate, endDate } : {}),
          ...(selectedService !== 'ALL' ? { service: selectedService } : {}),
        };
        const [costRes, svcRes] = await Promise.all([
          fetchCosts(params),
          fetchCostServices({
            range,
            ...(startDate && endDate ? { startDate, endDate } : {}),
          }),
        ]);
        if (!active) return;
        setRecords(costRes.records || []);
        setServices(svcRes.services || []);
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || err.message || 'Failed to load cost records.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [range, selectedService, startDate, endDate]);

  const exportParams = {
    range,
    ...(startDate && endDate ? { startDate, endDate } : {}),
    ...(selectedService !== 'ALL' ? { service: selectedService } : {}),
  };

  return (
    <div className="space-y-6">
      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-end gap-4">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-700 mr-2 self-center">
          <Filter className="w-4 h-4 text-slate-400" />
          Filters
        </div>

        <div>
          <label className="block text-xs text-slate-500 mb-1">AWS Service</label>
          <select
            value={selectedService}
            onChange={(e) => setSelectedService(e.target.value)}
            className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
          >
            <option value="ALL">All Services</option>
            {availableServices.map((svc) => (
              <option key={svc} value={svc}>
                {svc}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-slate-500 mb-1">Custom Start</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-500 mb-1">Custom End</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg"
          />
        </div>

        {(startDate || endDate || selectedService !== 'ALL') && (
          <button
            onClick={() => {
              setStartDate('');
              setEndDate('');
              setSelectedService('ALL');
            }}
            className="px-3 py-1.5 text-sm text-slate-600 hover:text-slate-900 underline"
          >
            Reset
          </button>
        )}

        <div className="ml-auto">
          <a
            href={getExportCsvUrl(exportParams)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
          >
            <Download className="w-4 h-4" />
            Export Filtered CSV
          </a>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      {/* Service-wise Breakdown Chart & Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Service-Wise Spend
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={services} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => `$${v}`}
                />
                <YAxis
                  type="category"
                  dataKey="service"
                  width={120}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Bar dataKey="total" fill="#4f46e5" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs overflow-x-auto">
          <h2 className="text-base font-semibold text-slate-900 mb-3">
            Service Expense Breakdown
          </h2>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2">Service</th>
                <th className="py-2 text-right">Share</th>
                <th className="py-2 text-right">Total Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {services.map((svc) => (
                <tr key={svc.service}>
                  <td className="py-2.5 font-medium text-slate-800">{svc.service}</td>
                  <td className="py-2.5 text-right text-slate-600">
                    {svc.percentage}%
                  </td>
                  <td className="py-2.5 text-right font-semibold text-slate-900">
                    {formatCurrency(svc.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cost Records Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-slate-900">
            Daily Cost Records ({records.length})
          </h2>
          {loading && <span className="text-xs text-slate-500">Loading...</span>}
        </div>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-sm text-left">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Service</th>
                <th className="py-2.5 px-3">Region</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.slice(0, 120).map((rec, idx) => (
                <tr key={`${rec.date}-${rec.service}-${idx}`} className="hover:bg-slate-50">
                  <td className="py-2 px-3 text-slate-700">{rec.date}</td>
                  <td className="py-2 px-3 font-medium text-slate-900">{rec.service}</td>
                  <td className="py-2 px-3 text-slate-500">{rec.region}</td>
                  <td className="py-2 px-3 text-right font-semibold text-slate-900">
                    {formatCurrency(rec.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
