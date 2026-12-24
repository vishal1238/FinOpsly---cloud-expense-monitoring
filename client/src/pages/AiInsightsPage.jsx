import { useState } from 'react';
import { Sparkles, Lightbulb, AlertTriangle, Loader2 } from 'lucide-react';
import MarkdownContent from '../components/MarkdownContent';
import {
  analyzeCostsAI,
  fetchRecommendationsAI,
  explainAnomaliesAI,
} from '../services/api';

function InsightCard({ title, description, icon: Icon, buttonLabel, onRun, loading, result, error }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{description}</p>
          </div>
        </div>
        <button
          onClick={onRun}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 shrink-0"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {loading ? 'Analyzing...' : buttonLabel}
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-400 mb-3">
            Model: {result.model} • Source: {result.source}
          </div>
          <MarkdownContent text={result.text} />
        </div>
      )}
    </div>
  );
}

export default function AiInsightsPage() {
  const [analysisState, setAnalysisState] = useState({ loading: false, result: null, error: '' });
  const [recState, setRecState] = useState({ loading: false, result: null, error: '' });
  const [anomalyState, setAnomalyState] = useState({ loading: false, result: null, error: '' });

  async function runTask(setter, fn, field) {
    setter({ loading: true, result: null, error: '' });
    try {
      const data = await fn();
      setter({
        loading: false,
        result: { model: data.model, source: data.source, text: data[field] },
        error: '',
      });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'AI service is currently unavailable.';
      setter({ loading: false, result: null, error: msg });
    }
  }

  return (
    <div className="space-y-5">
      <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 text-sm text-indigo-900">
        <strong>Grounded AI Insights:</strong> All cost totals, percentages, and anomaly
        deltas are calculated by the backend first and passed to Groq AI. The AI never
        invents billing amounts or unverified utilization metrics.
      </div>

      <InsightCard
        title="AI Cost Analysis"
        description="Executive summary of total spending, top services, and month-over-month trends."
        icon={Sparkles}
        buttonLabel="Run Cost Analysis"
        loading={analysisState.loading}
        result={analysisState.result}
        error={analysisState.error}
        onRun={() => runTask(setAnalysisState, analyzeCostsAI, 'analysis')}
      />

      <InsightCard
        title="AI Optimization Recommendations"
        description="Practical FinOps actions tailored to your highest-spend AWS services."
        icon={Lightbulb}
        buttonLabel="Get Recommendations"
        loading={recState.loading}
        result={recState.result}
        error={recState.error}
        onRun={() => runTask(setRecState, fetchRecommendationsAI, 'recommendations')}
      />

      <InsightCard
        title="AI Anomaly Explanation"
        description="Plain-language explanation of backend-detected spending spikes and threshold alerts."
        icon={AlertTriangle}
        buttonLabel="Explain Anomalies"
        loading={anomalyState.loading}
        result={anomalyState.result}
        error={anomalyState.error}
        onRun={() => runTask(setAnomalyState, explainAnomaliesAI, 'explanation')}
      />
    </div>
  );
}
