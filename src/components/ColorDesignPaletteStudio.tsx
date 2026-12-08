import React, { useState } from 'react';
import { Palette, Sparkles, Copy, Check, RefreshCw, Layers, Wand2 } from 'lucide-react';

interface ColorPalette {
  name: string;
  colors: string[];
  category: string;
}

const BRAND_PALETTES: ColorPalette[] = [
  { name: 'Allura Crimson & Gold', colors: ['#FF7F00', '#E11D48', '#7C3AED', '#0F172A', '#F59E0B'], category: 'Branding & Corporate' },
  { name: 'Royal Web Indigo', colors: ['#1E3A8A', '#2563EB', '#06B6D4', '#F8FAFC', '#0F172A'], category: 'Website Design' },
  { name: 'Vivid Social Neon', colors: ['#E11D48', '#EC4899', '#8B5CF6', '#3B82F6', '#10B981'], category: 'Social Media' },
  { name: 'Emerald Product Trust', colors: ['#065F46', '#059669', '#34D399', '#ECFDF5', '#022C22'], category: 'Product & E-Commerce' },
  { name: 'Sunset Gradient Hub', colors: ['#EA580C', '#DC2626', '#9333EA', '#4F46E5', '#0EA5E9'], category: 'Campaign & Banners' },
];

export const ColorDesignPaletteStudio: React.FC<{ language?: 'en' | 'bn' }> = ({ language = 'en' }) => {
  const [activePalette, setActivePalette] = useState<ColorPalette>(BRAND_PALETTES[0]);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [customPrimary, setCustomPrimary] = useState('#FF7F00');
  const [customSecondary, setCustomSecondary] = useState('#2563EB');
  const [customAccent, setCustomAccent] = useState('#7C3AED');

  const handleCopyHex = (hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1500);
  };

  const handleGenerateRandomPalette = () => {
    const letters = '0123456789ABCDEF';
    const randomColor = () => {
      let color = '#';
      for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
      }
      return color;
    };
    setCustomPrimary(randomColor());
    setCustomSecondary(randomColor());
    setCustomAccent(randomColor());
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
            <Palette className="w-3.5 h-3.5" />
            {language === 'bn' ? 'কালার ডিজাইন ও ব্র্যান্ড প্যালেট স্টুডিও' : 'Color Design & Brand Palette Studio'}
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">
            {language === 'bn' ? 'প্রফেশনাল কালার হারমোনি ও গ্রেডিয়েন্ট মেস জেনারেটর' : 'Professional Color Harmony & Gradient Mesh Generator'}
          </h2>
          <p className="text-xs text-slate-500">
            {language === 'bn'
              ? 'ওয়েবসাইট, ব্র্যান্ডিং ও ক্যাম্পেইন ব্যানারের জন্য নিখুঁত কালার প্যালেট ও গ্রেডিয়েন্ট তৈরি করুন।'
              : 'Create flawless brand color palettes and gradients for websites, branding, and campaign banners.'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleGenerateRandomPalette}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {language === 'bn' ? 'র‍্যান্ডম কালার হারমোনি তৈরি করুন' : 'Generate Random Harmony'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Preset Palettes */}
        <div className="space-y-3 lg:col-span-1 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            {language === 'bn' ? 'এক্সক্লুসিভ ব্র্যান্ড প্যালেটস' : 'Exclusive Brand Palettes'}
          </h3>
          <div className="space-y-2">
            {BRAND_PALETTES.map((palette, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActivePalette(palette)}
                className={`w-full text-left p-3 rounded-xl border transition-all ${
                  activePalette.name === palette.name
                    ? 'border-indigo-600 bg-indigo-50/50 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-800">{palette.name}</span>
                  <span className="text-[10px] text-slate-500">{palette.category}</span>
                </div>
                <div className="flex items-center gap-1.5 h-6 rounded-lg overflow-hidden border border-slate-200">
                  {palette.colors.map((c, i) => (
                    <div key={i} className="h-full flex-1" style={{ backgroundColor: c }} />
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Selected Palette Swatches & Custom Generator */}
        <div className="lg:col-span-2 space-y-5 bg-slate-900 rounded-xl p-5 text-white">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white">{activePalette.name}</h3>
              <p className="text-xs text-slate-400">Click any color to copy HEX code instantly</p>
            </div>
            <span className="text-xs bg-indigo-900 text-indigo-300 px-2.5 py-1 rounded-full border border-indigo-700">
              {activePalette.category}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {activePalette.colors.map((hex, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleCopyHex(hex)}
                className="group relative flex flex-col items-center p-3 rounded-xl bg-slate-800 border border-slate-700 hover:border-indigo-500 transition-all text-center"
              >
                <div className="w-full h-14 rounded-lg shadow-inner mb-2 border border-white/10" style={{ backgroundColor: hex }} />
                <span className="text-xs font-mono font-bold text-white group-hover:text-indigo-400">{hex}</span>
                <span className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                  {copiedHex === hex ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedHex === hex ? 'Copied' : 'Copy'}
                </span>
              </button>
            ))}
          </div>

          {/* Live Gradient Preview Box */}
          <div className="space-y-2 pt-2">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              {language === 'bn' ? 'গ্রেডিয়েন্ট মেস ব্যানার প্রিভিউ' : 'Gradient Mesh Preview'}
            </span>
            <div 
              className="w-full h-28 rounded-xl shadow-inner flex items-center justify-center p-4 text-center font-bold text-white tracking-wide text-sm"
              style={{
                background: `linear-gradient(135deg, ${activePalette.colors[0]} 0%, ${activePalette.colors[1]} 50%, ${activePalette.colors[2]} 100%)`
              }}
            >
              {language === 'bn' ? 'অ্যালুরা গ্লোবাল ব্র্যান্ড গ্রেডিয়েন্ট স্টুডিও' : 'Allura Global Brand Gradient Studio'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
