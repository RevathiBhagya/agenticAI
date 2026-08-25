import { create } from 'zustand';
import api from '../services/api';

export const useWorkflowStore = create((set, get) => ({
  // Active editor state
  workflowId: null,
  name: 'Untitled Workflow',
  description: '',
  nodes: [],
  edges: [],
  triggerConfig: { type: 'manual' },
  tags: [],
  version: 1,
  selectedNode: null,
  isSaving: false,
  isLoading: false,
  error: null,

  // Prompt builder state
  builderPrompt: '',
  isGenerating: false,
  generationError: null,

  // Setters
  setNodes: (nodes) => set({ nodes: typeof nodes === 'function' ? nodes(get().nodes) : nodes }),
  setEdges: (edges) => set({ edges: typeof edges === 'function' ? edges(get().edges) : edges }),
  setName: (name) => set({ name }),
  setDescription: (description) => set({ description }),
  setBuilderPrompt: (builderPrompt) => set({ builderPrompt }),
  setSelectedNode: (node) => set({ selectedNode: node }),

  // Add node from Palette
  addNode: (nodeType, provider, action, label, position) => {
    const nodes = get().nodes;
    const newId = `node-${Date.now()}`;
    const newNode = {
      id: newId,
      type: nodeType,
      position: position || { x: 300, y: (nodes.length * 140) + 60 },
      data: {
        label: label || `${provider.toUpperCase()} ${action}`,
        provider,
        action,
        config: {},
        description: `Automated step executing ${action} via ${provider}.`,
        status: 'idle'
      }
    };

    set({
      nodes: [...nodes, newNode],
      selectedNode: newNode
    });

    return newNode;
  },

  // Update node config from side panel
  updateNodeData: (nodeId, dataUpdates) => {
    const nodes = get().nodes.map(node => {
      if (node.id === nodeId) {
        const updated = {
          ...node,
          data: {
            ...node.data,
            ...dataUpdates,
            config: {
              ...(node.data.config || {}),
              ...(dataUpdates.config || {})
            }
          }
        };
        return updated;
      }
      return node;
    });

    const selectedNode = nodes.find(n => n.id === nodeId) || null;
    set({ nodes, selectedNode });
  },

  deleteNode: (nodeId) => {
    const nodes = get().nodes.filter(n => n.id !== nodeId);
    const edges = get().edges.filter(e => e.source !== nodeId && e.target !== nodeId);
    set({
      nodes,
      edges,
      selectedNode: get().selectedNode?.id === nodeId ? null : get().selectedNode
    });
  },

  // Fetch workflow from API
  fetchWorkflow: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get(`/workflows/${id}`);
      const wf = res.data.data;
      set({
        workflowId: wf._id || wf.id,
        name: wf.name,
        description: wf.description || '',
        nodes: wf.nodes || [],
        edges: wf.edges || [],
        triggerConfig: wf.triggerConfig || { type: 'manual' },
        tags: wf.tags || [],
        version: wf.version || 1,
        selectedNode: null,
        isLoading: false
      });
      return wf;
    } catch (err) {
      set({ isLoading: false, error: err.response?.data?.error?.message || err.message });
      throw err;
    }
  },

  // Save / update workflow
  saveWorkflow: async () => {
    const { workflowId, name, description, nodes, edges, triggerConfig, tags } = get();
    set({ isSaving: true, error: null });
    try {
      let saved;
      if (workflowId) {
        const res = await api.put(`/workflows/${workflowId}`, {
          name,
          description,
          nodes,
          edges,
          triggerConfig,
          tags
        });
        saved = res.data.data;
      } else {
        const res = await api.post('/workflows', {
          name,
          description,
          nodes,
          edges,
          triggerConfig,
          tags
        });
        saved = res.data.data;
        set({ workflowId: saved._id || saved.id });
      }

      set({
        isSaving: false,
        version: saved.version || (get().version + 1)
      });
      return saved;
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Failed to save workflow';
      set({ isSaving: false, error: msg });
      throw new Error(msg);
    }
  },

  // Generate workflow from prompt
  generateFromPrompt: async (prompt) => {
    set({ isGenerating: true, generationError: null });
    try {
      const res = await api.post('/workflows/generate', { prompt });
      const generated = res.data.data;
      set({
        name: generated.name || 'AI Generated Automation',
        description: generated.description || '',
        nodes: generated.nodes || [],
        edges: generated.edges || [],
        tags: generated.tags || ['ai-generated'],
        isGenerating: false,
        selectedNode: generated.nodes?.[0] || null
      });
      return generated;
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Workflow generation failed';
      set({ isGenerating: false, generationError: msg });
      throw new Error(msg);
    }
  },

  // Trigger Execution
  executeWorkflow: async (workflowId, inputs = {}) => {
    const id = workflowId || get().workflowId;
    if (!id) throw new Error('No workflow ID to execute');
    const res = await api.post(`/workflows/${id}/execute`, { inputs });
    return res.data.data;
  },

  resetEditor: () => {
    set({
      workflowId: null,
      name: 'Untitled Workflow',
      description: '',
      nodes: [],
      edges: [],
      triggerConfig: { type: 'manual' },
      tags: [],
      version: 1,
      selectedNode: null,
      error: null
    });
  }
}));
