import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Globe,
  Plus,
  Search,
  Filter,
  ExternalLink,
  Edit2,
  Trash2,
  Play,
  Pause,
  Activity,
  ArrowUpDown,
  RefreshCw,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Zap,
  ArrowUpRight,
} from 'lucide-react';
import websiteService from '../services/websiteService';
import monitoringService from '../services/monitoringService';
import AddWebsiteModal from '../components/websites/AddWebsiteModal';
import EditWebsiteModal from '../components/websites/EditWebsiteModal';
import DeleteConfirmModal from '../components/websites/DeleteConfirmModal';
import toast from 'react-hot-toast';

const Websites = () => {
  const [websites, setWebsites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [riskFilter, setRiskFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name_asc');

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedWebsite, setSelectedWebsite] = useState(null);
  const [checkingId, setCheckingId] = useState(null);

  const fetchWebsites = useCallback(async () => {
    try {
      setLoading(true);
      const res = await websiteService.getWebsites({
        search,
        status: statusFilter,
        risk: riskFilter,
        sort: sortBy,
      });
      setWebsites(res.websites || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to fetch websites');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, riskFilter, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchWebsites();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchWebsites]);

  const handleCheckNow = async (website) => {
    try {
      setCheckingId(website._id);
      toast.loading(`Probing ${website.name}...`, { id: `check-${website._id}` });
      const res = await monitoringService.triggerCheck(website._id);
      if (res.result.isOnline) {
        toast.success(`Online: HTTP ${res.result.statusCode} (${res.result.responseTime}ms)`, {
          id: `check-${website._id}`,
        });
      } else {
        toast.error(`Error detected: ${res.result.errorType || 'Failed'} (${res.result.errorMessage})`, {
          id: `check-${website._id}`,
        });
      }
      fetchWebsites();
    } catch (err) {
      toast.error('Health check probe failed', { id: `check-${website._id}` });
    } finally {
      setCheckingId(null);
    }
  };

  const handleToggleMonitoring = async (website) => {
    try {
      const updatedStatus = !website.isActive;
      const res = await websiteService.updateWebsite(website._id, {
        isActive: updatedStatus,
      });
      toast.success(
        updatedStatus
          ? `Monitoring resumed for ${website.name}`
          : `Monitoring paused for ${website.name}`
      );
      setWebsites((prev) =>
        prev.map((w) => (w._id === website._id ? res.website : w))
      );
    } catch (err) {
      toast.error('Failed to update monitoring status');
    }
  };

  const getStatusBadge = (status, isActive) => {
    if (!isActive || status === 'paused') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400 border border-slate-700">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
          Paused
        </span>
      );
    }

    switch (status) {
      case 'online':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Online
          </span>
        );
      case 'offline':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
            Offline
          </span>
        );
      case 'slow':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
            Slow
          </span>
        );
      case 'degraded':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-500/10 text-orange-400 border border-orange-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-400"></span>
            Degraded
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-700/50 text-slate-400 border border-slate-700">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
            Untested
          </span>
        );
    }
  };

  const getRiskBadge = (risk) => {
    switch (risk) {
      case 'High':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
            HIGH
          </span>
        );
      case 'Medium':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
            MED
          </span>
        );
      case 'Low':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            LOW
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-500 border border-slate-700/50">
            N/A
          </span>
        );
    }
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
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-bold border shadow-sm ${colorClass}`}>
        <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
        {label}
      </span>
    );
  };

  const formatResponseTime = (ms) => {
    if (ms === null || ms === undefined) return '—';
    let color = 'text-emerald-400';
    if (ms > 3000) color = 'text-amber-400';
    if (ms > 5000) color = 'text-rose-400';
    return <span className={`font-mono font-medium ${color}`}>{ms} ms</span>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Monitored Websites
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage target endpoints, view real-time latency, uptime, and AI failure risk
          </p>
        </div>
        <button
          onClick={() => setIsAddOpen(true)}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Website</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-lg">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search websites by name or URL..."
            className="w-full pl-10 pr-4 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-white text-sm placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Status Filter */}
          <div className="flex items-center gap-2 bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300 transition">
            <Filter className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-slate-200 font-medium focus:outline-none cursor-pointer pr-1"
            >
              <option value="all" className="bg-slate-900 text-slate-100 py-1.5">All Statuses</option>
              <option value="online" className="bg-slate-900 text-emerald-400 py-1.5">Online</option>
              <option value="offline" className="bg-slate-900 text-rose-400 py-1.5">Offline</option>
              <option value="slow" className="bg-slate-900 text-amber-400 py-1.5">Slow</option>
              <option value="degraded" className="bg-slate-900 text-orange-400 py-1.5">Degraded</option>
              <option value="paused" className="bg-slate-900 text-slate-400 py-1.5">Paused</option>
              <option value="unknown" className="bg-slate-900 text-slate-300 py-1.5">Untested</option>
            </select>
          </div>

          {/* Risk Filter */}
          <div className="flex items-center gap-2 bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300 transition">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="bg-transparent text-slate-200 font-medium focus:outline-none cursor-pointer pr-1"
            >
              <option value="all" className="bg-slate-900 text-slate-100 py-1.5">All AI Risks</option>
              <option value="High" className="bg-slate-900 text-rose-400 py-1.5">High Risk</option>
              <option value="Medium" className="bg-slate-900 text-amber-400 py-1.5">Medium Risk</option>
              <option value="Low" className="bg-slate-900 text-emerald-400 py-1.5">Low Risk</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="flex items-center gap-2 bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300 transition">
            <ArrowUpDown className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-slate-200 font-medium focus:outline-none cursor-pointer pr-1"
            >
              <option value="name_asc" className="bg-slate-900 text-slate-100 py-1.5">Name (A-Z)</option>
              <option value="name_desc" className="bg-slate-900 text-slate-100 py-1.5">Name (Z-A)</option>
              <option value="response_time" className="bg-slate-900 text-slate-100 py-1.5">Response Time</option>
              <option value="uptime" className="bg-slate-900 text-slate-100 py-1.5">Uptime %</option>
              <option value="risk" className="bg-slate-900 text-slate-100 py-1.5">Failure Risk</option>
              <option value="last_checked" className="bg-slate-900 text-slate-100 py-1.5">Last Checked</option>
            </select>
          </div>

          <button
            onClick={fetchWebsites}
            className="p-2 text-slate-400 hover:text-white rounded-xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Table / Cards */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        {loading ? (
          <div className="p-12 text-center">
            <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-sm text-slate-400">Loading website telemetry...</p>
          </div>
        ) : websites.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-3">
              <Globe className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">No Websites Found</h3>
            <p className="text-xs text-slate-400 max-w-sm mb-4">
              {search || statusFilter !== 'all' || riskFilter !== 'all'
                ? 'No monitored websites match the active filters or search terms.'
                : 'Get started by adding your first public website to monitor.'}
            </p>
            <button
              onClick={() => setIsAddOpen(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition"
            >
              Add Website Now
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/50 text-slate-400 text-xs uppercase font-semibold border-b border-slate-800 tracking-wider">
                <tr>
                  <th className="px-5 py-4">Website</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-4">HTTP Status</th>
                  <th className="px-4 py-4">Response Time</th>
                  <th className="px-4 py-4">Uptime (24h)</th>
                  <th className="px-4 py-4">AI Risk</th>
                  <th className="px-4 py-4">Last Checked</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {websites.map((website) => (
                  <tr
                    key={website._id}
                    className="hover:bg-slate-800/40 transition group"
                  >
                    {/* Website Name & URL */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-slate-800/80 text-indigo-400 border border-slate-700/60 group-hover:border-indigo-500/30 transition">
                          <Globe className="w-4 h-4" />
                        </div>
                        <div>
                          <Link
                            to={`/websites/${website._id}`}
                            className="font-semibold text-white hover:text-indigo-400 transition flex items-center gap-1.5"
                          >
                            <span>{website.name}</span>
                          </Link>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-slate-400 font-mono truncate max-w-xs">
                              {website.url}
                            </span>
                            <a
                              href={website.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-slate-500 hover:text-indigo-400 transition"
                              title="Open original website in new tab"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="px-4 py-4">
                      {getStatusBadge(website.currentStatus, website.isActive)}
                    </td>

                    {/* HTTP Status Code */}
                    <td className="px-4 py-4">
                      {getStatusCodeBadge(website.lastStatusCode)}
                    </td>

                    {/* Latency */}
                    <td className="px-4 py-4">
                      {formatResponseTime(website.lastResponseTime)}
                    </td>

                    {/* Uptime */}
                    <td className="px-4 py-4 font-mono font-medium text-slate-200">
                      {website.lastCheckedAt ? `${website.uptimePercentage ?? 100}%` : '—'}
                    </td>

                    {/* AI Risk */}
                    <td className="px-4 py-4">
                      {getRiskBadge(website.failureRisk)}
                    </td>

                    {/* Last Checked */}
                    <td className="px-4 py-4 text-xs text-slate-400">
                      {website.lastCheckedAt
                        ? new Date(website.lastCheckedAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })
                        : 'Never checked'}
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Details */}
                        <Link
                          to={`/websites/${website._id}`}
                          className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition inline-flex items-center gap-1 border border-slate-700/80 mr-1 shadow-sm"
                          title="View analytics and monitoring history"
                        >
                          <span>Details</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>

                        {/* Check Now */}
                        <button
                          onClick={() => handleCheckNow(website)}
                          disabled={checkingId === website._id}
                          className="p-2 rounded-lg text-indigo-400 hover:text-white hover:bg-indigo-600/20 border border-slate-800 hover:border-indigo-500/30 transition disabled:opacity-50"
                          title="Run immediate health check"
                        >
                          {checkingId === website._id ? (
                            <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <Zap className="w-4 h-4" />
                          )}
                        </button>

                        {/* Pause / Resume */}
                        <button
                          onClick={() => handleToggleMonitoring(website)}
                          className={`p-2 rounded-lg transition border ${
                            website.isActive
                              ? 'text-slate-400 hover:text-amber-400 hover:bg-amber-500/10 border-slate-800 hover:border-amber-500/30'
                              : 'text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 border-emerald-500/30'
                          }`}
                          title={website.isActive ? 'Pause monitoring' : 'Resume monitoring'}
                        >
                          {website.isActive ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4" />
                          )}
                        </button>

                        {/* Edit */}
                        <button
                          onClick={() => {
                            setSelectedWebsite(website);
                            setIsEditOpen(true);
                          }}
                          className="p-2 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 border border-slate-800 hover:border-indigo-500/30 transition"
                          title="Edit website"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>

                        {/* Delete */}
                        <button
                          onClick={() => {
                            setSelectedWebsite(website);
                            setIsDeleteOpen(true);
                          }}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-slate-800 hover:border-rose-500/30 transition"
                          title="Delete website"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <AddWebsiteModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onWebsiteAdded={(newSite) => setWebsites((prev) => [newSite, ...prev])}
      />

      <EditWebsiteModal
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setSelectedWebsite(null);
        }}
        website={selectedWebsite}
        onWebsiteUpdated={(updatedSite) =>
          setWebsites((prev) =>
            prev.map((w) => (w._id === updatedSite._id ? updatedSite : w))
          )
        }
      />

      <DeleteConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => {
          setIsDeleteOpen(false);
          setSelectedWebsite(null);
        }}
        website={selectedWebsite}
        onWebsiteDeleted={(deletedId) =>
          setWebsites((prev) => prev.filter((w) => w._id !== deletedId))
        }
      />
    </div>
  );
};

export default Websites;
