import React, { useState } from 'react';
import { useRouter } from 'next/router';
import ProtectedRoute from '../../components/ProtectedRoute';
import AppShell from '../../components/AppShell';
import WorkflowCanvas from '../../components/WorkflowCanvas';
import { useWorkflowStore } from '../../store/workflowStore';
import {
  Wand2,
  Play,
  Save,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Zap,
  ArrowRight,
  RotateCcw,
  Sliders
} from 'lucide-react';

const PRESET_PROMPTS = [
  {
    title: 'Invoice Routing & Slack Feed',
    prompt: 'When a customer sends an invoice email to Gmail, extract the invoice total, items, and company name using AI, send an alert to Slack channel #finance-approvals, and append the audit record to Google Sheets.'
  },
  {
    title: 'Support Email Triage & Reply',
    prompt: 'Monitor Gmail for incoming customer support requests, summarize sentiment and urgency with AI, branch by issue type, and send an automated acknowledgment email.'
  },
  {
    title: 'Google Sheets to Discord Broadcast',
    prompt: 'When a new lead is added to Google Sheets, format the contact details, analyze deal size with AI agent, and post an operational embed to Discord channel.'
  },
  {
    title: 'Webhook Event Formatter & Slack Digest',
    prompt: 'Receive HTTP webhook payload for system alerts, run validation and formatting transformer, and post rich notification to Slack #devops-alerts.'
  }
];

export default function WorkflowBuilderPage() {
  const router = useRouter();
  const {
    name,
    setName,
    description,
    setDescription,
    nodes,
    edges,
    generateFromPrompt,
    saveWorkflow,
    executeWorkflow,
    isGenerating,
    generationError,
    isSaving,
    resetEditor
  } = useWorkflowStore();

  const [promptText, setPromptText] = useState(
    'When a new invoice email arrives in Gmail, extract invoice items with AI, post summary to Slack #finance, and append row to Google Sheets.'
  );
  const [successMessage, setSuccessMessage] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);

  const handleGenerate = async () => {
    if (!promptText.trim()) return;
    setSuccessMessage('');
    try {
      await generateFromPrompt(promptText);
      setSuccessMessage('Graph successfully generated from prompt!');
    } catch (e) {}
  };

  const handleSave = async () => {
    try {
      const saved = await saveWorkflow();
      setSuccessMessage('Workflow saved successfully!');
      return saved;
    } catch (e) {}
  };

  const handleSaveAndExecute = async () => {
    try {
      setIsExecuting(true);
      const saved = await saveWorkflow();
      const exec = await executeWorkflow(saved._id || saved.id);
      router.push(`/executions/${exec._id || exec.id}`);
    } catch (e) {
      console.error(e);
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <ProtectedRoute>
      <AppShell title="AI Graph Builder" subtitle="Prompt-to-workflow generation powered by AI agent reasoning">
        <div className="h-[calc(100vh-4rem)] flex flex-col overflow-hidden bg-slate-50 dark:bg-[#090d16] transition-colors duration-200">
          {/* Top Control Toolbar */}
          <div className="h-16 px-6 border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#0c1220]/80 backdrop-blur-md flex items-center justify-between z-10 shrink-0 transition-colors duration-200">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center shadow-sm dark:shadow-glow-cyan text-white">
                <Wand2 className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Workflow Name..."
                className="bg-transparent font-bold text-sm text-slate-900 dark:text-slate-100 border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-indigo-500 outline-hidden px-1 py-0.5 max-w-sm truncate"
              />
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/30">
                {nodes.length} Nodes Generated
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleSave}
                disabled={isSaving || nodes.length === 0}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-300 dark:border-slate-700 disabled:opacity-40 transition-all shadow-xs"
              >
                {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save Graph</span>
              </button>

              <button
                onClick={handleSaveAndExecute}
                disabled={isExecuting || nodes.length === 0}
                className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-xs font-semibold shadow-sm dark:shadow-glow-cyan hover:opacity-95 disabled:opacity-40 transition-all"
              >
                {isExecuting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>Save & Execute Run</span>
              </button>
            </div>
          </div>

          {/* Builder Workspace: Split View */}
          <div className="flex-1 flex min-h-0">
            {/* Left Prompt Input Panel */}
            <div className="w-96 border-r border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#0c1220]/90 backdrop-blur-md flex flex-col justify-between p-5 overflow-y-auto shrink-0 z-10 space-y-5 transition-colors duration-200">
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-300 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                    <span>Natural Language Prompt</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Describe your automated pipeline and third-party integrations in detail.
                  </p>
                </div>

                <div className="relative">
                  <textarea
                    rows={5}
                    value={promptText}
                    onChange={(e) => setPromptText(e.target.value)}
                    placeholder="e.g. When an invoice email is received, analyze total with AI, notify Slack #finance, and append row in Google Sheets..."
                    className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-cyan-500 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 outline-hidden leading-relaxed resize-none shadow-inner"
                  />
                </div>

                <button
                  onClick={handleGenerate}
                  disabled={isGenerating || !promptText.trim()}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 text-white text-xs font-bold shadow-md dark:shadow-glow-cyan hover:opacity-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Synthesizing DAG Graph...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4 text-cyan-200" />
                      <span>Generate Workflow Graph</span>
                    </>
                  )}
                </button>

                {generationError && (
                  <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-[11px] text-rose-600 dark:text-rose-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{generationError}</span>
                  </div>
                )}

                {successMessage && (
                  <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-[11px] text-emerald-600 dark:text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{successMessage}</span>
                  </div>
                )}

                {/* Preset Prompts Library */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                    Operations Templates
                  </h4>
                  <div className="space-y-2">
                    {PRESET_PROMPTS.map((preset, idx) => (
                      <button
                        key={idx}
                        onClick={() => setPromptText(preset.prompt)}
                        className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-900/60 hover:bg-indigo-50/60 dark:hover:bg-slate-850 hover:border-indigo-300 dark:hover:border-indigo-500/40 text-xs transition-all group shadow-2xs"
                      >
                        <p className="font-semibold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-cyan-300 text-[11px]">{preset.title}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">{preset.prompt}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400 font-mono flex items-center justify-between">
                <span>Rule Engine & OpenRouter</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">READY</span>
              </div>
            </div>

            {/* Right Interactive Graph Canvas Preview */}
            <div className="flex-1 h-full relative bg-slate-50 dark:bg-[#090d16] transition-colors duration-200">
              {nodes.length === 0 ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 z-0 pointer-events-none">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-4 shadow-xs dark:shadow-glow-purple">
                    <Wand2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No Graph Generated Yet</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1">
                    Type an automation instruction on the left or select a template, then click Generate Workflow Graph.
                  </p>
                </div>
              ) : null}

              <WorkflowCanvas />
            </div>
          </div>
        </div>
      </AppShell>
    </ProtectedRoute>
  );
}
