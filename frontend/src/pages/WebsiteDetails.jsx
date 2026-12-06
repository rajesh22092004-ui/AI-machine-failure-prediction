import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Globe,
  Activity,
  AlertTriangle,
  Clock,
  ShieldCheck,
  BrainCircuit,
  ExternalLink,
  RefreshCw,
  Zap,
  Play,
  Pause,
  ArrowLeft,
  CheckCircle2,
  Calendar,
  Layers,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import websiteService from '../services/websiteService';
import monitoringService from '../services/monitoringService';
import logService from '../services/logService';
import failureService from '../services/failureService';
import predictionService from '../services/predictionService';
import toast from 'react-hot-toast';

const WebsiteDetails = () => {
  const { id } = useParams();
  const [website, setWebsite] = useState(null);
  const [logs, setLogs] = useState([]);
  const [failures, setFailures] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState('performance'); // 'performance' | 'logs' | 'failures' | 'ai'

  const loadAllDetails = useCallback(async () => {
    try {
      setLoading(true);
      const [siteRes, logRes, failRes, predRes] = await Promise.all([
        websiteService.getWebsite(id),
        logService.getLogsByWebsite(id, { limit: 50 }),
        failureService.getFailuresByWebsite(id),
        predictionService.getPredictionsByWebsite(id),
      ]);
      setWebsite(siteRes.website);
      setLogs(logRes.logs || []);
      setFailures(failRes.failures || []);
      setPredictions(predRes.predictions || []);
    } catch (err) {
      toast.error('Failed to load website monitoring telemetry');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAllDetails();
  }, [loadAllDetails]);

  const handleManualCheck = async () => {
    try {
      setChecking(true);
      toast.loading('Sending immediate HTTP health probe...', { id: 'probe-toast' });
      const res = await monitoringService.triggerCheck(id);
      toast.success(
        res.result.isOnline
          ? `Probe successful: HTTP ${res.result.statusCode} (${res.result.responseTime}ms)`
          : `Probe detected failure: ${res.result.errorType}`,
        { id: 'probe-toast' }
      );
      loadAllDetails();
    } catch (err) {
      toast.error('Health check failed', { id: 'probe-toast' });
    } finally {
      setChecking(false);
    }
  };

  const handleManualAI = async () => {
    try {
      setAnalyzing(true);
      toast.loading('Running AI failure prediction model...', { id: 'pred-toast' });
      await predictionService.triggerAnalysis(id);
      toast.success('AI Prediction analysis updated', { id: 'pred-toast' });
      loadAllDetails();
    } catch (err) {
      toast.error('AI analysis failed', { id: 'pred-toast' });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleToggleMonitoring = async () => {
    if (!website) return;
    try {
      const res = await websiteService.updateWebsite(website._id, {
        isActive: !website.isActive,
      });
      setWebsite(res.website);
      toast.success(res.website.isActive ? 'Monitoring resumed' : 'Monitoring paused');
    } catch (err) {
      toast.error('Failed to toggle monitoring state');
    }
  };

  if (loading && !website) {
    return (
      <div className="p-12 text-center">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-400">Loading website telemetry...</p>
      </div>
    );
  }

  if (!website) {
    return (
      <div className="p-12 text-center text-slate-400">
        <h2 className="text-lg font-bold text-white mb-2">Website Not Found</h2>
        <Link to="/websites" className="text-indigo-400 text-sm hover:underline">
          Return to Monitored Websites
        </Link>
      </div>
    );
  }

  // Prepare chart data from logs
  const chartData = [...logs].reverse().map((log) => ({
    time: new Date(log.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    latency: log.responseTime,
    status: log.statusCode,
  }));

  const latestPrediction = predictions[0] || null;

  const getStatusCodeBadge = (code) => {
    if (!code) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-slate-800 text-slate-500 border border-slate-700/60">
          —
        </span>
      );
    }
    let colorClass = 'bg-slate-800 text-slate-300 border-slate-700';
    let label = `HTTP ${code}`;

    if (code >= 200 && code < 300) {
      colorClass = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      if (code === 200) label = '200 OK';
    } else if (code >= 300 && code < 400) {
      colorClass = 'bg-blue-500/15 text-blue-400 border-blue-500/30';
    } else if (code >= 400 && code < 500) {
      colorClass = 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      if (code === 404) label = '404 Not Found';
      if (code === 403) label = '403 Forbidden';
    } else if (code >= 500) {
      colorClass = 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      if (code === 500) label = '500 Server Err';
      if (code === 503) label = '503 Unavailable';
      if (code === 502) label = '502 Bad Gateway';
    }

    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-bold border shadow-sm ${colorClass}`}>
        <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
        {label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Back button & Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/websites"
            className="p-2 text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-xl transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-white tracking-tight">{website.name}</h1>
              <a
                href={website.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-500 hover:text-indigo-400 transition"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">{website.url}</p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleManualCheck}
            disabled={checking}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-md flex items-center gap-1.5 transition disabled:opacity-50"
          >
            {checking ? (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <Zap className="w-3.5 h-3.5" />
                <span>Check Now</span>
              </>
            )}
          </button>

          <button
            onClick={handleManualAI}
            disabled={analyzing}
            className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl shadow-md flex items-center gap-1.5 transition disabled:opacity-50"
          >
            {analyzing ? (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <BrainCircuit className="w-3.5 h-3.5" />
                <span>Run AI Analysis</span>
              </>
            )}
          </button>

          <button
            onClick={handleToggleMonitoring}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${
              website.isActive
                ? 'bg-slate-900 text-amber-400 border-slate-800 hover:border-amber-500/30'
                : 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-600/30'
            }`}
          >
            {website.isActive ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Resume</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <span className="text-xs font-semibold text-slate-400 uppercase">Status</span>
          <div className="mt-2 flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${
              website.currentStatus === 'online'
                ? 'bg-emerald-400 animate-pulse'
                : website.currentStatus === 'offline'
                ? 'bg-rose-500'
                : 'bg-amber-400'
            }`}></span>
            <span className="text-xl font-bold text-white capitalize">
              {website.currentStatus}
            </span>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <span className="text-xs font-semibold text-slate-400 uppercase">Latest HTTP Status</span>
          <div className="mt-2">
            {getStatusCodeBadge(website.lastStatusCode)}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <span className="text-xs font-semibold text-slate-400 uppercase">Response Time</span>
          <p className="mt-2 text-xl font-bold text-white font-mono">
            {website.lastResponseTime ? `${website.lastResponseTime} ms` : '—'}
          </p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <span className="text-xs font-semibold text-slate-400 uppercase">Uptime (24h)</span>
          <p className="mt-2 text-xl font-bold text-emerald-400 font-mono">
            {website.uptimePercentage ?? 100}%
          </p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <span className="text-xs font-semibold text-slate-400 uppercase">AI Failure Risk</span>
          <p
            className={`mt-2 text-xl font-bold ${
              website.failureRisk === 'High'
                ? 'text-rose-400'
                : website.failureRisk === 'Medium'
                ? 'text-amber-400'
                : website.failureRisk === 'Low'
                ? 'text-emerald-400'
                : 'text-slate-400'
            }`}
          >
            {website.failureRisk && website.failureRisk !== 'Unknown' ? website.failureRisk : 'Untested'}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800 space-x-2 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('performance')}
          className={`py-3 px-4 border-b-2 transition ${
            activeTab === 'performance'
              ? 'border-indigo-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Performance Telemetry
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`py-3 px-4 border-b-2 transition ${
            activeTab === 'logs'
              ? 'border-indigo-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Monitoring History ({logs.length})
        </button>
        <button
          onClick={() => setActiveTab('failures')}
          className={`py-3 px-4 border-b-2 transition ${
            activeTab === 'failures'
              ? 'border-indigo-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Failure Incidents ({failures.length})
        </button>
        <button
          onClick={() => setActiveTab('ai')}
          className={`py-3 px-4 border-b-2 transition ${
            activeTab === 'ai'
              ? 'border-indigo-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          AI Predictions & Diagnostics ({predictions.length})
        </button>
      </div>

      {/* Tab 1: Performance */}
      {activeTab === 'performance' && (
        <div className="space-y-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl">
            <h3 className="text-base font-bold text-white mb-1">Response Time History</h3>
            <p className="text-xs text-slate-400 mb-4">
              Historical latency plot across recent checks in milliseconds
            </p>

            <div className="h-72 w-full">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="detailGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                    <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} unit="ms" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        borderColor: '#334155',
                        borderRadius: '0.75rem',
                        fontSize: '0.75rem',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="latency"
                      stroke="#6366f1"
                      strokeWidth={2}
                      fill="url(#detailGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">
                  No checks recorded yet. Pings will appear automatically.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Monitoring Logs */}
      {activeTab === 'logs' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          {logs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">No monitoring logs recorded.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-950/50 text-slate-400 text-xs uppercase font-semibold border-b border-slate-800">
                  <tr>
                    <th className="px-6 py-3">Checked At</th>
                    <th className="px-6 py-3">HTTP Status</th>
                    <th className="px-6 py-3">Response Time</th>
                    <th className="px-6 py-3">Result</th>
                    <th className="px-6 py-3">Diagnostics</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-xs">
                  {logs.map((log) => (
                    <tr key={log._id} className="hover:bg-slate-800/40">
                      <td className="px-6 py-3 text-slate-400">
                        {new Date(log.checkedAt).toLocaleTimeString()}
                      </td>
                      <td className="px-6 py-3 font-mono font-bold">
                        {getStatusCodeBadge(log.statusCode)}
                      </td>
                      <td className="px-6 py-3 font-mono">
                        {log.responseTime} ms
                      </td>
                      <td className="px-6 py-3">
                        {log.isOnline ? (
                          <span className="text-emerald-400 font-semibold">Online</span>
                        ) : (
                          <span className="text-rose-400 font-semibold">Failed</span>
                        )}
                      </td>
                      <td className="px-6 py-3 text-slate-400 truncate max-w-xs">
                        {log.errorMessage || 'Successful response'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Failures */}
      {activeTab === 'failures' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          {failures.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              Zero failure incidents recorded for this website.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-950/50 text-slate-400 text-xs uppercase font-semibold border-b border-slate-800">
                  <tr>
                    <th className="px-6 py-3">Error Type</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Started At</th>
                    <th className="px-6 py-3">Recovered At</th>
                    <th className="px-6 py-3">Duration</th>
                    <th className="px-6 py-3">Consecutive Pings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-xs">
                  {failures.map((f) => (
                    <tr key={f._id} className="hover:bg-slate-800/40">
                      <td className="px-6 py-3 font-semibold text-rose-400">{f.errorType}</td>
                      <td className="px-6 py-3">
                        {f.incidentStatus === 'resolved' ? (
                          <span className="text-emerald-400">Resolved</span>
                        ) : (
                          <span className="text-rose-400 font-bold">Active Outage</span>
                        )}
                      </td>
                      <td className="px-6 py-3 text-slate-400">{new Date(f.startedAt).toLocaleString()}</td>
                      <td className="px-6 py-3 text-slate-400">
                        {f.recoveredAt ? new Date(f.recoveredAt).toLocaleString() : 'Ongoing'}
                      </td>
                      <td className="px-6 py-3 font-mono">
                        {f.incidentStatus === 'resolved' ? `${f.duration}s` : 'Ongoing'}
                      </td>
                      <td className="px-6 py-3 font-mono">{f.consecutiveFailureCount || 1}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 4: AI Predictions */}
      {activeTab === 'ai' && (
        <div className="space-y-6">
          {latestPrediction ? (
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400">
                    <BrainCircuit className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Latest Predictive Assessment</h3>
                    <p className="text-xs text-slate-400">Model: {latestPrediction.modelVersion}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400">Failure Probability</span>
                  <p className="text-2xl font-black text-white font-mono">
                    {Math.round(latestPrediction.failureProbability * 100)}%
                  </p>
                </div>
              </div>

              <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
                <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">
                  AI Recommendation
                </span>
                <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                  {latestPrediction.recommendation}
                </p>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                  Key Contributing Factors
                </span>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {latestPrediction.contributingFactors?.map((f, i) => (
                    <li key={i} className="flex items-center gap-2 p-2 bg-slate-950/40 rounded-lg border border-slate-800/60">
                      <ChevronRight className="w-4 h-4 text-purple-400 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
              No AI predictions recorded yet. Click "Run AI Analysis" above.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default WebsiteDetails;
