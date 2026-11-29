import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Mail,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { AI_TOOLS_CATALOG, getAiToolsForTab } from '../data/aiToolsCatalog';
import { SafeAuthUser } from '../types/admin';
import { NavigationTab, UILanguage } from '../types/studio';
import { saveMyAiToolBinding } from '../utils/adminAuthClient';

interface TaskAiToolsStripProps {
  language: UILanguage;
  activeTab: NavigationTab;
  taskTitleBn: string;
  taskTitleEn: string;
  currentUser: SafeAuthUser | null;
  onUserUpdated?: (updated: SafeAuthUser) => void;
  onOpenFullHub?: () => void;
}

export const TaskAiToolsStrip: React.FC<TaskAiToolsStripProps> = ({
  language,
  activeTab,
  taskTitleBn,
  taskTitleEn,
  currentUser,
  onUserUpdated,
  onOpenFullHub,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [skipAi, setSkipAi] = useState(false);
  const [bindingId, setBindingId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const taskTools = getAiToolsForTab(activeTab, 9);
  const bindings = currentUser?.aiToolAccounts || {};
  const userEmailHandle =
    currentUser?.email || currentUser?.phone || currentUser?.identifier || 'your-email@gmail.com';

  const handleBindAndOpen = async (toolId: string, toolUrl: string, toolName: string) => {
    setBindingId(toolId);
    try {
      if (currentUser && !bindings[toolId]) {
        const res = await saveMyAiToolBinding({
          toolId,
          connected: true,
          accountHandle: userEmailHandle,
        });
        onUserUpdated?.(res.user);
        setStatusNotice(
          language === 'bn'
            ? `"${toolName}" আপনার ইমেইল (${userEmailHandle}) এর সাথে যুক্ত হয়েছে।`
            : `Linked "${toolName}" to ${userEmailHandle}.`
        );
      }
      window.open(toolUrl, '_blank', 'noopener,noreferrer');
    } catch {
      window.open(toolUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setBindingId(null);
    }
  };

  if (skipAi) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-600">
          {language === 'bn'
            ? 'AI টুলস ছাড়াই সরাসরি স্টুডিওতে কাজ চলছে (ঐচ্ছিক AI লুকানো আছে)।'
            : 'Working natively without AI tools (Optional AI panel hidden).'}
        </span>
        <button
          type="button"
          onClick={() => setSkipAi(false)}
          className="text-teal-700 font-semibold hover:underline"
        >
          {language === 'bn'
            ? `ফ্রি AI টুলস দেখুন (${AI_TOOLS_CATALOG.length}টি)`
            : `Show Free AI Tools (${AI_TOOLS_CATALOG.length})`}
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-teal-200 rounded-xl overflow-hidden shadow-xs">
      <div className="px-4 py-3 bg-teal-50/70 border-b border-teal-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
            <Wand2 className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 flex flex-wrap items-center gap-2">
              <span>
                {language === 'bn'
                  ? `${taskTitleBn} — ঐচ্ছিক ফ্রি AI টুলস (${AI_TOOLS_CATALOG.length}টি $0 টুল)`
                  : `${taskTitleEn} — Optional Free AI Tools (${AI_TOOLS_CATALOG.length} $0 Tools)`}
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold">
                100% Free · No Payment
              </span>
            </div>
            <div className="text-[11px] text-slate-600 truncate">
              {language === 'bn'
                ? 'চাইলে নিজের ইমেইল দিয়ে ব্যবহার করুন অথবা AI ছাড়াই সরাসরি অ্যাপে কাজ করুন।'
                : 'Optional: open & bind via your email, or skip and work 100% inside the studio.'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
          <button
            type="button"
            onClick={() => setSkipAi(true)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 font-medium"
          >
            {language === 'bn' ? 'AI ছাড়া কাজ করুন' : 'Skip AI'}
          </button>
          {onOpenFullHub && (
            <button
              type="button"
              onClick={onOpenFullHub}
              className="px-2.5 py-1.5 rounded-lg border border-teal-300 bg-white text-teal-800 hover:bg-teal-50 font-semibold"
            >
              {language === 'bn'
                ? `সব ${AI_TOOLS_CATALOG.length}টি দেখুন`
                : `All ${AI_TOOLS_CATALOG.length} Tools`}
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-700 text-white hover:bg-teal-800 font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {expanded
              ? language === 'bn'
                ? 'সংক্ষিপ্ত করুন'
                : 'Collapse'
              : language === 'bn'
              ? 'কাজের AI দেখুন'
              : 'Show Task AI'}
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Compact single-row preview strip even when collapsed so AI tools show normally on each task */}
      {!expanded && (
        <div className="px-4 py-2.5 flex flex-wrap items-center gap-2 text-[11px]">
          {taskTools.slice(0, 6).map((t) => {
            const isLinked = Boolean(bindings[t.id]);
            return (
              <button
                key={t.id}
                type="button"
                disabled={bindingId === t.id}
                onClick={() => void handleBindAndOpen(t.id, t.url, t.name)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors ${
                  isLinked
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-teal-50 hover:border-teal-300'
                }`}
                title={`${t.freePlanNoteEn} — ${language === 'bn' ? t.useCaseBn : t.useCaseEn}`}
              >
                {isLinked && <CheckCircle2 className="w-3 h-3 text-emerald-700" />}
                <span className="font-semibold">{t.name}</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </button>
            );
          })}
        </div>
      )}

      {expanded && (
        <div className="p-4 space-y-3">
          {statusNotice && (
            <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] text-emerald-900 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>{statusNotice}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {taskTools.map((tool) => {
              const bound = bindings[tool.id];
              return (
                <div
                  key={tool.id}
                  className="p-3 border border-slate-200 rounded-lg bg-slate-50/70 flex flex-col justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 truncate">{tool.name}</span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 shrink-0">
                        $0 Free
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">
                      {language === 'bn' ? tool.useCaseBn : tool.useCaseEn}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                    <span className="text-[10px] text-slate-500 truncate">
                      {bound ? `Linked: ${bound.accountHandle}` : tool.freePlanNoteEn}
                    </span>
                    <button
                      type="button"
                      disabled={bindingId === tool.id}
                      onClick={() => void handleBindAndOpen(tool.id, tool.url, tool.name)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-teal-700 text-white hover:bg-teal-800 text-[11px] font-semibold shrink-0"
                    >
                      {language === 'bn' ? 'ইমেইল দিয়ে খুলুন' : 'Use Free'}
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
