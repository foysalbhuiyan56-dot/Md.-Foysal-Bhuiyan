import type { FreeAiToolEntry } from '../data/aiToolsCatalog';
import type { UILanguage } from '../types/studio';

export type WorkflowGoalId =
  | 'ecommerce-growth'
  | 'brand-launch'
  | 'b2b-wholesale'
  | 'conversion-audit';

export type RoleplayPersonaId =
  | 'skeptical-buyer'
  | 'wholesale-dealer'
  | 'enterprise-b2b'
  | 'investor-qa'
  | 'supplier-delay';

export interface MasterWorkflowResult {
  specBuild: {
    titleBn: string;
    titleEn: string;
    summaryBn: string;
    summaryEn: string;
    checklist: string[];
  };
  designColor: {
    titleBn: string;
    titleEn: string;
    paletteHex: string[];
    typographyBn: string;
    typographyEn: string;
    visualDirectionBn: string;
    visualDirectionEn: string;
  };
  websiteLanding: {
    titleBn: string;
    titleEn: string;
    headlineBn: string;
    headlineEn: string;
    subheadlineBn: string;
    subheadlineEn: string;
    croSteps: string[];
  };
  dataForecast: {
    titleBn: string;
    titleEn: string;
    kpis: Array<{
      labelBn: string;
      labelEn: string;
      target: string;
    }>;
    projectionNoteBn: string;
    projectionNoteEn: string;
  };
  ecommerceTactics: {
    titleBn: string;
    titleEn: string;
    tactics: Array<{
      hookBn: string;
      hookEn: string;
      channel: string;
    }>;
  };
  commsNegotiation: {
    titleBn: string;
    titleEn: string;
    openingScriptBn: string;
    openingScriptEn: string;
    objectionReplies: Array<{
      objectionBn: string;
      replyBn: string;
      replyEn: string;
    }>;
  };
  ideasThinking: {
    titleBn: string;
    titleEn: string;
    models: Array<{
      modelName: string;
      insightBn: string;
      insightEn: string;
    }>;
  };
  executiveReportRoleplay: {
    titleBn: string;
    titleEn: string;
    execSummaryBn: string;
    execSummaryEn: string;
    roleplayPromptBn: string;
    roleplayPromptEn: string;
    recommendedToolNames: string[];
  };
}

export interface OrchestratorExecutionOutput {
  source: 'gemini' | 'offline-engine';
  model: string;
  generatedAt: number;
  result: MasterWorkflowResult;
  notice?: string;
}

export interface ForecastInputs {
  monthlyVisitors: number;
  conversionRatePct: number;
  aovBdt: number;
  adSpendBdt: number;
  cogsPct: number;
  returnRatePct: number;
  courierFeeBdt: number;
}

export interface ForecastScenarioRow {
  id: 'conservative' | 'base' | 'upside';
  labelBn: string;
  labelEn: string;
  orders30d: number;
  deliveredOrders30d: number;
  grossRevenue30dBdt: number;
  netDeliveredRevenue30dBdt: number;
  totalCosts30dBdt: number;
  netProfit30dBdt: number;
  netProfit90dBdt: number;
  roas: number;
  marginPct: number;
}

