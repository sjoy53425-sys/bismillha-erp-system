import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import {
  TrendingUp,
  Package,
  AlertTriangle,
  Clock,
  DollarSign,
  Layers,
  Send,
  CheckCircle2,
  BellRing,
  RefreshCw,
  Mail,
  ShieldCheck
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { useLanguage } from '../../context/LanguageContext';

interface InventoryTurnoverPanelProps {
  onNavigate: (route: string) => void;
}

export const InventoryTurnoverPanel: React.FC<InventoryTurnoverPanelProps> = ({ onNavigate }) => {
  const { language, t } = useLanguage();
  const isBN = language === 'BN';

  const [analytics, setAnalytics] = useState(() => ERPStore.getInventoryAnalytics());
  const [activeTab, setActiveTab] = useState<'trends' | 'categories' | 'alerts'>('trends');
  const [alertSuccessMessage, setAlertSuccessMessage] = useState<string | null>(null);
  const [isTriggering, setIsTriggering] = useState(false);

  const settings = ERPStore.getSettings();
  const symbol = settings.currencySymbol || '৳';

  useEffect(() => {
    const refreshData = () => {
      setAnalytics(ERPStore.getInventoryAnalytics());
    };
    window.addEventListener('erp_database_updated', refreshData);
    return () => window.removeEventListener('erp_database_updated', refreshData);
  }, []);

  const formatCurrency = (val: number) => {
    return `${symbol} ${val.toLocaleString('en-US')}`;
  };

  const handleTriggerScheduledAlerts = () => {
    setIsTriggering(true);
    setTimeout(() => {
      const triggeredCount = ERPStore.checkAndTriggerAllLowStockAlerts();
      setAnalytics(ERPStore.getInventoryAnalytics());
      setIsTriggering(false);
      setAlertSuccessMessage(
        isBN
          ? `${triggeredCount} টি কম স্টক পণ্যের জন্য ম্যানেজমেন্টকে অটোমেটেড নোটিফিকেশন পাঠানো হয়েছে।`
          : `Automated reorder notification sent to management for ${triggeredCount} low-stock item(s).`
      );
      setTimeout(() => setAlertSuccessMessage(null), 5000);
    }, 600);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-blue-100 text-blue-700 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                {isBN ? 'ইনভেন্টরি টার্নওভার ও স্টক ভ্যালু অ্যানালিটিক্স' : 'Inventory Turnover & Stock Valuation'}
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                {isBN
                  ? 'স্টক রোটেশন রেট, ইনভেন্টরি ভ্যালুয়েশন ট্রেন্ডস এবং অটোমেটেড রিরিডার অ্যালার্ট'
                  : 'Velocity ratios, historical valuation curves, category distribution & automated alerts'}
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls & Tab Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 text-xs font-semibold text-slate-600">
            <button
              onClick={() => setActiveTab('trends')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'trends'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              {isBN ? 'ভ্যালু ট্রেন্ডস' : 'Valuation Trends'}
            </button>
            <button
              onClick={() => setActiveTab('categories')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'categories'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              {isBN ? 'ক্যাটাগরি শেয়ার' : 'Category Share'}
            </button>
            <button
              onClick={() => setActiveTab('alerts')}
              className={`px-3 py-1.5 rounded-lg transition-all relative ${
                activeTab === 'alerts'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              {isBN ? 'অটো অ্যালার্ট সিস্টেম' : 'Auto Alert System'}
              {analytics.lowStockCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 text-[10px] bg-rose-600 text-white rounded-full font-bold">
                  {analytics.lowStockCount}
                </span>
              )}
            </button>
          </div>

          <button
            onClick={handleTriggerScheduledAlerts}
            disabled={isTriggering}
            className="px-3 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
            title="Scan stock levels and dispatch automated alert notifications to management"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isTriggering ? 'animate-spin' : ''}`} />
            <span>{isBN ? 'অ্যালার্ট চেক' : 'Run Alert Check'}</span>
          </button>
        </div>
      </div>

      {/* Alert Success Banner */}
      {alertSuccessMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{alertSuccessMessage}</span>
        </div>
      )}

      {/* Top 4 KPI Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Stock Cost Value */}
        <motion.div
          whileHover={{ y: -2 }}
          className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-1 shadow-2xs hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-bold uppercase tracking-wider">
            <span>{isBN ? 'স্টক ক্রয় মূল্য' : 'Stock Cost Value'}</span>
            <DollarSign className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
            {formatCurrency(analytics.totalStockCost)}
          </p>
          <div className="text-[11px] text-slate-500 font-medium">
            {isBN ? 'খুচরা মূল্য:' : 'Retail Value:'} <span className="font-semibold text-slate-700">{formatCurrency(analytics.totalStockRetail)}</span>
          </div>
        </motion.div>

        {/* Turnover Rate */}
        <motion.div
          whileHover={{ y: -2 }}
          className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1 shadow-2xs hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between text-blue-800 text-[11px] font-bold uppercase tracking-wider">
            <span>{isBN ? 'টার্নওভার রেট (ITR)' : 'Inventory Turnover'}</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-lg sm:text-xl font-extrabold text-blue-950 tracking-tight">
              {analytics.turnoverRate}x
            </p>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold">
              {analytics.turnoverRate >= 3 ? 'Healthy' : 'Moderate'}
            </span>
          </div>
          <p className="text-[11px] text-blue-700/80 font-medium">
            {isBN ? 'বার্ষিক চক্র হার' : 'Annual inventory cycles'}
          </p>
        </motion.div>

        {/* Days Sales of Inventory (DSI) */}
        <motion.div
          whileHover={{ y: -2 }}
          className="p-4 rounded-xl bg-amber-50/50 border border-amber-100 space-y-1 shadow-2xs hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between text-amber-800 text-[11px] font-bold uppercase tracking-wider">
            <span>{isBN ? 'বিক্রয় চক্র (DSI)' : 'Days to Sell (DSI)'}</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-amber-950 tracking-tight">
            {analytics.dsi} {isBN ? 'দিন' : 'Days'}
          </p>
          <p className="text-[11px] text-amber-700/80 font-medium">
            {isBN ? 'গড় পণ্য বিক্রয় সময়' : 'Avg duration to turn stock'}
          </p>
        </motion.div>

        {/* Low Stock Attention Count */}
        <motion.div
          whileHover={{ y: -2 }}
          onClick={() => onNavigate('inv-low-stock')}
          className="p-4 rounded-xl bg-rose-50/50 border border-rose-100 space-y-1 cursor-pointer hover:bg-rose-50 transition-all shadow-2xs hover:shadow-md"
        >
          <div className="flex items-center justify-between text-rose-800 text-[11px] font-bold uppercase tracking-wider">
            <span>{isBN ? 'কম স্টক অ্যালার্ট' : 'Low Stock Items'}</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-lg sm:text-xl font-extrabold text-rose-950 tracking-tight">
              {analytics.lowStockCount} {isBN ? 'টি পণ্য' : 'Items'}
            </p>
            {analytics.lowStockCount > 0 && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-rose-200 text-rose-900 font-bold animate-pulse">
                Needs Reorder
              </span>
            )}
          </div>
          <p className="text-[11px] text-rose-700/80 font-medium flex items-center gap-1">
            <span>{isBN ? 'তালিকায় যেতে ক্লিক করুন →' : 'Click to view alert center →'}</span>
          </p>
        </motion.div>
      </div>

      {/* Main Tab Content */}
      {activeTab === 'trends' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue-600" />
              {isBN ? '৬ মাসের স্টক ভ্যালু ও রিটেইল মূল্য গতিধারা' : '6-Month Stock Valuation vs Retail Value Trends'}
            </h3>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-blue-700">
                <span className="w-3 h-3 rounded-full bg-blue-600" /> {isBN ? 'ক্রয় ভ্যালু' : 'Cost Valuation'}
              </span>
              <span className="flex items-center gap-1.5 text-indigo-700">
                <span className="w-3 h-3 rounded-full bg-indigo-500" /> {isBN ? 'রিটেইল ভ্যালু' : 'Retail Valuation'}
              </span>
            </div>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.stockTrends} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="costGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="retailGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={val => `${symbol}${(val / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(value: any) => [`${symbol} ${Number(value).toLocaleString()}`, '']}
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '0.75rem', border: '1px solid #e2e8f0', fontSize: '12px', fontWeight: 600 }}
                />
                <Area
                  type="monotone"
                  dataKey="stockRetail"
                  name={isBN ? 'খুচরা সম্ভাব্য মূল্য' : 'Retail Value'}
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#retailGradient)"
                />
                <Area
                  type="monotone"
                  dataKey="stockCost"
                  name={isBN ? 'মোট ক্রয় মূল্য' : 'Cost Value'}
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#costGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <Package className="w-4 h-4 text-blue-600" />
            {isBN ? 'ক্যাটাগরি অনুযায়ী স্টক বিনিয়োগ ও পরিমাপ' : 'Stock Capital Distribution by Category'}
          </h3>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.categoryBreakdown} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={val => `${symbol}${(val / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(value: any) => [`${symbol} ${Number(value).toLocaleString()}`, 'Cost Value']}
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '0.75rem', border: '1px solid #e2e8f0', fontSize: '12px', fontWeight: 600 }}
                />
                <Bar dataKey="cost" name="Stock Cost" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="value" name="Retail Value" fill="#818cf8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-blue-50/60 border border-blue-200/80 rounded-xl">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
              <div>
                <h4 className="text-xs font-bold text-blue-900">
                  {isBN ? 'স্বয়ংক্রিয় রিঅর্ডার অ্যালার্ট ও নোটিফিকেশন ম্যানেজার' : 'Automated Management Reorder Dispatcher'}
                </h4>
                <p className="text-[11px] text-blue-700/80">
                  {isBN
                    ? `সক্রিয় নোটিফিকেশন ইমেইল: ${settings.email || 'management@bismillah.bd'}`
                    : `Active dispatch recipient: ${settings.email || 'management@bismillah.bd'}`}
                </p>
              </div>
            </div>

            <button
              onClick={handleTriggerScheduledAlerts}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isBN ? 'ম্যানুয়ালি অ্যালার্ট পাঠান' : 'Dispatch Alerts Now'}</span>
            </button>
          </div>

          {/* Low stock items table / alert logs */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3">{isBN ? 'পণ্যের নাম' : 'Product Name'}</th>
                  <th className="py-2.5 px-3">{isBN ? 'ক্যাটাগরি' : 'Category'}</th>
                  <th className="py-2.5 px-3 text-center">{isBN ? 'বর্তমান স্টক' : 'Current Stock'}</th>
                  <th className="py-2.5 px-3 text-center">{isBN ? 'অ্যালার্ট লেভেল' : 'Reorder Level'}</th>
                  <th className="py-2.5 px-3 text-center">{isBN ? 'স্ট্যাটাস' : 'Status'}</th>
                  <th className="py-2.5 px-3 text-right">{isBN ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {analytics.lowStockItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-400 text-xs">
                      {isBN ? 'সব পণ্যের স্টক পর্যাপ্ত রয়েছে।' : 'All inventory products are above minimum threshold.'}
                    </td>
                  </tr>
                ) : (
                  analytics.lowStockItems.map(prod => (
                    <tr key={prod.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-bold text-blue-700">{prod.sku}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{prod.name}</td>
                      <td className="py-2.5 px-3 text-slate-600">{prod.categoryName}</td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-md font-bold text-xs bg-rose-100 text-rose-800">
                          {prod.stockQuantity} {prod.unit || 'units'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-600 font-semibold">
                        {prod.minStockAlert} {prod.unit || 'units'}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                          <BellRing className="w-3 h-3" /> Reorder Triggered
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => onNavigate('purchase-items')}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-900 text-white rounded-md text-[11px] font-bold cursor-pointer"
                        >
                          {isBN ? 'ক্রয় বিল তৈরি' : 'Create PO'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
