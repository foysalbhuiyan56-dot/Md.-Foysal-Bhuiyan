import React, { useState, useRef } from 'react';
import { 
  Sparkles, Download, ExternalLink, Globe, Layers, 
  Palette, RefreshCw, Wand2, Check, Video, Monitor, Smartphone,
  ShoppingBag, Search
} from 'lucide-react';
import JSZip from 'jszip';
import { MASTER_WING_NAMES, MasterWingName } from '../data/brands';
import { superAdminWhitelist } from '../utils/superAdminWhitelist';
import { studioHooksEngine } from '../utils/studioHooksEngine';
import { triggerBlobDownload } from '../utils/exporter';
import { sendClickAuditEvent } from '../utils/adminAuthClient';

interface MasterWingsAutomationEngineProps {
  language?: 'en' | 'bn';
  currentMemberEmail?: string;
  onSelectWing?: (wing: string) => void;
}

const PSYCHOLOGY_MATRICES = [
  {
    id: 'festive-deals',
    nameEn: 'BD Festive & Mega Deals',
    nameBn: 'বিডি উৎসব ও মেগা অফার',
    primary: '#FF7F00',
    secondary: '#FFD700',
    bgGradient: 'from-[#FF7F00] via-amber-500 to-[#FFD700]',
    wings: ['AlluraCart', 'Alluracartbd', 'AlluraExpress', 'AlluraFood'],
    targetAudience: 'Impulse buyers, festive discounts & flash sales',
  },
  {
    id: 'organic-trust',
    nameEn: 'Organic & Pure BD Trust',
    nameBn: 'অর্গানিক ও খাঁটি খাদ্য বিশ্বাস',
    primary: '#065F46',
    secondary: '#A7F3D0',
    bgGradient: 'from-[#065F46] via-emerald-600 to-[#10B981]',
    wings: ['Pure Harvest BD', 'PureBD Food', 'NaturaVey'],
    targetAudience: 'Health conscious families & authentic food lovers',
  },
  {
    id: 'royal-luxury',
    nameEn: 'Global Royal Luxury',
    nameBn: 'গ্লোবাল রয়্যাল লাক্সারি',
    primary: '#0B132B',
    secondary: '#D4AF37',
    bgGradient: 'from-[#0B132B] via-slate-900 to-[#D4AF37]',
    wings: ['AlluraVentures Global', 'AlluraBeautyCare', 'ELVYN', 'Allura Publications', 'Marketplace B2B Sales'],
    targetAudience: 'Corporate B2B, luxury lifestyle, beauty & elite consumers',
  },
  {
    id: 'reels-contrast',
    nameEn: 'Viral Reels & High Contrast',
    nameBn: 'রিলস ও ভাইরাল হাই-কনট্রাস্ট',
    primary: '#DC2626',
    secondary: '#FEF08A',
    bgGradient: 'from-[#DC2626] via-rose-600 to-[#FEF08A]',
    wings: ['AlluraExpress', 'AlluraCart', 'Alluracartbd', 'AlluraFood', 'ELVYN'],
    targetAudience: 'Gen-Z TikTok, Instagram Reels & YouTube Shorts',
  },
];

