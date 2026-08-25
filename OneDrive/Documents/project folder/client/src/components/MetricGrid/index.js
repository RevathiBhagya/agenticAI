import React from 'react';
import { GitBranch, PlayCircle, CheckCircle, XCircle, Activity, Zap } from 'lucide-react';

export default function MetricGrid({ metrics = {}, isLoading = false }) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-xl bg-slate-200 dark:bg-slate-800/40 border border-slate-300 dark:border-slate-800 animate-pulse"></div>
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: 'Total Workflows',
      value: metrics.totalWorkflows || 0,
      subtext: `${metrics.activeWorkflows || 0} active DAG graphs`,
      icon: GitBranch,
      color: 'from-indigo-500 to-indigo-700',
      glow: 'dark:shadow-glow-purple',
      textColor: 'text-indigo-600 dark:text-indigo-400'
    },
    {
      label: 'Agent Executions',
      value: metrics.totalExecutions || 0,
      subtext: `${metrics.runningExecutions || 0} running now`,
      icon: PlayCircle,
      color: 'from-cyan-500 to-blue-600',
      glow: 'dark:shadow-glow-cyan',
      textColor: 'text-cyan-600 dark:text-cyan-400'
    },
    {
      label: 'Success Rate',
      value: `${metrics.successRate || 100}%`,
      subtext: `${metrics.completedExecutions || 0} runs completed`,
      icon: CheckCircle,
      color: 'from-emerald-500 to-teal-700',
      glow: 'dark:shadow-glow-emerald',
      textColor: 'text-emerald-600 dark:text-emerald-400'
    },
    {
      label: 'Failures & Retries',
      value: metrics.failedExecutions || 0,
      subtext: 'Auto-recovery & Escalations',
      icon: XCircle,
      color: 'from-amber-500 to-rose-600',
      glow: 'dark:shadow-glow-amber',
      textColor: 'text-amber-600 dark:text-amber-400'
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c, idx) => {
        const Icon = c.icon;
        return (
          <div
            key={idx}
            className="p-5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200 shadow-xs dark:shadow-md group relative overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{c.label}</p>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 tracking-tight">{c.value}</h3>
              </div>
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${c.color} flex items-center justify-center text-white shadow-md`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span className={`font-mono font-medium ${c.textColor}`}>{c.subtext}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
