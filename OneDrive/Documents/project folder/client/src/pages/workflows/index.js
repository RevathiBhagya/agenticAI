import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import ProtectedRoute from '../../components/ProtectedRoute';
import AppShell from '../../components/AppShell';
import api from '../../services/api';
import {
  GitBranch,
  Plus,
  Wand2,
  Search,
  Copy,
  Trash2,
  Play,
  Clock,
  Layers,
  CheckCircle2,
  MoreVertical,
  ExternalLink,
  Loader2
} from 'lucide-react';

export default function WorkflowsListPage() {
  const router = useRouter();
  const [workflows, setWorkflows] = useState([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  const fetchWorkflows = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/workflows', { params: { search } });
      setWorkflows(res.data.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkflows();
  }, [search]);

  const handleDuplicate = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      setActionLoading(id);
      await api.post(`/workflows/${id}/duplicate`);
      fetchWorkflows();
    } catch (e) {
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this workflow?')) return;
    try {
      setActionLoading(id);
      await api.delete(`/workflows/${id}`);
      fetchWorkflows();
    } catch (e) {
    } finally {
      setActionLoading(null);
    }
  };

  const handleExecute = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      setActionLoading(id);
      const res = await api.post(`/workflows/${id}/execute`);
      const execId = res.data.data?._id || res.data.data?.id;
      router.push(`/executions/${execId}`);
    } catch (e) {
      alert(e.response?.data?.error?.message || e.message);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <ProtectedRoute>
      <AppShell title="Workflows" subtitle="Manage, inspect, configure, and execute operational workflows">
        <div className="p-8 space-y-6 max-w-7xl mx-auto">
          {/* Header Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search workflows by title..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 outline-hidden shadow-xs"
              />
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/workflows/builder"
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-xs font-semibold shadow-sm dark:shadow-glow-cyan hover:opacity-95 transition-all"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>AI Prompt Builder</span>
              </Link>
              <button
                onClick={async () => {
                  const res = await api.post('/workflows', { name: 'New Visual Workflow', nodes: [], edges: [] });
                  const newId = res.data.data._id || res.data.data.id;
                  router.push(`/workflows/${newId}`);
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Blank</span>
              </button>
            </div>
          </div>

          {/* Workflows Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-44 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 animate-pulse"></div>
              ))}
            </div>
          ) : workflows.length === 0 ? (
            <div className="text-center py-16 rounded-2xl bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 shadow-xs">
              <GitBranch className="w-10 h-10 text-slate-400 dark:text-slate-600 mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-300">No Workflows Found</h3>
              <p className="text-xs text-slate-500 dark:text-slate-500 mt-1 max-w-sm mx-auto">
                Generate an automated pipeline from natural language prompt or create a blank DAG canvas.
              </p>
              <div className="mt-5">
                <Link
                  href="/workflows/builder"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-sm"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Build with AI</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {workflows.map((wf) => {
                const id = wf._id || wf.id;
                return (
                  <div
                    key={id}
                    className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/50 transition-all flex flex-col justify-between group relative shadow-xs dark:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                          <GitBranch className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          v{wf.version || 1}
                        </span>
                      </div>

                      <Link href={`/workflows/${id}`} className="block mt-3">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-cyan-300 transition-colors line-clamp-1">
                          {wf.name}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                          {wf.description || 'Custom operations DAG graph.'}
                        </p>
                      </Link>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/20">
                          {wf.nodes?.length || 0} nodes
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {wf.triggerConfig?.type || 'manual'}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Actions */}
                    <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => handleDuplicate(e, id)}
                          title="Clone Workflow"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDelete(e, id)}
                          title="Delete Workflow"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/workflows/${id}`}
                          className="px-2.5 py-1 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                        >
                          Edit
                        </Link>
                        <button
                          onClick={(e) => handleExecute(e, id)}
                          disabled={actionLoading === id}
                          className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-all"
                        >
                          {actionLoading === id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Play className="w-3 h-3 fill-current" />
                          )}
                          <span>Run</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </AppShell>
    </ProtectedRoute>
  );
}
