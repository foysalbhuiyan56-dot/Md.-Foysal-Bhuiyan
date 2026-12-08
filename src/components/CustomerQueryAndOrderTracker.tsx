import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, Truck, DollarSign, Send, CheckCircle2, 
  Clock, Package, AlertCircle, RefreshCw, ShoppingCart, Filter
} from 'lucide-react';
import { MASTER_WING_NAMES, MasterWingName } from '../data/brands';
import { superAdminWhitelist } from '../utils/superAdminWhitelist';
import { studioHooksEngine } from '../utils/studioHooksEngine';
import { sendClickAuditEvent } from '../utils/adminAuthClient';

interface CustomerQueryAndOrderTrackerProps {
  language?: 'en' | 'bn';
  currentMemberEmail?: string;
}

export type OrderStage = 'Pending' | 'Confirmed' | 'Packaging' | 'Shipped' | 'Delivered' | 'Paid';

export interface CommerceOrder {
  id: string;
  orderNumber: string;
  wing: MasterWingName;
  customerName: string;
  customerPhone: string;
  customerCity: string;
  productName: string;
  amountBDT: number;
  courier: 'Pathao Courier' | 'Steadfast' | 'RedX' | 'Self Pickup';
  trackingCode: string;
  paymentMethod: 'Cash on Delivery (COD)' | 'bKash' | 'Nagad';
  stage: OrderStage;
  timestamp: number;
}

const DEFAULT_ORDERS: CommerceOrder[] = [
  {
    id: 'ord-101',
    orderNumber: 'ALR-2026-101',
    wing: 'AlluraCart',
    customerName: 'Tanvir Hossain',
    customerPhone: '01711-223344',
    customerCity: 'Dhaka (Dhanmondi)',
    productName: 'Allura Winter Lifestyle Combo Pack',
    amountBDT: 2450,
    courier: 'Pathao Courier',
    trackingCode: 'PTH-88902',
    paymentMethod: 'Cash on Delivery (COD)',
    stage: 'Shipped',
    timestamp: Date.now() - 1000 * 60 * 60 * 3,
  },
  {
    id: 'ord-102',
    orderNumber: 'ALR-2026-102',
    wing: 'Pure Harvest BD',
    customerName: 'Nasrin Akter',
    customerPhone: '01822-334455',
    customerCity: 'Chattogram (GEC)',
    productName: 'Organic Mustard Oil & Sundarban Honey 1kg',
    amountBDT: 1850,
    courier: 'Steadfast',
    trackingCode: 'STF-54210',
    paymentMethod: 'bKash',
    stage: 'Packaging',
    timestamp: Date.now() - 1000 * 60 * 60 * 6,
  },
  {
    id: 'ord-103',
    orderNumber: 'ALR-2026-103',
    wing: 'AlluraBeautyCare',
    customerName: 'Sabrina Rahman',
    customerPhone: '01933-445566',
    customerCity: 'Sylhet (Zindabazar)',
    productName: 'Royal Luxury Golden Glow Serum',
    amountBDT: 3200,
    courier: 'RedX',
    trackingCode: 'RDX-99014',
    paymentMethod: 'Nagad',
    stage: 'Delivered',
    timestamp: Date.now() - 1000 * 60 * 60 * 24,
  },
];

const STORAGE_KEY_ORDERS = 'allura_commerce_orders_v2';

