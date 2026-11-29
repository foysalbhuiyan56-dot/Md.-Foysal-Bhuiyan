import { StudioWing } from '../types/studio';

export interface BengaliDesignRecommendation {
  category: string;
  wing: StudioWing;
  headlineBn: string;
  useCaseBn: string;
  suggestedDimensions: Array<{ label: string; width: number; height: number }>;
  suggestedStyles: string[];
  suggestedBackgrounds: string[];
  suggestedLayoutsBn: string[];
  defaultPrimaryHex: string;
  defaultAccentHex: string;
  defaultBgHex: string;
}

export const BENGALI_RECOMMENDATIONS: BengaliDesignRecommendation[] = [
  {
    category: 'Central Hero Banner',
    wing: 'website',
    headlineBn: 'আপনি Homepage Hero Banner তৈরি করতে চাচ্ছেন।',
    useCaseBn: 'ওয়েবসাইটের সবার উপরে বড় আকর্ষণীয় অফার, ফ্ল্যাগশিপ প্রোডাক্ট ও প্রধান CTA দেখাতে এটি ব্যবহার হয়।',
    suggestedDimensions: [
      { label: '1920×600 px (Standard)', width: 1920, height: 600 },
      { label: '2400×750 px (Retina)', width: 2400, height: 750 },
      { label: '2560×800 px (4K Wide)', width: 2560, height: 800 },
      { label: '1920×1080 px (Full HD)', width: 1920, height: 1080 },
    ],
    suggestedStyles: ['Premium Corporate', 'Minimalist', 'Modern E-commerce', 'Product Focused', 'Promotional', 'Lifestyle'],
    suggestedBackgrounds: ['White & Minimal', 'Premium Dark', 'Gradient', 'Colorful', 'Spotlight Studio'],
    suggestedLayoutsBn: [
      'বাম পাশে ছবি, ডান পাশে লেখা',
      'ডান পাশে ছবি, বাম পাশে লেখা',
      'মাঝখানে Product',
      'Full Background Image',
      'Split Layout',
    ],
    defaultPrimaryHex: '#0F172A',
    defaultAccentHex: '#2563EB',
    defaultBgHex: '#F8FAFC',
  },
  {
    category: 'Homepage Slider',
    wing: 'website',
    headlineBn: 'আপনি Homepage Slider তৈরি করতে চাচ্ছেন।',
    useCaseBn: 'হোমপেজের স্লাইডারে একাধিক ক্যাম্পেইন, মৌসুমী ছাড় ও নতুন কালেকশন স্লাইড আকারে দেখানোর জন্য।',
    suggestedDimensions: [
      { label: '1920×650 px (SOP Standard)', width: 1920, height: 650 },
      { label: '1600×540 px (Compact)', width: 1600, height: 540 },
      { label: '2560×860 px (Ultra HD)', width: 2560, height: 860 },
    ],
    suggestedStyles: ['Modern E-commerce', 'Promotional', 'Festive Campaign', 'Brand Spotlight'],
    suggestedBackgrounds: ['Gradient', 'Modern E-commerce', 'Seasonal and Festival', 'White & Minimal'],
    suggestedLayoutsBn: [
      'বাম পাশে হেডলাইন ও বাটন, ডান পাশে প্রোডাক্ট',
      'মাঝখানে বড় প্রোডাক্ট ও উপরে অফার ব্যাজ',
      'ডান পাশে প্রাইস ট্যাগ, বাম পাশে বড় ছবি',
    ],
    defaultPrimaryHex: '#1E293B',
    defaultAccentHex: '#EA580C',
    defaultBgHex: '#FFF7ED',
  },
  {
    category: 'Offer and Promotional Banner',
    wing: 'website',
    headlineBn: 'আপনি Offer এবং Promotional Banner তৈরি করতে চাচ্ছেন।',
    useCaseBn: 'ফ্ল্যাশ সেল, কুপন কোড, বান্ডেল অফার এবং লিমিটেড-টাইম ক্যাম্পেইন হাইলাইট করতে।',
    suggestedDimensions: [
      { label: '1600×500 px (Desktop Promo)', width: 1600, height: 500 },
      { label: '1200×400 px (Mid-Page Strip)', width: 1200, height: 400 },
      { label: '1200×1200 px (Square Promo)', width: 1200, height: 1200 },
    ],
    suggestedStyles: ['High-Contrast Flash Sale', 'Bold Retail', 'Gradient Deal Card'],
    suggestedBackgrounds: ['Promotional', 'Seasonal and Festival', 'Gradient Backgrounds'],
    suggestedLayoutsBn: [
      'বাম পাশে বড় ডিসকাউন্ট পার্সেন্টেজ, ডান পাশে প্রোডাক্ট',
      'উপরে অফার বার ও নিচে ৩টি প্রোডাক্ট ফিচার',
      'ডায়াগোনাল রিবন ও ফোকাসড CTA বাটন',
    ],
    defaultPrimaryHex: '#991B1B',
    defaultAccentHex: '#DC2626',
    defaultBgHex: '#FEF2F2',
  },
  {
    category: 'Category Banner',
    wing: 'website',
    headlineBn: 'আপনি Category Banner তৈরি করতে চাচ্ছেন।',
    useCaseBn: 'ওয়েবসাইটের ক্যাটাগরি পেজ (যেমন Electronics, Fashion, Beauty) সুন্দরভাবে সাজাতে।',
    suggestedDimensions: [
      { label: '1200×400 px (SOP Standard)', width: 1200, height: 400 },
      { label: '1024×1024 px (Square Tile)', width: 1024, height: 1024 },
      { label: '1200×600 px (Wide Card)', width: 1200, height: 600 },
    ],
    suggestedStyles: ['Clean Catalog', 'Minimalist Grid', 'Color-Coded Department'],
    suggestedBackgrounds: ['Minimalist Backgrounds', 'Nature and Organic', 'Electronics', 'Beauty and Cosmetics'],
    suggestedLayoutsBn: [
      'বাম পাশে ক্যাটাগরি নাম, ডান পাশে প্রোডাক্ট শোকেস',
      'সেন্টার ফোকাস ও নিচে সাবটাইটেল',
    ],
    defaultPrimaryHex: '#064E3B',
    defaultAccentHex: '#059669',
    defaultBgHex: '#ECFDF5',
  },
  {
    category: 'Brand Banner',
    wing: 'website',
    headlineBn: 'আপনি Brand Banner তৈরি করতে চাচ্ছেন।',
    useCaseBn: 'অফিশিয়াল ব্র্যান্ড স্টোর বা ব্র্যান্ড স্পটলাইট সেকশনে লোগো ও বিশ্বস্ততা তুলে ধরতে।',
    suggestedDimensions: [
      { label: '1200×400 px (SOP Standard)', width: 1200, height: 400 },
      { label: '1600×500 px (Flagship)', width: 1600, height: 500 },
    ],
    suggestedStyles: ['Premium Corporate', 'Flagship Brand Store', 'Editorial Luxury'],
    suggestedBackgrounds: ['Premium Corporate', 'Minimalist Backgrounds', 'Dark Luxury'],
    suggestedLayoutsBn: [
      'বাম পাশে বড় ব্র্যান্ড লোগো ও স্লোগান, ডান পাশে প্রধান প্রোডাক্ট',
      'মাঝখানে ব্র্যান্ড ব্যাজ ও দুই পাশে সিমেট্রিক ফ্রেম',
    ],
    defaultPrimaryHex: '#0F172A',
    defaultAccentHex: '#1D4ED8',
    defaultBgHex: '#F1F5F9',
  },
  {
    category: 'Popup Banner',
    wing: 'website',
    headlineBn: 'আপনি Website Popup Banner তৈরি করতে চাচ্ছেন।',
    useCaseBn: 'নতুন ভিজিটর ওয়েলকাম ডিসকাউন্ট, নিউজলেটার বা এক্সিট-ইন্টেন্ট অফারের জন্য।',
    suggestedDimensions: [
      { label: '800×800 px (SOP Standard)', width: 800, height: 800 },
      { label: '1080×1080 px (HD Modal)', width: 1080, height: 1080 },
    ],
    suggestedStyles: ['Clean Modal Card', 'Bold Promo Popup', 'Minimalist Welcome'],
    suggestedBackgrounds: ['Gradient Backgrounds', 'Minimalist Backgrounds', 'Promotional'],
    suggestedLayoutsBn: [
      'উপরে অফার কোড, মাঝখানে প্রোডাক্ট, নিচে বড় বাটন',
      'বাম অর্ধেক প্রোডাক্ট ফটো, ডান অর্ধেক অফার টেক্সট',
    ],
    defaultPrimaryHex: '#1E1B4B',
    defaultAccentHex: '#6D28D9',
    defaultBgHex: '#F5F3FF',
  },
  {
    category: 'Mobile Website Banner',
    wing: 'website',
    headlineBn: 'আপনি Mobile Website Banner তৈরি করতে চাচ্ছেন।',
    useCaseBn: 'মোবাইল স্ক্রিনে সহজে পড়া যায় এমন বড় ফন্ট ও লম্বা/বর্গাকার ব্যানারের জন্য।',
    suggestedDimensions: [
      { label: '750×1000 px (Mobile Hero)', width: 750, height: 1000 },
      { label: '750×900 px (Mobile Slider)', width: 750, height: 900 },
      { label: '1080×1440 px (HD Portrait)', width: 1080, height: 1440 },
      { label: '2400×2400 px (Ultra Square)', width: 2400, height: 2400 },
    ],
    suggestedStyles: ['Thumb-Friendly Vertical', 'High-Legibility Mobile', 'Clean Stack'],
    suggestedBackgrounds: ['Modern E-commerce', 'White & Minimal', 'Gradient Backgrounds'],
    suggestedLayoutsBn: [
      'উপরে ব্র্যান্ড লোগো ও হেডলাইন, মাঝখানে বড় প্রোডাক্ট, নিচে CTA',
      'নিচে ডার্ক স্ক্রিম টেক্সট ও উপরে ক্লিন প্রোডাক্ট',
    ],
    defaultPrimaryHex: '#0F172A',
    defaultAccentHex: '#2563EB',
    defaultBgHex: '#EFF6FF',
  },
  {
    category: 'Trust and Service Banner',
    wing: 'website',
    headlineBn: 'আপনি Trust এবং Service Banner তৈরি করতে চাচ্ছেন।',
    useCaseBn: 'হোম ডেলিভারি, অরিজিনাল প্রোডাক্ট গ্যারান্টি, ক্যাশ অন ডেলিভারি ও ৭ দিনের রিটার্ন পলিসি দেখাতে।',
    suggestedDimensions: [
      { label: '1200×300 px (SOP Standard)', width: 1200, height: 300 },
      { label: '1600×360 px (Wide Bar)', width: 1600, height: 360 },
    ],
    suggestedStyles: ['Clean Icon Strip', 'Corporate Guarantee', 'Minimal Badge Row'],
    suggestedBackgrounds: ['Minimalist Backgrounds', 'Medical and Healthcare', 'Solid Colors'],
    suggestedLayoutsBn: [
      'বাম থেকে ডানে সার্ভিস আইকন ও স্পষ্ট টেক্সট স্ট্রিপ',
      'পাশাপাশি গ্যারান্টি ব্যাজ ও লোগো',
    ],
    defaultPrimaryHex: '#065F46',
    defaultAccentHex: '#059669',
    defaultBgHex: '#F0FDF4',
  },
  {
    category: 'Product Promotional Banner',
    wing: 'website',
    headlineBn: 'আপনি Product Promotional Banner তৈরি করতে চাচ্ছেন।',
    useCaseBn: 'একক বা জনপ্রিয় প্রোডাক্টের ফিচার, দাম এবং ডিসকাউন্ট ক্রেতার সামনে ফুটিয়ে তুলতে।',
    suggestedDimensions: [
      { label: '1200×1200 px (SOP Standard)', width: 1200, height: 1200 },
      { label: '2400×2400 px (Square 2.4K)', width: 2400, height: 2400 },
      { label: '2048×2048 px (Zoom Ready)', width: 2048, height: 2048 },
    ],
    suggestedStyles: ['Product Spotlight', 'Minimalist Studio', 'Conversion Badge'],
    suggestedBackgrounds: ['Solid Colors', 'Modern E-commerce', 'Texture and Pattern'],
    suggestedLayoutsBn: [
      'মাঝখানে বড় প্রোডাক্ট ও চারপাশে পরিষ্কার মার্জিন',
      'উপরে ছোট ট্যাগ, নিচে পণ্যের নাম ও দাম',
    ],
    defaultPrimaryHex: '#0F172A',
    defaultAccentHex: '#2563EB',
    defaultBgHex: '#FFFFFF',
  },
  {
    category: 'Facebook Post',
    wing: 'social',
    headlineBn: 'আপনি Facebook বা Instagram-এর জন্য সোশ্যাল ডিজাইন তৈরি করতে চাচ্ছেন।',
    useCaseBn: 'সোশ্যাল ফিডে স্ক্রল থামানোর মতো পরিষ্কার ও ব্র্যান্ডেড প্রোমোশনাল পোস্টের জন্য।',
    suggestedDimensions: [
      { label: '1080×1080 px (Square Feed)', width: 1080, height: 1080 },
      { label: '1080×1350 px (4:5 Portrait)', width: 1080, height: 1350 },
      { label: '1200×630 px (Landscape Link)', width: 1200, height: 630 },
    ],
    suggestedStyles: ['Modern Social Retail', 'Lifestyle Card', 'Storytelling Split'],
    suggestedBackgrounds: ['Modern E-commerce', 'Gradient Backgrounds', 'Beauty and Cosmetics'],
    suggestedLayoutsBn: [
      'উপরে অফার হেডলাইন, মাঝখানে প্রোডাক্ট, নিচে ব্র্যান্ড লোগো',
      'স্টুডিও ব্যাকগ্রাউন্ডের ওপর ভাসমান প্রোডাক্ট ও শ্যাডো',
    ],
    defaultPrimaryHex: '#1D4ED8',
    defaultAccentHex: '#F97316',
    defaultBgHex: '#F8FAFC',
  },
  {
    category: 'Brand Identity',
    wing: 'branding',
    headlineBn: 'আপনি Branding ও Corporate ডিজাইন তৈরি করতে চাচ্ছেন।',
    useCaseBn: 'লোগো, বিজনেস কার্ড, লেটারহেড, প্রোডাক্ট প্যাকেজিং ও ব্র্যান্ড গাইডলাইন একরূপ রাখতে।',
    suggestedDimensions: [
      { label: '1000×1000 px (Logo / Mark)', width: 1000, height: 1000 },
      { label: '1050×600 px (Business Card)', width: 1050, height: 600 },
      { label: '1240×1754 px (Letterhead A4)', width: 1240, height: 1754 },
    ],
    suggestedStyles: ['Minimal Corporate', 'Luxury Emblem', 'Modern Grid System'],
    suggestedBackgrounds: ['Premium Corporate', 'Minimalist Backgrounds', 'Solid Colors'],
    suggestedLayoutsBn: [
      'ক্লিন গ্রিড, বাম পাশে লোগো ও ডান পাশে টাইপোগ্রাফি',
      'মাঝখানে ব্র্যান্ড মার্ক ও নিচে স্লোগান',
    ],
    defaultPrimaryHex: '#0F172A',
    defaultAccentHex: '#0D9488',
    defaultBgHex: '#FFFFFF',
  },
  {
    category: 'Product Image',
    wing: 'product',
    headlineBn: 'আপনি Product Catalogue ও Feature গ্রাফিক তৈরি করতে চাচ্ছেন।',
    useCaseBn: 'মার্কেটপ্লেস (Amazon, Daraz, Rokomari, Shajgoj স্টাইল) ক্যাটালগের পরিষ্কার প্রোডাক্ট ছবির জন্য।',
    suggestedDimensions: [
      { label: '2048×2048 px (Zoom Standard)', width: 2048, height: 2048 },
      { label: '1200×1200 px (Square Card)', width: 1200, height: 1200 },
      { label: '1600×2000 px (4:5 Apparel)', width: 1600, height: 2000 },
    ],
    suggestedStyles: ['Pure White Catalog', 'Feature Callout', 'Spec Sheet Grid'],
    suggestedBackgrounds: ['Solid Colors', 'Minimalist Backgrounds', 'Texture and Pattern'],
    suggestedLayoutsBn: [
      'সেন্টার প্রোডাক্ট (কমপক্ষে ৮০% কভারেজ), পরিষ্কার সাদা ব্যাকগ্রাউন্ড',
      'বাম পাশে প্রোডাক্ট, ডান পাশে ৩টি প্রধান বৈশিষ্ট্য',
    ],
    defaultPrimaryHex: '#0F172A',
    defaultAccentHex: '#1D4ED8',
    defaultBgHex: '#FFFFFF',
  },
];

export function getRecommendationForCategory(
  category: string,
  wing: StudioWing = 'website'
): BengaliDesignRecommendation {
  const exact = BENGALI_RECOMMENDATIONS.find((r) => r.category === category);
  if (exact) return exact;
  const byWing = BENGALI_RECOMMENDATIONS.find((r) => r.wing === wing);
  if (byWing) {
    return {
      ...byWing,
      category,
      headlineBn: `আপনি ${category} ডিজাইন তৈরি করতে চাচ্ছেন।`,
    };
  }
  return {
    ...BENGALI_RECOMMENDATIONS[0],
    category,
    wing,
    headlineBn: `আপনি ${category} তৈরি করতে চাচ্ছেন।`,
  };
}
