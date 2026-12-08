import React, { useState, useRef } from 'react';
import { 
  Monitor, Smartphone, Globe, Sparkles, Download, Copy, Check, 
  Layers, Image as ImageIcon, Palette, Wand2, RefreshCw, Zap
} from 'lucide-react';
import JSZip from 'jszip';
import { studioHooksEngine } from '../utils/studioHooksEngine';
import { triggerBlobDownload } from '../utils/exporter';
import { sendClickAuditEvent } from '../utils/adminAuthClient';

interface BannerPreset {
  id: string;
  nameEn: string;
  nameBn: string;
  category: 'Website' | 'Campaign' | 'Brand' | 'Social';
  width: number;
  height: number;
  aspect: string;
}

const BANNER_PRESETS: BannerPreset[] = [
  { id: 'web-hero', nameEn: 'Website Hero Banner', nameBn: 'ওয়েবসাইট হিরো ব্যানার', category: 'Website', width: 1920, height: 1080, aspect: '16:9' },
  { id: 'web-feature', nameEn: 'Website Feature Banner', nameBn: 'ওয়েবসাইট ফিচার ব্যানার', category: 'Website', width: 1200, height: 630, aspect: '1.91:1' },
  { id: 'brand-cover', nameEn: 'Brand Facebook Cover', nameBn: 'ব্র্যান্ড ফেসবুক কভার', category: 'Brand', width: 1640, height: 856, aspect: '1.91:1' },
  { id: 'brand-youtube', nameEn: 'Brand YouTube Banner', nameBn: 'ব্র্যান্ড ইউটিউব ব্যানার', category: 'Brand', width: 2560, height: 1440, aspect: '16:9' },
  { id: 'campaign-ad', nameEn: 'Campaign Ad Square', nameBn: 'ক্যাম্পেইন অ্যাড স্কয়ার', category: 'Campaign', width: 1080, height: 1080, aspect: '1:1' },
  { id: 'campaign-story', nameEn: 'Campaign Vertical Story', nameBn: 'ক্যাম্পেইন স্টোরি ব্যানার', category: 'Campaign', width: 1080, height: 1920, aspect: '9:16' },
  { id: 'social-fb-post', nameEn: 'Social Media Feed 1:1', nameBn: 'সোশ্যাল মিডিয়া ফিড', category: 'Social', width: 1200, height: 1200, aspect: '1:1' },
  { id: 'social-linkedin', nameEn: 'LinkedIn Banner', nameBn: 'লিংকডইন ব্যানার', category: 'Social', width: 1584, height: 396, aspect: '4:1' },
];