function clampFinite(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

export function computeForecastScenarios(raw: ForecastInputs): ForecastScenarioRow[] {
  const visitors = clampFinite(raw.monthlyVisitors, 100, 10_000_000, 25000);
  const cvr = clampFinite(raw.conversionRatePct, 0.1, 25, 2.2);
  const aov = clampFinite(raw.aovBdt, 50, 1_000_000, 1450);
  const adSpend = clampFinite(raw.adSpendBdt, 0, 50_000_000, 35000);
  const cogsPct = clampFinite(raw.cogsPct, 5, 90, 42);
  const returnPct = clampFinite(raw.returnRatePct, 0, 60, 8);
  const courierFee = clampFinite(raw.courierFeeBdt, 0, 2000, 95);

  const scenarios: Array<{
    id: ForecastScenarioRow['id'];
    labelBn: string;
    labelEn: string;
    trafficMult: number;
    cvrMult: number;
    returnAdj: number;
  }> = [
    {
      id: 'conservative',
      labelBn: 'রক্ষণশীল (Conservative)',
      labelEn: 'Conservative',
      trafficMult: 0.85,
      cvrMult: 0.8,
      returnAdj: 1.2,
    },
    {
      id: 'base',
      labelBn: 'বেস লাইন (Realistic Base)',
      labelEn: 'Realistic Base',
      trafficMult: 1,
      cvrMult: 1,
      returnAdj: 1,
    },
    {
      id: 'upside',
      labelBn: 'উচ্চ প্রবৃদ্ধি (CRO + Upside)',
      labelEn: 'CRO + Bundle Upside',
      trafficMult: 1.2,
      cvrMult: 1.25,
      returnAdj: 0.75,
    },
  ];

  return scenarios.map((sc) => {
    const orders30d = Math.round(visitors * sc.trafficMult * ((cvr * sc.cvrMult) / 100));
    const effectiveReturn = Math.min(0.65, Math.max(0.01, (returnPct * sc.returnAdj) / 100));
    const deliveredOrders30d = Math.max(0, Math.round(orders30d * (1 - effectiveReturn)));
    const grossRevenue30dBdt = Math.round(orders30d * aov);
    const netDeliveredRevenue30dBdt = Math.round(deliveredOrders30d * aov);
    const cogsBdt = Math.round(netDeliveredRevenue30dBdt * (cogsPct / 100));
    const deliveryBdt = Math.round(orders30d * courierFee);
    const totalCosts30dBdt = cogsBdt + deliveryBdt + Math.round(adSpend);
    const netProfit30dBdt = netDeliveredRevenue30dBdt - totalCosts30dBdt;
    const netProfit90dBdt = netProfit30dBdt * 3;
    const roas = adSpend > 0 ? Number((netDeliveredRevenue30dBdt / adSpend).toFixed(2)) : 0;
    const marginPct =
      netDeliveredRevenue30dBdt > 0
        ? Number(((netProfit30dBdt / netDeliveredRevenue30dBdt) * 100).toFixed(1))
        : 0;

    return {
      id: sc.id,
      labelBn: sc.labelBn,
      labelEn: sc.labelEn,
      orders30d,
      deliveredOrders30d,
      grossRevenue30dBdt,
      netDeliveredRevenue30dBdt,
      totalCosts30dBdt,
      netProfit30dBdt,
      netProfit90dBdt,
      roas,
      marginPct,
    };
  });
}

function detectDomainProfile(brief: string): {
  nicheBn: string;
  nicheEn: string;
  palette: string[];
  accentNameBn: string;
  accentNameEn: string;
} {
  const lower = brief.toLowerCase();
  if (/(skin|cream|serum|beauty|cosmetic|hair|oil|সৌন্দর্য|ক্রিম|স্কিন)/i.test(lower)) {
    return {
      nicheBn: 'স্কিনকেয়ার ও বিউটি ব্র্যান্ড',
      nicheEn: 'Skincare & Beauty E-Commerce',
      palette: ['#F7F4EF', '#E7D8C9', '#9C6644', '#1F2937', '#10B981'],
      accentNameBn: 'ওয়ার্ম ট্রাভার্টিন ও গোল্ড অ্যাকসেন্ট',
      accentNameEn: 'Warm Travertine, Sand & Emerald Trust Accent',
    };
  }
  if (/(fashion|sharee|dress|panjabi|clothing|apparel|পোশাক|শাড়ি|পাঞ্জাবি)/i.test(lower)) {
    return {
      nicheBn: 'ফ্যাশন ও লাইফস্টাইল অ্যাপারেল',
      nicheEn: 'Fashion & Apparel Brand',
      palette: ['#FAF8F5', '#1E293B', '#881337', '#D97706', '#0F766E'],
      accentNameBn: 'এডিটোরিয়াল স্লেট ও বারগ্যান্ডি',
      accentNameEn: 'Editorial Charcoal, Ivory & Burgundy Accent',
    };
  }
  if (/(tech|gadget|watch|earbud|app|saas|software|web|গ্যাজেট|অ্যাপ|সফটওয়্যার)/i.test(lower)) {
    return {
      nicheBn: 'টেক, গ্যাজেট ও ডিজিটাল প্রোডাক্ট',
      nicheEn: 'Tech, Gadgets & Digital SaaS',
      palette: ['#F8FAFC', '#0F172A', '#0D9488', '#2563EB', '#10B981'],
      accentNameBn: 'ক্লিন স্লেট, কোবাল্ট ব্লু ও টিল',
      accentNameEn: 'Crisp Slate, Cobalt Blue & Studio Teal',
    };
  }
  if (/(food|honey|ghee|tea|organic|spice|মধু|ঘি|অর্গানিক|খাবার)/i.test(lower)) {
    return {
      nicheBn: 'অর্গানিক ফুড ও হেলদি গ্রোসারি',
      nicheEn: 'Organic Food & Grocery Brand',
      palette: ['#FEFCE8', '#14532D', '#B45309', '#78350F', '#16A34A'],
      accentNameBn: 'ন্যাচারাল ফরেস্ট গ্রিন ও হানি অ্যাম্বার',
      accentNameEn: 'Natural Forest Green, Cream & Honey Amber',
    };
  }
  return {
    nicheBn: 'অমনিচ্যানেল ই-কমার্স ও বিজনেস স্টোর',
    nicheEn: 'Omnichannel E-Commerce & Brand Growth',
    palette: ['#F8FAFC', '#0F172A', '#0F766E', '#0284C7', '#059669'],
    accentNameBn: 'স্টুডিও টিল, চারকোল স্লেট ও এমেরাল্ড',
    accentNameEn: 'Studio Teal, Deep Slate & Emerald Contrast',
  };
}

export function buildOfflineMasterResult(
  rawBrief: string,
  goal: WorkflowGoalId,
  persona: RoleplayPersonaId
): MasterWorkflowResult {
  const brief = rawBrief.trim() || 'AlluraCart Brand Growth & Conversion System';
  const profile = detectDomainProfile(brief);

  const goalLabelMap: Record<WorkflowGoalId, { bn: string; en: string }> = {
    'ecommerce-growth': { bn: 'অনলাইন বিক্রয় ও ROAS বৃদ্ধি', en: 'E-Commerce Sales & ROAS Growth' },
    'brand-launch': { bn: 'নতুন প্রোডাক্ট ও ব্র্যান্ড লঞ্চ', en: 'New Brand & SKU Launch' },
    'b2b-wholesale': { bn: 'B2B হোলসেল ও কর্পোরেট চুক্তি', en: 'B2B Wholesale & Deal Closing' },
    'conversion-audit': { bn: 'ল্যান্ডিং পেজ ও ফানেল অপ্টিমাইজেশন', en: 'Landing CRO & Funnel Audit' },
  };

  const gLabel = goalLabelMap[goal] || goalLabelMap['ecommerce-growth'];

  return {
    specBuild: {
      titleBn: '১. প্রোডাক্ট স্পেক ও সিস্টেম বিল্ড ব্লুপ্রিন্ট',
      titleEn: '1. Product Spec & Build Architecture',
      summaryBn: `"${brief}" (${profile.nicheBn}) এর জন্য ${gLabel.bn} লক্ষ্য ধরে ১-পেজ দ্রুত অর্ডার ফানেল, SKU ডেটা কাঠামো ও মোবাইল-ফার্স্ট UI স্পেক তৈরি করা হয়েছে।`,
      summaryEn: `Structured MVP architecture for "${brief}" (${profile.nicheEn}) targeting ${gLabel.en} with 1-page fast checkout, SKU tracking, and zero-cost deployability.`,
      checklist: [
        'বাংলা: মোবাইল ৮৫% ট্রাফিকের জন্য ৩-ক্লিকের কম সময়ে COD/বিকাশ অর্ডার ফর্ম · EN: Sub-3-tap mobile checkout flow',
        'বাংলা: প্রতি SKU-তে ২০০০×২০০০px ওয়েব-অপ্টিমাইজড ছবি ও অরিজিনাল সিল ব্যাজ · EN: 2000px square studio shots + trust seal',
        'বাংলা: Google Sheets + Webhook দিয়ে অটো অর্ডার কনফার্মেশন লগ · EN: Automated Sheet & WhatsApp order relay',
        'বাংলা: Excalidraw ও Swagger-এ পেমেন্ট ও রিটার্ন স্টেট ম্যাপ · EN: Mapped delivery, return & refund state rules',
      ],
    },
    designColor: {
      titleBn: '২. ডিজাইন সিস্টেম, কালার প্যালেট ও টাইপোগ্রাফি',
      titleEn: '2. Design System, Color Palette & Typography',
      paletteHex: profile.palette,
      typographyBn: 'হেডিং: Hind Siliguri Bold (বাংলা) / Plus Jakarta Sans · বডি: Noto Sans Bengali + Inter (ক্লিন কনট্রাস্ট)',
      typographyEn: 'Display: Plus Jakarta Sans / Hind Siliguri · Body: Inter & Noto Sans Bengali (WCAG AA 4.5:1)',
      visualDirectionBn: `${profile.accentNameBn} ব্যবহার করে পরিচ্ছন্ন কার্ড লেআউট, পর্যাপ্ত হোয়াইটস্পেস ও স্পষ্ট CTA বাটন রাখুন।`,
      visualDirectionEn: `Apply ${profile.accentNameEn} with clean single-border cards, consistent whitespace, and high-contrast order CTAs.`,
    },
    websiteLanding: {
      titleBn: '৩. ওয়েবসাইট, হাই-কনভার্টিং ল্যান্ডিং ও CRO',
      titleEn: '3. Website, Landing Page & CRO Blueprint',
      headlineBn: `${brief} — ১ম অর্ডারেই ফ্রি ডেলিভারি ও যাচাই করে নেওয়ার নিশ্চয়তা`,
      headlineEn: `${brief} — Verified Quality with Open-Box Delivery Assurance`,
      subheadlineBn: 'অর্ডার করার পর ডেলিভারি ম্যানের সামনে পণ্য দেখে নিশ্চিত হয়ে পেমেন্ট করুন; পছন্দ না হলে সহজ ৭ দিনের এক্সচেঞ্জ সুবিধা।',
      subheadlineEn: 'Inspect quality at doorstep before paying. Zero risk with 7-day instant replacement guarantee.',
      croSteps: [
        'Above-the-Fold (হিরো): পণ্যের স্পষ্ট ছবি + ৩টি মূল উপকার + থাম্ব-ফ্রেন্ডলি অর্ডার বাটন',
        'Social Proof (বিশ্বাস): ক্রেতাদের আসল ভিডিও/স্ক্রিনশট রিভিউ অর্ডার বাটনের ঠিক ওপরে বসান',
        'Combo Anchor (অফার): ১ পিস (বেস) বনাম ২ পিস কম্বো (২০% সাশ্রয়) ও ৩ পিস ফ্যামিলি প্যাক সাজান',
        'Speed Audit (স্পিড): সব ছবি WebP < 100KB রেখে Google PageSpeed ৯০+ নিশ্চিত করুন',
      ],
    },
    dataForecast: {
      titleBn: '৪. ডেটা, ফানেল অ্যানালাইসিস ও ফোরকাস্ট মডেল',
      titleEn: '4. Data Analytics & Growth Forecast',
      kpis: [
        { labelBn: 'টার্গেট কনভার্সন রেট (CVR)', labelEn: 'Target Conversion Rate', target: '2.4% – 3.8%' },
        { labelBn: 'সর্বোচ্চ রিটার্ন/ক্যানসেল সীমা', labelEn: 'Max COD Return Cap', target: '<= 7.5%' },
        { labelBn: 'লক্ষ্য ROAS (অ্যাড রিটার্ন)', labelEn: 'Target Blended ROAS', target: '3.5x – 5.2x' },
        { labelBn: '৯০ দিনে রিপিট বায়ার রেট', labelEn: '90-Day Repeat Buyer Rate', target: '>= 24%' },
      ],
      projectionNoteBn: 'নিচের Data Forecast ট্যাবে আপনার আসল ভিজিটর ও AOV সংখ্যা বসালে তাৎক্ষণিক Conservative/Base/Upside লাভ দেখা যাবে।',
      projectionNoteEn: 'Plug your actual traffic, AOV, and ad budget into the Data Forecast tab for live 30/90-day scenario P&L.',
    },
    ecommerceTactics: {
      titleBn: '৫. ই-কমার্স ও অনলাইন গ্রোথ ট্যাকটিকস',
      titleEn: '5. E-Commerce & Online Growth Tactics',
      tactics: [
        {
          channel: 'Meta / Reels',
          hookBn: 'প্রথম ৩ সেকেন্ডে সমস্যার দৃশ্য + সরাসরি সমাধান দেখিয়ে পণ্যে আসুন (UGC স্টাইল)।',
          hookEn: 'Open first 3 seconds with real customer pain-point demonstration before branding.',
        },
        {
          channel: 'WhatsApp / Inbox',
          hookBn: 'অর্ডার ড্রপ করলে ১ ঘণ্টার মধ্যে বিনয়ী রিমাইন্ডার + ফ্রি গিফট/সাপোর্ট অফার দিন।',
          hookEn: 'Trigger 1-hour polite WhatsApp follow-up with size/usage guidance to recover carts.',
        },
        {
          channel: 'Bundle Pricing',
          hookBn: 'সিঙ্গেল প্যাকের তুলনায় ২ পিস কম্বোতে ফ্রি ডেলিভারি দিলে গড় অর্ডার ভ্যালু (AOV) ৩৫% বাড়ে।',
          hookEn: 'Unlock free nationwide shipping exclusively on 2-pack bundles to lift AOV by 35%.',
        },
      ],
    },
    commsNegotiation: {
      titleBn: '৬. কমিউনিকেশন ও নেগোসিয়েশন প্লেবুক',
      titleEn: '6. Communication & Negotiation Playbook',
      openingScriptBn: `আসসালামু আলাইকুম! "${brief}" নিয়ে আগ্রহ দেখানোর জন্য ধন্যবাদ। আপনার মূল চাহিদা বা বাজেট অনুযায়ী সেরা প্যাকটি সাজিয়ে দিতে পারি — আপনি কি ব্যক্তিগত ব্যবহারের জন্য নাকি হোলসেল পরিমাণে দেখছেন?`,
      openingScriptEn: `Hello! Thank you for reaching out regarding "${brief}". So I can recommend the exact right tier, are you looking for a personal trial pack or recurring bulk supply?`,
      objectionReplies: [
        {
          objectionBn: '"দাম একটু বেশি মনে হচ্ছে, কমানো যাবে?"',
          replyBn: 'জি বুঝতে পেরেছি। আমরা সস্তা কপি না দিয়ে আসল মানের গ্যারান্টি ও ৭ দিনের এক্সচেঞ্জ দিই। তবে ২ পিস কম্বো নিলে পিসপ্রতি ১৫% সাশ্রয় ও ডেলিভারি ফ্রি পাবেন।',
          replyEn: 'Totally fair question. Instead of cutting product quality, our 2-unit bundle drops unit cost by 15% and includes complimentary express delivery.',
        },
        {
          objectionBn: '"অনলাইনে অর্ডার করে ঠকব না তো?"',
          replyBn: 'একদমই নিশ্চিন্ত থাকুন—এক টাকাও অগ্রিম লাগবে না। ডেলিভারি ম্যানের সামনে খুলে পণ্য যাচাই করে তারপর পেমেন্ট করবেন।',
          replyEn: 'Zero upfront payment risk: open the parcel cleanly in front of the rider and pay only after verifying authenticity.',
        },
      ],
    },
    ideasThinking: {
      titleBn: '৭. ডিপ থিঙ্কিং, আইডিয়া ও স্ট্র্যাটেজি থিওরি',
      titleEn: '7. Deep Thinking & Strategic Theory',
      models: [
        {
          modelName: 'First Principles (মূল ভিত্তি)',
          insightBn: 'অ্যাড কস্ট বাড়লেও লাভ ধরে রাখতে নতুন ক্রেতার পেছনে না ছুটে বিদ্যমান ক্রেতার ২য় ও ৩য় অর্ডার নিশ্চিত করা মূল ভিত্তি।',
          insightEn: 'Rising ad CPM means unit profit lives in 2nd & 3rd repeat orders rather than one-off cold clicks.',
        },
        {
          modelName: 'Inversion & Pre-Mortem (ঝুঁকি পূর্বাভাস)',
          insightBn: 'যদি ক্যাম্পেইন ব্যর্থ হয় তবে মূল কারণ হবে ভুল কুরিয়ার রুটিন (রিটার্ন > ১৫%) বা ধীরগতির ল্যান্ডিং পেজ—আগেই ভয়েস কনফার্ম ও WebP ঠিক করুন।',
          insightEn: 'If launch fails, primary causes are unverified fake COD (>15% returns) or slow mobile hero load—fix both day one.',
        },
        {
          modelName: 'Blue Ocean ERRC (ভিন্ন অবস্থান)',
          insightBn: 'অন্যদের মতো শুধু ডিসকাউন্ট যুদ্ধ না করে দ্রুত বাংলা ভিডিও ডেমো + যাচাই গ্যারান্টি দিয়ে আলাদা ট্রাস্ট ক্যাটাগরি তৈরি করুন।',
          insightEn: 'Avoid commodity price wars; differentiate via live Bangla explainer reels + verified open-box warranty.',
        },
      ],
    },
    executiveReportRoleplay: {
      titleBn: '৮. এক্সিকিউটিভ রিপোর্ট ও রোলপ্লে অ্যাকশন',
      titleEn: '8. Executive Report & Roleplay Brief',
      execSummaryBn: `"${brief}" প্রকল্পে সফলতার জন্য ৩ ধাপের সিস্টেম: (১) দ্রুত মোবাইল ল্যান্ডিং ও কম্বো প্রাইসিং, (২) যাচাইকৃত ভিডিও রিভিউ অ্যাড, এবং (৩) নেগোসিয়েশন-ভিত্তিক হোয়াটসঅ্যাপ ক্লোজিং ও রিপিট ফানেল।`,
      execSummaryEn: `3-pillar execution plan for "${brief}": (1) High-speed bundle landing flow, (2) UGC demo ad hooks, and (3) trust-first negotiation & repeat retention loop.`,
      roleplayPromptBn: `সক্রিয় পার্সোনা (${persona}): ক্রেতা/ডিলার বলছে "অন্য পেজে তো আরও কম দামে পাওয়া যায়, আপনারা কেন বেশি নেবেন?" — নিচের Roleplay Arena ট্যাবে এই পরিস্থিতি অনুশীলন করুন।`,
      roleplayPromptEn: `Active Persona (${persona}): Counterparty challenges pricing vs cheap competitors. Practice counter-anchoring in the Roleplay Arena tab.`,
      recommendedToolNames: [
        'Excalidraw Architecture Board',
        'Coolors Palette Generator',
        'Google Looker Studio BI',
        'Meta Ad Library Research',
        'Harvard PON Negotiation Hub',
        'Untools Thinking Frameworks',
      ],
    },
  };
}

export async function executeMasterOrchestrator(params: {
  brief: string;
  goal: WorkflowGoalId;
  persona: RoleplayPersonaId;
}): Promise<OrchestratorExecutionOutput> {
  const cleanBrief = params.brief.trim();
  const offlineFallback = buildOfflineMasterResult(cleanBrief, params.goal, params.persona);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 13000);
    const response = await fetch('/api/ai/orchestrate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        brief: cleanBrief,
        goal: params.goal,
        persona: params.persona,
      }),
    });
    clearTimeout(timer);

    if (!response.ok) {
      return {
        source: 'offline-engine',
        model: 'allura-deterministic-bilingual-v1 ($0)',
        generatedAt: Date.now(),
        result: offlineFallback,
      };
    }

    const payload = (await response.json()) as {
      ok?: boolean;
      source?: 'gemini';
      model?: string;
      generatedAt?: number;
      result?: MasterWorkflowResult;
    };

    if (payload?.ok && payload.result?.specBuild && payload.result?.executiveReportRoleplay) {
      return {
        source: 'gemini',
        model: payload.model || 'gemini-4-hydrogen',
        generatedAt: payload.generatedAt || Date.now(),
        result: payload.result,
      };
    }
  } catch {
    // Static hosts (Netlify Drop) or offline sessions cleanly fall back to built-in $0 engine
  }

  return {
    source: 'offline-engine',
    model: 'allura-deterministic-bilingual-v1 ($0)',
    generatedAt: Date.now(),
    result: offlineFallback,
  };
}

