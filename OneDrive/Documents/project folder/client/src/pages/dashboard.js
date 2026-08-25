import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import ProtectedRoute from '../components/ProtectedRoute';
import AppShell from '../components/AppShell';
import MetricGrid from '../components/MetricGrid';
import api from '../services/api';
import {
  GitBranch,
  PlayCircle,
  Wand2,
  Clock,
  Plus,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  ExternalLink
} from 'lucide-react';

export default function DashboardPage() {
  const [data, setData] = useState({ metrics: {}, recentWorkflows: [], recentExecutions: [] });
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/workflows/dashboard');
      setData(res.data.data || { metrics: {}, recentWorkflows: [], recentExecutions: [] });
    } catch (e) {
      console.error('Failed to load dashboard:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'COMPLETED':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">COMPLETED</span>;
      case 'RUNNING':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 animate-pulse">RUNNING</span>;
      case 'FAILED':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30">FAILED</span>;
      case 'PAUSED':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/30">PAUSED</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">PENDING</span>;
    }
  };

  return (
    <ProtectedRoute>
      <AppShell title="Operations Dashboard" subtitle="Real-time multi-agent execution telemetry and workflow management">
        <div className="p-8 space-y-8 max-w-7xl mx-auto">
          {/* Quick Actions Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-indigo-50/80 via-white to-cyan-50/80 dark:from-indigo-950/40 dark:via-slate-900/60 dark:to-cyan-950/40 border border-indigo-200 dark:border-indigo-500/20 shadow-xs dark:shadow-md transition-colors duration-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 border border-indigo-200 dark:border-indigo-500/40 flex items-center justify-center text-indigo-600 dark:text-cyan-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Describe an Automation Prompt</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Turn plain language instructions into executable DAG graphs in seconds</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/workflows/builder"
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white font-semibold text-xs shadow-sm dark:shadow-glow-cyan hover:opacity-90 transition-all"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Open Prompt Builder</span>
              </Link>
              <Link
                href="/workflows"
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-all shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Blank Graph</span>
              </Link>
              <button
                onClick={fetchDashboardData}
                className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white text-slate-500 dark:text-slate-400 shadow-xs"
                title="Refresh Stats"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Metric Overview Grid */}
          <MetricGrid metrics={data.metrics} isLoading={isLoading} />

          {/* Two-Column Layout: Recent Executions & Active Workflows */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Recent Executions */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 backdrop-blur-sm shadow-xs dark:shadow-md transition-colors duration-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <PlayCircle className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Live Agent Executions</h3>
                </div>
                <Link
                  href="/executions"
                  className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-1 font-semibold"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-2.5">
                {data.recentExecutions.length === 0 ? (
                  <div className="text-center py-10 text-xs text-slate-400 dark:text-slate-500">
                    No execution runs recorded yet. Trigger a workflow to see live agent logs!
                  </div>
                ) : (
                  data.recentExecutions.map((exec) => (
                    <Link
                      key={exec._id || exec.id}
                      href={`/executions/${exec._id || exec.id}`}
                      className="block p-3.5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/50 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-900/80 transition-all group"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-2 h-2 rounded-full bg-indigo-500 group-hover:bg-cyan-500 transition-colors"></div>
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 truncate">
                            {exec.workflowName || 'Workflow Execution'}
                          </span>
                        </div>
                        {getStatusBadge(exec.status)}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {exec.duration ? `${(exec.duration / 1000).toFixed(2)}s` : 'In progress'}
                        </span>
                        <span>{new Date(exec.createdAt).toLocaleTimeString()}</span>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>

            {/* Recent Workflows */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 backdrop-blur-sm shadow-xs dark:shadow-md transition-colors duration-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Workflow Blueprints</h3>
                </div>
                <Link
                  href="/workflows"
                  className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-1 font-semibold"
                >
                  <span>Manage All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-2.5">
                {data.recentWorkflows.length === 0 ? (
                  <div className="text-center py-10 text-xs text-slate-400 dark:text-slate-500">
                    No workflows created yet. Use the prompt builder to generate your first automation!
                  </div>
                ) : (
                  data.recentWorkflows.map((wf) => (
                    <Link
                      key={wf._id || wf.id}
                      href={`/workflows/${wf._id || wf.id}`}
                      className="block p-3.5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/50 hover:border-indigo-300 dark:hover:border-indigo-500/40 hover:bg-slate-100 dark:hover:bg-slate-900/80 transition-all group"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 truncate">
                          {wf.name}
                        </h4>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          v{wf.version || 1}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-1">
                        {wf.description || 'No description provided.'}
                      </p>
                      <div className="mt-2.5 flex items-center gap-2">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20">
                          {wf.nodes?.length || 0} nodes
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 ml-auto">
                          Updated {new Date(wf.updatedAt || wf.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </AppShell>
    </ProtectedRoute>
  );
}