const GRADIENT_PALETTES = [
  { name: 'Allura Vibrant Orange', value: 'linear-gradient(135deg, #FF7F00 0%, #FF3366 50%, #7C3AED 100%)' },
  { name: 'Royal Blue Corporate', value: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 50%, #06B6D4 100%)' },
  { name: 'Emerald Growth', value: 'linear-gradient(135deg, #065F46 0%, #059669 50%, #10B981 100%)' },
  { name: 'Luxury Amber Slate', value: 'linear-gradient(135deg, #0F172A 0%, #334155 50%, #D97706 100%)' },
  { name: 'Cyber Neon Purple', value: 'linear-gradient(135deg, #581C87 0%, #7E22CE 50%, #EC4899 100%)' },
  { name: 'Sunset Crimson', value: 'linear-gradient(135deg, #991B1B 0%, #DC2626 50%, #F59E0B 100%)' },
];

export const AdvancedCampaignBannerStudio: React.FC<{ language?: 'en' | 'bn'; brandName?: string }> = ({ 
  language = 'en', 
  brandName = 'AlluraVentures Global' 
}) => {
  const [selectedPreset, setSelectedPreset] = useState<BannerPreset>(BANNER_PRESETS[0]);
  const [headline, setHeadline] = useState(language === 'bn' ? 'বিশ্বমানের এন্টারপ্রাইজ ক্রিয়েটিভ স্টুডিও' : 'World-Class Enterprise Creative Studio');
  const [subheading, setSubheading] = useState(language === 'bn' ? '২,০০০+ টুলস ও বাল্ক অটোমেশন এক ক্লিকে' : '2,000+ Tools & Bulk Automation in One Click');
  const [ctaText, setCtaText] = useState(language === 'bn' ? 'অ্যাক্সেস নিন ($0)' : 'Get Started ($0)');
  const [selectedGradient, setSelectedGradient] = useState(GRADIENT_PALETTES[0].value);
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [badgeText, setBadgeText] = useState('🔥 100% Free & Unlimited');
  const [isExporting, setIsExporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleDownloadSingle = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = selectedPreset.width;
    canvas.height = selectedPreset.height;

    // Draw background gradient
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    if (selectedGradient.includes('#FF7F00')) {
      grad.addColorStop(0, '#FF7F00');
      grad.addColorStop(0.5, '#E11D48');
      grad.addColorStop(1, '#6D28D9');
    } else if (selectedGradient.includes('#1E3A8A')) {
      grad.addColorStop(0, '#1E3A8A');
      grad.addColorStop(0.5, '#2563EB');
      grad.addColorStop(1, '#06B6D4');
    } else if (selectedGradient.includes('#065F46')) {
      grad.addColorStop(0, '#065F46');
      grad.addColorStop(0.5, '#059669');
      grad.addColorStop(1, '#34D399');
    } else if (selectedGradient.includes('#0F172A')) {
      grad.addColorStop(0, '#0F172A');
      grad.addColorStop(0.5, '#334155');
      grad.addColorStop(1, '#D97706');
    } else {
      grad.addColorStop(0, '#581C87');
      grad.addColorStop(0.5, '#7E22CE');
      grad.addColorStop(1, '#EC4899');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw subtle overlay grid / badge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(80, 80, canvas.width - 160, canvas.height - 160);

    // Badge
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.roundRect ? ctx.roundRect(120, 140, 320, 60, 30) : ctx.rect(120, 140, 320, 60);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(badgeText, 150, 180);

    // Headline
    ctx.fillStyle = textColor;
    ctx.font = 'bold ' + Math.floor(canvas.width / 22) + 'px sans-serif';
    wrapText(ctx, headline, 120, 280, canvas.width - 240, Math.floor(canvas.width / 20));

    // Subheading
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = Math.floor(canvas.width / 38) + 'px sans-serif';
    wrapText(ctx, subheading, 120, 440, canvas.width - 240, Math.floor(canvas.width / 35));

    // CTA Button
    ctx.fillStyle = '#FFFFFF';
    ctx.roundRect ? ctx.roundRect(120, canvas.height - 220, 280, 80, 16) : ctx.rect(120, canvas.height - 220, 280, 80);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(ctaText, 150, canvas.height - 170);

    // Brand Watermark
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`© ${brandName} — High-Res Optimized Banner`, 120, canvas.height - 60);

    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Banner PNG encode failed'))),
          'image/png',
          1.0
        );
      });
      const fileName = `${brandName.replace(/\s+/g, '_')}-${selectedPreset.id}-${canvas.width}x${canvas.height}.png`;
      await triggerBlobDownload(blob, fileName, 0);
      studioHooksEngine.playChime(587.33, 880.0);
      void sendClickAuditEvent({
        pageTab: 'campaign-banner-studio',
        actionType: 'Campaign Banner Download',
        targetLabel: fileName,
        details: `Downloaded ${selectedPreset.nameEn} for ${brandName}`,
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportBatchZip = async () => {
    // 1. Run Pre-Action Guardrail Hook
    const check = studioHooksEngine.runPreBatchCheck(BANNER_PRESETS.length, 1024 * 1024 * 15);
    if (!check.allowed) {
      alert(check.reason);
      return;
    }

    setIsExporting(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder('alluraventures-campaign-banners');

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      for (const preset of BANNER_PRESETS) {
        canvas.width = preset.width;
        canvas.height = preset.height;

        ctx.fillStyle = '#1E293B';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 48px sans-serif';
        ctx.fillText(headline, 100, 200);

        ctx.font = '28px sans-serif';
        ctx.fillText(subheading, 100, 280);

        ctx.fillStyle = '#3B82F6';
        ctx.fillRect(100, canvas.height - 200, 300, 80);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText(ctaText, 130, canvas.height - 150);

        const dataUrl = canvas.toDataURL('image/png');
        const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');
        folder?.file(`${preset.category}-${preset.id}-${preset.width}x${preset.height}.png`, base64Data, { base64: true });
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const fileName = `${brandName.replace(/\s+/g, '_')}_Campaign_Banners_Bundle_${Date.now()}.zip`;
      const url = await triggerBlobDownload(content, fileName, 0);

      // 2. Run Post-Action Cleanup, Audio Chime & Browser Notification Hook
      studioHooksEngine.runPostBatchHook('Allura Campaign Banners (8+)', BANNER_PRESETS.length, [url]);
      void sendClickAuditEvent({
        pageTab: 'campaign-banner-studio',
        actionType: 'Campaign Banners ZIP',
        targetLabel: fileName,
        details: `Exported ${BANNER_PRESETS.length} campaign banners ZIP for ${brandName}`,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsExporting(false);
    }
  };

  function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
    const words = text.split(' ');
    let line = '';
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      const testWidth = metrics.width;
      if (testWidth > maxWidth && n > 0) {
        ctx.fillText(line, x, y);
        line = words[n] + ' ';
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, y);
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-orange-50 text-[#FF7F00] text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            {language === 'bn' ? 'অ্যাডভান্সড ব্যানার ও ক্যাম্পেইন স্টুডিও' : 'Advanced Banner & Campaign Studio'}
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">
            {language === 'bn' ? 'ওয়েবসাইট, ব্র্যান্ড ও ক্যাম্পেইন ব্যানার অটো-জেনারেটর' : 'Website, Brand & Campaign Banner Auto-Generator'}
          </h2>
          <p className="text-xs text-slate-500">
            {language === 'bn'
              ? 'ওয়েবসাইট হিরো, ফেসবুক কভার, ইউটিউব ব্যানার ও সোশ্যাল পোস্ট হাই-রেজুলেশনে এক ক্লিকে তৈরি ও জিপ ডাউনলোড করুন।'
              : 'Create high-res Website heroes, Facebook covers, YouTube banners & social posts with instant ZIP export.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportBatchZip}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-orange-600 via-pink-600 to-purple-600 rounded-xl hover:opacity-95 shadow-sm"
          >
            <Download className="w-4 h-4" />
            {isExporting ? (language === 'bn' ? 'প্যাকেজিং হচ্ছে...' : 'Packaging ZIP...') : (language === 'bn' ? 'সব ব্যানার জিপ ডাউনলোড করুন (8+)' : 'Download All Banners ZIP (8+)')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Config Panel */}
        <div className="space-y-4 lg:col-span-1 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#FF7F00]" />
            {language === 'bn' ? 'ব্যানার সাইজ ও ফরম্যাট নির্বাচন' : 'Banner Size & Format Preset'}
          </h3>
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {BANNER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedPreset(preset)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-all flex items-center justify-between ${
                  selectedPreset.id === preset.id
                    ? 'bg-[#FF7F00] text-white shadow-xs'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <div>
                  <div className="font-semibold">{language === 'bn' ? preset.nameBn : preset.nameEn}</div>
                  <div className={`text-[10px] ${selectedPreset.id === preset.id ? 'text-orange-100' : 'text-slate-400'}`}>
                    {preset.width} × {preset.height} px ({preset.aspect})
                  </div>
                </div>
                <span className={`px-1.5 py-0.5 rounded text-[10px] ${selectedPreset.id === preset.id ? 'bg-orange-700 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {preset.category}
                </span>
              </button>
            ))}
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {language === 'bn' ? 'মূল শিরোনাম (Headline)' : 'Main Headline'}
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF7F00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {language === 'bn' ? 'উপ-শিরোনাম (Subheading)' : 'Subheading'}
              </label>
              <input
                type="text"
                value={subheading}
                onChange={(e) => setSubheading(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF7F00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {language === 'bn' ? 'ব্যাজ ও ট্যাগ' : 'Badge / Tag'}
              </label>
              <input
                type="text"
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF7F00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {language === 'bn' ? 'ব্যাকগ্রাউন্ড গ্রেডিয়েন্ট থিম' : 'Background Gradient Theme'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {GRADIENT_PALETTES.map((grad, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedGradient(grad.value)}
                    className={`h-9 rounded-lg border-2 transition-all ${selectedGradient === grad.value ? 'border-slate-900 scale-105' : 'border-slate-200'}`}
                    style={{ background: grad.value }}
                    title={grad.name}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Preview & Action Panel */}
        <div className="lg:col-span-2 flex flex-col justify-between bg-slate-900 rounded-xl p-5 text-white">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold text-orange-400 uppercase tracking-widest flex items-center gap-1">
                <Wand2 className="w-3.5 h-3.5" />
                {selectedPreset.nameEn} ({selectedPreset.width} × {selectedPreset.height}px)
              </span>
              <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700">
                Aspect: {selectedPreset.aspect}
              </span>
            </div>

            {/* Live Simulated Preview Box */}
            <div 
              className="w-full rounded-xl p-8 flex flex-col justify-between shadow-lg transition-all relative overflow-hidden min-h-[280px]"
              style={{ background: selectedGradient }}
            >
              <div className="absolute inset-0 bg-black/15 pointer-events-none" />
              <div className="relative z-10">
                <span className="inline-block px-3 py-1 rounded-full bg-black/30 backdrop-blur-md text-white text-xs font-bold mb-3 border border-white/20">
                  {badgeText}
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-white drop-shadow-md leading-tight max-w-xl">
                  {headline}
                </h3>
                <p className="text-xs sm:text-sm text-white/90 mt-2 font-medium max-w-lg">
                  {subheading}
                </p>
              </div>

              <div className="relative z-10 flex items-center justify-between pt-6 mt-4 border-t border-white/15">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-white text-slate-900 font-bold text-xs rounded-lg shadow-md">
                  {ctaText}
                </div>
                <span className="text-[11px] text-white/70 font-mono">
                  {brandName} • {selectedPreset.width}x{selectedPreset.height}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-5 mt-5 border-t border-slate-800 flex items-center justify-between">
            <div className="text-xs text-slate-400">
              {language === 'bn' ? 'ইনস্ট্যান্ট ১-ক্লিক পিএনজি বা ভেক্টর এক্সপোর্ট' : 'Instant 1-click high-res PNG export'}
            </div>
            <button
              type="button"
              onClick={handleDownloadSingle}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-slate-900 bg-white rounded-xl hover:bg-orange-50 hover:text-[#FF7F00] transition-all shadow-md"
            >
              <Download className="w-4 h-4 text-[#FF7F00]" />
              {language === 'bn' ? 'বর্তমান ব্যানার ডাউনলোড করুন (PNG)' : 'Download Current Banner (PNG)'}
            </button>
          </div>
        </div>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};
