import React from 'react';
import { useWorkflowStore } from '../../store/workflowStore';
import {
  Mail,
  MessageSquare,
  Sparkles,
  Database,
  Filter,
  ArrowRightLeft,
  Webhook,
  Calendar,
  Send,
  Bot
} from 'lucide-react';

const PALETTE_ITEMS = [
  {
    category: 'Triggers',
    items: [
      {
        type: 'trigger',
        provider: 'gmail',
        action: 'read_emails',
        label: 'Gmail New Email',
        description: 'Fires when new emails arrive in Gmail inbox.',
        icon: Mail,
        color: 'text-red-500 dark:text-red-400 border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10'
      },
      {
        type: 'trigger',
        provider: 'system',
        action: 'webhook_receive',
        label: 'Webhook Trigger',
        description: 'Accepts incoming HTTP webhook payloads.',
        icon: Webhook,
        color: 'text-cyan-600 dark:text-cyan-400 border-cyan-200 dark:border-cyan-500/30 bg-cyan-50 dark:bg-cyan-500/10'
      },
      {
        type: 'trigger',
        provider: 'google-sheets',
        action: 'read_range',
        label: 'Sheets Row Trigger',
        description: 'Fires when new rows appear in Google Sheets.',
        icon: Database,
        color: 'text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10'
      }
    ]
  },
  {
    category: 'AI Agents',
    items: [
      {
        type: 'ai_agent',
        provider: 'openai',
        action: 'analyze',
        label: 'AI Intelligent Parser',
        description: 'Extracts entities & reasons over payload data.',
        icon: Sparkles,
        color: 'text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-500/30 bg-purple-50 dark:bg-purple-500/10'
      },
      {
        type: 'ai_agent',
        provider: 'openrouter',
        action: 'generate_text',
        label: 'AI Content Drafter',
        description: 'Drafts responses or emails with custom prompts.',
        icon: Bot,
        color: 'text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10'
      }
    ]
  },
  {
    category: 'Integrations & Actions',
    items: [
      {
        type: 'integration',
        provider: 'gmail',
        action: 'send_email',
        label: 'Send Gmail Message',
        description: 'Dispatches emails to customer or team.',
        icon: Send,
        color: 'text-red-500 dark:text-red-400 border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10'
      },
      {
        type: 'integration',
        provider: 'slack',
        action: 'post_message',
        label: 'Slack Channel Alert',
        description: 'Posts message card to designated Slack channel.',
        icon: MessageSquare,
        color: 'text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10'
      },
      {
        type: 'integration',
        provider: 'discord',
        action: 'post_message',
        label: 'Discord Webhook Embed',
        description: 'Sends rich embed notification to Discord.',
        icon: Bot,
        color: 'text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/10'
      },
      {
        type: 'integration',
        provider: 'google-sheets',
        action: 'append_row',
        label: 'Append Sheet Row',
        description: 'Appends structured data to Google Spreadsheet.',
        icon: Database,
        color: 'text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10'
      }
    ]
  },
  {
    category: 'Transform & Logic',
    items: [
      {
        type: 'transform',
        provider: 'system',
        action: 'transform_data',
        label: 'Data Formatter',
        description: 'Maps, renames, and formats JSON properties.',
        icon: ArrowRightLeft,
        color: 'text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-500/30 bg-sky-50 dark:bg-sky-500/10'
      },
      {
        type: 'condition',
        provider: 'system',
        action: 'filter',
        label: 'Condition & Filter',
        description: 'Branches workflow based on field criteria.',
        icon: Filter,
        color: 'text-pink-600 dark:text-pink-400 border-pink-200 dark:border-pink-500/30 bg-pink-50 dark:bg-pink-500/10'
      }
    ]
  }
];

export default function NodePalette() {
  const { addNode } = useWorkflowStore();

  const handleDragStart = (event, nodeData) => {
    event.dataTransfer.setData('application/reactflow', JSON.stringify(nodeData));
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleQuickAdd = (item) => {
    addNode(item.type, item.provider, item.action, item.label);
  };

  return (
    <div className="w-72 h-full border-r border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#0c1220]/90 backdrop-blur-md flex flex-col z-10 transition-colors duration-200">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800/80">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Node Palette</h3>
        <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">Drag to canvas or click to add</p>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-5">
        {PALETTE_ITEMS.map((group, gIdx) => (
          <div key={gIdx} className="space-y-2">
            <h4 className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider px-1">
              {group.category}
            </h4>
            <div className="space-y-1.5">
              {group.items.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={idx}
                    draggable
                    onDragStart={(e) => handleDragStart(e, item)}
                    onClick={() => handleQuickAdd(item)}
                    className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 bg-slate-50 dark:bg-slate-900/60 hover:bg-indigo-50/50 dark:hover:bg-slate-850 cursor-grab active:cursor-grabbing transition-all group shadow-2xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`p-1.5 rounded-md border ${item.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 truncate">
                          {item.label}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
