import { useEffect, useState } from 'react';
import { Plus, Trash2, Edit2, Check, X } from 'lucide-react';
import {
  fetchBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
  formatCurrency,
} from '../services/api';

export default function BudgetsPage({ availableServices = [], onBudgetChanged, onInspectService }) {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create form
  const [name, setName] = useState('');
  const [month, setMonth] = useState(currentMonth);
  const [limit, setLimit] = useState('3500');
  const [service, setService] = useState('ALL');
  const [submitting, setSubmitting] = useState(false);

  // Edit state
  const [editingId, setEditingId] = useState(null);
  const [editLimit, setEditLimit] = useState('');

  async function loadBudgets() {
    setLoading(true);
    setError('');
    try {
      const res = await fetchBudgets();
      setBudgets(res.budgets || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load budgets.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBudgets();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a budget name.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await createBudget({
        name: name.trim(),
        month,
        limit: Number(limit),
        service,
      });
      setName('');
      await loadBudgets();
      onBudgetChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create budget.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveEdit(id) {
    setError('');
    try {
      await updateBudget(id, { limit: Number(editLimit) });
      setEditingId(null);
      await loadBudgets();
      onBudgetChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update budget.');
    }
  }

  async function handleDelete(id) {
    setError('');
    try {
      await deleteBudget(id);
      await loadBudgets();
      onBudgetChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete budget.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Create Budget Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs"
      >
        <h2 className="text-base font-semibold text-slate-900 mb-4">
          Create Monthly Budget
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            placeholder="Budget name (e.g. EC2 Monthly Cap)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="lg:col-span-2 px-3 py-2 text-sm border border-slate-200 rounded-lg"
            required
          />
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
            required
          />
          <input
            type="number"
            min="1"
            step="1"
            placeholder="Limit ($)"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
            required
          />
          <select
            value={service}
            onChange={(e) => setService(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            <option value="ALL">All Services</option>
            {availableServices.map((svc) => (
              <option key={svc} value={svc}>
                {svc}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Alerts trigger automatically at 80% and 100% utilization.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {submitting ? 'Creating...' : 'Add Budget'}
          </button>
        </div>
      </form>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      {/* Budgets List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <p className="text-sm text-slate-500">Loading budgets...</p>
        ) : budgets.length === 0 ? (
          <p className="text-sm text-slate-500">No budgets configured yet.</p>
        ) : (
          budgets.map((b) => {
            const pct = Math.min(100, b.utilizationPercent || 0);
            const barColor =
              b.status === 'exceeded'
                ? 'bg-rose-600'
                : b.status === 'warning'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';
            const badgeStyle =
              b.status === 'exceeded'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : b.status === 'warning'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200';

            return (
              <div
                key={b._id}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">{b.name}</h3>
                    <p className="text-xs text-slate-500">
                      {b.month} • {b.service === 'ALL' ? 'All Services' : b.service}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-xs font-medium rounded-full border ${badgeStyle}`}
                  >
                    {b.utilizationPercent}% used
                  </span>
                </div>

                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${barColor} transition-all`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div>
                    <span className="text-slate-600">
                      Spent:{' '}
                      <strong className="text-slate-900">
                        {formatCurrency(b.spent)}
                      </strong>
                    </span>
                    {b.spent === 0 && (
                      <p className="text-[11px] text-amber-600 mt-0.5">
                        No cost records for {b.month} yet (current data is through {currentMonth}).
                      </p>
                    )}
                    {onInspectService && (
                      <button
                        type="button"
                        onClick={() => onInspectService(b.service)}
                        className="block text-[11px] text-indigo-600 hover:underline mt-0.5"
                      >
                        View in Cost Analysis →
                      </button>
                    )}
                  </div>

                  {editingId === b._id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="1"
                        value={editLimit}
                        onChange={(e) => setEditLimit(e.target.value)}
                        className="w-24 px-2 py-1 text-xs border border-slate-300 rounded"
                      />
                      <button
                        onClick={() => handleSaveEdit(b._id)}
                        className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                        title="Save"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-1 text-slate-500 hover:bg-slate-100 rounded"
                        title="Cancel"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-slate-600">
                        Limit:{' '}
                        <strong className="text-slate-900">
                          {formatCurrency(b.limit)}
                        </strong>
                      </span>
                      <button
                        onClick={() => {
                          setEditingId(b._id);
                          setEditLimit(String(b.limit));
                        }}
                        className="p-1 text-slate-400 hover:text-indigo-600"
                        title="Edit limit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(b._id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        title="Delete budget"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
