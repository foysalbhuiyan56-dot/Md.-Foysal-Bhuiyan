import { BackgroundCollectionName, BackgroundPreset, PatternKind } from '../types/studio';

export const BACKGROUND_COLLECTIONS: BackgroundCollectionName[] = [
  'Solid Colors',
  'Gradient Backgrounds',
  'Abstract Designs',
  'Minimalist Backgrounds',
  'Premium Corporate',
  'Modern E-commerce',
  'Nature and Organic',
  'Food and Grocery',
  'Beauty and Cosmetics',
  'Electronics',
  'Medical and Healthcare',
  'Seasonal and Festival',
  'Promotional',
  'Texture and Pattern',
  'Custom Uploaded Backgrounds',
];

interface CollectionSeed {
  collection: BackgroundCollectionName;
  fillType: 'solid' | 'gradient';
  pattern: PatternKind;
  swatches: Array<{
    name: string;
    nameBn: string;
    c1: string;
    c2: string;
    pColor: string;
    angle?: number;
    pOpacity?: number;
  }>;
}

const SEEDS: CollectionSeed[] = [
  {
    collection: 'Solid Colors',
    fillType: 'solid',
    pattern: 'none',
    swatches: [
      { name: 'Pure Studio White', nameBn: 'পিওর স্টুডিও সাদা', c1: '#FFFFFF', c2: '#FFFFFF', pColor: '#CBD5E1' },
      { name: 'Alabaster Light', nameBn: 'সফট অফ-হোয়াইট', c1: '#F8FAFC', c2: '#F8FAFC', pColor: '#CBD5E1' },
      { name: 'Warm Ivory', nameBn: 'উষ্ণ আইভরি', c1: '#FAF7F2', c2: '#FAF7F2', pColor: '#D6D3D1' },
      { name: 'Midnight Navy', nameBn: 'মিডনাইট নেভি', c1: '#0F172A', c2: '#0F172A', pColor: '#334155' },
      { name: 'Charcoal Obsidian', nameBn: 'চারকোল কালো', c1: '#18181B', c2: '#18181B', pColor: '#3F3F46' },
      { name: 'Commerce Blue', nameBn: 'কমার্স নীল', c1: '#1D4ED8', c2: '#1D4ED8', pColor: '#93C5FD' },
      { name: 'Emerald Fresh', nameBn: 'সতেজ সবুজ', c1: '#047857', c2: '#047857', pColor: '#6EE7B7' },
      { name: 'Crimson Offer', nameBn: 'অফার লাল', c1: '#B91C1C', c2: '#B91C1C', pColor: '#FCA5A5' },
      { name: 'Royal Plum', nameBn: 'রয়্যাল প্লাম', c1: '#6D28D9', c2: '#6D28D9', pColor: '#C4B5FD' },
      { name: 'Amber Gold', nameBn: 'অ্যাম্বার গোল্ড', c1: '#B45309', c2: '#B45309', pColor: '#FDE68A' },
    ],
  },
  {
    collection: 'Gradient Backgrounds',
    fillType: 'gradient',
    pattern: 'radial-glow',
    swatches: [
      { name: 'Sky Horizon', nameBn: 'আকাশী গ্র্যাডিয়েন্ট', c1: '#EFF6FF', c2: '#BFDBFE', pColor: '#FFFFFF', angle: 135 },
      { name: 'Indigo Depth', nameBn: 'গভীর ইন্ডিগো', c1: '#1E1B4B', c2: '#312E81', pColor: '#6366F1', angle: 120 },
      { name: 'Sunset Flame', nameBn: 'সানসেট অরেঞ্জ', c1: '#DC2626', c2: '#EA580C', pColor: '#FDE047', angle: 110 },
      { name: 'Emerald Silk', nameBn: 'সবুজ সিল্ক', c1: '#064E3B', c2: '#059669', pColor: '#A7F3D0', angle: 145 },
      { name: 'Soft Pearl Mist', nameBn: 'মুক্তা সাদা', c1: '#FFFFFF', c2: '#E2E8F0', pColor: '#94A3B8', angle: 160 },
      { name: 'Rose Blush', nameBn: 'গোলাপি আভা', c1: '#FFF1F2', c2: '#FECDD3', pColor: '#FB7185', angle: 130 },
      { name: 'Oceanic Slate', nameBn: 'সাগর নীল', c1: '#0F172A', c2: '#0369A1', pColor: '#38BDF8', angle: 135 },
      { name: 'Gold Amber Shine', nameBn: 'সোনালী আভা', c1: '#FEF3C7', c2: '#FDE68A', pColor: '#F59E0B', angle: 125 },
      { name: 'Teal Breeze', nameBn: 'টিল গ্র্যাডিয়েন্ট', c1: '#F0FDFA', c2: '#99F6E4', pColor: '#0D9488', angle: 140 },
      { name: 'Graphite Chrome', nameBn: 'গ্রাফাইট ধূসর', c1: '#334155', c2: '#0F172A', pColor: '#CBD5E1', angle: 150 },
    ],
  },
  {
    collection: 'Abstract Designs',
    fillType: 'gradient',
    pattern: 'waves',
    swatches: [
      { name: 'Kinetic Blue Wave', nameBn: 'নীল ওয়েভ অ্যাবস্ট্রাক্ট', c1: '#0F172A', c2: '#1D4ED8', pColor: '#60A5FA', angle: 125, pOpacity: 0.22 },
      { name: 'Coral Fluid Flow', nameBn: 'কোরাল ফ্লুইড', c1: '#FFF1F2', c2: '#FFE4E6', pColor: '#F43F5E', angle: 140, pOpacity: 0.16 },
      { name: 'Mint Curve Flow', nameBn: 'মিন্ট কার্ভ', c1: '#ECFDF5', c2: '#D1FAE5', pColor: '#10B981', angle: 135, pOpacity: 0.18 },
      { name: 'Obsidian Gold Curve', nameBn: 'ডার্ক গোল্ড কার্ভ', c1: '#18181B', c2: '#27272A', pColor: '#FBBF24', angle: 115, pOpacity: 0.2 },
      { name: 'Violet Pulse Wave', nameBn: 'ভায়োলেট ওয়েভ', c1: '#2E1065', c2: '#5B21B6', pColor: '#C4B5FD', angle: 135, pOpacity: 0.22 },
      { name: 'Sandstone Ribbon', nameBn: 'স্যান্ড রিবন', c1: '#FEFCE8', c2: '#FEF08A', pColor: '#CA8A04', angle: 145, pOpacity: 0.14 },
      { name: 'Azure Geometric Flow', nameBn: 'অ্যাজুর ফ্লো', c1: '#F0F9FF', c2: '#BAE6FD', pColor: '#0284C7', angle: 120, pOpacity: 0.18 },
      { name: 'Ruby Energy Wave', nameBn: 'রুবি এনার্জি', c1: '#7F1D1D', c2: '#DC2626', pColor: '#FCA5A5', angle: 130, pOpacity: 0.2 },
      { name: 'Slate Contour', nameBn: 'স্লেট কনট্যুর', c1: '#F8FAFC', c2: '#E2E8F0', pColor: '#475569', angle: 165, pOpacity: 0.12 },
      { name: 'Amber Dusk Flow', nameBn: 'অ্যাম্বার ডাস্ক', c1: '#78350F', c2: '#D97706', pColor: '#FDE68A', angle: 135, pOpacity: 0.2 },
    ],
  },
  {
    collection: 'Minimalist Backgrounds',
    fillType: 'solid',
    pattern: 'arch',
    swatches: [
      { name: 'Studio Pedestal White', nameBn: 'স্টুডিও হোয়াইট আর্চ', c1: '#FFFFFF', c2: '#F8FAFC', pColor: '#E2E8F0', pOpacity: 0.55 },
      { name: 'Nordic Stone', nameBn: 'নর্ডিক স্টোন', c1: '#F1F5F9', c2: '#F1F5F9', pColor: '#CBD5E1', pOpacity: 0.45 },
      { name: 'Warm Linen Studio', nameBn: 'লিনেন স্টুডিও', c1: '#FAF7F2', c2: '#FAF7F2', pColor: '#E7E0D3', pOpacity: 0.5 },
      { name: 'Blush Cream Arch', nameBn: 'সফট ক্রিম আর্চ', c1: '#FFF5F5', c2: '#FFF5F5', pColor: '#FED7D7', pOpacity: 0.45 },
      { name: 'Sage Mist Minimal', nameBn: 'সেজ মিস্ট', c1: '#F2F7F4', c2: '#F2F7F4', pColor: '#CBE4D5', pOpacity: 0.5 },
      { name: 'Porcelain Ice', nameBn: 'পোরসেলিন আইস', c1: '#F0F9FF', c2: '#F0F9FF', pColor: '#BAE6FD', pOpacity: 0.42 },
      { name: 'Soft Lavender Cloud', nameBn: 'হালকা ল্যাভেন্ডার', c1: '#F5F3FF', c2: '#F5F3FF', pColor: '#DDD6FE', pOpacity: 0.42 },
      { name: 'Sand Minimalist', nameBn: 'স্যান্ড মিনিমাল', c1: '#FDFBF7', c2: '#FDFBF7', pColor: '#E2D9C8', pOpacity: 0.5 },
      { name: 'Crisp Graphite Line', nameBn: 'ক্রিস্প গ্রাফাইট', c1: '#F8FAFC', c2: '#F8FAFC', pColor: '#94A3B8', pOpacity: 0.16 },
      { name: 'Oatmeal Studio', nameBn: 'ওটমিল স্টুডিও', c1: '#F7F4EF', c2: '#F7F4EF', pColor: '#D6CEC0', pOpacity: 0.45 },
    ],
  },
  {
    collection: 'Premium Corporate',
    fillType: 'gradient',
    pattern: 'grid',
    swatches: [
      { name: 'Executive Slate', nameBn: 'এক্সিকিউটিভ স্লেট', c1: '#0F172A', c2: '#1E293B', pColor: '#64748B', angle: 135, pOpacity: 0.18 },
      { name: 'Boardroom Navy', nameBn: 'বোর্ডরুম নেভি', c1: '#0C192C', c2: '#1E3A8A', pColor: '#93C5FD', angle: 120, pOpacity: 0.14 },
      { name: 'Platinum Light', nameBn: 'প্ল্যাটিনাম লাইট', c1: '#F8FAFC', c2: '#E2E8F0', pColor: '#94A3B8', angle: 145, pOpacity: 0.18 },
      { name: 'Banking Emerald', nameBn: 'কর্পোরেট এমারেল্ড', c1: '#022C22', c2: '#065F46', pColor: '#6EE7B7', angle: 135, pOpacity: 0.15 },
      { name: 'Steel Horizon', nameBn: 'স্টিল হরাইজন', c1: '#1E293B', c2: '#334155', pColor: '#CBD5E1', angle: 160, pOpacity: 0.14 },
      { name: 'Architectural Stone', nameBn: 'আর্কিটেকচারাল স্টোন', c1: '#F4F4F5', c2: '#E4E4E7', pColor: '#A1A1AA', angle: 150, pOpacity: 0.18 },
      { name: 'Cobalt Enterprise', nameBn: 'কোবাল্ট এন্টারপ্রাইজ', c1: '#172554', c2: '#1D4ED8', pColor: '#BFDBFE', angle: 130, pOpacity: 0.15 },
      { name: 'Monochrome Executive', nameBn: 'মনোক্রোম প্রো', c1: '#18181B', c2: '#09090B', pColor: '#52525B', angle: 140, pOpacity: 0.2 },
      { name: 'Silver Advisory', nameBn: 'সিলভার অ্যাডভাইজরি', c1: '#FFFFFF', c2: '#F1F5F9', pColor: '#94A3B8', angle: 135, pOpacity: 0.16 },
      { name: 'Bronze Prestige', nameBn: 'ব্রোঞ্জ প্রেস্টিজ', c1: '#292524', c2: '#44403C', pColor: '#F59E0B', angle: 125, pOpacity: 0.14 },
    ],
  },
  {
    collection: 'Modern E-commerce',
    fillType: 'gradient',
    pattern: 'spotlight',
    swatches: [
      { name: 'Daraz Style Tangerine', nameBn: 'ই-কমার্স অরেঞ্জ স্পটলাইট', c1: '#FFF7ED', c2: '#FFEDD5', pColor: '#EA580C', angle: 135, pOpacity: 0.2 },
      { name: 'Amazon Prime Slate', nameBn: 'প্রাইম স্লেট স্টোর', c1: '#0F172A', c2: '#1E293B', pColor: '#38BDF8', angle: 135, pOpacity: 0.24 },
      { name: 'Flipkart Cobalt Flash', nameBn: 'কমার্স ব্লু ফ্ল্যাশ', c1: '#EFF6FF', c2: '#DBEAFE', pColor: '#2563EB', angle: 125, pOpacity: 0.22 },
      { name: 'Rokomari Book Cream', nameBn: 'বুক স্টোর ক্রিম', c1: '#FEFCE8', c2: '#FEF9C3', pColor: '#EAB308', angle: 145, pOpacity: 0.22 },
      { name: 'Shajgoj Blush Glow', nameBn: 'বিউটি পিংক গ্লো', c1: '#FFF1F2', c2: '#FCE7F3', pColor: '#EC4899', angle: 135, pOpacity: 0.22 },
      { name: 'Cartup Crisp Studio', nameBn: 'কার্টআপ স্টুডিও', c1: '#F8FAFC', c2: '#F1F5F9', pColor: '#0284C7', angle: 140, pOpacity: 0.18 },
      { name: 'The Mall Luxury Onyx', nameBn: 'লাক্সারি মল অনিক্স', c1: '#18181B', c2: '#27272A', pColor: '#FBBF24', angle: 120, pOpacity: 0.24 },
      { name: 'Marketplace Green', nameBn: 'মার্কেটপ্লেস গ্রিন', c1: '#ECFDF5', c2: '#D1FAE5', pColor: '#059669', angle: 135, pOpacity: 0.2 },
      { name: 'Mega Mart Crimson', nameBn: 'মেগা মার্ট রেড', c1: '#FEF2F2', c2: '#FEE2E2', pColor: '#DC2626', angle: 140, pOpacity: 0.2 },
      { name: 'Midnight Deal Blue', nameBn: 'মিডনাইট ডিল ব্লু', c1: '#0F172A', c2: '#312E81', pColor: '#818CF8', angle: 135, pOpacity: 0.26 },
    ],
  },
  {
    collection: 'Nature and Organic',
    fillType: 'gradient',
    pattern: 'radial-glow',
    swatches: [
      { name: 'Botanical Sage', nameBn: 'বোটানিক্যাল সেজ', c1: '#ECFDF5', c2: '#D1FAE5', pColor: '#059669', angle: 135, pOpacity: 0.16 },
      { name: 'Forest Canopy', nameBn: 'গভীর অরণ্য', c1: '#064E3B', c2: '#065F46', pColor: '#34D399', angle: 125, pOpacity: 0.22 },
      { name: 'Herbal Olive', nameBn: 'হার্বাল অলিভ', c1: '#F7FEE7', c2: '#ECFCCB', pColor: '#65A30D', angle: 140, pOpacity: 0.18 },
      { name: 'Earth Terracotta', nameBn: 'মাটির প্রাকৃতিক রঙ', c1: '#FFF7ED', c2: '#FED7AA', pColor: '#C2410C', angle: 145, pOpacity: 0.14 },
      { name: 'Pure Bamboo', nameBn: 'বাঁশ ও প্রকৃতি', c1: '#FEFCE8', c2: '#ECFCCB', pColor: '#84CC16', angle: 135, pOpacity: 0.15 },
      { name: 'Matcha Cream', nameBn: 'মাচা গ্রিন ক্রিম', c1: '#F0FDF4', c2: '#DCFCE7', pColor: '#16A34A', angle: 150, pOpacity: 0.16 },
      { name: 'Mineral Spring', nameBn: 'মিনারেল স্প্রিং', c1: '#ECFEFF', c2: '#CFFAFE', pColor: '#0891B2', angle: 135, pOpacity: 0.18 },
      { name: 'Warm Sand Dune', nameBn: 'স্যান্ড ডিউন', c1: '#FAF7F2', c2: '#EFE8DB', pColor: '#A8A29E', angle: 140, pOpacity: 0.18 },
      { name: 'Rainforest Moss', nameBn: 'রেইনফরেস্ট মস', c1: '#14532D', c2: '#166534', pColor: '#86EFAC', angle: 120, pOpacity: 0.2 },
      { name: 'Sunrise Meadow', nameBn: 'সকালের সবুজ', c1: '#F7FEE7', c2: '#FEF9C3', pColor: '#16A34A', angle: 135, pOpacity: 0.14 },
    ],
  },
  {
    collection: 'Food and Grocery',
    fillType: 'gradient',
    pattern: 'dots',
    swatches: [
      { name: 'Fresh Mango Citrus', nameBn: 'ফ্রেশ আম-কমলা', c1: '#FFFBEB', c2: '#FEF3C7', pColor: '#F59E0B', angle: 135, pOpacity: 0.2 },
      { name: 'Organic Produce Green', nameBn: 'তাজা সবজি সবুজ', c1: '#F0FDF4', c2: '#DCFCE7', pColor: '#16A34A', angle: 140, pOpacity: 0.18 },
      { name: 'Spice Bazaar Saffron', nameBn: 'স্পাইস জাফরান', c1: '#FFF7ED', c2: '#FFEDD5', pColor: '#EA580C', angle: 125, pOpacity: 0.22 },
      { name: 'Artisan Bakery Wheat', nameBn: 'বেকারি গোল্ড', c1: '#FEFCE8', c2: '#FDE68A', pColor: '#B45309', angle: 135, pOpacity: 0.18 },
      { name: 'Berry Harvest Red', nameBn: 'বেরি রেড', c1: '#FFF1F2', c2: '#FFE4E6', pColor: '#E11D48', angle: 145, pOpacity: 0.18 },
      { name: 'Dairy Pure Milk', nameBn: 'ডেইরি ফ্রেশ হোয়াইট', c1: '#FFFFFF', c2: '#EFF6FF', pColor: '#60A5FA', angle: 160, pOpacity: 0.15 },
      { name: 'Espresso Roast', nameBn: 'কফি রোস্ট ব্রাউন', c1: '#451A03', c2: '#78350F', pColor: '#FDE68A', angle: 135, pOpacity: 0.16 },
      { name: 'Chili Hot Deal', nameBn: 'চিলি হট অফার', c1: '#991B1B', c2: '#DC2626', pColor: '#FDE047', angle: 120, pOpacity: 0.18 },
      { name: 'Honeycomb Gold', nameBn: 'মধুর সোনালী', c1: '#FEF9C3', c2: '#FDE047', pColor: '#D97706', angle: 135, pOpacity: 0.18 },
      { name: 'Seafood Ice Blue', nameBn: 'আইস ফ্রেশ ব্লু', c1: '#ECFEFF', c2: '#E0F2FE', pColor: '#0284C7', angle: 145, pOpacity: 0.16 },
    ],
  },
  {
    collection: 'Beauty and Cosmetics',
    fillType: 'gradient',
    pattern: 'radial-glow',
    swatches: [
      { name: 'Rose Quartz Silk', nameBn: 'রোজ কোয়ার্টজ সিল্ক', c1: '#FFF1F2', c2: '#FCE7F3', pColor: '#F43F5E', angle: 135, pOpacity: 0.18 },
      { name: 'Champagne Satin', nameBn: 'শ্যাম্পেইন স্যাটিন', c1: '#FDF8F6', c2: '#F5E6DF', pColor: '#D97706', angle: 140, pOpacity: 0.16 },
      { name: 'Velvet Plum Glow', nameBn: 'ভেলভেট প্লাম', c1: '#4C1D95', c2: '#831843', pColor: '#F472B6', angle: 135, pOpacity: 0.25 },
      { name: 'Peach Nude Studio', nameBn: 'পিচ ন্যুড স্টুডিও', c1: '#FFF7ED', c2: '#FFEDD5', pColor: '#FB923C', angle: 145, pOpacity: 0.18 },
      { name: 'Pearl Glow Serum', nameBn: 'পার্ল সিরাম গ্লো', c1: '#FFFFFF', c2: '#FDF2F8', pColor: '#EC4899', angle: 150, pOpacity: 0.15 },
      { name: 'Coral Lipstick Pop', nameBn: 'কোরাল লিপস্টিক', c1: '#FFE4E6', c2: '#FECDD3', pColor: '#E11D48', angle: 125, pOpacity: 0.2 },
      { name: 'Lavender Spa Mist', nameBn: 'ল্যাভেন্ডার স্পা', c1: '#FAF5FF', c2: '#F3E8FF', pColor: '#A855F7', angle: 135, pOpacity: 0.18 },
      { name: 'Noir Perfume Gold', nameBn: 'পারফিউম ব্ল্যাক গোল্ড', c1: '#18181B', c2: '#3F3F46', pColor: '#FBBF24', angle: 120, pOpacity: 0.24 },
      { name: 'Aloe Hydra Mint', nameBn: 'অ্যালো হাইড্রা মিন্ট', c1: '#F0FDFA', c2: '#CCFBF1', pColor: '#14B8A6', angle: 135, pOpacity: 0.16 },
      { name: 'Berry Glaze', nameBn: 'বেরি গ্লেজ', c1: '#831843', c2: '#BE185D', pColor: '#FBCFE8', angle: 130, pOpacity: 0.22 },
    ],
  },
  {
    collection: 'Electronics',
    fillType: 'gradient',
    pattern: 'grid',
    swatches: [
      { name: 'Cyber Carbon Matrix', nameBn: 'কার্বন টেক ম্যাট্রিক্স', c1: '#09090B', c2: '#1E293B', pColor: '#38BDF8', angle: 135, pOpacity: 0.2 },
      { name: 'Silicon Titanium', nameBn: 'সিলিকন টাইটানিয়াম', c1: '#1E293B', c2: '#0F172A', pColor: '#60A5FA', angle: 125, pOpacity: 0.22 },
      { name: 'Gadget Clean Silver', nameBn: 'গ্যাজেট সিলভার', c1: '#F8FAFC', c2: '#E2E8F0', pColor: '#3B82F6', angle: 140, pOpacity: 0.15 },
      { name: 'Audio Bass Crimson', nameBn: 'অডিও ডার্ক ক্রিমসন', c1: '#18181B', c2: '#450A0A', pColor: '#EF4444', angle: 135, pOpacity: 0.22 },
      { name: 'Smart Home Cyan', nameBn: 'স্মার্ট হোম সায়ান', c1: '#083344', c2: '#0E7490', pColor: '#67E8F9', angle: 130, pOpacity: 0.2 },
      { name: 'Laptop Studio Slate', nameBn: 'ল্যাপটপ স্টুডিও', c1: '#0F172A', c2: '#334155', pColor: '#94A3B8', angle: 150, pOpacity: 0.18 },
      { name: 'Precision Indigo', nameBn: 'প্রিসিশন ইন্ডিগো', c1: '#1E1B4B', c2: '#3730A3', pColor: '#A5B4FC', angle: 135, pOpacity: 0.2 },
      { name: 'Aluminum Matte', nameBn: 'অ্যালুমিনিয়াম ম্যাট', c1: '#F1F5F9', c2: '#CBD5E1', pColor: '#475569', angle: 145, pOpacity: 0.14 },
      { name: 'Emerald Hardware', nameBn: 'হার্ডওয়্যার গ্রিন', c1: '#022C22', c2: '#0F172A', pColor: '#10B981', angle: 135, pOpacity: 0.2 },
      { name: 'Solar Tech Amber', nameBn: 'সোলার টেক অ্যাম্বার', c1: '#1C1917', c2: '#292524', pColor: '#F59E0B', angle: 125, pOpacity: 0.2 },
    ],
  },
  {
    collection: 'Medical and Healthcare',
    fillType: 'gradient',
    pattern: 'dots',
    swatches: [
      { name: 'Clinical Pure White', nameBn: 'ক্লিনিক্যাল হোয়াইট', c1: '#FFFFFF', c2: '#F0F9FF', pColor: '#0284C7', angle: 145, pOpacity: 0.12 },
      { name: 'MedEasy Pharmacy Teal', nameBn: 'ফার্মেসি টিল', c1: '#F0FDFA', c2: '#CCFBF1', pColor: '#0D9488', angle: 135, pOpacity: 0.16 },
      { name: 'Care Blue Horizon', nameBn: 'হেলথকেয়ার নীল', c1: '#EFF6FF', c2: '#DBEAFE', pColor: '#2563EB', angle: 135, pOpacity: 0.15 },
      { name: 'Wellness Mint', nameBn: 'ওয়েলনেস মিন্ট', c1: '#ECFDF5', c2: '#D1FAE5', pColor: '#10B981', angle: 140, pOpacity: 0.15 },
      { name: 'Diagnostic Sky', nameBn: 'ডায়াগনস্টিক স্কাই', c1: '#F0F9FF', c2: '#E0F2FE', pColor: '#0EA5E9', angle: 130, pOpacity: 0.16 },
      { name: 'Dental Ice Clean', nameBn: 'ডেন্টাল আইস ব্লু', c1: '#ECFEFF', c2: '#CFFAFE', pColor: '#06B6D4', angle: 150, pOpacity: 0.14 },
      { name: 'Trust Deep Medical', nameBn: 'মেডিকেল ডিপ টিল', c1: '#134E4A', c2: '#0F766E', pColor: '#5EEAD4', angle: 135, pOpacity: 0.18 },
      { name: 'Vitamins Citrus Clean', nameBn: 'ভিটামিন ফ্রেশ', c1: '#FFFBEB', c2: '#F0FDFA', pColor: '#0D9488', angle: 140, pOpacity: 0.14 },
      { name: 'Surgical Slate', nameBn: 'সার্জিক্যাল স্লেট', c1: '#F8FAFC', c2: '#E2E8F0', pColor: '#0284C7', angle: 160, pOpacity: 0.12 },
      { name: 'Cardiac Care Coral', nameBn: 'কার্ডিয়াক কেয়ার', c1: '#FFF1F2', c2: '#F8FAFC', pColor: '#E11D48', angle: 135, pOpacity: 0.14 },
    ],
  },
  {
    collection: 'Seasonal and Festival',
    fillType: 'gradient',
    pattern: 'radial-glow',
    swatches: [
      { name: 'Eid Mubarak Emerald Gold', nameBn: 'ঈদ মোবারক সবুজ ও সোনালী', c1: '#064E3B', c2: '#047857', pColor: '#FBBF24', angle: 135, pOpacity: 0.28 },
      { name: 'Pohela Boishakh Red White', nameBn: 'পহেলা বৈশাখ লাল-সাদা', c1: '#FFFFFF', c2: '#FEE2E2', pColor: '#DC2626', angle: 135, pOpacity: 0.2 },
      { name: 'Winter Frost Clearance', nameBn: 'উইন্টার ফ্রস্ট সেল', c1: '#0C4A6E', c2: '#0284C7', pColor: '#E0F2FE', angle: 140, pOpacity: 0.24 },
      { name: 'Black Friday Obsidian', nameBn: 'ব্ল্যাক ফ্রাইডে ডার্ক', c1: '#09090B', c2: '#18181B', pColor: '#EF4444', angle: 120, pOpacity: 0.26 },
      { name: '11.11 Mega Midnight', nameBn: '১১.১১ মেগা ক্যাম্পেইন', c1: '#3B0764', c2: '#7E22CE', pColor: '#FACC15', angle: 135, pOpacity: 0.24 },
      { name: 'Summer Fiesta Sun', nameBn: 'সামার ফিয়েস্তা', c1: '#FFF7ED', c2: '#FDE68A', pColor: '#EA580C', angle: 125, pOpacity: 0.2 },
      { name: 'Puja Festive Crimson', nameBn: 'উৎসবের লাল ও সোনালী', c1: '#7F1D1D', c2: '#B91C1C', pColor: '#FDE047', angle: 135, pOpacity: 0.24 },
      { name: 'Ramadan Crescent Night', nameBn: 'রমজান ক্রিসেন্ট', c1: '#0F172A', c2: '#1E1B4B', pColor: '#F59E0B', angle: 135, pOpacity: 0.26 },
      { name: 'Valentine Rose Velvet', nameBn: 'রোজ ভেলভেট', c1: '#881337', c2: '#BE123C', pColor: '#FDA4AF', angle: 135, pOpacity: 0.24 },
      { name: 'New Year Fireworks Gold', nameBn: 'নিউ ইয়ার গোল্ড', c1: '#18181B', c2: '#27272A', pColor: '#FDE047', angle: 145, pOpacity: 0.26 },
    ],
  },
  {
    collection: 'Promotional',
    fillType: 'gradient',
    pattern: 'diagonal',
    swatches: [
      { name: 'Flash Deal Crimson', nameBn: 'ফ্ল্যাশ ডিল লাল', c1: '#DC2626', c2: '#991B1B', pColor: '#FDE047', angle: 120, pOpacity: 0.14 },
      { name: 'Mega Sale Tangerine', nameBn: 'মেগা সেল কমলা', c1: '#EA580C', c2: '#C2410C', pColor: '#FFFFFF', angle: 135, pOpacity: 0.12 },
      { name: 'Super Saver Blue', nameBn: 'সুপার সেভার নীল', c1: '#1D4ED8', c2: '#1E3A8A', pColor: '#93C5FD', angle: 130, pOpacity: 0.14 },
      { name: 'Payday Gold Offer', nameBn: 'পে-ডে গোল্ড অফার', c1: '#FEF3C7', c2: '#FDE68A', pColor: '#B45309', angle: 140, pOpacity: 0.14 },
      { name: 'Combo Bundle Violet', nameBn: 'কম্বো বান্ডেল ভায়োলেট', c1: '#6D28D9', c2: '#4C1D95', pColor: '#DDD6FE', angle: 135, pOpacity: 0.14 },
      { name: 'Free Delivery Emerald', nameBn: 'ফ্রি ডেলিভারি সবুজ', c1: '#059669', c2: '#065F46', pColor: '#A7F3D0', angle: 145, pOpacity: 0.14 },
      { name: 'Clearance Yellow Pop', nameBn: 'ক্লিয়ারেন্স ইয়েলো', c1: '#FEF08A', c2: '#FACC15', pColor: '#0F172A', angle: 135, pOpacity: 0.08 },
      { name: 'VIP Member Dark', nameBn: 'ভিআইপি মেম্বার ডার্ক', c1: '#0F172A', c2: '#1E293B', pColor: '#F59E0B', angle: 125, pOpacity: 0.16 },
      { name: 'Voucher Mania Coral', nameBn: 'ভাউচার ম্যানিয়া', c1: '#E11D48', c2: '#9F1239', pColor: '#FFE4E6', angle: 135, pOpacity: 0.14 },
      { name: 'Weekend Drop Cyan', nameBn: 'উইকেন্ড ড্রপ সায়ান', c1: '#0284C7', c2: '#0369A1', pColor: '#E0F2FE', angle: 130, pOpacity: 0.14 },
    ],
  },
  {
    collection: 'Texture and Pattern',
    fillType: 'solid',
    pattern: 'dots',
    swatches: [
      { name: 'Halftone Dots White', nameBn: 'সাদা ডট টেক্সচার', c1: '#FFFFFF', c2: '#FFFFFF', pColor: '#94A3B8', pOpacity: 0.25 },
      { name: 'Architectural Blueprint Grid', nameBn: 'ব্লুপ্রিন্ট গ্রিড', c1: '#EFF6FF', c2: '#EFF6FF', pColor: '#2563EB', pOpacity: 0.16 },
      { name: 'Dark Carbon Diagonal', nameBn: 'ডার্ক ডায়াগোনাল', c1: '#0F172A', c2: '#0F172A', pColor: '#475569', pOpacity: 0.24 },
      { name: 'Warm Cream Grid', nameBn: 'ক্রিম গ্রিড প্যাটার্ন', c1: '#FAF7F2', c2: '#FAF7F2', pColor: '#D6D3D1', pOpacity: 0.35 },
      { name: 'Studio Wave Texture', nameBn: 'ওয়েভ টেক্সচার', c1: '#F8FAFC', c2: '#F8FAFC', pColor: '#CBD5E1', pOpacity: 0.32 },
      { name: 'Rose Dot Matrix', nameBn: 'রোজ ডট প্যাটার্ন', c1: '#FFF1F2', c2: '#FFF1F2', pColor: '#FB7185', pOpacity: 0.22 },
      { name: 'Mint Geometric Grid', nameBn: 'মিন্ট গ্রিড', c1: '#ECFDF5', c2: '#ECFDF5', pColor: '#34D399', pOpacity: 0.24 },
      { name: 'Spotlight Studio Slate', nameBn: 'স্পটলাইট স্লেট', c1: '#1E293B', c2: '#1E293B', pColor: '#94A3B8', pOpacity: 0.26 },
      { name: 'Golden Arch Texture', nameBn: 'সোনালী আর্চ প্যাটার্ন', c1: '#FEFCE8', c2: '#FEFCE8', pColor: '#F59E0B', pOpacity: 0.2 },
      { name: 'Violet Mesh Glow', nameBn: 'ভায়োলেট মেশ গ্লো', c1: '#F5F3FF', c2: '#F5F3FF', pColor: '#8B5CF6', pOpacity: 0.22 },
    ],
  },
];

// Export 140+ built-in backgrounds across 14 collections + custom uploaded backgrounds slot = 15 collections total
export const BUILTIN_BACKGROUNDS: BackgroundPreset[] = SEEDS.flatMap((seed, sIdx) =>
  seed.swatches.map((sw, idx) => ({
    id: `bg-${sIdx + 1}-${idx + 1}`,
    name: sw.name,
    nameBn: sw.nameBn,
    collection: seed.collection,
    fillType: seed.fillType,
    fillColor: sw.c1,
    gradientStart: sw.c1,
    gradientEnd: sw.c2,
    gradientAngle: sw.angle ?? 135,
    patternKind:
      seed.collection === 'Texture and Pattern'
        ? (['dots', 'grid', 'diagonal', 'grid', 'waves', 'dots', 'grid', 'spotlight', 'arch', 'radial-glow'][
            idx
          ] as PatternKind)
        : seed.pattern,
    patternColor: sw.pColor,
    patternOpacity: sw.pOpacity ?? 0.16,
    isCustom: false,
  }))
);
