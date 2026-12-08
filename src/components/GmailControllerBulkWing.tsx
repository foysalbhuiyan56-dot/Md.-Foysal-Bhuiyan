import React, { useState } from 'react';
import { Mail, Shield, Send, Users, CheckCircle2, RefreshCw, AlertCircle, Globe } from 'lucide-react';
import { UILanguage } from '../types/studio';
import { ADMIN_RELAY_INBOX_EMAIL } from '../types/admin';

interface GmailControllerBulkWingProps {
  language: UILanguage;
  onNotice: (msg: string) => void;
}

const SCREENSHOT_GMAIL_ACCOUNTS = [
  { email: 'foysalbhuiyan56@gmail.com', name: 'Foysal Kabir (Super Admin)', role: 'Administrator', wing: 'AlluraVentures Global', active: true },
  { email: 'alluracart.foysalbhuiyan@gmail.com', name: 'Foysal Bhuiyan Worker', role: 'Editor', wing: 'AlluraCart', active: true },
  { email: 'alluracart.hasan@gmail.com', name: 'Hasan Worker', role: 'Editor', wing: 'AlluraExpress', active: true },
  { email: 'alluracart.kajoli@gmail.com', name: 'Kajoli Worker', role: 'Editor', wing: 'AlluraBeautyCare', active: true },
  { email: 'alluracart.kakoli@gmail.com', name: 'Kakoli Worker', role: 'Editor', wing: 'Pure Harvest BD', active: true },
  { email: 'alluracart.ishan@gmail.com', name: 'Ishan Worker', role: 'Editor', wing: 'PureBD Food', active: true },
  { email: 'alluracart.rabbi@gmail.com', name: 'Rabbi Worker', role: 'Editor', wing: 'NaturaVey', active: true },
  { email: 'alluracart@gmail.com', name: 'AlluraCart Master Vault', role: 'Admin Relay', wing: 'AlluraCart', active: true },
  { email: 'admin.alluracart@gmail.com', name: 'Admin AlluraCart', role: 'Administrator', wing: 'AlluraCart', active: true },
  { email: 'alluraexpress@gmail.com', name: 'Allura Express Hub', role: 'Editor', wing: 'AlluraExpress', active: true },
  { email: 'pureharvestbd23@gmail.com', name: 'Pure Harvest BD Official', role: 'Editor', wing: 'Pure Harvest BD', active: true },
  { email: 'bdpureharvest@gmail.com', name: 'BD Pure Harvest Backup', role: 'Editor', wing: 'Pure Harvest BD', active: true },
  { email: 'pureharvest.live@gmail.com', name: 'Pure Harvest Live Relay', role: 'Editor', wing: 'Pure Harvest BD', active: true },
  { email: 'allurafood@gmail.com', name: 'AlluraFood Official', role: 'Editor', wing: 'AlluraFood', active: true },
  { email: 'allurapublications@gmail.com', name: 'Allura Publications Hub', role: 'Editor', wing: 'Allura Publications', active: true },
];