const BD_TOP_20_MARKETPLACES = [
  { name: 'Daraz BD', url: 'https://www.google.com/search?q=site:daraz.com.bd+' },
  { name: 'Chaldal Grocery', url: 'https://www.google.com/search?q=site:chaldal.com+' },
  { name: 'Rokomari Books', url: 'https://www.google.com/search?q=site:rokomari.com+' },
  { name: 'Pickaboo Electronics', url: 'https://www.google.com/search?q=site:pickaboo.com+' },
  { name: 'Shajgoj Beauty', url: 'https://www.google.com/search?q=site:shajgoj.com+' },
  { name: 'Othoba Ecom', url: 'https://www.google.com/search?q=site:othoba.com+' },
  { name: 'Star Tech BD', url: 'https://www.google.com/search?q=site:startech.com.bd+' },
  { name: 'Ryans Computers', url: 'https://www.google.com/search?q=site:ryans.com+' },
  { name: 'Bikroy Marketplace', url: 'https://www.google.com/search?q=site:bikroy.com+' },
  { name: 'Khaas Food Organic', url: 'https://www.google.com/search?q=site:khaasfood.com+' },
  { name: 'Aarong Lifestyle', url: 'https://www.google.com/search?q=site:aarong.com+' },
  { name: 'MeenaClick Retail', url: 'https://www.google.com/search?q=site:meenaclick.com+' },
  { name: 'AjkerDeal', url: 'https://www.google.com/search?q=site:ajkerdeal.com+' },
  { name: 'PriyoShop B2B', url: 'https://www.google.com/search?q=site:priyoshop.com+' },
  { name: 'Swap Recommerce', url: 'https://www.google.com/search?q=site:swap.com.bd+' },
  { name: 'Walton Eplaza', url: 'https://www.google.com/search?q=site:eplaza.waltonbd.com+' },
  { name: 'Apex Shoes BD', url: 'https://www.google.com/search?q=site:apex4u.com+' },
  { name: 'Bata Bangladesh', url: 'https://www.google.com/search?q=site:batabd.com+' },
  { name: 'Pathao Shop', url: 'https://www.google.com/search?q=pathao+shop+' },
  { name: 'Evaly Official', url: 'https://www.google.com/search?q=evaly.com.bd+' },
];

interface FormatOutput {
  id: string;
  nameEn: string;
  nameBn: string;
  width: number;
  height: number;
  aspect: string;
  icon: React.ElementType;
}

const MASTER_FORMATS: FormatOutput[] = [
  { id: 'web-hero', nameEn: 'Website Hero', nameBn: 'ওয়েবসাইট হিরো', width: 1920, height: 600, aspect: '16:5', icon: Monitor },
  { id: 'cat-banner', nameEn: 'Category Banner', nameBn: 'ক্যাটাগরি ব্যানার', width: 1200, height: 400, aspect: '3:1', icon: Layers },
  { id: 'social-post', nameEn: 'Social Post 1:1', nameBn: 'সোশ্যাল পোস্ট', width: 1080, height: 1080, aspect: '1:1', icon: ShoppingBag },
  { id: 'reels-cover', nameEn: 'Reels / Shorts Cover', nameBn: 'রিলস ও শর্টস কভার', width: 1080, height: 1920, aspect: '9:16', icon: Video },
];

