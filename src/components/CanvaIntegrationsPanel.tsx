import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileImage,
  Link2,
  Mail,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Unplug,
} from 'lucide-react';
import { BrandProfile, DesignTemplate, StudioWing, UILanguage } from '../types/studio';
import {
  CanvaConnectionStatus,
  CanvaTemplateItem,
  CanvaWebAccountState,
  convertCanvaExportFileToTemplates,
  convertCanvaItemToStudioTemplate,
  disconnectCanvaAccount,
  fetchCanvaIntegrationStatus,
  fetchCanvaTemplates,
  loadSavedCanvaWebAccount,
  previewCanvaShareLink,
  requestCanvaAuthUrl,
  saveCanvaWebAccount,
} from '../utils/canvaIntegration';

interface CanvaIntegrationsPanelProps {
  language: UILanguage;
  activeBrand: BrandProfile;
  canManageSettings: boolean;
  onImportTemplates: (templates: DesignTemplate[], openFirstInStudio?: boolean) => void;
}

export const CanvaIntegrationsPanel: React.FC<CanvaIntegrationsPanelProps> = ({
  language,
  activeBrand,
  canManageSettings,
  onImportTemplates,
}) => {
  // Zero-Key Canva Web Account state (persisted offline & online in browser storage)
  const [webAccount, setWebAccount] = useState<CanvaWebAccountState>(() =>
    loadSavedCanvaWebAccount()
  );
  const [emailInput, setEmailInput] = useState<string>(() => loadSavedCanvaWebAccount().email);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [shareLinkInput, setShareLinkInput] = useState('');
  const [savingLink, setSavingLink] = useState(false);
  const [importingExport, setImportingExport] = useState(false);

  // Official Server OAuth / Bearer Token state
  const [status, setStatus] = useState<CanvaConnectionStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [query, setQuery] = useState('');
  const [source, setSource] = useState<'all' | 'brand-templates' | 'designs'>('all');
  const [targetWing, setTargetWing] = useState<StudioWing>('website');
  const [fetching, setFetching] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [canvaItems, setCanvaItems] = useState<CanvaTemplateItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedUri, setCopiedUri] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const next = await fetchCanvaIntegrationStatus();
      setStatus(next);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin || '';
      if (
        !origin.endsWith('.run.app') &&
        !origin.includes('localhost') &&
        origin !== window.location.origin
      ) {
        return;
      }
      if (event.data?.type === 'CANVA_OAUTH_SUCCESS') {
        setErrorMsg(null);
        setNotice(
          `Connected Canva account${
            event.data.accountLabel ? `: ${event.data.accountLabel}` : ''
          }. Click "Fetch Templates" below.`
        );
        loadStatus();
      } else if (event.data?.type === 'CANVA_OAUTH_ERROR') {
        setErrorMsg(String(event.data.error || 'Canva OAuth failed.'));
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [loadStatus]);

  const handleSaveWebEmail = () => {
    setErrorMsg(null);
    const trimmed = emailInput.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMsg(
        language === 'bn'
          ? 'অনুগ্রহ করে আপনার Canva রেজিস্ট্রেশন করা বৈধ ইমেইল লিখুন।'
          : 'Please enter a valid Canva account email address.'
      );
      return;
    }
    const next = saveCanvaWebAccount({
      ...webAccount,
      email: trimmed,
      linkedAt: Date.now(),
    });
    setWebAccount(next);
    setNotice(
      language === 'bn'
        ? `Canva ওয়েব অ্যাকাউন্ট (${trimmed}) ব্রাউজারে সেভ হয়েছে। এখন Canva ওপেন করে যেকোনো ডিজাইন PNG/PDF হিসেবে এক্সপোর্ট করে নিচে ইমপোর্ট করুন।`
        : `Linked Canva Web Account (${trimmed}) in offline/online browser storage. Open Canva, download any design (PNG/PDF/SVG), and import below.`
    );
  };

  const handleUnlinkWebEmail = () => {
    const next = saveCanvaWebAccount({
      ...webAccount,
      email: '',
      linkedAt: null,
    });
    setWebAccount(next);
    setEmailInput('');
    setNotice('Removed saved Canva account email reference.');
  };

  const handleImportCanvaExports = async (
    files: FileList | null,
    openFirstInStudio: boolean
  ) => {
    if (!files || files.length === 0) return;
    setImportingExport(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const converted: DesignTemplate[] = [];
      for (const file of Array.from(files).slice(0, 12)) {
        const list = await convertCanvaExportFileToTemplates(file, targetWing, activeBrand);
        converted.push(...list);
      }
      onImportTemplates(converted, openFirstInStudio);
      setNotice(
        language === 'bn'
          ? `Canva এক্সপোর্ট থেকে ${converted.length}টি এডিটেবল টেমপ্লেট AlluraVentures Global ওয়ার্কস্পেসে যোগ হয়েছে!`
          : `Converted ${converted.length} Canva export(s) into editable AlluraVentures Global template(s).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not import Canva export file.');
    } finally {
      setImportingExport(false);
    }
  };

  const handleAddShareLink = async () => {
    if (!shareLinkInput.trim()) return;
    setSavingLink(true);
    setErrorMsg(null);
    try {
      const preview = await previewCanvaShareLink(shareLinkInput);
      const next = saveCanvaWebAccount({
        ...webAccount,
        savedLinks: [
          {
            id: `clink-${Date.now()}`,
            title: preview.title,
            url: preview.url,
            thumbnailUrl: preview.thumbnailUrl,
            addedAt: Date.now(),
          },
          ...webAccount.savedLinks.filter((l) => l.url !== preview.url),
        ].slice(0, 20),
      });
      setWebAccount(next);
      setShareLinkInput('');
      setNotice(
        preview.publicPreviewAvailable
          ? `Saved Canva link "${preview.title}" with preview metadata.`
          : `Saved Canva workspace link "${preview.title}". Open in Canva or drop the exported PNG/PDF below for editing.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid Canva URL.');
    } finally {
      setSavingLink(false);
    }
  };

  const handleConnectCanva = async () => {
    setErrorMsg(null);
    setNotice(null);
    try {
      const { url } = await requestCanvaAuthUrl();
      const popup = window.open(url, 'canva_oauth', 'width=600,height=720');
      if (!popup) {
        setErrorMsg(
          'Popup blocked by browser. Please allow popups for this site and click Connect again.'
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start Canva OAuth flow.');
    }
  };

  const handleDisconnect = async () => {
    setErrorMsg(null);
    try {
      await disconnectCanvaAccount();
      setCanvaItems([]);
      setNotice('Disconnected Canva OAuth session.');
      await loadStatus();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Disconnect failed.');
    }
  };

  const handleFetchTemplates = async () => {
    setFetching(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetchCanvaTemplates({ query, source });
      setCanvaItems(res.items);
      if (res.items.length === 0) {
        setNotice(
          res.warnings.length > 0
            ? `Connected, but Canva returned 0 templates (${res.warnings[0]}).`
            : 'No matching Canva Brand Templates or Designs found for this query.'
        );
      } else {
        setNotice(`Fetched ${res.items.length} real Canva template(s)/design(s) via server proxy.`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to fetch Canva templates.');
    } finally {
      setFetching(false);
    }
  };

  const handleImportOne = async (item: CanvaTemplateItem, openInStudio: boolean) => {
    setImportingId(item.id);
    setErrorMsg(null);
    try {
      const tpl = await convertCanvaItemToStudioTemplate(item, targetWing, activeBrand);
      onImportTemplates([tpl], openInStudio);
      setNotice(`Imported "${item.title}" into Template Library (${targetWing.toUpperCase()} wing).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Template import failed.');
    } finally {
      setImportingId(null);
    }
  };

  const handleImportAll = async () => {
    if (canvaItems.length === 0) return;
    setImportingId('all');
    setErrorMsg(null);
    try {
      const converted: DesignTemplate[] = [];
      for (const item of canvaItems.slice(0, 20)) {
        converted.push(await convertCanvaItemToStudioTemplate(item, targetWing, activeBrand));
      }
      onImportTemplates(converted, false);
      setNotice(`Imported ${converted.length} Canva design(s) into AlluraCart workspace.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Bulk import failed.');
    } finally {
      setImportingId(null);
    }
  };

  const callbackUrl = status?.redirectUri || `${window.location.origin}/auth/callback`;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Link2 className="w-4 h-4 text-blue-600" />
            {language === 'bn'
              ? 'ইন্টিগ্রেশনস (Canva ওয়েব অ্যাকাউন্ট ও API কানেক্ট)'
              : 'Integrations — Canva Connect & Direct Export Bridge'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {language === 'bn'
              ? 'কোনো Client ID / Secret / API Token ছাড়াই আপনার Canva ইমেইল দিয়ে ডিজাইন করুন এবং PNG/PDF/SVG এক্সপোর্ট সরাসরি AlluraCart-এ ইমপোর্ট করুন — অফলাইন ও অনলাইন উভয় ক্ষেত্রেই ১০০% ফ্রি।'
              : 'Use your registered Canva email + Direct Export Bridge (zero Client ID/Secret/Token required, 100% offline & online) OR optionally enable Official Canva Connect OAuth.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-medium border ${
              webAccount.email
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            {webAccount.email ? `Web Linked: ${webAccount.email}` : 'Zero-Key Web Mode Ready'}
          </span>
          <span
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-medium border ${
              loadingStatus
                ? 'bg-slate-50 text-slate-600 border-slate-200'
                : status?.connected
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            {loadingStatus
              ? 'Checking API…'
              : status?.connected
              ? `API: ${status.authMode === 'env-token' ? 'Server Token' : status.accountLabel || 'OAuth'}`
              : 'API: Optional'}
          </span>
        </div>
      </div>

      {/* ZERO-KEY CANVA WEB WORKSPACE & DIRECT IMPORT */}
      <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/70 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-blue-600" />
              {language === 'bn'
                ? '১. Canva ওয়েব অ্যাকাউন্ট (Client ID / Token ছাড়াই — $0 ফ্রি)'
                : '1. Canva Web Account Bridge (No Client ID / Secret / Token Required)'}
            </h3>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {language === 'bn'
                ? 'নিরাপত্তার কারণে Canva কোনো থার্ড-পার্টি অ্যাপকে শুধু ইমেইল দিয়ে প্রাইভেট ফাইল অটো-রিড করতে দেয় না। তবে আপনার ইমেইল সেভ করে ১-ক্লিকে Canva ওপেন করতে পারবেন এবং ডিজাইন ডাউনলোড করে এখানে এডিটেবল টেমপ্লেট বানাতে পারবেন।'
                : 'For security, Canva blocks third-party API reads from email alone without an OAuth app. Save your Canva email here for 1-click launch, bookmark design links, and convert any Canva export directly into AlluraCart templates.'}
            </p>
          </div>
          {webAccount.email && (
            <button
              type="button"
              onClick={handleUnlinkWebEmail}
              className="px-2.5 py-1 text-[11px] text-slate-600 bg-white border border-slate-300 rounded hover:bg-slate-100"
            >
              Clear Saved Email
            </button>
          )}
        </div>

        {/* Email input + Save + Launch Canva */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="email"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="Your Canva registered email (e.g., team@alluraventures.com)"
            aria-label="Canva Registered Email"
            className="flex-1 min-w-[240px] px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
          />
          <button
            type="button"
            onClick={handleSaveWebEmail}
            className="px-3.5 py-2 text-xs font-medium text-white rounded-lg"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          >
            Save Canva Email
          </button>
          {webAccount.email && (
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(webAccount.email);
                  setCopiedEmail(true);
                  setTimeout(() => setCopiedEmail(false), 1800);
                } catch {
                  // ignore
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
            >
              {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedEmail ? 'Copied Email' : 'Copy Email'}
            </button>
          )}
          <a
            href={
              webAccount.email
                ? `https://www.canva.com/login?email=${encodeURIComponent(webAccount.email)}`
                : 'https://www.canva.com/login'
            }
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
          >
            <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
            Open Canva Studio
          </a>
        </div>

        {/* Direct Export Converter + Wing Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-2 border-t border-slate-200 text-xs items-center">
          <div className="lg:col-span-3">
            <label className="block text-[11px] font-medium text-slate-700 mb-1">
              Target AlluraCart Wing
            </label>
            <select
              value={targetWing}
              onChange={(e) => setTargetWing(e.target.value as StudioWing)}
              aria-label="Target Workspace Wing"
              className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
            >
              <option value="website">Website Wing</option>
              <option value="social">Social Wing</option>
              <option value="branding">Branding Wing</option>
              <option value="product">Product Wing</option>
            </select>
          </div>

          <div className="lg:col-span-9 flex flex-wrap items-end gap-2">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white rounded-lg cursor-pointer" style={{ backgroundColor: 'var(--brand-accent)' }}>
              <FileImage className="w-3.5 h-3.5" />
              {importingExport ? 'Converting Export…' : 'Import Canva Export (PNG / JPG / SVG / PDF / PSD) → Studio'}
              <input
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,.webp,.svg,.pdf,.psd"
                className="hidden"
                disabled={importingExport}
                onChange={(e) => {
                  handleImportCanvaExports(e.target.files, true);
                  e.target.value = '';
                }}
              />
            </label>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer">
              <Download className="w-3.5 h-3.5" />
              Save to Template Library Only
              <input
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,.webp,.svg,.pdf,.psd"
                className="hidden"
                disabled={importingExport}
                onChange={(e) => {
                  handleImportCanvaExports(e.target.files, false);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>

        {/* Save Canva Share/Design Link */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 text-xs">
          <input
            type="url"
            value={shareLinkInput}
            onChange={(e) => setShareLinkInput(e.target.value)}
            placeholder="Optional: Paste Canva design/share URL (https://www.canva.com/design/...) to bookmark"
            className="flex-1 min-w-[240px] px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
          />
          <button
            type="button"
            disabled={savingLink || !shareLinkInput.trim()}
            onClick={handleAddShareLink}
            className="px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-45"
          >
            {savingLink ? 'Checking Link…' : 'Bookmark Canva Link'}
          </button>
        </div>

        {webAccount.savedLinks.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
            {webAccount.savedLinks.map((lnk) => (
              <div
                key={lnk.id}
                className="flex items-center justify-between gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
              >
                <a
                  href={lnk.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-blue-700 hover:underline truncate flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span className="truncate">{lnk.title}</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const next = saveCanvaWebAccount({
                      ...webAccount,
                      savedLinks: webAccount.savedLinks.filter((x) => x.id !== lnk.id),
                    });
                    setWebAccount(next);
                  }}
                  className="p-1 text-slate-400 hover:text-red-600"
                  title="Remove saved Canva link"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* OFFICIAL CANVA CONNECT OAUTH / SERVER PROXY (OPTIONAL) */}
      <div className="p-4 border border-slate-200 rounded-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-slate-900">
              {language === 'bn'
                ? '২. অফিসিয়াল Canva Connect OAuth / API প্রক্সি (ঐচ্ছিক — ডেভেলপার অ্যাপ প্রয়োজন)'
                : '2. Official Canva Connect OAuth / Server API Proxy (Optional — Requires Canva Developer App)'}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Set <code className="font-mono">CANVA_CLIENT_ID</code> &amp;{' '}
              <code className="font-mono">CANVA_CLIENT_SECRET</code> (or{' '}
              <code className="font-mono">CANVA_API_TOKEN</code>) in server Secrets to auto-list Canva Brand Templates.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {status?.connected && status.authMode === 'oauth' && (
              <button
                type="button"
                onClick={handleDisconnect}
                disabled={!canManageSettings}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-45"
              >
                <Unplug className="w-3.5 h-3.5" />
                Disconnect
              </button>
            )}
            <button
              type="button"
              onClick={handleConnectCanva}
              disabled={!canManageSettings || !status?.backendAvailable || !status?.oauthConfigured}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white rounded-lg disabled:opacity-45"
              style={{ backgroundColor: 'var(--brand-accent)' }}
              title={
                status?.oauthConfigured
                  ? 'Authenticate directly via Canva Connect OAuth popup'
                  : 'Optional: Configure CANVA_CLIENT_ID and CANVA_CLIENT_SECRET in server environment'
              }
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Connect Canva Account
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
          <span className="text-slate-600">Authorized OAuth Redirect URI:</span>
          <code className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono text-[11px] text-slate-800 select-all">
            {callbackUrl}
          </code>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(callbackUrl);
                setCopiedUri(true);
                setTimeout(() => setCopiedUri(false), 2000);
              } catch {
                // ignore
              }
            }}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100"
          >
            {copiedUri ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
            {copiedUri ? 'Copied' : 'Copy URI'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center text-xs">
          <div className="md:col-span-6 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Canva API templates (e.g., Hero Banner, Eid Sale)…"
              className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-xs"
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as 'all' | 'brand-templates' | 'designs')}
              aria-label="Canva Template Source"
              className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
            >
              <option value="all">Brand Templates + Designs</option>
              <option value="brand-templates">Brand Templates Only</option>
              <option value="designs">User Designs Only</option>
            </select>
          </div>
          <div className="md:col-span-2 flex gap-1.5">
            <button
              type="button"
              disabled={fetching || !status?.connected}
              onClick={handleFetchTemplates}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white rounded-lg disabled:opacity-45 whitespace-nowrap"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${fetching ? 'animate-spin' : ''}`} />
              {fetching ? 'Fetching…' : 'Fetch Templates'}
            </button>
          </div>
        </div>
      </div>

      {notice && (
        <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900">
          {errorMsg}
        </div>
      )}

      {canvaItems.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">
              Canva Results ({canvaItems.length})
            </span>
            <button
              type="button"
              disabled={importingId !== null}
              onClick={handleImportAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 disabled:opacity-45"
            >
              <Download className="w-3.5 h-3.5" />
              {importingId === 'all' ? 'Importing…' : `Import All (${Math.min(20, canvaItems.length)})`}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {canvaItems.map((item) => (
              <div
                key={`${item.sourceType}-${item.id}`}
                className="border border-slate-200 rounded-lg p-3 flex flex-col gap-2.5 bg-slate-50/40"
              >
                <div className="aspect-video bg-slate-100 rounded border border-slate-200 overflow-hidden flex items-center justify-center">
                  {item.thumbnailUrl ? (
                    <img
                      src={`./api/canva/thumbnail?url=${encodeURIComponent(item.thumbnailUrl)}`}
                      alt={item.title}
                      className="w-full h-full object-contain"
                      loading="lazy"
                    />
                  ) : (
                    <span className="text-[11px] font-mono text-slate-400">
                      {item.width}×{item.height}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">{item.title}</div>
                  <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                    {item.sourceType === 'brand-template' ? 'Brand Template' : 'Design'} · {item.width}×
                    {item.height}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 mt-auto">
                  <button
                    type="button"
                    disabled={importingId !== null}
                    onClick={() => handleImportOne(item, false)}
                    className="flex-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-800 bg-white border border-slate-300 rounded hover:bg-slate-100 disabled:opacity-45"
                  >
                    Import
                  </button>
                  <button
                    type="button"
                    disabled={importingId !== null}
                    onClick={() => handleImportOne(item, true)}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-white rounded disabled:opacity-45"
                    style={{ backgroundColor: 'var(--brand-accent)' }}
                  >
                    <Sparkles className="w-3 h-3" />
                    Use in Studio
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
