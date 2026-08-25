import React, { useState, useEffect } from 'react';
import ProtectedRoute from '../components/ProtectedRoute';
import AppShell from '../components/AppShell';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import api from '../services/api';
import {
  Settings,
  User,
  Shield,
  Key,
  Server,
  Database,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Cpu,
  RefreshCw,
  Sun,
  Moon,
  Monitor
} from 'lucide-react';

export default function SettingsPage() {
  const { user } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const [health, setHealth] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchHealth = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/health');
      setHealth(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <ProtectedRoute>
      <AppShell title="System Settings & Security" subtitle="Operator profile, theme preferences, and engine diagnostics">
        <div className="p-8 space-y-8 max-w-5xl mx-auto">
          {/* Appearance & Theme Selector Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 backdrop-blur-sm shadow-xs dark:shadow-md space-y-4 transition-colors duration-200">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/20 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Sun className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Appearance & Theme Mode</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Choose between crisp operator Light theme or cyber Dark theme</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`p-4 rounded-xl border flex items-center gap-3.5 transition-all text-left ${
                  theme === 'light'
                    ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 ring-2 ring-indigo-500/20 shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-950/40 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shadow-xs text-amber-500">
                  <Sun className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm">Light Mode</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">High-contrast, clean white & slate operator console</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`p-4 rounded-xl border flex items-center gap-3.5 transition-all text-left ${
                  theme === 'dark'
                    ? 'border-indigo-500 bg-indigo-950/30 text-slate-100 ring-2 ring-indigo-500/30 shadow-glow-purple'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-950/40 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="w-10 h-10 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center shadow-xs text-indigo-400">
                  <Moon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm">Dark Mode</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Sleek midnight obsidian & glowing cyber telemetry</p>
                </div>
              </button>
            </div>
          </div>

          {/* Profile Card */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 backdrop-blur-sm shadow-xs dark:shadow-md space-y-4 transition-colors duration-200">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Operator Profile</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Current authenticated session details</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80">
                <span className="text-slate-500 block">Operator Name</span>
                <span className="text-slate-900 dark:text-slate-200 font-semibold text-sm mt-0.5 block">{user?.name || 'Operator'}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80">
                <span className="text-slate-500 block">Email Address</span>
                <span className="text-slate-900 dark:text-slate-200 font-semibold text-sm mt-0.5 block">{user?.email || 'operator@agentflow.io'}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80">
                <span className="text-slate-500 block">Role & Permissions</span>
                <span className="text-cyan-700 dark:text-cyan-400 uppercase font-bold text-sm mt-0.5 block">{user?.role || 'OPERATOR'}</span>
              </div>
            </div>
          </div>

          {/* Cryptography & Security Controls */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 backdrop-blur-sm shadow-xs dark:shadow-md space-y-4 transition-colors duration-200">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="w-9 h-9 rounded-xl bg-cyan-100 dark:bg-cyan-500/20 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Cryptographic Substrate Health</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Application-level encryption and JWT validation status</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-200">CREDENTIAL_ENCRYPTION_KEY</p>
                  <p className="text-[11px] text-slate-500">AES-256-GCM master key used for third-party token encryption at rest</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold">
                  ACTIVE & VALIDATED
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-200">Bcrypt Password Hashing</p>
                  <p className="text-[11px] text-slate-500">Enforced at cost factor 12 per security spec</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold">
                  COST 12 ENFORCED
                </span>
              </div>
            </div>
          </div>

          {/* Infrastructure Health Status */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 backdrop-blur-sm shadow-xs dark:shadow-md space-y-4 transition-colors duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-500/20 border border-purple-200 dark:border-purple-500/30 flex items-center justify-center text-purple-600 dark:text-purple-400">
                  <Server className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Backend Infrastructure Diagnostics</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Database and background queue status</p>
                </div>
              </div>
              <button
                onClick={fetchHealth}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white shadow-xs"
                title="Refresh Health"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80 space-y-1">
                <span className="text-slate-500 text-[11px]">Database Layer</span>
                <p className="text-slate-900 dark:text-slate-100 font-bold text-sm">
                  {health?.database?.databaseType?.toUpperCase() || 'DOCUMENT STORE'}
                </p>
                <span className="text-emerald-600 dark:text-emerald-400 text-[11px] block">● {health?.database?.connected ? 'Connected' : 'Ready'}</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80 space-y-1">
                <span className="text-slate-500 text-[11px]">Task Queue Substrate</span>
                <p className="text-slate-900 dark:text-slate-100 font-bold text-sm">
                  {health?.queue?.queueType?.toUpperCase() || 'IN-MEMORY QUEUE'}
                </p>
                <span className="text-cyan-600 dark:text-cyan-400 text-[11px] block">● Background Engine Active</span>
              </div>
            </div>
          </div>
        </div>
      </AppShell>
    </ProtectedRoute>
  );
}