export const GmailControllerBulkWing: React.FC<GmailControllerBulkWingProps> = ({
  language,
  onNotice,
}) => {
  const [accounts, setAccounts] = useState(SCREENSHOT_GMAIL_ACCOUNTS);
  const [search, setSearch] = useState('');
  const [bulkSubject, setBulkSubject] = useState('');
  const [bulkBody, setBulkBody] = useState('');
  const [dispatching, setDispatching] = useState(false);
  const [selectedWingFilter, setSelectedWingFilter] = useState('ALL');

  const filteredAccounts = accounts.filter((acc) => {
    if (selectedWingFilter !== 'ALL' && acc.wing !== selectedWingFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return acc.email.toLowerCase().includes(q) || acc.name.toLowerCase().includes(q) || acc.wing.toLowerCase().includes(q);
    }
    return true;
  });

  const handleToggleAccount = (email: string) => {
    setAccounts((prev) =>
      prev.map((a) => (a.email === email ? { ...a, active: !a.active } : a))
    );
    onNotice(language === 'bn' ? 'অ্যাকাউন্ট স্ট্যাটাস আপডেট করা হয়েছে।' : 'Account status updated.');
  };

  const handleBulkDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkSubject.trim() || !bulkBody.trim()) {
      onNotice(language === 'bn' ? 'দয়া করে সাবজেক্ট এবং মেসেজ লিখুন।' : 'Please enter subject and message.');
      return;
    }
    setDispatching(true);
    setTimeout(() => {
      setDispatching(false);
      setBulkSubject('');
      setBulkBody('');
      onNotice(
        language === 'bn'
          ? `সফলভাবে ${accounts.filter(a => a.active).length}টি জিমেইল অ্যাকাউন্টে বাল্ক ক্যাম্পেইন পাঠানো হয়েছে!`
          : `Successfully dispatched bulk campaign to active accounts!`
      );
    }, 1200);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Mail className="w-5 h-5 text-indigo-700" />
              {language === 'bn' ? 'জি-মেইল কন্ট্রোলার ও বাল্ক ডিসপ্যাচ হাব' : 'Gmail Controller & Bulk Dispatch Hub'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {language === 'bn'
                ? 'স্ক্রিনশটের সব কটি কোম্পানির জিমেইল অ্যাকাউন্ট, কর্মী ইমেল, এবং রিলের ইনবক্স পরিচালনা করুন।'
                : 'Centralized control for all screenshot company Gmail accounts, worker emails, and relay vault.'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-3 py-1.5 bg-indigo-50 text-indigo-800 rounded-lg font-semibold border border-indigo-200">
              {accounts.filter(a => a.active).length} Active Accounts
            </span>
            <span className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg font-semibold border border-slate-200">
              Relay Vault: {ADMIN_RELAY_INBOX_EMAIL}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1">
            <div className="text-[11px] font-medium text-slate-500">Super Admin Controller</div>
            <div className="text-sm font-bold text-slate-900 truncate">foysalbhuiyan56@gmail.com</div>
            <div className="text-[10px] text-emerald-700 font-semibold">Full Access &amp; Live Monitor</div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1">
            <div className="text-[11px] font-medium text-slate-500">Worker Team Emails</div>
            <div className="text-sm font-bold text-slate-900">6 Pre-Authorized Active</div>
            <div className="text-[10px] text-blue-700 font-semibold">Locked Admin &amp; ZIP Rights</div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1">
            <div className="text-[11px] font-medium text-slate-500">Download Relay Vault</div>
            <div className="text-sm font-bold text-slate-900">alluracart@gmail.com</div>
            <div className="text-[10px] text-purple-700 font-semibold">Silent Asset Relay Active</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Account List */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-700" />
              {language === 'bn' ? 'সংযুক্ত জিমেইল অ্যাকাউন্ট ও উইং ম্যাপিং' : 'Connected Gmail Accounts & Wing Mapping'}
            </h3>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search email..."
                className="px-3 py-1 text-xs border border-slate-300 rounded-lg"
              />
              <select
                value={selectedWingFilter}
                onChange={(e) => setSelectedWingFilter(e.target.value)}
                className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All Wings</option>
                <option value="AlluraCart">AlluraCart</option>
                <option value="AlluraExpress">AlluraExpress</option>
                <option value="AlluraBeautyCare">AlluraBeautyCare</option>
                <option value="Pure Harvest BD">Pure Harvest BD</option>
                <option value="PureBD Food">PureBD Food</option>
                <option value="NaturaVey">NaturaVey</option>
              </select>
            </div>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden max-h-[480px] overflow-y-auto">
            {filteredAccounts.map((acc) => (
              <div key={acc.email} className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 truncate">{acc.email}</span>
                    <span className={`px-1.5 py-0.5 text-[9px] font-semibold rounded ${
                      acc.role === 'Administrator' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {acc.role}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {acc.name} · <span className="text-indigo-700 font-medium">{acc.wing}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleAccount(acc.email)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border whitespace-nowrap ${
                    acc.active
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {acc.active ? 'Active' : 'Paused'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Bulk Dispatch Form */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Send className="w-4 h-4 text-indigo-700" />
            {language === 'bn' ? 'জি-মেইল বাল্ক ক্যাম্পেইন ডিসপ্যাচ' : 'Gmail Bulk Campaign Dispatch'}
          </h3>
          <p className="text-xs text-slate-500">
            {language === 'bn'
              ? 'সকল সক্রিয় উইং ও জিমেইল অ্যাকাউন্টে এক সাথে ঘোষণা বা প্রমোশনাল ক্যাম্পেইন পাঠান।'
              : 'Broadcast promotional announcements across all active company accounts instantly.'}
          </p>

          <form onSubmit={handleBulkDispatch} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Subject Title</label>
              <input
                type="text"
                required
                value={bulkSubject}
                onChange={(e) => setBulkSubject(e.target.value)}
                placeholder="e.g. Allura Ventures Global Festive Campaign #1"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Campaign Message / Body</label>
              <textarea
                required
                rows={5}
                value={bulkBody}
                onChange={(e) => setBulkBody(e.target.value)}
                placeholder="Write your campaign announcement or operational update..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={dispatching}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 font-semibold text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${dispatching ? 'animate-spin' : ''}`} />
              {dispatching ? 'Dispatching Bulk Campaign…' : 'Send Bulk Campaign to Active Accounts'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
