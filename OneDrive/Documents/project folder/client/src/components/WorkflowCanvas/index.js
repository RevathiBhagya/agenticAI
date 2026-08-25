import React, { useCallback, useMemo } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  Handle,
  Position
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useWorkflowStore } from '../../store/workflowStore';
import { useThemeStore } from '../../store/themeStore';
import {
  Mail,
  MessageSquare,
  Sparkles,
  Database,
  ArrowRightLeft,
  Filter,
  Webhook,
  Bot,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react';

// Custom Workflow Node Component
function CustomWorkflowNode({ id, data, selected, type }) {
  const provider = data?.provider || 'system';
  const action = data?.action || 'run';
  const label = data?.label || id;
  const status = data?.status || 'idle'; // idle, running, success, error

  const getProviderIcon = () => {
    switch (provider) {
      case 'gmail': return <Mail className="w-4 h-4 text-red-500 dark:text-red-400" />;
      case 'slack': return <MessageSquare className="w-4 h-4 text-amber-500 dark:text-amber-400" />;
      case 'discord': return <Bot className="w-4 h-4 text-blue-500 dark:text-blue-400" />;
      case 'google-sheets': return <Database className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />;
      case 'openai':
      case 'openrouter': return <Sparkles className="w-4 h-4 text-purple-500 dark:text-purple-400" />;
      default: return <ArrowRightLeft className="w-4 h-4 text-sky-500 dark:text-sky-400" />;
    }
  };

  const getStatusBadge = () => {
    if (status === 'running') {
      return (
        <span className="flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-300 font-mono">
          <Loader2 className="w-3 h-3 animate-spin" /> Running
        </span>
      );
    }
    if (status === 'success') {
      return (
        <span className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">
          <CheckCircle2 className="w-3 h-3" /> Done
        </span>
      );
    }
    if (status === 'error') {
      return (
        <span className="flex items-center gap-1 text-[10px] text-rose-600 dark:text-rose-400 font-mono">
          <AlertCircle className="w-3 h-3" /> Failed
        </span>
      );
    }
    return null;
  };

  return (
    <div
      className={`w-64 rounded-xl border p-3.5 transition-all shadow-md dark:shadow-xl ${
        selected
          ? 'bg-white dark:bg-slate-900 border-indigo-500 dark:border-indigo-500 ring-2 ring-indigo-500/30 dark:ring-indigo-500/40 shadow-glow-purple'
          : 'bg-white/95 dark:bg-[#0f172a]/95 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
      }`}
    >
      {/* Input Handle (top) */}
      {type !== 'trigger' && (
        <Handle
          type="target"
          position={Position.Top}
          className="w-3 h-3 !bg-indigo-500 !border-2 !border-white dark:!border-slate-900 -top-1.5"
        />
      )}

      {/* Node Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
            {getProviderIcon()}
          </div>
          <div className="truncate min-w-0">
            <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">{label}</h4>
            <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase">{provider}</p>
          </div>
        </div>
        {getStatusBadge()}
      </div>

      {/* Node Action Snippet */}
      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span className="font-mono truncate">{action}</span>
        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[9px] uppercase font-bold text-slate-600 dark:text-slate-400">
          {type || 'action'}
        </span>
      </div>

      {/* Output Handle (bottom) */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3 !bg-indigo-500 !border-2 !border-white dark:!border-slate-900 -bottom-1.5"
      />
    </div>
  );
}

export default function WorkflowCanvas({ readOnly = false }) {
  const {
    nodes,
    edges,
    setNodes,
    setEdges,
    setSelectedNode,
    addNode
  } = useWorkflowStore();

  const theme = useThemeStore((state) => state.theme);

  const nodeTypes = useMemo(() => ({
    trigger: CustomWorkflowNode,
    ai_agent: CustomWorkflowNode,
    integration: CustomWorkflowNode,
    transform: CustomWorkflowNode,
    condition: CustomWorkflowNode,
    default: CustomWorkflowNode
  }), []);

  const onNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [setNodes]
  );

  const onEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    [setEdges]
  );

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge({ ...params, animated: true, style: { stroke: '#6366f1', strokeWidth: 2.5 } }, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback(
    (_, node) => {
      setSelectedNode(node);
    },
    [setSelectedNode]
  );

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, [setSelectedNode]);

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();
      const rawData = event.dataTransfer.getData('application/reactflow');
      if (!rawData) return;

      try {
        const item = JSON.parse(rawData);
        const bounds = event.currentTarget.getBoundingClientRect();
        const position = {
          x: event.clientX - bounds.left - 100,
          y: event.clientY - bounds.top - 40
        };

        addNode(item.type, item.provider, item.action, item.label, position);
      } catch (e) {}
    },
    [addNode]
  );

  return (
    <div className="w-full h-full relative" onDrop={onDrop} onDragOver={onDragOver}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={readOnly ? undefined : onNodesChange}
        onEdgesChange={readOnly ? undefined : onEdgesChange}
        onConnect={readOnly ? undefined : onConnect}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        className="bg-slate-50 dark:bg-[#090d16]"
      >
        <Background color={theme === 'dark' ? '#1e293b' : '#cbd5e1'} gap={18} size={1.5} />
        <Controls />
        <MiniMap
          nodeColor={theme === 'dark' ? '#334155' : '#94a3b8'}
          maskColor={theme === 'dark' ? 'rgba(9, 13, 22, 0.75)' : 'rgba(248, 250, 252, 0.75)'}
        />
      </ReactFlow>
    </div>
  );
}
