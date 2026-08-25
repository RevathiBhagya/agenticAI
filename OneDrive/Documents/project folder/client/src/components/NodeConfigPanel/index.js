import React, { useState, useEffect } from 'react';
import { useWorkflowStore } from '../../store/workflowStore';
import { X, Trash2, Settings2, Sliders, ShieldCheck } from 'lucide-react';

export default function NodeConfigPanel() {
  const { selectedNode, setSelectedNode, updateNodeData, deleteNode } = useWorkflowStore();
  const [label, setLabel] = useState('');
  const [description, setDescription] = useState('');
  const [config, setConfig] = useState({});

  useEffect(() => {
    if (selectedNode) {
      setLabel(selectedNode.data?.label || '');
      setDescription(selectedNode.data?.description || '');
      setConfig(selectedNode.data?.config || {});
    }
  }, [selectedNode]);

  if (!selectedNode) {
    return (
      <div className="w-80 h-full border-l border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#0c1220]/90 backdrop-blur-md p-6 flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500 z-10 transition-colors duration-200">
        <Sliders className="w-8 h-8 text-slate-400 dark:text-slate-600 mb-2" />
        <p className="text-xs font-medium text-slate-700 dark:text-slate-400">Select a node on the canvas</p>
        <p className="text-[11px] text-slate-500 dark:text-slate-500 mt-1">Configure action parameters, credentials & agent settings</p>
      </div>
    );
  }

  const handleConfigChange = (key, value) => {
    const updated = { ...config, [key]: value };
    setConfig(updated);
    updateNodeData(selectedNode.id, { config: updated });
  };

  const handleLabelChange = (newLabel) => {
    setLabel(newLabel);
    updateNodeData(selectedNode.id, { label: newLabel });
  };

  const handleDescChange = (newDesc) => {
    setDescription(newDesc);
    updateNodeData(selectedNode.id, { description: newDesc });
  };

  const provider = selectedNode.data?.provider || 'system';
  const action = selectedNode.data?.action || 'run';

  return (
    <div className="w-84 h-full border-l border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#0c1220]/90 backdrop-blur-md flex flex-col z-10 text-slate-800 dark:text-slate-200 transition-colors duration-200">
      {/* Panel Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Node Configuration</h3>
        </div>
        <button
          onClick={() => setSelectedNode(null)}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Form Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Node ID & Provider Tag */}
        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs font-mono">
          <span className="text-slate-500">ID: {selectedNode.id}</span>
          <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 uppercase font-bold text-[10px]">
            {provider}
          </span>
        </div>

        {/* Label */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
            Step Label
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => handleLabelChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-900 dark:text-slate-100 outline-hidden"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
            Step Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => handleDescChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-900 dark:text-slate-100 outline-hidden resize-none"
          />
        </div>

        {/* Provider-Specific Parameters */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 space-y-3">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
            Action Parameters ({action})
          </h4>

          {/* GMAIL: send_email */}
          {provider === 'gmail' && action === 'send_email' && (
            <>
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">Recipient (To)</label>
                <input
                  type="text"
                  value={config.to || ''}
                  placeholder="e.g. client@company.com"
                  onChange={(e) => handleConfigChange('to', e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-900 dark:text-slate-100 outline-hidden"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">Subject</label>
                <input
                  type="text"
                  value={config.subject || ''}
                  placeholder="e.g. Automated Invoice Summary"
                  onChange={(e) => handleConfigChange('subject', e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-900 dark:text-slate-100 outline-hidden"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">HTML Email Body</label>
                <textarea
                  rows={4}
                  value={config.body || ''}
                  placeholder="<p>Details: {{node-1.summary}}</p>"
                  onChange={(e) => handleConfigChange('body', e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-900 dark:text-slate-100 outline-hidden font-mono text-[11px]"
                />
              </div>
            </>
          )}

          {/* SLACK: post_message */}
          {provider === 'slack' && (
            <>
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">Slack Channel</label>
                <input
                  type="text"
                  value={config.channel || ''}
                  placeholder="#alerts or #operations"
                  onChange={(e) => handleConfigChange('channel', e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-900 dark:text-slate-100 outline-hidden"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">Message Content</label>
                <textarea
                  rows={3}
                  value={config.message || ''}
                  placeholder="Alert: {{node-1.summary}}"
                  onChange={(e) => handleConfigChange('message', e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-900 dark:text-slate-100 outline-hidden"
                />
              </div>
            </>
          )}

          {/* DISCORD */}
          {provider === 'discord' && (
            <>
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">Webhook URL</label>
                <input
                  type="text"
                  value={config.webhookUrl || ''}
                  placeholder="https://discord.com/api/webhooks/..."
                  onChange={(e) => handleConfigChange('webhookUrl', e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-900 dark:text-slate-100 outline-hidden font-mono text-[10px]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">Embed Content</label>
                <textarea
                  rows={3}
                  value={config.content || ''}
                  placeholder="Notification from Agentflow"
                  onChange={(e) => handleConfigChange('content', e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-900 dark:text-slate-100 outline-hidden"
                />
              </div>
            </>
          )}

          {/* GOOGLE SHEETS */}
          {provider === 'google-sheets' && (
            <>
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">Spreadsheet ID</label>
                <input
                  type="text"
                  value={config.spreadsheetId || ''}
                  placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
                  onChange={(e) => handleConfigChange('spreadsheetId', e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-900 dark:text-slate-100 outline-hidden font-mono text-[10px]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">Range</label>
                <input
                  type="text"
                  value={config.range || ''}
                  placeholder="Sheet1!A:E"
                  onChange={(e) => handleConfigChange('range', e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-900 dark:text-slate-100 outline-hidden"
                />
              </div>
            </>
          )}

          {/* AI AGENT */}
          {(selectedNode.type === 'ai_agent' || provider === 'openai' || provider === 'openrouter') && (
            <>
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">Agent Task Instruction</label>
                <textarea
                  rows={4}
                  value={config.instruction || config.prompt || ''}
                  placeholder="Extract customer name, invoice total, due date, and line items."
                  onChange={(e) => handleConfigChange('instruction', e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-xs text-slate-900 dark:text-slate-100 outline-hidden leading-relaxed"
                />
              </div>
            </>
          )}
        </div>

        {/* Delete Node Option */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80">
          <button
            onClick={() => deleteNode(selectedNode.id)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-xs font-semibold transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Node</span>
          </button>
        </div>
      </div>
    </div>
  );
}