export const MasterWingsAutomationEngine: React.FC<MasterWingsAutomationEngineProps> = ({
  language = 'en',
  currentMemberEmail = 'foysalbhuiyan56@gmail.com',
  onSelectWing,
}) => {
  const [selectedWing, setSelectedWing] = useState<MasterWingName>(MASTER_WING_NAMES[0]);
  const [selectedMatrix, setSelectedMatrix] = useState(
    PSYCHOLOGY_MATRICES.find((m) => m.wings.includes(MASTER_WING_NAMES[0])) || PSYCHOLOGY_MATRICES[0]
  );
  const [productTopic, setProductTopic] = useState('Festive Flash Deals & 100% Authentic BD Collection');
  const [headlineBn, setHeadlineBn] = useState('সেরা অফারে ১০০% অরিজিনাল কালেকশন অর্ডার করুন');
  const [videoHook, setVideoHook] = useState('🔥 ৫ সেকেন্ডে দেখুন কীভাবে আসল পণ্য যাচাই করবেন!');
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [downloadingFormatId, setDownloadingFormatId] = useState<string | null>(null);
  const [isSyncingMarketplace, setIsSyncingMarketplace] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const renderFormatToCanvas = (canvas: HTMLCanvasElement, fmt: FormatOutput) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    canvas.width = fmt.width;
    canvas.height = fmt.height;

    // Background Gradient
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, selectedMatrix.primary);
    grad.addColorStop(1, selectedMatrix.secondary);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Dark overlay
    ctx.fillStyle = 'rgba(11, 19, 43, 0.45)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Inner Border Card
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 4;
    ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);

    // Brand Wing Badge
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(80, 80, 420, 60);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`★ ${selectedWing}`, 100, 120);

    // Headline Bangla
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold ' + Math.floor(canvas.width / 24) + 'px sans-serif';
    ctx.fillText(headlineBn, 80, Math.floor(canvas.height / 2) - 40);

    // Product English
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold ' + Math.floor(canvas.width / 34) + 'px sans-serif';
    ctx.fillText(productTopic, 80, Math.floor(canvas.height / 2) + 40);

    // Video Hook / Call to Action
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold ' + Math.floor(canvas.width / 42) + 'px sans-serif';
    ctx.fillText(videoHook, 80, canvas.height - 120);

    // Watermark Footer
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.font = '18px sans-serif';
    ctx.fillText(`© AlluraVentures Global • ${selectedWing} • ${fmt.nameEn} (${fmt.width}x${fmt.height})`, 80, canvas.height - 60);

    return canvas;
  };

  const handleWingChange = (wing: MasterWingName) => {
    setSelectedWing(wing);
    if (onSelectWing) onSelectWing(wing);

    // Auto switch psychology matrix according to wing
    const match = PSYCHOLOGY_MATRICES.find((m) => m.wings.includes(wing)) || PSYCHOLOGY_MATRICES[0];
    setSelectedMatrix(match);

    superAdminWhitelist.logAction(
      currentMemberEmail,
      wing,
      'Wing Switched',
      wing,
      'Active wing changed in Master Automation Engine'
    );
    void sendClickAuditEvent({
      pageTab: 'master-automation',
      actionType: 'Wing Switched',
      targetLabel: wing,
      details: `Switched active wing to ${wing} in Master Automation Engine`,
    });
  };

  const handleAutoGoogleSync = () => {
    setIsSyncingMarketplace(true);
    const searchTarget = `${selectedWing} ${productTopic}`;
    const firstUrl = `${BD_TOP_20_MARKETPLACES[0].url}${encodeURIComponent(searchTarget)}`;
    window.open(firstUrl, '_blank', 'noopener,noreferrer');

    superAdminWhitelist.logAction(
      currentMemberEmail,
      selectedWing,
      'Google Marketplace Sync',
      BD_TOP_20_MARKETPLACES[0].name,
      `Marketplace search generated for ${selectedWing}`
    );
    void sendClickAuditEvent({
      pageTab: 'master-automation',
      actionType: 'Google Marketplace Sync',
      targetLabel: `${selectedWing} -> ${BD_TOP_20_MARKETPLACES[0].name}`,
      details: `Marketplace trend search launched for ${selectedWing}`,
    });

    setTimeout(() => setIsSyncingMarketplace(false), 800);
  };

  const handleDownloadSingleFormat = async (fmt: FormatOutput) => {
    setDownloadingFormatId(fmt.id);
    try {
      const canvas = document.createElement('canvas');
      if (!renderFormatToCanvas(canvas, fmt)) return;
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('PNG export failed'))),
          'image/png',
          1.0
        );
      });
      const fileName = `${selectedWing.replace(/\s+/g, '_')}_${fmt.id}_${fmt.width}x${fmt.height}_${Date.now()}.png`;
      await triggerBlobDownload(blob, fileName, 0);
      studioHooksEngine.playChime(587.33, 880.0);

      superAdminWhitelist.logAction(
        currentMemberEmail,
        selectedWing,
        'Single Format Export',
        fileName,
        `Exported ${fmt.nameEn} (${fmt.width}x${fmt.height}) for ${selectedWing}`
      );
      void sendClickAuditEvent({
        pageTab: 'master-automation',
        actionType: 'Wing Asset Download',
        targetLabel: fileName,
        details: `Generated and downloaded ${fmt.nameEn} for wing ${selectedWing}`,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setDownloadingFormatId(null);
    }
  };

  const handleBulkGenerateAll = async () => {
    // 1. Run Pre-Action Guardrail Hook
    const check = studioHooksEngine.runPreBatchCheck(MASTER_FORMATS.length, 1024 * 1024 * 25);
    if (!check.allowed) {
      alert(check.reason);
      return;
    }

    setIsGeneratingAll(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder(`${selectedWing.replace(/\s+/g, '_')}_Master_Omni_Bundle`);
      const canvas = document.createElement('canvas');

      for (const fmt of MASTER_FORMATS) {
        if (!renderFormatToCanvas(canvas, fmt)) continue;
        const dataUrl = canvas.toDataURL('image/png');
        const b64 = dataUrl.replace(/^data:image\/png;base64,/, '');
        folder?.file(`${selectedWing}_${fmt.id}_${fmt.width}x${fmt.height}.png`, b64, { base64: true });
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const fileName = `${selectedWing.replace(/\s+/g, '_')}_Omni_Bundle_4Formats_${Date.now()}.zip`;
      const url = await triggerBlobDownload(content, fileName, 0);

      // 2. Run Post-Action Cleanup, Audio Chime & Notification Hook
      studioHooksEngine.runPostBatchHook(`${selectedWing} Omni Bundle`, MASTER_FORMATS.length, [url]);

      superAdminWhitelist.logAction(
        currentMemberEmail,
        selectedWing,
        'Bulk Generate All',
        '4 Master Formats ZIP',
        'Generated Hero, Category, Post, and Reels Cover'
      );
      void sendClickAuditEvent({
        pageTab: 'master-automation',
        actionType: 'Bulk Generate All',
        targetLabel: fileName,
        details: `Generated 4-format omni bundle ZIP for wing ${selectedWing}`,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingAll(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-6">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 text-blue-900 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            {language === 'bn' ? 'মাস্টার উইং অমনি-চ্যানেল অটোমেশন ইঞ্জিন' : 'Master Wings Omni-Channel Automation Engine'}
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">
            {language === 'bn'
              ? `${MASTER_WING_NAMES.length}টি উইং, কনজিউমার সাইকোলজি ও ৪-ফরম্যাট বাল্ক জেনারেটর`
              : `${MASTER_WING_NAMES.length} Wings, Psychology Matrix & 4-Format Bulk Generator`}
          </h2>
          <p className="text-xs text-slate-500">
            {language === 'bn'
              ? 'ওয়েবসাইট হিরো, ক্যাটাগরি ব্যানার, সোশ্যাল পোস্ট ও রিলস কভার এক ক্লিকে অফলাইনে তৈরি ও বিডি মার্কেটপ্লেস সিঙ্ক।'
              : 'Bulk create Website Heroes, Category Banners, Social Posts, and Reels Covers with Top 20 BD marketplace sync.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAutoGoogleSync}
            disabled={isSyncingMarketplace}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl border border-slate-300 shadow-xs"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            {isSyncingMarketplace ? 'Searching...' : (language === 'bn' ? 'অটো গুগল সার্চ সিঙ্ক' : 'Auto Google Sync')}
          </button>

          <button
            type="button"
            onClick={handleBulkGenerateAll}
            disabled={isGeneratingAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#0B132B] via-slate-900 to-[#0B132B] hover:brightness-110 rounded-xl border border-[#D4AF37] shadow-md"
          >
            <Download className="w-4 h-4 text-[#D4AF37]" />
            {isGeneratingAll ? (language === 'bn' ? 'রেন্ডার হচ্ছে...' : 'Rendering 4 Formats...') : (language === 'bn' ? 'সব ফরম্যাট বাল্ক তৈরি ও জিপ ($0)' : 'Bulk Generate All (ZIP $0)')}
          </button>
        </div>
      </div>

      {/* Master Wings Strictly Enforced Tabs in Exact Order */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
          {language === 'bn'
            ? `${MASTER_WING_NAMES.length}টি নির্ধারিত মাস্টার উইং (সরাসরি নির্বাচন করুন)`
            : `${MASTER_WING_NAMES.length} Official Master Wings (Select Active Wing)`}
        </label>
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {MASTER_WING_NAMES.map((wing, idx) => (
            <button
              key={wing}
              type="button"
              onClick={() => handleWingChange(wing)}
              className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                selectedWing === wing
                  ? 'bg-[#0B132B] text-[#D4AF37] border-[#D4AF37] shadow-md scale-102'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
              }`}
            >
              <span className="text-[10px] text-slate-400 font-mono mr-1.5">#{idx + 1}</span>
              {wing}
            </button>
          ))}
        </div>
      </div>

      {/* Consumer Psychology Color Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {PSYCHOLOGY_MATRICES.map((mat) => (
          <button
            key={mat.id}
            type="button"
            onClick={() => setSelectedMatrix(mat)}
            className={`p-3.5 rounded-xl text-left border transition-all ${
              selectedMatrix.id === mat.id
                ? 'border-slate-900 bg-slate-50 shadow-sm ring-2 ring-slate-900/10'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <div 
                className="w-4 h-4 rounded-full shadow-inner border border-white"
                style={{ backgroundColor: mat.primary }}
              />
              <div 
                className="w-4 h-4 rounded-full shadow-inner border border-white"
                style={{ backgroundColor: mat.secondary }}
              />
              <span className="text-xs font-bold text-slate-900">
                {language === 'bn' ? mat.nameBn : mat.nameEn}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              {mat.targetAudience}
            </p>
          </button>
        ))}
      </div>

      {/* Campaign Content & Bilingual Hooks Editor */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-slate-700">
            {language === 'bn' ? 'বাংলা হেডলাইন (National Copy)' : 'Bangla Headline (National Copy)'}
          </span>
          <input
            type="text"
            value={headlineBn}
            onChange={(e) => setHeadlineBn(e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-slate-700">
            {language === 'bn' ? 'ইংরেজি টপিক (International Copy)' : 'English Topic (International Copy)'}
          </span>
          <input
            type="text"
            value={productTopic}
            onChange={(e) => setProductTopic(e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-slate-700">
            {language === 'bn' ? 'ভিডিও/রিলস হুক (CTA Hook)' : 'Reels / Video Hook (CTA)'}
          </span>
          <input
            type="text"
            value={videoHook}
            onChange={(e) => setVideoHook(e.target.value)}
            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
        </label>
      </div>

      {/* 4 Formats Live Preview Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {MASTER_FORMATS.map((fmt) => {
          const FmtIcon = fmt.icon;
          const isDownloadingThis = downloadingFormatId === fmt.id;
          return (
            <div 
              key={fmt.id}
              className="bg-slate-900 rounded-2xl p-4 text-white flex flex-col justify-between border border-slate-800 shadow-md relative overflow-hidden"
            >
              <div>
                <div className="flex items-center justify-between mb-3 text-xs">
                  <span className="font-bold text-[#D4AF37] flex items-center gap-1.5">
                    <FmtIcon className="w-3.5 h-3.5" />
                    {language === 'bn' ? fmt.nameBn : fmt.nameEn}
                  </span>
                  <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full font-mono">
                    {fmt.width}x{fmt.height}
                  </span>
                </div>

                {/* Simulated Canvas Visual */}
                <div 
                  className="w-full rounded-xl p-4 text-left shadow-inner flex flex-col justify-between min-h-[140px]"
                  style={{
                    background: `linear-gradient(135deg, ${selectedMatrix.primary} 0%, ${selectedMatrix.secondary} 100%)`
                  }}
                >
                  <span className="inline-block px-2 py-0.5 rounded bg-black/40 text-white text-[10px] font-bold w-fit border border-white/20">
                    {selectedWing}
                  </span>
                  <div className="mt-2">
                    <div className="text-xs font-black text-white line-clamp-2 drop-shadow-sm">
                      {headlineBn}
                    </div>
                    <div className="text-[10px] text-white/90 font-medium mt-1 line-clamp-1">
                      {productTopic}
                    </div>
                  </div>
                  <div className="text-[9px] text-white/80 font-mono mt-2">
                    Aspect: {fmt.aspect} • High-Res
                  </div>
                </div>
              </div>

              <div className="pt-3 mt-3 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-emerald-400 font-bold">$0 Offline PNG</span>
                <button
                  type="button"
                  disabled={Boolean(downloadingFormatId) || isGeneratingAll}
                  onClick={() => void handleDownloadSingleFormat(fmt)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D4AF37] text-[#0B132B] font-bold text-[10px] hover:brightness-105 disabled:opacity-50"
                >
                  <Download className="w-3 h-3" />
                  {isDownloadingThis ? 'Saving...' : 'PNG'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Top 20 Bangladesh Marketplaces Live Google Direct Links */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-blue-700" />
            {language === 'bn' ? 'বাংলাদেশের শীর্ষ ২০ মার্কেটপ্লেস সরাসরি সার্চ লিংক' : 'Top 20 Bangladesh Marketplaces Direct Sync'}
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            Active: {selectedWing}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {BD_TOP_20_MARKETPLACES.map((m, idx) => (
            <a
              key={idx}
              href={`${m.url}${encodeURIComponent(selectedWing)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-700 shadow-2xs"
            >
              <span>{m.name}</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
          ))}
        </div>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};
