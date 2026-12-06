import React, { useState, useEffect, useCallback } from 'react';
import {
  BrainCircuit,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Zap,
  Info,
  ShieldCheck,
  Globe,
  Sliders,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import predictionService from '../services/predictionService';
import websiteService from '../services/websiteService';
import toast from 'react-hot-toast';

const Predictions = () => {
  const [predictions, setPredictions] = useState([]);
  const [websites, setWebsites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [riskFilter, setRiskFilter] = useState('all');
  const [selectedPrediction, setSelectedPrediction] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [predRes, siteRes] = await Promise.all([
        predictionService.getPredictions({ riskLevel: riskFilter }),
        websiteService.getWebsites(),
      ]);
      setPredictions(predRes.predictions || []);
      setWebsites(siteRes.websites || []);
    } catch (err) {
      toast.error('Failed to load predictions telemetry');
    } finally {
      setLoading(false);
    }
  }, [riskFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRunAnalysis = async (websiteId) => {
    try {
      setAnalyzingId(websiteId);
      toast.loading('Analyzing telemetry with Random Forest & Isolation Forest...', { id: 'ai-toast' });
      const res = await predictionService.triggerAnalysis(websiteId);
      toast.success('AI Failure Analysis completed', { id: 'ai-toast' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to analyze website', { id: 'ai-toast' });
    } finally {
      setAnalyzingId(null);
    }
  };

  const getRiskColor = (level) => {
    switch (level) {
      case 'High':
        return 'text-rose-400 bg-rose-500/10 border-rose-500/20';
      case 'Medium':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'Low':
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      default:
        return 'text-slate-400 bg-slate-800 border-slate-700';
    }
  };

  const highRiskCount = websites.filter((w) => w.failureRisk === 'High').length;
  const mediumRiskCount = websites.filter((w) => w.failureRisk === 'Medium').length;
  const lowRiskCount = websites.filter((w) => w.failureRisk === 'Low').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <BrainCircuit className="w-7 h-7 text-indigo-400" />
            <span>AI Failure Prediction Center</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Machine Learning forecasting using Scikit-Learn Random Forest (15-min window) & Isolation Forest anomaly detection
          </p>
        </div>

        <button
          onClick={fetchData}
          className="p-2.5 text-slate-300 hover:text-white bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl flex items-center gap-2 text-xs font-semibold shadow-md transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
          <span>Refresh Analysis</span>
        </button>
      </div>


      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase">
            <span>High Risk Websites</span>
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-rose-400">{highRiskCount}</span>
            <span className="text-xs text-slate-500">&gt; 60% failure probability</span>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase">
            <span>Moderate Risk</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-400">{mediumRiskCount}</span>
            <span className="text-xs text-slate-500">31% - 60% probability</span>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase">
            <span>Stable / Low Risk</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-400">{lowRiskCount}</span>
            <span className="text-xs text-slate-500">Normal operating parameters</span>
          </div>
        </div>
      </div>

      {/* Monitored Websites On-Demand AI Cards */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Globe className="w-5 h-5 text-indigo-400" />
          <span>Active Target Health & Immediate AI Evaluation</span>
        </h2>

        {websites.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-sm">
            No websites registered yet. Add a website to begin automated AI prediction.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {websites.map((site) => (
              <div
                key={site._id}
                className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between hover:border-slate-700 transition shadow-lg group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-white group-hover:text-indigo-400 transition">
                        {site.name}
                      </h3>
                      <p className="text-xs text-slate-400 font-mono truncate max-w-[200px] mt-0.5">
                        {site.url}
                      </p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${getRiskColor(site.failureRisk)}`}>
                      {site.failureRisk || 'Unknown'} Risk
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 bg-slate-950/60 border border-slate-800/80 rounded-xl">
                      <span className="text-slate-400">Failure Prob.</span>
                      <p className="font-mono font-bold text-white text-sm mt-0.5">
                        {site.failureRisk && site.failureRisk !== 'Unknown'
                          ? `${Math.round((site.failureProbability ?? 0) * 100)}%`
                          : '—'}
                      </p>
                    </div>
                    <div className="p-2.5 bg-slate-950/60 border border-slate-800/80 rounded-xl">
                      <span className="text-slate-400">Anomaly Index</span>
                      <p className="font-mono font-bold text-slate-300 text-sm mt-0.5">
                        {site.lastAnomalyScore !== undefined && site.lastAnomalyScore !== null
                          ? Number(site.lastAnomalyScore).toFixed(3)
                          : '0.000'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] font-mono capitalize text-slate-400">
                    Status:{' '}
                    <span
                      className={
                        site.currentStatus === 'online'
                          ? 'text-emerald-400 font-semibold'
                          : site.currentStatus === 'offline'
                          ? 'text-rose-400 font-semibold'
                          : site.currentStatus === 'slow' || site.currentStatus === 'degraded'
                          ? 'text-amber-400 font-semibold'
                          : 'text-slate-400'
                      }
                    >
                      {site.currentStatus || 'unknown'}
                    </span>
                  </span>
                  <button
                    onClick={() => handleRunAnalysis(site._id)}
                    disabled={analyzingId === site._id}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-md flex items-center gap-1.5 transition disabled:opacity-50"
                  >
                    {analyzingId === site._id ? (
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <Zap className="w-3.5 h-3.5" />
                        <span>Run AI Forecast</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Historical Prediction Log Table */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-400" />
            <span>Recent AI Prediction Records & Explanations</span>
          </h2>

          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300 transition w-fit">
            <Sliders className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="bg-transparent text-slate-200 font-medium focus:outline-none cursor-pointer pr-1"
            >
              <option value="all" className="bg-slate-900 text-slate-100">All Risk Levels</option>
              <option value="High" className="bg-slate-900 text-rose-400">High Risk</option>
              <option value="Medium" className="bg-slate-900 text-amber-400">Medium Risk</option>
              <option value="Low" className="bg-slate-900 text-emerald-400">Low Risk</option>
            </select>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
          {predictions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              No predictions generated yet. Click "Run AI Forecast" on any website above to produce model predictions.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-950/50 text-slate-400 text-xs uppercase font-semibold border-b border-slate-800 tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Website</th>
                    <th className="px-6 py-4">Risk Level</th>
                    <th className="px-6 py-4">Failure Probability</th>
                    <th className="px-6 py-4">Anomaly State</th>
                    <th className="px-6 py-4">Primary Factor</th>
                    <th className="px-6 py-4">Timestamp</th>
                    <th className="px-6 py-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {predictions.map((pred) => (
                    <tr
                      key={pred._id}
                      className="hover:bg-slate-800/40 transition cursor-pointer"
                      onClick={() => setSelectedPrediction(pred)}
                    >
                      <td className="px-6 py-4 font-semibold text-white">
                        {pred.websiteId?.name || 'Target Endpoint'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${getRiskColor(pred.riskLevel)}`}>
                          {pred.riskLevel}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono font-bold text-white">
                        {(pred.failureProbability * 100).toFixed(1)}%
                      </td>
                      <td className="px-6 py-4">
                        {pred.isAnomaly ? (
                          <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-rose-500/20 text-rose-400 border border-rose-500/30">
                            ANOMALY
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            Normal
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300 max-w-xs truncate">
                        {pred.contributingFactors?.[0] || 'Nominal behavior'}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-400">
                        {new Date(pred.predictedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPrediction(pred);
                          }}
                          className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Prediction Details Drawer / Modal */}
      {selectedPrediction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl shadow-black/70">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/40">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400">
                  <BrainCircuit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">AI Diagnostic Insights</h3>
                  <p className="text-xs text-slate-400">
                    Model: <span className="font-mono text-indigo-300">{selectedPrediction.modelVersion}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedPrediction(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Risk Banner */}
              <div className={`p-4 rounded-xl border flex items-center justify-between ${getRiskColor(selectedPrediction.riskLevel)}`}>
                <div>
                  <span className="text-xs uppercase font-extrabold tracking-wider">
                    Assessed Failure Risk
                  </span>
                  <h4 className="text-xl font-black mt-0.5">
                    {selectedPrediction.riskLevel} ({Math.round(selectedPrediction.failureProbability * 100)}%)
                  </h4>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400">Forecast Horizon</span>
                  <p className="text-xs font-bold text-white mt-0.5">
                    {selectedPrediction.predictionWindow}
                  </p>
                </div>
              </div>

              {/* Recommendation */}
              <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-1.5">
                <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">
                  AI Actionable Recommendation
                </span>
                <p className="text-xs text-slate-200 leading-relaxed font-medium">
                  {selectedPrediction.recommendation}
                </p>
              </div>

              {/* Contributing factors */}
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                  Contributing Telemetry Factors
                </span>
                <ul className="space-y-1.5">
                  {selectedPrediction.contributingFactors?.map((factor, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-slate-300 flex items-start gap-2 bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60"
                    >
                      <ChevronRight className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                      <span>{factor}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end">
                <button
                  onClick={() => setSelectedPrediction(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition"
                >
                  Close Insights
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Predictions;
