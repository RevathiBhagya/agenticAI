import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import {
  Activity,
  ArrowRight,
  Sparkles,
  Zap,
  ShieldCheck,
  GitBranch,
  Bot,
  Layers,
  Terminal,
  CheckCircle2,
  Lock,
  Cpu,
  Sun,
  Moon
} from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, router]);

  const agents = [
    {
      name: 'Planner Agent',
      color: 'border-cyan-200 dark:border-cyan-500/40 text-cyan-700 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-500/10',
      description: 'Performs DAG topological analysis, resolves node dependencies, and calculates execution confidence scores.'
    },
    {
      name: 'Execution Agent',
      color: 'border-purple-200 dark:border-purple-500/40 text-purple-700 dark:text-purple-400 bg-purple-50 dark:bg-purple-500/10',
      description: 'Executes individual graph nodes against AI models or OAuth-authenticated third-party services.'
    },
    {
      name: 'Validation Agent',
      color: 'border-emerald-200 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10',
      description: 'Performs strict schema validation and verifies required output fields across every execution transition.'
    },
    {
      name: 'Recovery Agent',
      color: 'border-amber-200 dark:border-amber-500/40 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10',
      description: 'Autonomous error triage classifying issues (Rate Limit, Auth Expired, Transient) with backoff retry or escalation.'
    },
    {
      name: 'Monitoring Agent',
      color: 'border-pink-200 dark:border-pink-500/40 text-pink-700 dark:text-pink-400 bg-pink-50 dark:bg-pink-500/10',
      description: 'Streams telemetry events in real time over Socket.IO and maintains an auditable timeline in MongoDB.'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100 selection:bg-indigo-500 selection:text-white flex flex-col transition-colors duration-200">
      {/* Navigation */}
      <header className="h-20 border-b border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-[#0c1220]/70 backdrop-blur-md sticky top-0 z-30 px-6 sm:px-12 flex items-center justify-between transition-colors duration-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-md dark:shadow-glow-cyan text-white">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-xl tracking-tight text-slate-900 dark:bg-gradient-to-r dark:from-white dark:via-slate-200 dark:to-indigo-300 dark:bg-clip-text dark:text-transparent">
              Agentflow<span className="text-cyan-600 dark:text-cyan-400 font-mono">_AI</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={toggleTheme}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-600" />
            )}
          </button>
          <Link
            href="/login"
            className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Operator Sign In
          </Link>
          <Link
            href="/register"
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-gradient-to-r from-indigo-600 to-cyan-500 text-white hover:opacity-90 shadow-sm dark:shadow-glow-cyan transition-all"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative px-6 sm:px-12 pt-20 pb-16 flex flex-col items-center text-center max-w-5xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-300 text-xs font-mono mb-6 shadow-xs dark:shadow-glow-purple">
          <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
          <span>Next-Gen Multi-Agent Operations Console</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 leading-tight">
          Describe Automations in Plain English.{' '}
          <span className="bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 dark:from-cyan-400 dark:via-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
            Executed by Autonomous Agents.
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
          Agentflow_AI turns natural-language prompts into visual, executable DAG workflows.
          Orchestrated across specialized agents with live Socket.IO streaming, real OAuth integrations, and automated self-healing.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/login"
            className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white font-semibold text-sm shadow-md dark:shadow-glow-cyan hover:opacity-95 transition-all"
          >
            <span>Launch Operator Console</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/register"
            className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-slate-700 font-semibold text-sm transition-all shadow-xs"
          >
            <Terminal className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Create Free Account</span>
          </Link>
        </div>
      </section>

      {/* Multi-Agent Architecture Showcase */}
      <section className="px-6 sm:px-12 py-16 max-w-6xl mx-auto w-full">
        <div className="text-center mb-12">
          <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-600 dark:text-cyan-400">Agentic Orchestration Substrate</h2>
          <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 mt-2">The 5-Stage Autonomous Execution Chain</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">Every workflow run is strictly verified, executed, validated, and monitored.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {agents.map((agent, i) => (
            <div
              key={i}
              className={`p-5 rounded-xl border ${agent.color} bg-white dark:bg-slate-900/60 flex flex-col justify-between backdrop-blur-sm transition-all hover:scale-[1.02] shadow-xs`}
            >
              <div>
                <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-950 flex items-center justify-center font-mono text-xs font-bold mb-3 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200">
                  0{i + 1}
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 mb-2">{agent.name}</h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{agent.description}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/60 flex items-center gap-1.5 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                <CheckCircle2 className="w-3 h-3 text-emerald-500 dark:text-emerald-400" />
                <span>Deterministic Assertion</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="px-6 sm:px-12 py-16 max-w-6xl mx-auto w-full border-t border-slate-200 dark:border-slate-800/80">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 shadow-xs">
            <GitBranch className="w-8 h-8 text-indigo-600 dark:text-indigo-400 mb-4" />
            <h4 className="font-bold text-base text-slate-900 dark:text-slate-100">React Flow Visual Canvas</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
              Drag-from-palette node assembly, real-time edge connections, live node state updates, and a dedicated parameter configuration panel.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 shadow-xs">
            <Lock className="w-8 h-8 text-cyan-600 dark:text-cyan-400 mb-4" />
            <h4 className="font-bold text-base text-slate-900 dark:text-slate-100">AES-256 Encrypted OAuth</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
              Native integrations with Gmail, Slack, Discord, and Google Sheets. All tokens are encrypted at rest and decrypted in-memory only on execution.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 shadow-xs">
            <Cpu className="w-8 h-8 text-purple-600 dark:text-purple-400 mb-4" />
            <h4 className="font-bold text-base text-slate-900 dark:text-slate-100">Zero-Config Local Fallbacks</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
              Runs seamlessly with MongoDB & Redis when configured, or transparent in-memory document stores and task queues for rapid local developer velocity.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800/80 py-8 px-6 sm:px-12 bg-white/50 dark:bg-[#0c1220]/60 text-center text-xs text-slate-500 font-mono transition-colors duration-200">
        Agentflow_AI • Autonomous Operations Platform • Dual Light/Dark Console
      </footer>
    </div>
  );
}