export const CustomerQueryAndOrderTracker: React.FC<CustomerQueryAndOrderTrackerProps> = ({
  language = 'en',
  currentMemberEmail = 'foysalbhuiyan56@gmail.com',
}) => {
  const [activeTab, setActiveTab] = useState<'autoreply' | 'orders'>('autoreply');
  const [selectedWing, setSelectedWing] = useState<MasterWingName>('AlluraCart');
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(true);

  // Chat Simulator State
  const [testInput, setTestInput] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ sender: 'user' | 'bot'; text: string; time: string }>>([
    {
      sender: 'bot',
      text: 'আসসালামু আলাইকুম! Allura Commerce Hub-এ আপনাকে স্বাগতম। আপনি পণ্য, মূল্য বা ডেলিভারি সম্পর্কে যেকোনো প্রশ্ন করতে পারেন।',
      time: 'Just now',
    },
  ]);

  // Orders State
  const [orders, setOrders] = useState<CommerceOrder[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_ORDERS);
      return stored ? JSON.parse(stored) : DEFAULT_ORDERS;
    } catch {
      return DEFAULT_ORDERS;
    }
  });

  const [filterWing, setFilterWing] = useState<'ALL' | MasterWingName>('ALL');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  // Rule-based Keyword matching (100% Zero-Cost client-side)
  const generateRuleBasedReply = (query: string, wing: MasterWingName): string => {
    const q = query.toLowerCase();

    // 1. Price / দাম
    if (q.includes('দাম') || q.includes('price') || q.includes('কত') || q.includes('cost') || q.includes('অফার') || q.includes('discount')) {
      return language === 'bn'
        ? `ধন্যবাদ! ${wing}-এর বর্তমান অফার মূল্য আমাদের সিস্টেমে আপডেট করা আছে। আজই অর্ডারে পাচ্ছেন বিশেষ ডিসকাউন্ট এবং ফ্রি উপহার! বিস্তারিত জানতে বা সরাসরি কনফার্ম করতে আপনার পছন্দের পণ্যের কোডটি মেসেজ করুন।`
        : `Thank you! Products from ${wing} are currently on special promotional discount with verified genuine warranty. Please share your required SKU to proceed.`;
    }

    // 2. Order / কিনতে চাই
    if (q.includes('অর্ডার') || q.includes('order') || q.includes('কিনতে চাই') || q.includes('buy') || q.includes('cash on delivery') || q.includes('cod')) {
      return language === 'bn'
        ? `অর্ডার কনফার্ম করতে অনুগ্রহ করে আপনার: ১. নাম, ২. সম্পূর্ণ ঠিকানা, এবং ৩. মোবাইল নম্বর দিন। আমরা ক্যাশ অন ডেলিভারিতে সারাদেশে পণ্য পৌঁছে দেব!`
        : `To confirm your order with ${wing}, please provide your: 1. Full Name, 2. Delivery Address, and 3. Contact Mobile. Cash on delivery nationwide is supported!`;
    }

    // 3. Delivery / ডেলিভারি
    if (q.includes('ডেলিভারি') || q.includes('delivery') || q.includes('কবে পাবো') || q.includes('shipping') || q.includes('চার্জ') || q.includes('কুরিয়ার')) {
      return language === 'bn'
        ? `ঢাকার ভেতরে ২৪ থেকে ৪৮ ঘণ্টার মধ্যে এবং ঢাকার বাইরে ৪৮ থেকে ৭২ ঘণ্টার মধ্যে পাঠাও/স্টেডফাস্ট কুরিয়ারের মাধ্যমে ডেলিভারি করা হয়। ডেলিভারি চার্জ: ঢাকা ৬০৳, সারাদেশে ১২০৳।`
        : `Delivery is completed within 24-48 hours inside Dhaka and 48-72 hours nationwide via Pathao & Steadfast courier. Delivery fee: 60 BDT (Dhaka) / 120 BDT (Nationwide).`;
    }

    // Default Fallback
    return language === 'bn'
      ? `আপনার বার্তার জন্য ধন্যবাদ! ${wing} এর কাস্টমার প্রতিনিধি শীঘ্রই আপনার সাথে সরাসরি যোগাযোগ করবেন। জরুরি প্রয়োজনে আমাদের হটলাইনে মেসেজ দিন।`
      : `Thank you for reaching out to ${wing}! Our representative has logged your query and will assist you immediately.`;
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testInput.trim()) return;

    const userText = testInput.trim();
    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newHistory = [...chatHistory, { sender: 'user' as const, text: userText, time: timeNow }];

    if (autoReplyEnabled) {
      const replyText = generateRuleBasedReply(userText, selectedWing);
      setTimeout(() => {
        setChatHistory((prev) => [
          ...prev,
          { sender: 'bot', text: replyText, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
        ]);
        studioHooksEngine.playChime(587.33, 880.0);
      }, 400);
    }

    setChatHistory(newHistory);
    setTestInput('');

    superAdminWhitelist.logAction(
      currentMemberEmail,
      selectedWing,
      'Customer Auto-Reply Query',
      userText.slice(0, 30),
      'Simulated query evaluated via zero-cost rule engine'
    );
    void sendClickAuditEvent({
      pageTab: 'order-tracker',
      actionType: 'Customer Auto-Reply Query',
      targetLabel: selectedWing,
      details: `Evaluated query "${userText.slice(0, 60)}" for ${selectedWing}`,
    });
  };

  const handleAdvanceStage = (orderId: string) => {
    const stageFlow: OrderStage[] = ['Pending', 'Confirmed', 'Packaging', 'Shipped', 'Delivered', 'Paid'];
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id === orderId) {
          const currentIdx = stageFlow.indexOf(ord.stage);
          const nextStage = stageFlow[(currentIdx + 1) % stageFlow.length];
          superAdminWhitelist.logAction(
            currentMemberEmail,
            ord.wing,
            'Order Stage Updated',
            ord.orderNumber,
            `Advanced stage to ${nextStage}`
          );
          void sendClickAuditEvent({
            pageTab: 'order-tracker',
            actionType: 'Order Stage Updated',
            targetLabel: `${ord.orderNumber} (${ord.wing})`,
            details: `Order advanced to stage: ${nextStage}`,
          });
          return { ...ord, stage: nextStage };
        }
        return ord;
      })
    );
  };

  const filteredOrders = orders.filter((o) => {
    if (filterWing === 'ALL') return true;
    return o.wing === filterWing;
  });

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            {language === 'bn' ? 'কাস্টমার অটো-রিপ্লাই ও ডেলিভারি ট্র্যাকার ($0)' : 'Customer Auto-Reply & Delivery Tracker ($0)'}
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">
            {language === 'bn' ? 'রুল-বেসড মেসেজ অটোমেশন ও অর্ডার টু পেমেন্ট পাইপলাইন' : 'Rule-Based Message Automation & Order-to-Payment Pipeline'}
          </h2>
          <p className="text-xs text-slate-500">
            {language === 'bn'
              ? 'কোনো পেইড API ছাড়াই দাম, ডেলিভারি ও অর্ডার কীওয়ার্ডের জন্য ইনস্ট্যান্ট স্মার্ট উত্তর ও কুরিয়ার ট্র্যাকিং।'
              : 'Zero-cost instant responses for price, order, delivery queries and 6-stage parcel tracking.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('autoreply')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'autoreply' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {language === 'bn' ? 'কীওয়ার্ড অটো-রিপ্লাই' : 'Keyword Auto-Reply'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'orders' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {language === 'bn' ? `অর্ডার ট্র্যাকার (${orders.length})` : `Order Tracker (${orders.length})`}
            </button>
          </div>
        </div>
      </div>

      {/* Tab 1: Keyword Auto-Reply Simulator */}
      {activeTab === 'autoreply' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Wing & Rules Panel */}
          <div className="lg:col-span-5 space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                {language === 'bn' ? 'সক্রিয় উইং নির্বাচন' : 'Active Wing Selection'}
              </label>
              <button
                type="button"
                onClick={() => setAutoReplyEnabled((s) => !s)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors ${
                  autoReplyEnabled
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : 'bg-slate-200 text-slate-600 border-slate-300'
                }`}
              >
                {autoReplyEnabled ? 'Auto-Reply: ON' : 'Auto-Reply: OFF'}
              </button>
            </div>

            <select
              value={selectedWing}
              onChange={(e) => setSelectedWing(e.target.value as MasterWingName)}
              className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
            >
              {MASTER_WING_NAMES.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <span className="text-[11px] font-bold text-slate-700 uppercase">
                {language === 'bn' ? 'স্বয়ংক্রিয় রুল ট্রিগার ($0)' : 'Active Rule Triggers ($0)'}
              </span>

              <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs space-y-1">
                <div className="font-bold text-amber-800 flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5" />
                  Price & Discount Trigger
                </div>
                <p className="text-[11px] text-slate-500">
                  Detects: "দাম", "price", "কত", "cost", "অফার", "discount"
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs space-y-1">
                <div className="font-bold text-blue-800 flex items-center gap-1.5">
                  <ShoppingCart className="w-3.5 h-3.5" />
                  Order & Checkout Trigger
                </div>
                <p className="text-[11px] text-slate-500">
                  Detects: "অর্ডার", "order", "কিনতে চাই", "buy", "cod"
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs space-y-1">
                <div className="font-bold text-emerald-800 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5" />
                  Delivery & Shipping Trigger
                </div>
                <p className="text-[11px] text-slate-500">
                  Detects: "ডেলিভারি", "delivery", "কবে পাবো", "courier"
                </p>
              </div>
            </div>
          </div>

          {/* Right Live Chat Simulator */}
          <div className="lg:col-span-7 bg-slate-900 rounded-2xl p-4 text-white flex flex-col justify-between border border-slate-800 min-h-[360px]">
            <div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3 text-xs">
                <span className="font-bold text-[#D4AF37] flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  {selectedWing} Live Inbox Simulator
                </span>
                <span className="text-[10px] text-emerald-400 font-mono">
                  Zero-Latency • 100% Offline
                </span>
              </div>

              {/* Chat bubble feed */}
              <div className="space-y-3 max-h-[240px] overflow-y-auto pr-1 text-xs">
                {chatHistory.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`p-3 rounded-2xl max-w-[85%] text-xs leading-relaxed ${
                        msg.sender === 'user'
                          ? 'bg-amber-600 text-white rounded-tr-none'
                          : 'bg-slate-800 text-slate-200 border border-slate-700 rounded-tl-none'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[9px] text-slate-500 mt-0.5 px-1 font-mono">
                      {msg.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Input Bar */}
            <form onSubmit={handleSendChat} className="pt-3 border-t border-slate-800 flex gap-2 mt-3">
              <input
                type="text"
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder={language === 'bn' ? 'টেস্ট প্রশ্ন লিখুন (যেমন: দাম কত? বা ডেলিভারি কবে?)...' : 'Type customer test query (e.g. price? or delivery?)...'}
                className="flex-1 px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-gradient-to-r from-[#D4AF37] to-amber-300 text-[#0B132B] font-bold text-xs rounded-xl shadow-md hover:brightness-105"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Tab 2: Order-to-Delivery Status Tracker */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 uppercase">
                {language === 'bn' ? 'উইং ফিল্টার:' : 'Filter Wing:'}
              </span>
              <select
                value={filterWing}
                onChange={(e) => setFilterWing(e.target.value as any)}
                className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All {MASTER_WING_NAMES.length} Wings</option>
                {MASTER_WING_NAMES.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>

            <div className="text-xs font-mono text-slate-500">
              Showing {filteredOrders.length} orders • Click stage badge to advance
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Order Details</th>
                  <th className="px-4 py-3">Wing</th>
                  <th className="px-4 py-3">Customer & City</th>
                  <th className="px-4 py-3">Courier & Tracking</th>
                  <th className="px-4 py-3">Amount (BDT)</th>
                  <th className="px-4 py-3">Lifecycle Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono">
                      <div className="font-bold text-slate-900">{ord.orderNumber}</div>
                      <div className="text-[11px] text-slate-500 font-sans">{ord.productName}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {ord.wing}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{ord.customerName}</div>
                      <div className="text-[11px] text-slate-500">{ord.customerCity}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{ord.courier}</div>
                      <div className="text-[10px] font-mono text-blue-600">{ord.trackingCode}</div>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-emerald-700 tabular-nums">
                      ৳{ord.amountBDT.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleAdvanceStage(ord.id)}
                        className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-2xs transition-all hover:scale-105 ${
                          ord.stage === 'Paid'
                            ? 'bg-emerald-600 text-white'
                            : ord.stage === 'Delivered'
                            ? 'bg-teal-600 text-white'
                            : ord.stage === 'Shipped'
                            ? 'bg-blue-600 text-white'
                            : ord.stage === 'Packaging'
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-800 text-white'
                        }`}
                        title="Click to advance to next stage"
                      >
                        {ord.stage} ➔
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
