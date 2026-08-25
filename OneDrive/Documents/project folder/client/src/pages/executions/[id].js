import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import ProtectedRoute from '../../components/ProtectedRoute';
import AppShell from '../../components/AppShell';
import api from '../../services/api';
import { subscribeToExecution } from '../../services/socket';
import {
  PlayCircle,
  Pause,
  Play,
  Square,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Loader2,
  Shield,
  Bot,
  Activity,
  Layers,
  Sparkles,
  RefreshCw,
  Sliders
} from 'lucide-react';

export default function ExecutionDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const [execution, setExecution] = useState(null);
  const [timelineLogs, setTimelineLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const timelineEndRef = useRef(null);

  const fetchExecutionDetails = async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      const [execRes, logsRes] = await Promise.all([
        api.get(`/executions/${id}`),
        api.get(`/executions/${id}/timeline`)
      ]);
      setExecution(execRes.data.data);
      setTimelineLogs(logsRes.data.data || []);
    } catch (e) {
      console.error('Failed to load execution:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchExecutionDetails();

    if (id && typeof id === 'string') {
      const unsubscribe = subscribeToExecution(
        id,
        (newEvent) => {
          setTimelineLogs((prev) => {
            if (prev.some(l => l._id === newEvent._id && l._id)) return prev;
            return [...prev, newEvent];
          });
        },
        (statusUpdate) => {
          setExecution((prev) => (prev ? { ...prev, ...statusUpdate } : statusUpdate));
        }
      );
      return unsubscribe;
    }
  }, [id]);

  useEffect(() => {
    timelineEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [timelineLogs]);

  const handlePause = async () => {
    try {
      setActionLoading(true);
      const res = await api.post(`/executions/${id}/pause`);
      setExecution(res.data.data);
    } catch (e) {
      alert(e.response?.data?.error?.message || e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleResume = async () => {
    try {
      setActionLoading(true);
      const res = await api.post(`/executions/${id}/resume`);
      setExecution(res.data.data);
    } catch (e) {
      alert(e.response?.data?.error?.message || e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to abort this execution run?')) return;
    try {
      setActionLoading(true);
      const res = await api.post(`/executions/${id}/cancel`);
      setExecution(res.data.data);
    } catch (e) {
      alert(e.response?.data?.error?.message || e.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Agent Badge Color Map
  const getAgentBadge = (agentName) => {
    switch (agentName?.toLowerCase()) {
      case 'planner':
        return <span className="px-2.5 py-0.5 rounded-md font-mono text-[10px] uppercase font-bold bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/30">PLANNER</span>;
      case 'execution':
        return <span className="px-2.5 py-0.5 rounded-md font-mono text-[10px] uppercase font-bold bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/30">EXECUTION</span>;
      case 'validation':
        return <span className="px-2.5 py-0.5 rounded-md font-mono text-[10px] uppercase font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">VALIDATION</span>;
      case 'recovery':
        return <span className="px-2.5 py-0.5 rounded-md font-mono text-[10px] uppercase font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">RECOVERY</span>;
      case 'monitoring':
      default:
        return <span className="px-2.5 py-0.5 rounded-md font-mono text-[10px] uppercase font-bold bg-pink-100 dark:bg-pink-500/20 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-500/30">MONITORING</span>;
    }
  };

  const getLevelColor = (level) => {
    switch (level) {
      case 'success': return 'border-emerald-200 dark:border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300';
      case 'error': return 'border-rose-200 dark:border-rose-500/40 bg-rose-50/70 dark:bg-rose-950/20 text-rose-800 dark:text-rose-300';
      case 'warning': return 'border-amber-200 dark:border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300';
      default: return 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-slate-800 dark:text-slate-300';
    }
  };

  if (isLoading || !execution) {
    return (
      <ProtectedRoute>
        <AppShell title="Execution Timeline">
          <div className="h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50 dark:bg-[#090d16]">
            <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
          </div>
        </AppShell>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <AppShell title="Live Multi-Agent Timeline" subtitle={`Run ID: ${id}`}>
        <div className="p-8 space-y-6 max-w-7xl mx-auto">
          {/* Top Execution Summary & Control Banner */}
          <div className="p-6 rounded-2xl bg-white dark:bg-[#0f172a]/90 border border-slate-200 dark:border-slate-800 shadow-md dark:shadow-xl flex flex-wrap items-center justify-between gap-6 backdrop-blur-md transition-colors duration-200">
            <div className="flex items-center gap-4 min-w-0">
              <Link
                href="/executions"
                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">{execution.workflowName}</h2>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    execution.status === 'COMPLETED' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30' :
                    execution.status === 'RUNNING' ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 animate-pulse' :
                    execution.status === 'PAUSED' ? 'bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/30' :
                    'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30'
                  }`}>
                    {execution.status}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono">
                  <span>Substrate: <strong className="text-cyan-600 dark:text-cyan-400">LangGraph (available)</strong></span>
                  <span>•</span>
                  <span>Confidence: <strong className="text-emerald-600 dark:text-emerald-400">{((execution.planConfidence || 1.0) * 100).toFixed(0)}%</strong></span>
                  <span>•</span>
                  <span>Duration: <strong className="text-slate-800 dark:text-slate-200">{execution.duration ? `${(execution.duration / 1000).toFixed(2)}s` : 'In progress'}</strong></span>
                </div>
              </div>
            </div>

            {/* Run Lifecycle Action Controls (Pause / Resume / Cancel) */}
            <div className="flex items-center gap-3">
              {execution.status === 'RUNNING' && (
                <button
                  onClick={handlePause}
                  disabled={actionLoading}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 dark:bg-purple-600/20 dark:hover:bg-purple-600/30 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/40 text-xs font-semibold transition-all"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </button>
              )}

              {execution.status === 'PAUSED' && (
                <button
                  onClick={handleResume}
                  disabled={actionLoading}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-600/20 dark:hover:bg-emerald-600/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/40 text-xs font-semibold transition-all"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Resume</span>
                </button>
              )}

              {['RUNNING', 'PAUSED', 'PENDING'].includes(execution.status) && (
                <button
                  onClick={handleCancel}
                  disabled={actionLoading}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-600/20 dark:hover:bg-rose-600/30 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/40 text-xs font-semibold transition-all"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Cancel Run</span>
                </button>
              )}

              <button
                onClick={fetchExecutionDetails}
                className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white shadow-xs"
                title="Refresh logs"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Agent Event Timeline */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 backdrop-blur-sm space-y-4 shadow-xs dark:shadow-md transition-colors duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Live Agent Stream</h3>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-500">{timelineLogs.length} Events Recorded</span>
            </div>

            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
              {timelineLogs.length === 0 ? (
                <div className="text-center py-12 text-slate-400 dark:text-slate-500 text-xs font-mono">
                  Waiting for initial planner step events...
                </div>
              ) : (
                timelineLogs.map((log, index) => (
                  <div
                    key={log._id || log.id || index}
                    className={`p-4 rounded-xl border transition-all ${getLevelColor(log.level)}`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-1.5">
                      <div className="flex items-center gap-2.5">
                        {getAgentBadge(log.agent)}
                        {log.nodeId && (
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            [{log.nodeId}]
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(log.timestamp || Date.now()).toLocaleTimeString()}
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed font-sans mt-1">{log.message}</p>

                    {/* Metadata Drawer / JSON payload */}
                    {log.metadata && Object.keys(log.metadata).length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800/60">
                        <pre className="p-2.5 rounded-lg bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 text-[10px] font-mono text-slate-800 dark:text-slate-300 overflow-x-auto">
                          {JSON.stringify(log.metadata, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                ))
              )}
              <div ref={timelineEndRef} />
            </div>
          </div>

          {/* Step Outputs & Error Diagnostics Card */}
          {execution.error && (
            <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-500/40">
              <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-sm mb-2">
                <AlertTriangle className="w-4 h-4" />
                <span>Escalated Failure Diagnostic</span>
              </div>
              <pre className="p-3 rounded-xl bg-white dark:bg-slate-950 border border-rose-200 dark:border-rose-500/30 text-xs font-mono text-rose-700 dark:text-rose-300 overflow-x-auto">
                {JSON.stringify(execution.error, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </AppShell>
    </ProtectedRoute>
  );
}
