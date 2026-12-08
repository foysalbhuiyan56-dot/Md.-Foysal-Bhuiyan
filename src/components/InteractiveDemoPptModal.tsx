import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Play, Pause, ChevronLeft, ChevronRight, Volume2, 
  Sparkles, Layers, ShoppingBag, Truck, ShieldCheck, CheckCircle2,
  Tv, MessageSquare, Zap
} from 'lucide-react';
import { voiceAssistant } from '../utils/voiceAssistant';

interface InteractiveDemoPptModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: 'en' | 'bn';
}

interface DemoSlide {
  id: number;
  badgeEn: string;
  badgeBn: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  icon: React.ElementType;
  bulletPointsEn: string[];
  bulletPointsBn: string[];
  gradient: string;
  accentColor: string;
}

const DEMO_SLIDES: DemoSlide[] = [
  {
    id: 1,
    badgeEn: 'Slide 1: Omni-Channel Strategy',
    badgeBn: 'স্লাইড ১: অমনি-চ্যানেল স্ট্র্যাটেজি',
    titleEn: 'Social Media & Marketplace Ecosystem',
    titleBn: 'সোশ্যাল মিডিয়া ও মার্কেটপ্লেস ইকোসিস্টেম',
    subtitleEn: 'Seamlessly broadcast across Facebook, Instagram, TikTok, Reels, Daraz, and Chaldal.',
    subtitleBn: 'ফেসবুক, ইনস্টাগ্রাম, টিকটক রিলস এবং বাংলাদেশের সেরা মার্কেটপ্লেসে এক ক্লিকে ব্র্যান্ডিং।',
    icon: Tv,
    bulletPointsEn: [
      'Multi-platform creative standard resolution presets (1:1, 16:9, 9:16).',
      'Unified Google search indexing for top 20 Bangladesh marketplaces.',
      'One-click multi-ratio bulk visual rendering without external servers.',
    ],
    bulletPointsBn: [
      'সব সোশ্যাল প্ল্যাটফর্মের জন্য নিখুঁত রেজুলেশন ও অ্যাসপেক্ট রেশিও।',
      'বাংলাদেশের সেরা ২০টি মার্কেটপ্লেসের লাইভ গুগল সার্চ সিঙ্ক।',
      'কোনো পেইড সার্ভার ছাড়াই ক্লায়েন্ট-সাইড ব্রাউজারেই ইনস্ট্যান্ট রেন্ডারিং।',
    ],
    gradient: 'from-[#0B132B] via-blue-950 to-[#0B132B]',
    accentColor: '#D4AF37',
  },
  {
    id: 2,
    badgeEn: 'Slide 2: 12 Master Wings',
    badgeBn: 'স্লাইড ২: ১২টি মাস্টার উইং',
    titleEn: 'Consumer Psychology & 12 Master Wings',
    titleBn: 'ভোক্তা মনস্তত্ত্ব ও ১২টি মাস্টার উইং',
    subtitleEn: 'Dedicated specialized workflows for every commerce brand & segment.',
    subtitleBn: 'প্রতিটি কোম্পানি ও ক্যাটাগরির জন্য মনস্তাত্ত্বিক কালার ও নির্দিষ্ট ব্র্যান্ডিং পাইপলাইন।',
    icon: Layers,
    bulletPointsEn: [
      'BD Festive & Deals: AlluraCart, Alluracartbd & AlluraExpress (#FF7F00 / #FFD700).',
      'Organic & Pure BD Trust: Pure Harvest BD, PureBD Food, NaturaVey (#065F46).',
      'Global Royal Luxury: AlluraVentures Global, ELVYN, BeautyCare, Publications & B2B (#0B132B / #D4AF37).',
    ],
    bulletPointsBn: [
      'বিডি উৎসব ও মেগা অফার: অ্যালুরাকার্ট, অ্যালুরাকার্টবিডি ও অ্যালুরাএক্সপ্রেস।',
      'অর্গানিক ও খাঁটি খাদ্য বিশ্বাস: পিওর হারভেস্ট বিডি, পিওরবিডি ফুড, ন্যাচারাভে।',
      'রয়্যাল লাক্সারি ও প্রকাশনী: অ্যালুরাভেঞ্চার্স গ্লোবাল, ELVYN, বিউটিকেয়ার, পাবলিকেশন্স ও বি২বি সেলস।',
    ],
    gradient: 'from-[#0B132B] via-amber-950 to-[#0B132B]',
    accentColor: '#FF7F00',
  },
  {
    id: 3,
    badgeEn: 'Slide 3: Creative Automation',
    badgeBn: 'স্লাইড ৩: ক্রিয়েটিভ অটোমেশন',
    titleEn: 'Bulk 2,000 Generation ($0 Architecture)',
    titleBn: 'বাল্ক ২,০০০ জেনারেশন (১০০% ফ্রি $0 আর্কিটেকচার)',
    subtitleEn: 'Zero-cost browser execution using HTML5 Canvas & Pica interpolation.',
    subtitleBn: 'কোনো পেইড API বা ক্লাউড ফি ছাড়াই ব্রাউজারে উচ্চগতির ইমেজ ব্যাচ প্রসেসিং।',
    icon: Zap,
    bulletPointsEn: [
      'Hardware-accelerated client-side image resizing and compression.',
      'Instant ZIP bundle packaging up to 2,000 files per run.',
      'Local watermark stamping and responsive layout adaptations.',
    ],
    bulletPointsBn: [
      'হার্ডওয়্যার অ্যাক্সিলারেটেড ব্রাউজার ক্যানভাস ও সাইজ অপ্টিমাইজেশন।',
      'প্রতি ব্যাচে ২,০০০ ফাইল পর্যন্ত অটোম্যাটিক জিপ প্যাকেজিং।',
      'অফলাইন ব্র্যান্ড ওয়াটারমার্ক ও মাল্টি-ডিভাইস লেআউট প্রিভিউ।',
    ],
    gradient: 'from-[#0B132B] via-emerald-950 to-[#0B132B]',
    accentColor: '#10B981',
  },
  {
    id: 4,
    badgeEn: 'Slide 4: Customer Auto-Reply',
    badgeBn: 'স্লাইড ৪: কাস্টমার অটো-রিপ্লাই',
    titleEn: 'Query-to-Order & Rule-Based Auto-Reply',
    titleBn: 'অনুসন্ধান থেকে অর্ডার ও রুল-বেসড অটো-রিপ্লাই',
    subtitleEn: 'Instant responses to price, delivery, and order keywords in Bangla & English.',
    subtitleBn: 'দাম, ডেলিভারি ও অর্ডার বিষয়ক প্রশ্নের জন্য তাত্ক্ষণিক দ্বৈতভাষিক অটো-রিপ্লাই।',
    icon: MessageSquare,
    bulletPointsEn: [
      'Zero-cost keyword triggers for "price", "delivery", "order", "cash on delivery".',
      'Customized response templates branded for each active wing.',
      'Simulated live chat inbox for staff training and testing.',
    ],
    bulletPointsBn: [
      'দাম, ডেলিভারি ও অর্ডার কীওয়ার্ডের জন্য ইনস্ট্যান্ট স্মার্ট উত্তর।',
      'প্রতিটি উইংয়ের জন্য আলাদা কাস্টমাইজড বার্তা ও যোগাযোগের লিংক।',
      'টিম মেম্বারদের ট্রেইনিং ও লাইভ টেস্টিংয়ের জন্য ইনবক্স সিমুলেটর।',
    ],
    gradient: 'from-[#0B132B] via-purple-950 to-[#0B132B]',
    accentColor: '#D4AF37',
  },
  {
    id: 5,
    badgeEn: 'Slide 5: Order-to-Delivery',
    badgeBn: 'স্লাইড ৫: অর্ডার টু ডেলিভারি',
    titleEn: 'Streamlined Delivery & Payment Pipeline',
    titleBn: 'অর্ডার থেকে ডেলিভারি ও পেমেন্ট ট্র্যাকার',
    subtitleEn: 'From Cart to Courier (Pathao, Steadfast, RedX) with bKash/Nagad/COD settlement.',
    subtitleBn: 'পাঠাও, স্টেডফাস্ট ও রেডএক্স কুরিয়ার স্ট্যাটাস এবং বিকাশ/নগদ/ক্যাশ অন ডেলিভারি ট্র্যাকিং।',
    icon: Truck,
    bulletPointsEn: [
      '6-stage lifecycle: Pending -> Confirmed -> Packaging -> Shipped -> Delivered -> Paid.',
      'Instant parcel tracking code generation and wing assignment.',
      'Real-time financial status tracking with zero transaction fees.',
    ],
    bulletPointsBn: [
      '৬-ধাপের পাইপলাইন: পেন্ডিং থেকে প্যাকেজিং, কুরিয়ার শিপমেন্ট ও ক্যাশ পেমেন্ট।',
      'কুরিয়ার ট্র্যাকিং কোড জেনারেটর এবং উইং-ভিত্তিক ফিল্টারিং।',
      'কোনো অতিরিক্ত গেটওয়ে চার্জ ছাড়াই লোকাল ক্যাশ ও এমএফএস ট্র্যাকিং।',
    ],
    gradient: 'from-[#0B132B] via-teal-950 to-[#0B132B]',
    accentColor: '#10B981',
  },
  {
    id: 6,
    badgeEn: 'Slide 6: Security & PWA',
    badgeBn: 'স্লাইড ৬: নিরাপত্তা ও পিডব্লিউএ',
    titleEn: 'Super Admin Whitelist & Offline-First PWA',
    titleBn: 'সুপার অ্যাডমিন হোয়াইটলিস্ট ও অফলাইন PWA',
    subtitleEn: 'Strict 20-email governance, activity audit logs, and 1-click installability.',
    subtitleBn: '২০-সদস্যের নিরাপদ হোয়াইটলিস্ট, অ্যাক্টিভিটি অডিট ও ফুল অফলাইন কার্যক্ষমতা।',
    icon: ShieldCheck,
    bulletPointsEn: [
      'Super Admin email whitelist restricted strictly to authorized team emails.',
      'Automatic member activity logging with timestamp, wing, and user tag.',
      'Full Progressive Web App: works 100% offline with instant home screen install.',
    ],
    bulletPointsBn: [
      'সুপার অ্যাডমিন নিয়ন্ত্রিত ২০-ইমেইল অনুমোদিত সিকিউর এক্সেস।',
      'প্রতিটি টিম মেম্বারের কাজ স্বয়ংক্রিয়ভাবে অডিট লগে সেভ।',
      'ইন্টারনেট ছাড়াও ১০০% কাজ করবে এবং মোবাইল/পিসিতে অ্যাপ হিসেবে ইনস্টলেবল।',
    ],
    gradient: 'from-[#0B132B] via-slate-900 to-[#0B132B]',
    accentColor: '#D4AF37',
  },
];

