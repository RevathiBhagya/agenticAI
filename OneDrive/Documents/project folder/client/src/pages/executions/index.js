import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import ProtectedRoute from '../../components/ProtectedRoute';
import AppShell from '../../components/AppShell';
import api from '../../services/api';
import { getSocket } from '../../services/socket';
import {
  PlayCircle,
  Clock,
  CheckCircle2,
  AlertTriangle,
  PauseCircle,
  XCircle,
  RefreshCw,
  Search,
  Filter,
  ArrowRight,
  Loader2,
  Bot
} from 'lucide-react';

export default function ExecutionsListPage() {
  const [executions, setExecutions] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchExecutions = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/executions', { params: { status: statusFilter || undefined } });
      setExecutions(res.data.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchExecutions();

    // Subscribe to live execution broadcasts
    const socket = getSocket();
    if (socket) {
      const handleStream = (data) => {
        setExecutions(prev => {
          const idx = prev.findIndex(item => (item._id || item.id) === data.executionId);
          if (idx !== -1) {
            const updated = [...prev];
            updated[idx] = { ...updated[idx], ...data, status: data.status || updated[idx].status };
            return updated;
          }
          return prev;
        });
      };
      socket.on('executions:stream', handleStream);
      return () => socket.off('executions:stream', handleStream);
    }
  }, [statusFilter]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'COMPLETED':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> COMPLETED</span>;
      case 'RUNNING':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 flex items-center gap-1.5 animate-pulse"><Loader2 className="w-3.5 h-3.5 animate-spin" /> RUNNING</span>;
      case 'FAILED':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 flex items-center gap-1.5"><XCircle className="w-3.5 h-3.5" /> FAILED</span>;
      case 'PAUSED':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/30 flex items-center gap-1.5"><PauseCircle className="w-3.5 h-3.5" /> PAUSED</span>;
      case 'CANCELLED':
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5"><XCircle className="w-3.5 h-3.5" /> CANCELLED</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center gap-1.5">PENDING</span>;
    }
  };

  return (
    <ProtectedRoute>
      <AppShell title="Executions & Agent Timelines" subtitle="Live stream of multi-agent runs, recovery events, and performance audits">
        <div className="p-8 space-y-6 max-w-7xl mx-auto">
          {/* Filters & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-800 dark:text-slate-200 outline-hidden font-medium shadow-xs"
              >
                <option value="">All Statuses</option>
                <option value="RUNNING">Running</option>
                <option value="COMPLETED">Completed</option>
                <option value="FAILED">Failed</option>
                <option value="PAUSED">Paused</option>
                <option value="CANCELLED">Cancelled</option>
              </select>

              <button
                onClick={fetchExecutions}
                className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white text-slate-500 dark:text-slate-400 shadow-xs"
                title="Refresh Executions"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              Socket.IO Real-time Synchronization Active
            </div>
          </div>

          {/* Table Container */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden backdrop-blur-sm shadow-xs dark:shadow-md transition-colors duration-200">
            {isLoading ? (
              <div className="p-12 text-center">
                <Loader2 className="w-8 h-8 animate-spin text-cyan-600 dark:text-cyan-400 mx-auto" />
                <p className="text-xs text-slate-500 mt-2">Loading execution runs...</p>
              </div>
            ) : executions.length === 0 ? (
              <div className="p-16 text-center text-slate-500">
                <PlayCircle className="w-10 h-10 mx-auto text-slate-400 dark:text-slate-600 mb-3" />
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-300">No Executions Recorded</h3>
                <p className="text-xs text-slate-500 mt-1">Run any workflow or prompt graph to generate live agent telemetry.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                  <thead className="bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-mono">
                    <tr>
                      <th className="py-3.5 px-5">Workflow Name</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5">Steps / Plan</th>
                      <th className="py-3.5 px-5">Duration</th>
                      <th className="py-3.5 px-5">Orchestrator</th>
                      <th className="py-3.5 px-5">Started At</th>
                      <th className="py-3.5 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {executions.map((item) => {
                      const id = item._id || item.id;
                      return (
                        <tr key={id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group">
                          <td className="py-4 px-5">
                            <div className="font-semibold text-slate-900 dark:text-slate-200 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors">
                              {item.workflowName || 'Workflow Execution'}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 dark:text-slate-500 mt-0.5">ID: {id}</div>
                          </td>
                          <td className="py-4 px-5">{getStatusBadge(item.status)}</td>
                          <td className="py-4 px-5 font-mono text-[11px]">
                            {item.totalSteps ? `${item.stepIndex || item.totalSteps}/${item.totalSteps} steps` : 'Planning'}
                          </td>
                          <td className="py-4 px-5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {item.duration ? `${(item.duration / 1000).toFixed(2)}s` : '—'}
                          </td>
                          <td className="py-4 px-5 font-mono text-[10px]">
                            <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/20">
                              LangGraph
                            </span>
                          </td>
                          <td className="py-4 px-5 font-mono text-slate-500 dark:text-slate-400 text-[11px]">
                            {new Date(item.startTime || item.createdAt).toLocaleTimeString()}
                          </td>
                          <td className="py-4 px-5 text-right">
                            <Link
                              href={`/executions/${id}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-600/20 dark:hover:bg-indigo-600/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-xs font-semibold transition-all"
                            >
                              <span>View Timeline</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </AppShell>
    </ProtectedRoute>
  );
}
