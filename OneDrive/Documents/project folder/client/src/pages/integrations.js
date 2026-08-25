import React, { useState, useEffect } from 'react';
import ProtectedRoute from '../components/ProtectedRoute';
import AppShell from '../components/AppShell';
import api from '../services/api';
import {
  Mail,
  MessageSquare,
  Bot,
  Database,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  Shield,
  Key,
  Sliders,
  Check,
  X
} from 'lucide-react';

const PROVIDER_METADATA = {
  gmail: {
    title: 'Gmail Integration',
    category: 'Email & Messaging',
    icon: Mail,
    color: 'text-red-500 dark:text-red-400 border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10',
    description: 'Enables autonomous inbox reading, trigger event filtering, and automated email dispatches over Google OAuth 2.0.'
  },
  slack: {
    title: 'Slack Workspace',
    category: 'Team Chat & Alerts',
    icon: MessageSquare,
    color: 'text-amber-500 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10',
    description: 'Post notification cards, route customer escalations, and send message blocks to designated channels.'
  },
  discord: {
    title: 'Discord Server & Bot',
    category: 'Community & Webhooks',
    icon: Bot,
    color: 'text-blue-500 dark:text-blue-400 border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/10',
    description: 'Dispatches rich embeds, webhook notifications, and operational bot alerts to Discord servers.'
  },
  'google-sheets': {
    title: 'Google Sheets & Drive',
    category: 'Spreadsheets & Audit',
    icon: Database,
    color: 'text-emerald-500 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10',
    description: 'Appends data rows into spreadsheets, queries existing table ranges, and maintains live audit sheets.'
  }
};

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState([]);
  const [statusMap, setStatusMap] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [activeModal, setActiveModal] = useState(null);
  const [manualForm, setManualForm] = useState({ apiKey: '', botToken: '', webhookUrl: '' });
  const [message, setMessage] = useState('');

  const fetchIntegrations = async () => {
    try {
      setIsLoading(true);
      const [listRes, statusRes] = await Promise.all([
        api.get('/integrations'),
        api.get('/integrations/status')
      ]);
      setIntegrations(listRes.data.data || []);
      setStatusMap(statusRes.data.data || {});
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const handleConnectOAuth = async (provider) => {
    try {
      const res = await api.get(`/integrations/oauth/${provider}/start`);
      if (res.data.data?.authUrl) {
        window.location.href = res.data.data.authUrl;
      }
    } catch (e) {
      alert(e.response?.data?.error?.message || e.message);
    }
  };

  const handleTestConnection = async (provider) => {
    try {
      const res = await api.post(`/integrations/${provider}/test`);
      if (res.data.data?.ok) {
        setMessage(`✅ ${provider.toUpperCase()}: Connection test passed successfully!`);
      } else {
        setMessage(`⚠️ ${provider.toUpperCase()}: ${res.data.data?.message || 'Connection test failed.'}`);
      }
      fetchIntegrations();
    } catch (e) {
      setMessage(`❌ Error testing connection: ${e.message}`);
    }
  };

  const handleManualSave = async (e) => {
    e.preventDefault();
    if (!activeModal) return;
    try {
      await api.post('/integrations', {
        provider: activeModal,
        ...manualForm
      });
      setMessage(`✅ ${activeModal} credentials stored with AES-256 encryption.`);
      setActiveModal(null);
      fetchIntegrations();
    } catch (e) {
      alert(e.response?.data?.error?.message || e.message);
    }
  };

  return (
    <ProtectedRoute>
      <AppShell title="Third-Party Integrations" subtitle="Manage OAuth credentials and encrypted connections with external services">
        <div className="p-8 space-y-6 max-w-7xl mx-auto">
          {message && (
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/40 text-xs font-mono text-indigo-700 dark:text-cyan-300 flex items-center justify-between shadow-md">
              <span>{message}</span>
              <button onClick={() => setMessage('')} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Security Notice Banner */}
          <div className="p-5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30 flex items-center gap-4 backdrop-blur-sm transition-colors duration-200">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 border border-indigo-200 dark:border-indigo-500/40 flex items-center justify-center text-indigo-600 dark:text-cyan-400 shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">Application-Level Credential Encryption (AES-256-GCM)</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                All OAuth tokens, bot keys, and webhooks are encrypted at rest with your unique master encryption key. Decryption occurs only in-memory during agent execution cycles.
              </p>
            </div>
          </div>

          {/* Integrations Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {['gmail', 'slack', 'discord', 'google-sheets'].map((provider) => {
              const meta = PROVIDER_METADATA[provider];
              const conn = integrations.find(i => i.provider === provider);
              const isConnected = !!conn?.isConnected;
              const Icon = meta.icon;

              return (
                <div
                  key={provider}
                  className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between shadow-xs dark:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl border ${meta.color}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">{meta.title}</h4>
                          <span className="text-[11px] font-mono text-slate-500">{meta.category}</span>
                        </div>
                      </div>

                      {isConnected ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> CONNECTED
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
                          DISCONNECTED
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{meta.description}</p>

                    {isConnected && conn?.accountEmail && (
                      <div className="mt-4 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80 text-[11px] font-mono text-slate-600 dark:text-slate-400 flex items-center justify-between">
                        <span>Account: {conn.accountEmail}</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">HEALTHY</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                    <button
                      onClick={() => setActiveModal(provider)}
                      className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-medium flex items-center gap-1"
                    >
                      <Key className="w-3.5 h-3.5" />
                      <span>API / Token Config</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {isConnected && (
                        <button
                          onClick={() => handleTestConnection(provider)}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold"
                        >
                          Test
                        </button>
                      )}

                      <button
                        onClick={() => handleConnectOAuth(provider)}
                        className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-xs font-semibold shadow-sm dark:shadow-glow-cyan hover:opacity-95 transition-all flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{isConnected ? 'Reconnect' : 'Connect OAuth'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Modal for Manual API / Webhook Credentials */}
          {activeModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
              <div className="w-full max-w-md bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 uppercase">
                    Configure {activeModal.toUpperCase()} Credentials
                  </h3>
                  <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleManualSave} className="space-y-3 text-xs">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 mb-1">API Key / Access Token</label>
                    <input
                      type="password"
                      placeholder="Paste token or key..."
                      value={manualForm.apiKey}
                      onChange={(e) => setManualForm({ ...manualForm, apiKey: e.target.value })}
                      className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-slate-900 dark:text-slate-200 outline-hidden font-mono"
                    />
                  </div>

                  {activeModal === 'discord' && (
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1">Webhook URL</label>
                      <input
                        type="text"
                        placeholder="https://discord.com/api/webhooks/..."
                        value={manualForm.webhookUrl}
                        onChange={(e) => setManualForm({ ...manualForm, webhookUrl: e.target.value })}
                        className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 text-slate-900 dark:text-slate-200 outline-hidden font-mono"
                      />
                    </div>
                  )}

                  <div className="pt-3 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveModal(null)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm"
                    >
                      Save & Encrypt
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </AppShell>
    </ProtectedRoute>
  );
}