export const InteractiveDemoPptModal: React.FC<InteractiveDemoPptModalProps> = ({
  isOpen,
  onClose,
  language = 'en',
}) => {
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const timerRef = useRef<number | null>(null);

  const activeSlide = DEMO_SLIDES[currentSlideIndex];

  // Voice command listener inside PPT
  useEffect(() => {
    if (!isOpen) return;

    const unsubCmd = voiceAssistant.onCommand((action) => {
      if (action.type === 'next-slide') {
        setCurrentSlideIndex((prev) => (prev + 1) % DEMO_SLIDES.length);
      } else if (action.type === 'prev-slide') {
        setCurrentSlideIndex((prev) => (prev - 1 + DEMO_SLIDES.length) % DEMO_SLIDES.length);
      }
    });

    return () => {
      unsubCmd();
    };
  }, [isOpen]);

  // Auto-play timer
  useEffect(() => {
    if (!isOpen || !isAutoPlaying) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = window.setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % DEMO_SLIDES.length);
    }, 6000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isOpen, isAutoPlaying]);

  const handleNext = () => {
    setCurrentSlideIndex((prev) => (prev + 1) % DEMO_SLIDES.length);
  };

  const handlePrev = () => {
    setCurrentSlideIndex((prev) => (prev - 1 + DEMO_SLIDES.length) % DEMO_SLIDES.length);
  };

  const handleReadAloud = () => {
    const text = language === 'bn' 
      ? `${activeSlide.titleBn}. ${activeSlide.subtitleBn}. ${activeSlide.bulletPointsBn.join('. ')}`
      : `${activeSlide.titleEn}. ${activeSlide.subtitleEn}. ${activeSlide.bulletPointsEn.join('. ')}`;
    voiceAssistant.speak(text, language === 'bn' ? 'bn-BD' : 'en-US');
  };

  if (!isOpen) return null;

  const IconComp = activeSlide.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-[#0B132B] border-2 border-[#D4AF37] rounded-3xl shadow-2xl overflow-hidden text-white flex flex-col max-h-[90vh]">
        {/* Top Royal Header */}
        <div className="px-6 py-4 bg-[#0B132B]/90 border-b border-[#D4AF37]/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#D4AF37] to-amber-200 flex items-center justify-center text-[#0B132B] font-bold shadow-md">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-bold tracking-widest text-[#D4AF37] uppercase">
                Allura Commerce Hub • Royal Edition
              </div>
              <h3 className="text-sm font-bold text-white">
                {language === 'bn' ? 'ইন্টারেক্টিভ অ্যাপ ডেমো প্রেজেন্টেশন (PPT)' : 'Interactive App Demo Presentation (PPT)'}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReadAloud}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-[#D4AF37] border border-[#D4AF37]/40"
              title={language === 'bn' ? 'পড়ে শুনুন' : 'Read Aloud'}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{language === 'bn' ? 'ভয়েস রিডার' : 'Voice Read'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAutoPlaying((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                isAutoPlaying
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isAutoPlaying ? (language === 'bn' ? 'অটো-প্লে চালু' : 'Auto-Playing') : (language === 'bn' ? 'অটো-প্লে' : 'Auto-Play')}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Slide Body Canvas */}
        <div className={`flex-1 p-8 sm:p-10 bg-gradient-to-br ${activeSlide.gradient} relative overflow-y-auto min-h-[380px] flex flex-col justify-between`}>
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/40 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-bold mb-4">
              <IconComp className="w-3.5 h-3.5" />
              {language === 'bn' ? activeSlide.badgeBn : activeSlide.badgeEn}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight mb-2">
              {language === 'bn' ? activeSlide.titleBn : activeSlide.titleEn}
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 font-medium max-w-2xl mb-6">
              {language === 'bn' ? activeSlide.subtitleBn : activeSlide.subtitleEn}
            </p>

            {/* Bullet Card List */}
            <div className="space-y-3 max-w-2xl">
              {(language === 'bn' ? activeSlide.bulletPointsBn : activeSlide.bulletPointsEn).map((point, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-700/60 backdrop-blur-sm"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm text-slate-200">{point}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Slide indicator dots */}
          <div className="flex items-center justify-between pt-6 mt-6 border-t border-slate-800/80">
            <div className="text-xs text-slate-400 font-mono">
              Slide {currentSlideIndex + 1} of {DEMO_SLIDES.length} • Say "Next slide"
            </div>

            <div className="flex items-center gap-1.5">
              {DEMO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCurrentSlideIndex(idx)}
                  className={`h-2.5 rounded-full transition-all ${
                    currentSlideIndex === idx ? 'w-8 bg-[#D4AF37]' : 'w-2.5 bg-slate-700 hover:bg-slate-600'
                  }`}
                  aria-label={`Go to slide ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Slide Navigation Bar */}
        <div className="px-6 py-4 bg-[#0B132B]/95 border-t border-[#D4AF37]/30 flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700"
          >
            <ChevronLeft className="w-4 h-4" />
            {language === 'bn' ? 'পূর্ববর্তী' : 'Previous'}
          </button>

          <div className="hidden sm:flex items-center gap-2">
            {DEMO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setCurrentSlideIndex(idx)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  currentSlideIndex === idx
                    ? 'bg-[#D4AF37] text-[#0B132B] font-bold shadow-md'
                    : 'text-slate-400 hover:text-white bg-slate-800/50'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#0B132B] bg-gradient-to-r from-[#D4AF37] to-amber-300 hover:brightness-105 shadow-md"
          >
            {language === 'bn' ? 'পরবর্তী' : 'Next'}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
