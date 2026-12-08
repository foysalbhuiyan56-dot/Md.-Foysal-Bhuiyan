import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Globe,
  KeyRound,
  Lock,
  LogIn,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Tv,
  UserPlus,
} from 'lucide-react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { firebaseAuth, googleAuthProvider } from '../firebase';
import {
  AccessFilterRecord,
  AdminCustomFilter,
  BANGLA_WORKFLOW_MESSAGES,
  EnabledWorkspaceTools,
  PortalMode,
  SafeAuthUser,
  WORKSPACE_OWNER_NAME,
} from '../types/admin';
import {
  loginAdminWithGoogle,
  loginUserWithGoogle,
  loginWithIdentifier,
  registerAccessRequest,
  resetPasswordApi,
} from '../utils/adminAuthClient';
import { UILanguage } from '../types/studio';
import { InteractiveDemoPptModal } from './InteractiveDemoPptModal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AuthLoginGateProps {
  language: UILanguage;
  onChangeLanguage: (lang: UILanguage) => void;
  adminConfigured: boolean;
  portalMode: PortalMode;
  onSwitchPortal?: (nextPortal: PortalMode) => void;
  initialEmail?: string;
  invitedWing?: string;
  themeMode?: 'night' | 'day';
  onToggleTheme?: () => void;
  onAuthenticated: (payload: {
    user: SafeAuthUser;
    enabledTools: EnabledWorkspaceTools;
    customFilters: AdminCustomFilter[];
    accessFilters?: AccessFilterRecord[];
  }) => void;
}

type AuthTabMode = 'signin' | 'register' | 'reset';

const ADMIN_ALLOWED_EMAIL = 'foysalbhuiyan56@gmail.com';

const WING_SWATCHES = [
  { nameEn: 'AlluraVentures Global', nameBn: 'অ্যালুরাভেঞ্চার্স গ্লোবাল', hex: '#0B132B', bg: 'bg-slate-100', border: 'border-slate-300', dot: 'bg-slate-900', text: 'text-slate-900' },
  { nameEn: 'AlluraCart', nameBn: 'অ্যালুরাকার্ট', hex: '#FF7F00', bg: 'bg-orange-50', border: 'border-orange-200', dot: 'bg-orange-600', text: 'text-orange-900' },
  { nameEn: 'Alluracartbd', nameBn: 'অ্যালুরাকার্টবিডি', hex: '#065F46', bg: 'bg-emerald-50', border: 'border-emerald-200', dot: 'bg-emerald-700', text: 'text-emerald-900' },
  { nameEn: 'AlluraExpress', nameBn: 'অ্যালুরাএক্সপ্রেস', hex: '#DC2626', bg: 'bg-red-50', border: 'border-red-200', dot: 'bg-red-600', text: 'text-red-900' },
  { nameEn: 'AlluraBeautyCare', nameBn: 'বিউটিকেয়ার', hex: '#D4AF37', bg: 'bg-amber-50', border: 'border-amber-200', dot: 'bg-amber-600', text: 'text-amber-900' },
  { nameEn: 'ELVYN', nameBn: 'এলভিন (ELVYN)', hex: '#B45309', bg: 'bg-amber-50', border: 'border-amber-300', dot: 'bg-amber-700', text: 'text-amber-950' },
  { nameEn: 'Pure Harvest BD', nameBn: 'পিওর হারভেস্ট বিডি', hex: '#065F46', bg: 'bg-emerald-50', border: 'border-emerald-200', dot: 'bg-emerald-700', text: 'text-emerald-900' },
  { nameEn: 'PureBD Food', nameBn: 'পিওরবিডি ফুড', hex: '#059669', bg: 'bg-emerald-50', border: 'border-emerald-200', dot: 'bg-emerald-600', text: 'text-emerald-900' },
  { nameEn: 'NaturaVey', nameBn: 'ন্যাচারাভে', hex: '#047857', bg: 'bg-teal-50', border: 'border-teal-200', dot: 'bg-teal-700', text: 'text-teal-900' },
  { nameEn: 'Allura Publications', nameBn: 'অ্যালুরা পাবলিকেশন্স', hex: '#0B132B', bg: 'bg-slate-100', border: 'border-slate-300', dot: 'bg-slate-900', text: 'text-slate-900' },
  { nameEn: 'AlluraFood', nameBn: 'অ্যালুরাফুড', hex: '#EA580C', bg: 'bg-orange-50', border: 'border-orange-200', dot: 'bg-orange-700', text: 'text-orange-900' },
  { nameEn: 'Marketplace B2B Sales', nameBn: 'মার্কেটপ্লেস বি২বি সেলস', hex: '#2563EB', bg: 'bg-blue-50', border: 'border-blue-200', dot: 'bg-blue-700', text: 'text-blue-900' },
];

