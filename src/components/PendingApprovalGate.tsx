import React from 'react';
import {
  CheckCircle2,
  Clock,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { SafeAuthUser, WORKSPACE_OWNER_NAME } from '../types/admin';
import { UILanguage } from '../types/studio';

interface PendingApprovalGateProps {
  language: UILanguage;
  onChangeLanguage: (lang: UILanguage) => void;
  currentUser: SafeAuthUser;
  onRefreshStatus: () => Promise<void>;
  onSignOut: () => Promise<void>;
  checkingStatus?: boolean;
}

const WING_LABELS: Record<string, { en: string; bn: string }> = {
  'full-studio': { en: 'Full Studio / General', bn: 'সম্পূর্ণ স্টুডিও / সাধারণ' },
  'website-studio': { en: 'Website Design Wing', bn: 'ওয়েবসাইট ডিজাইন উইং' },
  website: { en: 'Website Design Wing', bn: 'ওয়েবসাইট ডিজাইন উইং' },
  'social-studio': { en: 'Social Media Wing', bn: 'সোশ্যাল মিডিয়া উইং' },
  social: { en: 'Social Media Wing', bn: 'সোশ্যাল মিডিয়া উইং' },
  'branding-studio': { en: 'Branding & Corporate Wing', bn: 'ব্র্যান্ডিং ও কর্পোরেট উইং' },
  branding: { en: 'Branding & Corporate Wing', bn: 'ব্র্যান্ডিং ও কর্পোরেট উইং' },
  'product-studio': { en: 'Product Image Studio', bn: 'প্রোডাক্ট ইমেজ স্টুডিও' },
  product: { en: 'Product Image Studio', bn: 'প্রোডাক্ট ইমেজ স্টুডিও' },
  'bulk-generator': { en: 'Bulk 2000 Generator', bn: 'বাল্ক ২০০০ জেনারেটর' },
  studio: { en: 'Custom Design Editor', bn: 'কাস্টম ডিজাইন এডিটর' },
  upload: { en: 'File Upload Manager', bn: 'ফাইল আপলোড ম্যানেজার' },
  export: { en: 'Download Center', bn: 'ডাউনলোড সেন্টার' },
};

export const PendingApprovalGate: React.FC<PendingApprovalGateProps> = ({
  language,
  onChangeLanguage,
  currentUser,
  onRefreshStatus,
  onSignOut,
  checkingStatus = false,
}) => {
  const isRevoked = currentUser.status === 'revoked';
  const requestedKey = (currentUser.requestedWing || 'full-studio').trim().toLowerCase();
  const wingLabelObj = WING_LABELS[requestedKey];
  const wingDisplay = wingLabelObj
    ? language === 'bn'
      ? wingLabelObj.bn
      : wingLabelObj.en
    : currentUser.requestedWing || (language === 'bn' ? 'সাধারণ স্টুডিও এক্সেস' : 'General Studio Access');

  const accountContact = currentUser.email || currentUser.phone || currentUser.identifier;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-3xl w-full mx-auto flex items-center justify-between gap-4 pb-4">
        <div className="flex items-center gap-2.5 text-xs font-medium text-slate-600">
          <img
            src="./pwa-192x192.png"
            alt="AlluraVentures Global"
            className="w-7 h-7 rounded-lg border border-slate-300 object-cover bg-white shrink-0"
          />
          <span className="font-bold text-slate-900">AlluraVentures Global</span>
          <span className="hidden sm:inline text-slate-300">·</span>
          <span className="hidden sm:inline text-slate-500">
            {language === 'bn' ? 'এক্সেস অনুমোদন গেট' : 'Access Governance Gate'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onChangeLanguage(language === 'bn' ? 'en' : 'bn')}
          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 shrink-0 whitespace-nowrap"
        >
          {language === 'bn' ? 'English (EN)' : 'বাংলা ভাষা'}
        </button>
      </div>

      <div className="max-w-xl w-full mx-auto my-auto">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                  isRevoked
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : 'bg-amber-50 border-amber-200 text-amber-700'
                }`}
              >
                {isRevoked ? <ShieldAlert className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
              </div>
              <div className="space-y-1">
                <h1 className="text-lg font-bold text-slate-900 leading-snug">
                  {isRevoked
                    ? language === 'bn'
                      ? 'আপনার অ্যাকাউন্টের এক্সেস বাতিল / স্থগিত করা হয়েছে'
                      : 'Workspace Access Declined or Suspended'
                    : language === 'bn'
                    ? 'অ্যাডমিন অনুমোদনের অপেক্ষায় রয়েছে'
                    : 'Waiting for Super-Admin Approval'}
                </h1>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isRevoked
                    ? language === 'bn'
                      ? `সুপার-অ্যাডমিন (${WORKSPACE_OWNER_NAME}) আপনার রিকোয়েস্টটি অনুমোদন করেননি অথবা এক্সেস বন্ধ রেখেছেন। বিস্তারিত জানতে অ্যাডমিনের সাথে যোগাযোগ করুন।`
                      : `Your access has been declined or revoked by ${WORKSPACE_OWNER_NAME}. Please contact your administrator to restore workspace permissions.`
                    : language === 'bn'
                    ? `আপনার এক্সেস রিকোয়েস্ট সুপার-অ্যাডমিনের (${WORKSPACE_OWNER_NAME}) কাছে পাঠানো হয়েছে। অ্যাডমিন আপনার অ্যাকাউন্ট অনুমোদন ও নির্দিষ্ট উইং নির্ধারণ করে না দেওয়া পর্যন্ত অ্যাপটি ব্যবহার করা যাবে না।`
                    : `Your access request has been sent to ${WORKSPACE_OWNER_NAME}. You will automatically enter the studio once Super-Admin approves your account and assigns your wing permissions.`}
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
                <span className="font-semibold text-slate-800">
                  {language === 'bn' ? 'আবেদনকারীর তথ্য' : 'Submitted Request Details'}
                </span>
                <span className="font-mono text-[11px] font-semibold text-slate-700">
                  {isRevoked
                    ? language === 'bn'
                      ? 'স্ট্যাটাস: বাতিল'
                      : 'Status: Declined'
                    : language === 'bn'
                    ? 'স্ট্যাটাস: অনুমোদনের অপেক্ষায়'
                    : 'Status: Pending Review'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5">
                <div>
                  <div className="text-[11px] text-slate-500">
                    {language === 'bn' ? 'নাম' : 'Name'}
                  </div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {currentUser.displayName}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">
                    {language === 'bn' ? 'ইমেইল / ফোন' : 'Email or Phone'}
                  </div>
                  <div className="font-mono text-slate-800 mt-0.5 break-all">
                    {accountContact}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">
                    {language === 'bn' ? 'প্রার্থিত উইং' : 'Requested Wing'}
                  </div>
                  <div className="font-medium text-slate-900 mt-0.5">{wingDisplay}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">
                    {language === 'bn' ? 'আবেদনের সময়' : 'Submitted At'}
                  </div>
                  <div className="font-mono text-slate-700 mt-0.5 tabular-nums">
                    {new Date(currentUser.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>

              {currentUser.requestNote && (
                <div className="pt-2 border-t border-slate-200">
                  <div className="text-[11px] text-slate-500">
                    {language === 'bn' ? 'কাজের বিবরণ / নোট' : 'Work Note'}
                  </div>
                  <div className="text-slate-800 mt-0.5">{currentUser.requestNote}</div>
                </div>
              )}
            </div>

            {!isRevoked && (
              <div className="flex items-start gap-2.5 px-3.5 py-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-emerald-950">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  {language === 'bn'
                    ? 'অ্যাডমিন প্যানেল থেকে ১-ক্লিকে অ্যাপ্রুভ করার সাথে সাথেই আপনার নির্ধারিত উইং খুলে যাবে।'
                    : 'As soon as Super-Admin approves your request and assigns your wing role, your workspace will unlock automatically.'}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={checkingStatus}
                onClick={() => void onRefreshStatus()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? 'animate-spin' : ''}`} />
                {checkingStatus
                  ? language === 'bn'
                    ? 'স্ট্যাটাস যাচাই হচ্ছে…'
                    : 'Checking Status…'
                  : language === 'bn'
                  ? 'অনুমোদন চেক করুন (Refresh)'
                  : 'Check Approval Status'}
              </button>

              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                {language === 'bn' ? 'সাইন-আউট' : 'Sign Out'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-3xl w-full mx-auto pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
          AlluraVentures Global · Protected Access Approval
        </span>
        <span>Admin: {WORKSPACE_OWNER_NAME}</span>
      </div>
    </div>
  );
};
