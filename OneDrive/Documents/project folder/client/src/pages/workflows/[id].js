import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import ProtectedRoute from '../../components/ProtectedRoute';
import AppShell from '../../components/AppShell';
import WorkflowCanvas from '../../components/WorkflowCanvas';
import NodePalette from '../../components/NodePalette';
import NodeConfigPanel from '../../components/NodeConfigPanel';
import { useWorkflowStore } from '../../store/workflowStore';
import {
  Save,
  Play,
  Copy,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
  GitBranch,
  Sliders
} from 'lucide-react';
import Link from 'next/link';

export default function WorkflowEditorPage() {
  const router = useRouter();
  const { id } = router.query;
  const {
    name,
    setName,
    description,
    setDescription,
    nodes,
    edges,
    fetchWorkflow,
    saveWorkflow,
    executeWorkflow,
    isLoading,
    isSaving,
    error
  } = useWorkflowStore();

  const [notification, setNotification] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);

  useEffect(() => {
    if (id && typeof id === 'string') {
      fetchWorkflow(id);
    }
  }, [id, fetchWorkflow]);

  const handleSave = async () => {
    try {
      await saveWorkflow();
      setNotification({ type: 'success', message: 'Workflow saved successfully!' });
      setTimeout(() => setNotification(null), 3000);
    } catch (e) {
      setNotification({ type: 'error', message: e.message });
    }
  };

  const handleExecute = async () => {
    try {
      setIsExecuting(true);
      await saveWorkflow();
      const exec = await executeWorkflow(id);
      router.push(`/executions/${exec._id || exec.id}`);
    } catch (e) {
      setNotification({ type: 'error', message: e.message });
    } finally {
      setIsExecuting(false);
    }
  };

  if (isLoading) {
    return (
      <ProtectedRoute>
        <AppShell title="Workflow Editor">
          <div className="h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50 dark:bg-[#090d16]">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
          </div>
        </AppShell>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <AppShell title="Visual Workflow Studio" subtitle="Interactive DAG Canvas with multi-agent execution substrate">
        <div className="h-[calc(100vh-4rem)] flex flex-col overflow-hidden bg-slate-50 dark:bg-[#090d16] transition-colors duration-200">
          {/* Studio Header Bar */}
          <div className="h-16 px-6 border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#0c1220]/80 backdrop-blur-md flex items-center justify-between z-10 shrink-0 transition-colors duration-200">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/workflows"
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <GitBranch className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Workflow Name..."
                className="bg-transparent font-bold text-sm text-slate-900 dark:text-slate-100 border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-indigo-500 outline-hidden px-1 py-0.5 max-w-sm truncate"
              />
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                {nodes.length} Nodes • {edges.length} Edges
              </span>
            </div>

            {/* Notification alert */}
            {notification && (
              <div className={`hidden md:flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-medium ${
                notification.type === 'success' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30' : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30'
              }`}>
                {notification.type === 'success' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                <span>{notification.message}</span>
              </div>
            )}

            {/* Top Toolbar Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-300 dark:border-slate-700 disabled:opacity-40 transition-all shadow-xs"
              >
                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save</span>
              </button>

              <button
                onClick={handleExecute}
                disabled={isExecuting || nodes.length === 0}
                className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-xs font-semibold shadow-sm dark:shadow-glow-cyan hover:opacity-95 disabled:opacity-40 transition-all"
              >
                {isExecuting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>Execute Run</span>
              </button>
            </div>
          </div>

          {/* Three-Panel Studio Layout */}
          <div className="flex-1 flex min-h-0 relative">
            {/* Left Node Palette */}
            <NodePalette />

            {/* Center React Flow Canvas */}
            <div className="flex-1 h-full relative">
              <WorkflowCanvas />
            </div>

            {/* Right Node Config Side Panel */}
            <NodeConfigPanel />
          </div>
        </div>
      </AppShell>
    </ProtectedRoute>
  );
}