export const AuthLoginGate: React.FC<AuthLoginGateProps> = ({
  language,
  onChangeLanguage,
  portalMode,
  onSwitchPortal,
  initialEmail = '',
  invitedWing = '',
  themeMode = 'day',
  onToggleTheme,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<AuthTabMode>('signin');
  const [identifier, setIdentifier] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [regEmail, setRegEmail] = useState(initialEmail);
  const [regPhone, setRegPhone] = useState('');
  const [requestedWing, setRequestedWing] = useState(invitedWing || 'full-studio');
  const [requestNote, setRequestNote] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [showDemoPpt, setShowDemoPpt] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [appInstalled, setAppInstalled] = useState(false);

  // Recovery codes returned immediately on first Admin setup
  const [pendingSetupAuth] = useState<{
    user: SafeAuthUser;
    enabledTools: EnabledWorkspaceTools;
    customFilters: AdminCustomFilter[];
    accessFilters: AccessFilterRecord[];
    recoveryCodes: string[];
  } | null>(null);
  const [copiedCodes, setCopiedCodes] = useState(false);

  useEffect(() => {
    if (!initialEmail) return;
    setIdentifier((prev) => prev || initialEmail);
    setRegEmail((prev) => prev || initialEmail);
  }, [initialEmail]);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setAppInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const res = await installPrompt.userChoice;
    if (res.outcome === 'accepted') {
      setInstallPrompt(null);
      setAppInstalled(true);
    }
  };

  const handleAdminGoogleSignIn = async () => {
    setGoogleSigningIn(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      googleAuthProvider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(firebaseAuth, googleAuthProvider);
      const email = (cred.user.email || '').trim().toLowerCase();
      if (email !== ADMIN_ALLOWED_EMAIL) {
        await signOut(firebaseAuth);
        setErrorMsg(
          language === 'bn'
            ? `অ্যাক্সেস অনুমোদিত নয়! শুধুমাত্র নির্ধারিত অ্যাডমিন Google অ্যাকাউন্ট (${ADMIN_ALLOWED_EMAIL}) দিয়ে সাইন-ইন করা যাবে।`
            : `Access Denied — Only ${ADMIN_ALLOWED_EMAIL} is permitted to sign in on the Admin portal.`
        );
        return;
      }
      const idToken = await cred.user.getIdToken(true);
      const res = await loginAdminWithGoogle(idToken);
      onAuthenticated({
        user: res.user,
        enabledTools: res.enabledTools,
        customFilters: res.customFilters,
        accessFilters: res.accessFilters || [],
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : BANGLA_WORKFLOW_MESSAGES.adminGoogleOnly;
      setErrorMsg(msg);
    } finally {
      setGoogleSigningIn(false);
    }
  };

  const handleUserGoogleSignIn = async () => {
    setGoogleSigningIn(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await loginUserWithGoogle({
        requestedWing,
        requestNote: requestNote.trim(),
      });
      onAuthenticated({
        user: res.user,
        enabledTools: res.enabledTools,
        customFilters: res.customFilters,
        accessFilters: res.accessFilters || [],
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setGoogleSigningIn(false);
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await loginWithIdentifier({
        identifier,
        password,
        portalMode: 'user',
      });
      onAuthenticated({
        user: res.user,
        enabledTools: res.enabledTools,
        customFilters: res.customFilters,
        accessFilters: res.accessFilters || [],
      });
    } catch (err) {
      const eObj = err as Error;
      setErrorMsg(eObj.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await registerAccessRequest({
        displayName,
        email: regEmail,
        phone: regPhone,
        password,
        requestedWing,
        requestNote: requestNote.trim(),
      });
      if (res.user) {
        onAuthenticated({
          user: res.user,
          enabledTools: res.enabledTools || {
            canva: true,
            teamSync: true,
            aiVisuals: true,
            bulk2000: true,
            selfTest: true,
          },
          customFilters: res.customFilters || [],
          accessFilters: res.accessFilters || [],
        });
        return;
      }
      setNoticeMsg(res.message);
      setPassword('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Access request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await resetPasswordApi({
        mode: 'staff-request',
        identifier,
        newPassword,
      });
      setNoticeMsg(
        res.message ||
          (language === 'bn'
            ? 'পাসওয়ার্ড রিসেট রিকোয়েস্ট অ্যাডমিনের কাছে পাঠানো হয়েছে।'
            : `Reset request submitted to ${WORKSPACE_OWNER_NAME}.`)
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Password reset request failed.');
    } finally {
      setLoading(false);
    }
  };

  if (pendingSetupAuth) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {language === 'bn'
                  ? 'অ্যাডমিন পাসওয়ার্ড সেট সম্পন্ন — রিকভারি কোড সংরক্ষণ করুন'
                  : 'Super-Admin Setup Complete — Save Your Recovery Backup Codes'}
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                {language === 'bn'
                  ? 'ভবিষ্যতে পাসওয়ার্ড ভুলে গেলে SMS বা কোনো ফি ছাড়াই নিচের যেকোনো একটি ব্যাকআপ কোড দিয়ে Admin রিসেট করতে পারবেন।'
                  : 'Keep these 6 one-time Recovery Backup Codes safe to reset your Admin password anytime at $0 cost.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 p-4 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs text-slate-900">
            {pendingSetupAuth.recoveryCodes.map((c) => (
              <div key={c} className="px-2.5 py-1.5 bg-white border border-slate-200 rounded">
                {c}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(pendingSetupAuth.recoveryCodes.join('\n'));
                  setCopiedCodes(true);
                  setTimeout(() => setCopiedCodes(false), 2000);
                } catch {
                  // ignore
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {copiedCodes ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCodes ? 'Copied Codes' : 'Copy All Backup Codes'}
            </button>

            <button
              type="button"
              onClick={() =>
                onAuthenticated({
                  user: pendingSetupAuth.user,
                  enabledTools: pendingSetupAuth.enabledTools,
                  customFilters: pendingSetupAuth.customFilters,
                  accessFilters: pendingSetupAuth.accessFilters,
                })
              }
              className="flex-1 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
            >
              {language === 'bn' ? 'স্টুডিও ওয়ার্কস্পেসে প্রবেশ করুন' : 'Enter Studio Workspace'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FCFBF7] via-slate-50 to-slate-100 text-[#0B182E] flex flex-col justify-between p-4 sm:p-8">
      {/* Subtle Top Storefront Utility Header */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 pb-4">
        <div className="flex items-center gap-2.5 text-xs font-medium text-slate-600">
          <img
            src="./pwa-192x192.png"
            alt="AlluraVentures Global Official AVG Logo"
            className="w-7 h-7 rounded-lg border border-[#C4A462]/75 shadow-xs object-cover bg-[#FCFBF7] shrink-0"
          />
          <span className="font-bold text-[#0B182E]">AlluraVentures Global</span>
          <span className="hidden sm:inline text-[#C4A462]">·</span>
          <span className="hidden sm:inline text-slate-600">Official Creative Production Suite</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              title={themeMode === 'night' ? 'Day Mode' : 'Night Mode'}
            >
              {themeMode === 'night' ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowDemoPpt(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#0B132B] bg-gradient-to-r from-[#D4AF37] to-amber-300 rounded-lg shadow-sm hover:brightness-105"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>{language === 'bn' ? 'ডেমো প্রেজেন্টেশন (PPT)' : 'Interactive Demo PPT'}</span>
          </button>

          {onSwitchPortal && (
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setNoticeMsg(null);
                onSwitchPortal(portalMode === 'admin' ? 'user' : 'admin');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                portalMode === 'admin'
                  ? 'text-emerald-800 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                  : 'text-slate-800 bg-white border-slate-300 hover:bg-slate-100'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-blue-700" />
              {portalMode === 'admin'
                ? language === 'bn'
                  ? 'ইউজার পোর্টালে যান'
                  : 'User Portal'
                : language === 'bn'
                ? 'অ্যাডমিন পোর্টালে যান'
                : 'Admin Portal'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onChangeLanguage(language === 'bn' ? 'en' : 'bn')}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 shrink-0"
          >
            {language === 'bn' ? 'English (EN)' : 'বাংলা ভাষা'}
          </button>
        </div>
      </div>

      {/* Play Store-Inspired 2-Column Storefront + Corporate Blue/Emerald Sign-In Grid */}
      <div className="max-w-5xl w-full mx-auto my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-4">
        {/* LEFT COLUMN: Play Store App Listing Showcase */}
        <div className="lg:col-span-7 space-y-6">
          {/* Official Brand Banner Showcase */}
          <div className="overflow-hidden rounded-2xl border border-[#C4A462]/65 bg-[#FCFBF7] shadow-sm">
            <img
              src="./logo-banner.png"
              alt="AlluraVentures Global — Elevating Enterprises, Expanding Horizons."
              className="w-full h-auto max-h-40 object-contain mx-auto"
            />
          </div>

          {/* Play-Store App Tile + Attribution */}
          <div className="flex items-start gap-4 sm:gap-5">
            <img
              src="./pwa-192x192.png"
              alt="AlluraVentures Global Official AVG Logo"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shadow-md shrink-0 border-2 border-[#C4A462]/80 object-cover bg-[#FCFBF7]"
            />

            <div className="min-w-0 space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0B182E] tracking-tight">
                AlluraVentures Global
              </h1>
              <div className="text-xs sm:text-sm font-semibold text-[#9A7B38]">
                Elevating Enterprises, Expanding Horizons. · Owner: {WORKSPACE_OWNER_NAME}
              </div>
              <div className="text-xs text-slate-600">
                {language === 'bn'
                  ? 'স্টুডিও ভার্সন · $0 ফ্রি এন্টারপ্রাইজ ইঞ্জিন · ভেরিফায়েড টিম এক্সেস'
                  : 'Studio Edition · Zero-Cost Browser Engine · Verified Gmail & Phone Login'}
              </div>
            </div>
          </div>

          {/* Unboxed 3-Metric Play-Store Info Strip */}
          <div className="grid grid-cols-3 divide-x divide-slate-200 border-y border-slate-200 py-3.5 text-center sm:text-left">
            <div className="pr-3">
              <div className="text-base sm:text-lg font-bold text-slate-900 tabular-nums">
                900+
              </div>
              <div className="text-[11px] text-slate-500">
                {language === 'bn' ? 'প্রফেশনাল টেমপ্লেট' : 'Design Templates'}
              </div>
            </div>
            <div className="px-3">
              <div className="text-base sm:text-lg font-bold text-amber-700 tabular-nums">
                12 Master Wings
              </div>
              <div className="text-[11px] text-slate-500">
                {language === 'bn' ? 'অলুরা, এলভিন ও পিওর বিডি উইং' : 'Allura, ELVYN & Pure BD Wings'}
              </div>
            </div>
            <div className="pl-3">
              <div className="text-base sm:text-lg font-bold text-emerald-700 tabular-nums">
                200+ AI Tools
              </div>
              <div className="text-[11px] text-slate-500">
                {language === 'bn' ? 'ফ্রি AI ও বাল্ক ২০০০' : 'Free Hub + Bulk 2K'}
              </div>
            </div>
          </div>

          {/* 5-Wing Distinct Color Preview Strip */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-700" />
              {language === 'bn'
                ? 'প্রতিটি ক্রিয়েটিভ উইং-এর নিজস্ব ইউজার-ফ্রেন্ডলি কালার পরিচিতি'
                : 'Distinct Color Identity Across All Creative Wings'}
            </div>
            <div className="flex flex-wrap gap-2">
              {WING_SWATCHES.map((sw) => (
                <div
                  key={sw.nameEn}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium ${sw.bg} ${sw.border} ${sw.text}`}
                >
                  <span className={`w-2.5 h-2.5 rounded-sm ${sw.dot}`} />
                  <span>{language === 'bn' ? sw.nameBn : sw.nameEn}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Storefront Capability List + Optional Install PWA CTA */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  {language === 'bn'
                    ? 'Gmail অথবা মোবাইল নম্বর দিয়ে নিরাপদ লগইন ও অ্যাডমিন অ্যাপ্রুভাল'
                    : 'Sign in cleanly using approved Gmail or Mobile Phone'}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  {language === 'bn'
                    ? 'ওয়েবসাইট, সোশ্যাল, ব্র্যান্ডিং ও প্রোডাক্ট উইং-এ বাল্ক ২,০০০ ফাইল ইনপুট'
                    : 'Direct Bulk 2,000 batch processing inside every studio wing'}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  {language === 'bn'
                    ? 'এন্টারপ্রাইজ ক্রিয়েটিভ ওয়ার্কফ্লো, টেমপ্লেট ও নিরাপদ টিম সিঙ্ক'
                    : 'Enterprise creative workflow, templates & verified team sync'}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  {language === 'bn'
                    ? 'নিরাপদ রোল-ভিত্তিক এক্সেস ও প্রতিটি উইং-এ আলাদা অনুমোদন ব্যবস্থা'
                    : 'Protected role-based workspace & per-wing access governance'}
                </span>
              </div>
            </div>

            {installPrompt && !appInstalled && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-600">
                  {language === 'bn'
                    ? 'ডেস্কটপ বা মোবাইলে অ্যাপ হিসেবে ইনস্টল করতে পারেন।'
                    : 'Install AlluraVentures Global directly onto your device.'}
                </span>
                <button
                  type="button"
                  onClick={() => void handleInstallApp()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 shrink-0 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  {language === 'bn' ? 'অ্যাপ ইনস্টল করুন' : 'Install App'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Play-Store Sign-In / Access / Reset Card */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            {/* Dual Corporate Blue + Play Emerald Accent Bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-blue-700 via-teal-600 to-emerald-700" />

            <div className="p-6 space-y-5">
              {/* Portal Mode Filter / Switcher (User Access Default, Admin Filter) */}
              {onSwitchPortal && (
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setNoticeMsg(null);
                      onSwitchPortal('user');
                    }}
                    className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                      portalMode === 'user'
                        ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${portalMode === 'user' ? 'bg-emerald-600' : 'bg-slate-400'}`} />
                    {language === 'bn' ? 'ইউজার অ্যাক্সেস (ডিফল্ট)' : 'User Access (Default)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setNoticeMsg(null);
                      onSwitchPortal('admin');
                    }}
                    className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                      portalMode === 'admin'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ShieldCheck className={`w-3.5 h-3.5 ${portalMode === 'admin' ? 'text-emerald-400' : 'text-slate-500'}`} />
                    {language === 'bn' ? 'অ্যাডমিন পোর্টাল' : 'Admin Portal'}
                  </button>
                </div>
              )}

              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-base font-bold text-slate-900">
                    {portalMode === 'admin'
                      ? language === 'bn'
                        ? 'সুপার-অ্যাডমিন Google পোর্টাল'
                        : 'Super-Admin Google Portal'
                      : language === 'bn'
                      ? 'ইউজার সাইন-ইন পোর্টাল'
                      : 'User Sign-In Portal'}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {portalMode === 'admin'
                      ? language === 'bn'
                        ? 'শুধুমাত্র অনুমোদিত অ্যাডমিন Google অ্যাকাউন্ট দিয়ে প্রবেশ করুন'
                        : 'Restricted to authorized Admin Google Sign-In only'
                      : language === 'bn'
                      ? 'আপনার Gmail বা মোবাইল নম্বর দিয়ে সহজেই সাইন-ইন অথবা রেজিস্টার করুন'
                      : 'Sign in or create your account to preview and request wing access'}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-md shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {portalMode === 'admin' ? 'Admin Gate' : 'User Access'}
                </span>
              </div>

              {portalMode === 'admin' ? (
                <div className="space-y-4">
                  <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-950 space-y-1.5">
                    <div className="font-bold flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
                      {language === 'bn'
                        ? 'শুধুমাত্র নির্ধারিত অ্যাডমিন পোর্টাল'
                        : 'Exclusive Super-Admin Google Authentication'}
                    </div>
                    <p className="text-[11px] text-blue-900 leading-relaxed">
                      {language === 'bn'
                        ? 'এই অ্যাডমিন লিংকে কেবল foysalbhuiyan56@gmail.com (গুগল সাইন-ইন) থাকলে তবেই প্রবেশ করা যাবে। অন্য কোনো অ্যাকাউন্ট দিয়ে সাইন-ইন করা যাবে না।'
                        : `Only ${ADMIN_ALLOWED_EMAIL} signed into Google is permitted to enter this Admin portal. All other accounts are automatically blocked.`}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={googleSigningIn}
                    onClick={() => void handleAdminGoogleSignIn()}
                    className="w-full inline-flex items-center justify-center gap-2.5 py-3 px-4 text-xs font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shadow-xs"
                  >
                    <LogIn className="w-4 h-4" />
                    {googleSigningIn
                      ? language === 'bn'
                        ? 'Google যাচাই চলছে…'
                        : 'Verifying Google Account…'
                      : language === 'bn'
                      ? 'Google দিয়ে অ্যাডমিন সাইন-ইন করুন'
                      : 'Sign In with Google (Admin Only)'}
                  </button>
                </div>
              ) : (
                <>
                  {(initialEmail || invitedWing) && (
                    <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-lg text-[11px] text-emerald-950 space-y-1">
                      <div className="font-semibold">
                        {language === 'bn'
                          ? `সরাসরি স্টুডিও ইনভাইট${invitedWing ? ` · ${invitedWing}` : ''}`
                          : `Direct Workspace Invite${invitedWing ? ` · ${invitedWing}` : ''}`}
                      </div>
                      {initialEmail && (
                        <div className="font-mono text-emerald-900 break-all">{initialEmail}</div>
                      )}
                      <div className="text-emerald-800">
                        {language === 'bn'
                          ? 'Google বা নাম-ইমেইল দিয়ে এক্সেস রিকোয়েস্ট পাঠান। অ্যাডমিন প্যানেল থেকে অ্যাপ্রুভ করলে অ্যাপ ব্যবহার করতে পারবেন।'
                          : 'Send an access request with Google or Email/Phone. Once Admin approves, your assigned wings unlock.'}
                      </div>
                    </div>
                  )}

                  {/* Wing & Note selector so both Google and Registration requests attach requested wing */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                    <label className="block space-y-1">
                      <span className="font-medium text-slate-700">
                        {language === 'bn'
                          ? 'কোন উইং-এর এক্সেস চান? (রিকোয়েস্ট করার আগে বাছুন)'
                          : 'Requested Studio Wing (for Admin Approval)'}
                      </span>
                      <select
                        value={requestedWing}
                        onChange={(e) => setRequestedWing(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="full-studio">
                          {language === 'bn' ? 'সম্পূর্ণ স্টুডিও / সাধারণ' : 'Full Studio / General'}
                        </option>
                        <option value="website-studio">
                          {language === 'bn' ? 'ওয়েবসাইট ডিজাইন উইং' : 'Website Design Wing'}
                        </option>
                        <option value="social-studio">
                          {language === 'bn' ? 'সোশ্যাল মিডিয়া উইং' : 'Social Media Wing'}
                        </option>
                        <option value="branding-studio">
                          {language === 'bn' ? 'ব্র্যান্ডিং ও কর্পোরেট উইং' : 'Branding & Corporate Wing'}
                        </option>
                        <option value="product-studio">
                          {language === 'bn' ? 'প্রোডাক্ট ইমেজ স্টুডিও' : 'Product Image Studio'}
                        </option>
                        <option value="bulk-generator">
                          {language === 'bn' ? 'বাল্ক ২০০০ জেনারেটর' : 'Bulk 2000 Generator'}
                        </option>
                        <option value="studio">
                          {language === 'bn' ? 'কাস্টম ডিজাইন এডিটর' : 'Custom Design Editor'}
                        </option>
                        <option value="export">
                          {language === 'bn' ? 'ডাউনলোড সেন্টার' : 'Download Center'}
                        </option>
                      </select>
                    </label>
                    <input
                      type="text"
                      value={requestNote}
                      onChange={(e) => setRequestNote(e.target.value)}
                      maxLength={200}
                      placeholder={
                        language === 'bn'
                          ? 'কাজের নোট লিখুন (ঐচ্ছিক, যেমন: প্রোডাক্ট ব্যানার ডিজাইন)'
                          : 'Optional role / work note for Admin'
                      }
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  {/* Universal Cross-Browser Firebase Google Sign-In */}
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      disabled={googleSigningIn || loading}
                      onClick={() => void handleUserGoogleSignIn()}
                      className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 text-xs font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shadow-xs"
                    >
                      <LogIn className="w-4 h-4 text-emerald-400" />
                      {googleSigningIn
                        ? language === 'bn'
                          ? 'Google সাইন-ইন চলছে…'
                          : 'Signing in with Google…'
                        : language === 'bn'
                        ? 'Google দিয়ে সাইন-ইন / এক্সেস রিকোয়েস্ট পাঠান'
                        : 'Continue with Google (Request / Sign In)'}
                    </button>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 uppercase tracking-wider">
                      <span className="h-px flex-1 bg-slate-200" />
                      <span>
                        {language === 'bn'
                          ? 'অথবা ইমেইল / ফোন পাসওয়ার্ড'
                          : 'or Email / Phone Password'}
                      </span>
                      <span className="h-px flex-1 bg-slate-200" />
                    </div>
                  </div>

                  {/* User-Only Mode Switcher (Admin Controls Hidden) */}
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signin');
                        setErrorMsg(null);
                        setNoticeMsg(null);
                      }}
                      className={`py-1.5 px-2 rounded-md font-medium transition-colors ${
                        mode === 'signin'
                          ? 'bg-white text-emerald-700 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {language === 'bn' ? 'লগইন' : 'Sign In'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setErrorMsg(null);
                        setNoticeMsg(null);
                      }}
                      className={`py-1.5 px-2 rounded-md font-medium transition-colors ${
                        mode === 'register'
                          ? 'bg-white text-blue-700 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {language === 'bn' ? 'রেজিস্টার' : 'Register'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setErrorMsg(null);
                        setNoticeMsg(null);
                      }}
                      className={`py-1.5 px-2 rounded-md font-medium transition-colors ${
                        mode === 'reset'
                          ? 'bg-white text-blue-700 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {language === 'bn' ? 'রিসেট' : 'Reset'}
                    </button>
                  </div>

                  {mode === 'signin' && (
                    <form onSubmit={handleSignInSubmit} className="space-y-3.5 text-xs">
                      <label className="block space-y-1">
                        <span className="font-medium text-slate-700">
                          {language === 'bn' ? 'ইমেইল অথবা মোবাইল নম্বর' : 'Email or Phone Number'}
                        </span>
                        <input
                          type="text"
                          required
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder="email@company.com or 01XXXXXXXXX"
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-medium text-slate-700">
                          {language === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
                        </span>
                        <input
                          type="password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap"
                      >
                        <LogIn className="w-4 h-4" />
                        {loading ? 'Signing In…' : language === 'bn' ? 'অ্যাপে প্রবেশ করুন' : 'Open Studio & Sign In'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMode('reset')}
                        className="w-full text-center text-[11px] font-medium text-blue-700 hover:underline pt-1"
                      >
                        {language === 'bn'
                          ? 'পাসওয়ার্ড ভুলে গেছেন? রিসেট রিকোয়েস্ট পাঠান'
                          : 'Forgot password? Request account reset'}
                      </button>
                    </form>
                  )}

                  {mode === 'register' && (
                    <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
                      <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-[11px] text-blue-900">
                        {language === 'bn'
                          ? 'নাম, ইমেইল/ফোন ও পাসওয়ার্ড দিয়ে এক্সেস রিকোয়েস্ট পাঠান। অ্যাডমিন আপনার অ্যাকাউন্ট অনুমোদন করলে তবেই অ্যাপে প্রবেশ করতে পারবেন।'
                          : 'Submit your name, email/phone, and password to request access. Super-Admin must approve your request before you can enter.'}
                      </div>
                      <label className="block space-y-1">
                        <span className="font-medium text-slate-700">Your Name</span>
                        <input
                          type="text"
                          required
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Designer / Staff Name"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-medium text-slate-700">Email Address</span>
                        <input
                          type="email"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="staff@example.com"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-medium text-slate-700">Phone Number (optional if Email given)</span>
                        <input
                          type="tel"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="017XXXXXXXX"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-medium text-slate-700">Create Login Password</span>
                        <input
                          type="password"
                          required
                          minLength={4}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min 4 characters"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
                      >
                        <UserPlus className="w-4 h-4" />
                        {loading
                          ? language === 'bn'
                            ? 'রিকোয়েস্ট পাঠানো হচ্ছে…'
                            : 'Submitting Request…'
                          : language === 'bn'
                          ? 'এক্সেস রিকোয়েস্ট পাঠান (অ্যাডমিন অনুমোদনের পর চালু হবে)'
                          : 'Submit Access Request (Requires Admin Approval)'}
                      </button>
                    </form>
                  )}

                  {mode === 'reset' && (
                    <form onSubmit={handleResetSubmit} className="space-y-3 text-xs">
                      <label className="block space-y-1">
                        <span className="font-medium text-slate-700">
                          {language === 'bn' ? 'আপনার নিবন্ধিত ইমেইল বা ফোন' : 'Your Registered Email or Phone'}
                        </span>
                        <input
                          type="text"
                          required
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder="Email or Phone"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-medium text-slate-700">
                          {language === 'bn' ? 'নতুন কাঙ্ক্ষিত পাসওয়ার্ড (ঐচ্ছিক)' : 'Requested New Password (optional)'}
                        </span>
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min 4 characters"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
                      >
                        <KeyRound className="w-4 h-4" />
                        {language === 'bn'
                          ? 'পাসওয়ার্ড রিসেট রিকোয়েস্ট পাঠান'
                          : 'Notify Admin to Reset My Password'}
                      </button>
                    </form>
                  )}
                </>
              )}

              {noticeMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
                  {noticeMsg}
                </div>
              )}
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900 space-y-2">
                  <div>{errorMsg}</div>
                  {mode === 'signin' && /no account found/i.test(errorMsg) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (identifier.includes('@') && !regEmail) {
                          setRegEmail(identifier.trim().toLowerCase());
                        }
                        setErrorMsg(null);
                        setMode('register');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 whitespace-nowrap"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      {language === 'bn'
                        ? 'নতুন অ্যাকাউন্ট খুলে এক্সেস রিকোয়েস্ট পাঠান'
                        : 'Create Account & Request Access'}
                    </button>
                  )}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Lock className="w-3 h-3 text-emerald-700" /> Workspace Owner: {WORKSPACE_OWNER_NAME}
                </span>
                {onSwitchPortal ? (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setNoticeMsg(null);
                      onSwitchPortal(portalMode === 'admin' ? 'user' : 'admin');
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-900 hover:underline"
                  >
                    <ShieldCheck className="w-3 h-3" />
                    {portalMode === 'admin'
                      ? language === 'bn'
                        ? 'ইউজার পোর্টালে ফিরুন'
                        : 'Switch to User Portal'
                      : language === 'bn'
                      ? 'অ্যাডমিন পোর্টালে যান (Admin Login)'
                      : 'Go to Admin Portal'}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Globe className="w-3 h-3 text-blue-700" /> ৳0 Local + Server
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Storefront Footer */}
      <div className="max-w-5xl w-full mx-auto pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>AlluraVentures Global · Allura Ventures Studio Workspace</span>
        <span>Managed by {WORKSPACE_OWNER_NAME} · Protected Access Governance</span>
      </div>
      {/* Interactive App Demo Presentation Modal */}
      <InteractiveDemoPptModal
        isOpen={showDemoPpt}
        onClose={() => setShowDemoPpt(false)}
        language={language}
      />
    </div>
  );
};
