import React, { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  Globe,
  Activity,
  AlertTriangle,
  Clock,
  ShieldCheck,
  TrendingUp,
  BrainCircuit,
  Zap,
  ArrowUpRight,
  RefreshCw,
  Plus,
  ShieldAlert,
  Server,
  Layers,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import dashboardService from '../services/dashboardService';
import logService from '../services/logService';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  Online: '#10b981',
  Offline: '#ef4444',
  Slow: '#f59e0b',
  Degraded: '#f97316',
  Paused: '#64748b',
  Untested: '#94a3b8',
};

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
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-mono font-bold border shadow-sm ${colorClass}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
      {label}
    </span>
  );
};

const Dashboard = () => {
  const { user } = useSelector((state) => state.auth);
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [websiteStatus, setWebsiteStatus] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('24h');

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const [sumRes, anaRes, statRes, logsRes] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getAnalytics({ timeRange }),
        dashboardService.getWebsiteStatus(),
        logService.getLogs({ limit: 8 }),
      ]);
      setSummary(sumRes.summary || {});
      setAnalytics(anaRes.analytics || {});
      setWebsiteStatus(statRes.websites || []);
      setRecentLogs(logsRes.logs || []);
    } catch (err) {
      toast.error('Failed to load dashboard telemetry');
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-indigo-950/70 via-purple-950/40 to-slate-900 border border-indigo-500/20 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold px-2.5 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Real-Time Synthetic Telemetry Active
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Welcome back, {user?.name || 'Engineer'}
          </h1>
          <p className="text-slate-400 text-sm mt-1 max-w-xl">
            Live multi-website health monitoring, automated failure detection, and Scikit-Learn predictive modeling.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={fetchDashboardData}
            className="p-2.5 text-slate-300 hover:text-white bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-xl text-xs font-semibold shadow-md transition flex items-center gap-1.5"
            title="Refresh Metrics"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <Link
            to="/websites"
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Target</span>
          </Link>
        </div>
      </div>

      {/* 8 Main Overview KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* 1. Total Websites */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Total Targets
            </span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
              <Globe className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
              {summary?.totalWebsites ?? 0}
            </span>
            <span className="text-[11px] text-slate-500">Configured</span>
          </div>
        </div>

        {/* 2. Online Websites */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Online
            </span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-400 font-mono">
              {summary?.onlineWebsites ?? 0}
            </span>
            <span className="text-[11px] text-slate-500">Healthy pings</span>
          </div>
        </div>

        {/* 3. Offline Websites */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Offline
            </span>
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-rose-400 font-mono">
              {summary?.offlineWebsites ?? 0}
            </span>
            <span className="text-[11px] text-slate-500">Down now</span>
          </div>
        </div>

        {/* 4. Slow Websites */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Slow / Degraded
            </span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-amber-400 font-mono">
              {summary?.slowWebsites ?? 0}
            </span>
            <span className="text-[11px] text-slate-500">&gt; 3,000ms</span>
          </div>
        </div>

        {/* 5. High AI Risk */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              High AI Risk
            </span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <BrainCircuit className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-purple-400 font-mono">
              {summary?.highRiskWebsites ?? 0}
            </span>
            <span className="text-[11px] text-slate-500">Failure imminent</span>
          </div>
        </div>

        {/* 6. Average Response Time */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Avg Response Time
            </span>
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-cyan-400 font-mono">
              {summary?.averageResponseTime ?? 0}
            </span>
            <span className="text-[11px] text-slate-500">ms</span>
          </div>
        </div>

        {/* 7. Overall Uptime */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Overall Uptime
            </span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-400 font-mono">
              {summary?.overallUptime ?? 100}%
            </span>
            <span className="text-[11px] text-slate-500">Rolling 24h</span>
          </div>
        </div>

        {/* 8. Total Failure Incidents */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Failure Incidents
            </span>
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
              {summary?.totalFailureIncidents ?? 0}
            </span>
            <span className="text-[11px] text-slate-500">Recorded</span>
          </div>
        </div>
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Latency Time-Series Chart (Spans 2 columns) */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-400" />
                <span>Response Time & Latency Trend</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Time-series response latency in milliseconds across all monitored websites
              </p>
            </div>
            <div className="flex items-center gap-1 bg-slate-950/60 border border-slate-800 rounded-xl p-1 text-xs">
              {['24h', '7d', '30d'].map((r) => (
                <button
                  key={r}
                  onClick={() => setTimeRange(r)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition ${
                    timeRange === r
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            {analytics?.latencyTrend && analytics.latencyTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.latencyTrend}>
                  <defs>
                    <linearGradient id="latencyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.4} />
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
                    fillOpacity={1}
                    fill="url(#latencyGrad)"
                    name="Response Time (ms)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No latency data points recorded yet. Checks will populate automatically.
              </div>
            )}
          </div>
        </div>

        {/* Website Status Distribution (Donut Chart) */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-400" />
              <span>Target Status Breakdown</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Current operational distribution of configured endpoints
            </p>
          </div>

          <div className="h-48 w-full my-auto">
            {analytics?.statusDistribution && analytics.statusDistribution.some((s) => s.value > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.statusDistribution}
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {analytics.statusDistribution.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={STATUS_COLORS[entry.name] || '#64748b'}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      borderColor: '#334155',
                      borderRadius: '0.75rem',
                      fontSize: '0.75rem',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                Add websites to display status breakdown.
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1 pt-3 border-t border-slate-800 text-[11px] text-slate-400">
            {analytics?.statusDistribution?.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: STATUS_COLORS[item.name] || '#64748b' }}
                ></span>
                <span>{item.name}: {item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Second Row of Charts: AI Risk & Error Frequency */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* AI Risk Distribution Bar Chart */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-purple-400" />
            <span>AI Failure Risk Distribution</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Website distribution categorized by predictive failure probability
          </p>

          <div className="h-52 w-full mt-4">
            {analytics?.riskDistribution ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.riskDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      borderColor: '#334155',
                      borderRadius: '0.75rem',
                      fontSize: '0.75rem',
                    }}
                  />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {analytics.riskDistribution.map((entry, index) => (
                      <Cell key={`risk-cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : null}
          </div>
        </div>

        {/* Error Frequency Bar Chart */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <span>Error Frequency by Defect Category</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Breakdown of HTTP status failures, timeouts, and network connection faults
          </p>

          <div className="h-52 w-full mt-4">
            {analytics?.errorFrequency ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.errorFrequency}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="type" stroke="#94a3b8" fontSize={10} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      borderColor: '#334155',
                      borderRadius: '0.75rem',
                      fontSize: '0.75rem',
                    }}
                  />
                  <Bar dataKey="count" fill="#f43f5e" radius={[6, 6, 0, 0]} name="Errors" />
                </BarChart>
              </ResponsiveContainer>
            ) : null}
          </div>
        </div>
      </div>

      {/* Recent Monitored Websites Quick Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-indigo-400" />
              <span>Target Endpoints Telemetry</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Latest health status, ping latency, and AI risk across monitored targets
            </p>
          </div>
          <Link
            to="/websites"
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition"
          >
            <span>View All Targets</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {websiteStatus.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No websites monitored yet. Click "Add Target" above to start.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/40 text-slate-400 text-xs uppercase font-semibold border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Website</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">HTTP Status</th>
                  <th className="px-4 py-3">Response Time</th>
                  <th className="px-4 py-3">Uptime</th>
                  <th className="px-4 py-3">AI Risk</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {websiteStatus.map((site) => (
                  <tr key={site._id} className="hover:bg-slate-800/40 transition">
                    <td className="px-4 py-3 font-semibold text-white">
                      <Link
                        to={`/websites/${site._id}`}
                        className="hover:text-indigo-400 transition"
                      >
                        {site.name}
                      </Link>
                      <p className="text-xs text-slate-400 font-mono truncate max-w-xs">
                        {site.url}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="capitalize text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                        {site.currentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {getStatusCodeBadge(site.lastStatusCode)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {site.lastResponseTime ? `${site.lastResponseTime} ms` : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">
                      {site.uptimePercentage ?? 100}%
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                        site.failureRisk === 'High'
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          : site.failureRisk === 'Medium'
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : site.failureRisk === 'Low'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                        {site.failureRisk && site.failureRisk !== 'Unknown' ? site.failureRisk : 'Untested'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/websites/${site._id}`}
                        className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition inline-flex items-center gap-1"
                      >
                        <span>Details</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Live Telemetry Requests Stream */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Live Health Check Requests Stream</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Real-time HTTP status codes and response metrics recorded across all target requests
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Real-time Feed
          </span>
        </div>

        {recentLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No request checks recorded yet. Run a check or wait for the cron cycle.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/40 text-slate-400 text-xs uppercase font-semibold border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Target Endpoint</th>
                  <th className="px-4 py-3">HTTP Status Code</th>
                  <th className="px-4 py-3">Latency</th>
                  <th className="px-4 py-3">Check Result</th>
                  <th className="px-4 py-3">Diagnostics</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 font-mono text-xs">
                {recentLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-800/40 transition">
                    <td className="px-4 py-3 text-slate-400 font-sans">
                      {new Date(log.checkedAt).toLocaleTimeString()}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-200 truncate max-w-xs">
                      {log.url}
                    </td>
                    <td className="px-4 py-3">
                      {getStatusCodeBadge(log.statusCode)}
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {log.responseTime} ms
                    </td>
                    <td className="px-4 py-3 font-sans">
                      {log.isOnline ? (
                        <span className="text-emerald-400 font-semibold inline-flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                          Online
                        </span>
                      ) : (
                        <span className="text-rose-400 font-semibold inline-flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                          {log.errorType || 'Failed'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-sans text-slate-400 truncate max-w-xs">
                      {log.errorMessage || 'HTTP 200 OK — Successful Response'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