export function buildPromptForTool(
  tool: FreeAiToolEntry,
  activeBrief: string,
  language: UILanguage
): string {
  const taskText = activeBrief.trim() || 'Allura Ventures E-Commerce Growth Campaign';
  const rawTemplate =
    language === 'bn'
      ? tool.promptTemplateBn ||
        `কাজ: {{TASK}} — "${tool.nameBn || tool.name}" ব্যবহার করে ${tool.useCaseBn}`
      : tool.promptTemplateEn ||
        `Task: {{TASK}} — Using ${tool.name}, ${tool.useCaseEn}`;
  return rawTemplate.replace(/\{\{TASK\}\}/g, taskText);
}

export function formatMasterReportMarkdown(
  brief: string,
  goal: WorkflowGoalId,
  res: MasterWorkflowResult,
  forecastRows: ForecastScenarioRow[]
): string {
  const lines = [
    `# Allura Ventures Master Strategy & Execution Report`,
    `- **Brief:** ${brief}`,
    `- **Goal Mode:** ${goal}`,
    `- **Generated:** ${new Date().toISOString()}`,
    ``,
    `## ${res.specBuild.titleEn} / ${res.specBuild.titleBn}`,
    `- **BN:** ${res.specBuild.summaryBn}`,
    `- **EN:** ${res.specBuild.summaryEn}`,
    ...res.specBuild.checklist.map((item) => `  - ${item}`),
    ``,
    `## ${res.designColor.titleEn} / ${res.designColor.titleBn}`,
    `- **Palette Hex:** ${res.designColor.paletteHex.join(', ')}`,
    `- **Typography (BN):** ${res.designColor.typographyBn}`,
    `- **Typography (EN):** ${res.designColor.typographyEn}`,
    `- **Direction (BN):** ${res.designColor.visualDirectionBn}`,
    ``,
    `## ${res.websiteLanding.titleEn} / ${res.websiteLanding.titleBn}`,
    `- **Headline (BN):** ${res.websiteLanding.headlineBn}`,
    `- **Headline (EN):** ${res.websiteLanding.headlineEn}`,
    ...res.websiteLanding.croSteps.map((s) => `  - ${s}`),
    ``,
    `## ${res.dataForecast.titleEn} / ${res.dataForecast.titleBn}`,
    ...res.dataForecast.kpis.map((k) => `- **${k.labelBn} (${k.labelEn}):** ${k.target}`),
    ``,
    `| Scenario | 30d Orders | Delivered | Revenue (BDT) | Costs (BDT) | 30d Net Profit | 90d Net Profit | ROAS |`,
    `|---|---:|---:|---:|---:|---:|---:|---:|`,
    ...forecastRows.map(
      (r) =>
        `| ${r.labelEn} | ${r.orders30d} | ${r.deliveredOrders30d} | ${r.netDeliveredRevenue30dBdt} | ${r.totalCosts30dBdt} | ${r.netProfit30dBdt} | ${r.netProfit90dBdt} | ${r.roas}x |`
    ),
    ``,
    `## ${res.ecommerceTactics.titleEn} / ${res.ecommerceTactics.titleBn}`,
    ...res.ecommerceTactics.tactics.map((t) => `- **[${t.channel}]** BN: ${t.hookBn} | EN: ${t.hookEn}`),
    ``,
    `## ${res.commsNegotiation.titleEn} / ${res.commsNegotiation.titleBn}`,
    `- **Opening (BN):** ${res.commsNegotiation.openingScriptBn}`,
    `- **Opening (EN):** ${res.commsNegotiation.openingScriptEn}`,
    ...res.commsNegotiation.objectionReplies.map(
      (o) => `- **Objection:** ${o.objectionBn}\n  - **Reply (BN):** ${o.replyBn}\n  - **Reply (EN):** ${o.replyEn}`
    ),
    ``,
    `## ${res.ideasThinking.titleEn} / ${res.ideasThinking.titleBn}`,
    ...res.ideasThinking.models.map(
      (m) => `- **${m.modelName}:** BN: ${m.insightBn} | EN: ${m.insightEn}`
    ),
    ``,
    `## ${res.executiveReportRoleplay.titleEn} / ${res.executiveReportRoleplay.titleBn}`,
    `- **Summary (BN):** ${res.executiveReportRoleplay.execSummaryBn}`,
    `- **Summary (EN):** ${res.executiveReportRoleplay.execSummaryEn}`,
    `- **Roleplay Scenario (BN):** ${res.executiveReportRoleplay.roleplayPromptBn}`,
  ];
  return lines.join('\n');
}

export function formatForecastCsv(rows: ForecastScenarioRow[]): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const header =
    'Scenario,30d_Orders,Delivered_Orders,Delivered_Revenue_BDT,Total_Costs_BDT,Net_Profit_30d_BDT,Net_Profit_90d_BDT,ROAS,Margin_Pct';
  const body = rows.map((r) =>
    [
      esc(`${r.labelEn} / ${r.labelBn}`),
      r.orders30d,
      r.deliveredOrders30d,
      r.netDeliveredRevenue30dBdt,
      r.totalCosts30dBdt,
      r.netProfit30dBdt,
      r.netProfit90dBdt,
      r.roas,
      r.marginPct,
    ].join(',')
  );
  return [header, ...body].join('\n');
}
