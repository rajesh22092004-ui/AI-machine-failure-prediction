import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  Filter,
  RefreshCw,
  Clock,
  Globe,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  ArrowRight,
  Info,
  Calendar,
  X,
} from 'lucide-react';
import failureService from '../services/failureService';
import toast from 'react-hot-toast';

const ErrorMonitoring = () => {
  const [failures, setFailures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [errorTypeFilter, setErrorTypeFilter] = useState('all');
  const [selectedIncident, setSelectedIncident] = useState(null);

  const fetchFailures = useCallback(async () => {
    try {
      setLoading(true);
      const res = await failureService.getFailures({
        status: statusFilter,
        errorType: errorTypeFilter,
      });
      setFailures(res.failures || []);
    } catch (err) {
      toast.error('Failed to retrieve failure incidents');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, errorTypeFilter]);

  useEffect(() => {
    fetchFailures();
  }, [fetchFailures]);

  const getErrorTypeBadge = (type) => {
    switch (type) {
      case 'HTTP_ERROR':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            HTTP Error
          </span>
        );
      case 'TIMEOUT':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Connection Timeout
          </span>
        );
      case 'DNS_ERROR':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">
            DNS Resolution Failed
          </span>
        );
      case 'SSL_ERROR':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">
            SSL Certificate Error
          </span>
        );
      case 'CONNECTION_REFUSED':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
            Connection Refused
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-300 border border-slate-700">
            {type || 'Network Error'}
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
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-mono font-bold border shadow-sm ${colorClass}`}>
        <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
        {label}
      </span>
    );
  };

  const ongoingCount = failures.filter((f) => f.incidentStatus === 'ongoing').length;
  const resolvedCount = failures.filter((f) => f.incidentStatus === 'resolved').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <AlertTriangle className="w-7 h-7 text-rose-500" />
            <span>Error & Failure Center</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time tracking of HTTP errors, connection timeouts, SSL defects, and grouped downtime incidents
          </p>
        </div>

        <button
          onClick={fetchFailures}
          className="p-2.5 text-slate-300 hover:text-white bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl flex items-center gap-2 text-xs font-semibold shadow-md transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
          <span>Refresh Failures</span>
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase">
            <span>Active Outages</span>
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400">
              <ShieldAlert className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-rose-400">{ongoingCount}</span>
            <span className="text-xs text-slate-500">Unresolved incidents</span>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase">
            <span>Resolved Incidents</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-400">{resolvedCount}</span>
            <span className="text-xs text-slate-500">Recovered automatically</span>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase">
            <span>Total Recorded Failures</span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">{failures.length}</span>
            <span className="text-xs text-slate-500">Grouped events</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Status Filter */}
          <div className="flex items-center gap-2 bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300 transition">
            <Filter className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-slate-200 font-medium focus:outline-none cursor-pointer pr-1"
            >
              <option value="all" className="bg-slate-900 text-slate-100 py-1.5">All Incidents</option>
              <option value="ongoing" className="bg-slate-900 text-rose-400 py-1.5">Active Outages Only</option>
              <option value="resolved" className="bg-slate-900 text-emerald-400 py-1.5">Resolved Only</option>
            </select>
          </div>

          {/* Error Type Filter */}
          <div className="flex items-center gap-2 bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300 transition">
            <AlertTriangle className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
            <select
              value={errorTypeFilter}
              onChange={(e) => setErrorTypeFilter(e.target.value)}
              className="bg-transparent text-slate-200 font-medium focus:outline-none cursor-pointer pr-1"
            >
              <option value="all" className="bg-slate-900 text-slate-100 py-1.5">All Error Types</option>
              <option value="HTTP_ERROR" className="bg-slate-900 text-rose-400 py-1.5">HTTP Errors (4xx, 5xx)</option>
              <option value="TIMEOUT" className="bg-slate-900 text-amber-400 py-1.5">Timeouts</option>
              <option value="DNS_ERROR" className="bg-slate-900 text-orange-400 py-1.5">DNS Failures</option>
              <option value="SSL_ERROR" className="bg-slate-900 text-purple-400 py-1.5">SSL Certificate Failures</option>
              <option value="CONNECTION_REFUSED" className="bg-slate-900 text-red-400 py-1.5">Connection Refused</option>
            </select>
          </div>
        </div>
      </div>

      {/* Failure Incidents Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        {loading ? (
          <div className="p-12 text-center">
            <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-sm text-slate-400">Scanning failure telemetry...</p>
          </div>
        ) : failures.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">No Active Incidents Detected</h3>
            <p className="text-xs text-slate-400 max-w-sm">
              All monitored website targets are responding normally with no HTTP 5xx errors or network timeouts.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/50 text-slate-400 text-xs uppercase font-semibold border-b border-slate-800 tracking-wider">
                <tr>
                  <th className="px-6 py-4">Target Website</th>
                  <th className="px-6 py-4">Error Type</th>
                  <th className="px-6 py-4">HTTP Status</th>
                  <th className="px-6 py-4">Incident Status</th>
                  <th className="px-6 py-4">Downtime Duration</th>
                  <th className="px-6 py-4">Started At</th>
                  <th className="px-6 py-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {failures.map((incident) => (
                  <tr
                    key={incident._id}
                    className="hover:bg-slate-800/40 transition cursor-pointer group"
                    onClick={() => setSelectedIncident(incident)}
                  >
                    {/* Website */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-slate-800 text-rose-400 border border-slate-700">
                          <Globe className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-white group-hover:text-indigo-400 transition">
                            {incident.websiteId?.name || 'Monitored Target'}
                          </p>
                          <p className="text-xs text-slate-400 font-mono truncate max-w-xs">
                            {incident.websiteId?.url || '—'}
                          </p>
                          <p className="text-xs text-rose-400/90 font-mono mt-0.5 max-w-sm truncate">
                            {incident.errorMessage}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Error Type */}
                    <td className="px-6 py-4">
                      {getErrorTypeBadge(incident.errorType)}
                    </td>

                    {/* Status Code */}
                    <td className="px-6 py-4 font-mono font-bold text-sm">
                      {getStatusCodeBadge(incident.statusCode)}
                    </td>

                    {/* Incident Status */}
                    <td className="px-6 py-4">
                      {incident.incidentStatus === 'ongoing' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
                          OUTAGE ACTIVE
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Resolved
                        </span>
                      )}
                    </td>

                    {/* Duration */}
                    <td className="px-6 py-4 text-xs font-mono text-slate-300">
                      {incident.incidentStatus === 'resolved'
                        ? `${incident.duration || 0}s`
                        : `${Math.round(
                            (Date.now() - new Date(incident.startedAt).getTime()) / 1000
                          )}s (ongoing)`}
                    </td>

                    {/* Started At */}
                    <td className="px-6 py-4 text-xs text-slate-400">
                      {new Date(incident.startedAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>

                    {/* Action */}
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedIncident(incident);
                        }}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition inline-flex items-center gap-1"
                      >
                        <Info className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Incident Details Inspection Modal */}
      {selectedIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl shadow-black/70">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/40">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Failure Incident Diagnosis</h3>
                  <p className="text-xs text-slate-400">
                    Incident ID: <span className="font-mono text-slate-300">{selectedIncident._id}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedIncident(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="p-4 bg-rose-950/30 border border-rose-800/40 rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-400 uppercase tracking-wider">
                    Error Message & Diagnostics
                  </span>
                  {selectedIncident.statusCode && (
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-rose-900/60 text-rose-300 border border-rose-700/50">
                      HTTP {selectedIncident.statusCode}
                    </span>
                  )}
                </div>
                <p className="text-sm font-medium text-slate-200 mt-2 leading-relaxed font-mono">
                  {selectedIncident.errorMessage}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
                  <span className="text-slate-400">Target Website</span>
                  <p className="font-semibold text-white mt-1">
                    {selectedIncident.websiteId?.name || 'Target'}
                  </p>
                </div>
                <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
                  <span className="text-slate-400">Failure Type</span>
                  <p className="font-semibold text-white mt-1">{selectedIncident.errorType}</p>
                </div>
                <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
                  <span className="text-slate-400">Consecutive Failed Pings</span>
                  <p className="font-semibold text-amber-400 mt-1 font-mono">
                    {selectedIncident.consecutiveFailureCount || 1} checks failed
                  </p>
                </div>
                <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
                  <span className="text-slate-400">Duration</span>
                  <p className="font-semibold text-white mt-1 font-mono">
                    {selectedIncident.incidentStatus === 'resolved'
                      ? `${selectedIncident.duration} seconds`
                      : 'Ongoing Outage'}
                  </p>
                </div>
                <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
                  <span className="text-slate-400">Incident Started</span>
                  <p className="font-semibold text-white mt-1">
                    {new Date(selectedIncident.startedAt).toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
                  <span className="text-slate-400">Recovery Timestamp</span>
                  <p className="font-semibold text-white mt-1">
                    {selectedIncident.recoveredAt
                      ? new Date(selectedIncident.recoveredAt).toLocaleString()
                      : 'Not recovered yet'}
                  </p>
                </div>
                <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl col-span-2">
                  <span className="text-slate-400">Last Successful Check</span>
                  <p className="font-semibold text-emerald-400 mt-1">
                    {selectedIncident.websiteId?.lastSuccessfulCheckAt
                      ? new Date(selectedIncident.websiteId.lastSuccessfulCheckAt).toLocaleString()
                      : 'Never verified online before this incident'}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end">
                <button
                  onClick={() => setSelectedIncident(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition"
                >
                  Close Inspection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ErrorMonitoring;
