import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  PackageX,
  PlusCircle,
  ShoppingCart,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Printer,
  Download,
  Bell,
  CheckCircle2,
  Edit3,
  Box,
  Layers,
  ArrowUpDown,
  Smartphone,
  TrendingDown,
  Info,
  X,
  Check
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { Product } from '../../types';
import { printTableReport } from '../../utils/printUtility';
import { useLanguage } from '../../context/LanguageContext';

interface LowStockAlertCenterProps {
  onOpenCreateProduct: () => void;
  onOpenCreatePurchase?: () => void;
}

export const LowStockAlertCenter: React.FC<LowStockAlertCenterProps> = ({
  onOpenCreateProduct,
  onOpenCreatePurchase
}) => {
  const { language } = useLanguage();
  const isBN = language === 'BN';

  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    const handleUpdate = () => setDataVersion(v => v + 1);
    window.addEventListener('erp_database_updated', handleUpdate);
    return () => window.removeEventListener('erp_database_updated', handleUpdate);
  }, []);

  const products = useMemo(() => ERPStore.getProducts(), [dataVersion]);
  const categories = useMemo(() => ERPStore.getCategories(), [dataVersion]);
  const suppliers = useMemo(() => ERPStore.getSuppliers(), [dataVersion]);
  const settings = useMemo(() => ERPStore.getSettings(), [dataVersion]);

  // Filters & State
  const [activeTab, setActiveTab] = useState<'ALL_ALERTS' | 'OUT_OF_STOCK' | 'LOW_STOCK' | 'ALL_PRODUCTS'>('ALL_ALERTS');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'CRITICAL_FIRST' | 'NAME' | 'STOCK_LOW_TO_HIGH' | 'DEFICIT_COST'>('CRITICAL_FIRST');

  // Quick Restock Modal State
  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState<number>(5);
  const [restockReason, setRestockReason] = useState('Physical Stock Audit / Direct Inflow');
  const [isRestockModalOpen, setIsRestockModalOpen] = useState(false);

  // Edit Threshold Modal State
  const [thresholdProduct, setThresholdProduct] = useState<Product | null>(null);
  const [newThreshold, setNewThreshold] = useState<number>(5);
  const [isThresholdModalOpen, setIsThresholdModalOpen] = useState(false);

  // Alert Sent Banner
  const [alertSuccessMsg, setAlertSuccessMsg] = useState<string | null>(null);

  // Calculations
  const outOfStockItems = useMemo(() => products.filter(p => p.stockQuantity <= 0), [products]);
  const lowStockItems = useMemo(
    () => products.filter(p => p.stockQuantity > 0 && p.stockQuantity <= (p.minStockAlert ?? 5)),
    [products]
  );
  const allAlertItems = useMemo(
    () => products.filter(p => p.stockQuantity <= (p.minStockAlert ?? 5)),
    [products]
  );

  // Financial Estimates for Replenishment
  const { totalShortageUnits, totalEstimatedCost } = useMemo(() => {
    let units = 0;
    let cost = 0;
    allAlertItems.forEach(p => {
      const targetThreshold = (p.minStockAlert ?? 5) * 2; // Target 2x minimum buffer
      const deficit = Math.max(0, targetThreshold - p.stockQuantity);
      units += deficit;
      cost += deficit * (p.purchasePrice || 0);
    });
    return { totalShortageUnits: units, totalEstimatedCost: cost };
  }, [allAlertItems]);

  // Filtered List
  const filteredProducts = useMemo(() => {
    return products
      .filter(p => {
        // Tab filtering
        if (activeTab === 'ALL_ALERTS') {
          if (p.stockQuantity > (p.minStockAlert ?? 5)) return false;
        } else if (activeTab === 'OUT_OF_STOCK') {
          if (p.stockQuantity > 0) return false;
        } else if (activeTab === 'LOW_STOCK') {
          if (p.stockQuantity <= 0 || p.stockQuantity > (p.minStockAlert ?? 5)) return false;
        }

        // Category filter
        if (categoryFilter !== 'ALL' && p.categoryName !== categoryFilter) return false;

        // Search query
        if (search.trim()) {
          const q = search.toLowerCase();
          const matchName = p.name?.toLowerCase().includes(q);
          const matchSku = p.sku?.toLowerCase().includes(q);
          const matchBrand = p.brandName?.toLowerCase().includes(q);
          const matchCat = p.categoryName?.toLowerCase().includes(q);
          if (!matchName && !matchSku && !matchBrand && !matchCat) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const thresholdA = a.minStockAlert ?? 5;
        const thresholdB = b.minStockAlert ?? 5;

        if (sortBy === 'CRITICAL_FIRST') {
          // Out of stock first, then lowest percentage of threshold
          const ratioA = a.stockQuantity <= 0 ? -1 : a.stockQuantity / thresholdA;
          const ratioB = b.stockQuantity <= 0 ? -1 : b.stockQuantity / thresholdB;
          return ratioA - ratioB;
        }
        if (sortBy === 'STOCK_LOW_TO_HIGH') {
          return a.stockQuantity - b.stockQuantity;
        }
        if (sortBy === 'DEFICIT_COST') {
          const defA = Math.max(0, thresholdA * 2 - a.stockQuantity) * (a.purchasePrice || 0);
          const defB = Math.max(0, thresholdB * 2 - b.stockQuantity) * (b.purchasePrice || 0);
          return defB - defA;
        }
        return a.name.localeCompare(b.name);
      });
  }, [products, activeTab, categoryFilter, search, sortBy]);

  // Handler: Scan & Trigger All Alerts
  const handleTriggerAlerts = async () => {
    const count = ERPStore.checkAndTriggerAllLowStockAlerts();
    setAlertSuccessMsg(
      isBN
        ? `${count} টি কম স্টক পণ্যের সতর্কতা সফলভাবে জেনারেট এবং নোটিফিকেশন সেন্টারে পাঠানো হয়েছে!`
        : `Successfully generated alerts for ${count} low stock items and dispatched to notification center!`
    );
    setTimeout(() => setAlertSuccessMsg(null), 5000);
  };

  // Handler: Quick Restock
  const handleSaveRestock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockProduct || restockQty <= 0) return;

    ERPStore.adjustProductStock(restockProduct.id, restockQty, restockReason);
    setIsRestockModalOpen(false);
    setRestockProduct(null);
    setAlertSuccessMsg(
      isBN
        ? `${restockProduct.name} - এ +${restockQty} ইউনিট স্টক সফলভাবে যোগ করা হয়েছে!`
        : `Successfully restocked +${restockQty} units to ${restockProduct.name}!`
    );
    setTimeout(() => setAlertSuccessMsg(null), 4000);
  };

  // Handler: Edit Threshold
  const handleSaveThreshold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!thresholdProduct || newThreshold < 0) return;

    ERPStore.updateProduct(thresholdProduct.id, { minStockAlert: newThreshold });
    setIsThresholdModalOpen(false);
    setThresholdProduct(null);
    setAlertSuccessMsg(
      isBN
        ? `${thresholdProduct.name} - এর সতর্কবার্তা সীমা ${newThreshold} এ আপডেট করা হয়েছে!`
        : `Minimum stock alert threshold updated to ${newThreshold} for ${thresholdProduct.name}!`
    );
    setTimeout(() => setAlertSuccessMsg(null), 4000);
  };

  // Handler: Print Replenishment Sheet
  const handlePrintReorderSheet = async () => {
    const listToPrint = filteredProducts.length > 0 ? filteredProducts : allAlertItems;
    if (listToPrint.length === 0) return;

    printTableReport({
      title: isBN ? 'জরুরি স্টক রি-অর্ডার ও ক্রয় চাহিদা রিপোর্ট' : 'Urgent Low Stock Replenishment & Reorder Worksheet',
      subtitle: `${isBN ? 'মোট ঘাটতি আইটেম' : 'Total Shortage SKUs'}: ${listToPrint.length} | ${isBN ? 'তারিখ' : 'Generated'}: ${new Date().toLocaleDateString()}`,
      companySettings: settings,
      metaInfo: [
        { label: isBN ? 'ফিল্টার' : 'Filter', value: activeTab },
        { label: isBN ? 'ক্যাটাগরি' : 'Category', value: categoryFilter },
        { label: isBN ? 'প্রস্তুতকারী' : 'Generated By', value: 'Bismillah ERP Inventory System' }
      ],
      summaryCards: [
        { label: isBN ? 'কম/শূন্য স্টক আইটেম' : 'Critical Shortage SKUs', value: `${listToPrint.length}` },
        { label: isBN ? 'প্রস্তাবিত রি-অর্ডার ইউনিট' : 'Recommended Reorder Units', value: `${totalShortageUnits} Units` },
        { label: isBN ? 'আনুমানিক ক্রয়ের বাজেট' : 'Estimated Reorder Budget', value: `${settings.currencySymbol} ${totalEstimatedCost.toLocaleString()}` }
      ],
      headers: [
        isBN ? 'কোড / SKU' : 'SKU / Code',
        isBN ? 'পণ্যের নাম' : 'Product Name',
        isBN ? 'ক্যাটাগরি' : 'Category',
        isBN ? 'বর্তমান স্টক' : 'Current Stock',
        isBN ? 'সতর্কবার্তা সীমা' : 'Alert Min',
        isBN ? 'প্রস্তাবিত অর্ডার' : 'Reorder Qty',
        isBN ? 'ক্রয়মূল্য' : 'Cost Price',
        isBN ? 'মোট বাজেট' : 'Est. Budget'
      ],
      alignments: ['left', 'left', 'left', 'center', 'center', 'center', 'right', 'right'],
      rows: listToPrint.map(p => {
        const threshold = p.minStockAlert ?? 5;
        const suggestedOrder = Math.max(1, threshold * 2 - p.stockQuantity);
        const estTotal = suggestedOrder * (p.purchasePrice || 0);

        return [
          p.sku,
          p.name,
          p.categoryName || 'General',
          `${p.stockQuantity} ${p.unit || 'units'}`,
          `${threshold}`,
          `${suggestedOrder} units`,
          `${settings.currencySymbol} ${(p.purchasePrice || 0).toLocaleString()}`,
          `${settings.currencySymbol} ${estTotal.toLocaleString()}`
        ];
      }),
      orientation: 'landscape'
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Alert Message */}
      {alertSuccessMsg && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-2xl flex items-center justify-between shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-xs font-bold">{alertSuccessMsg}</span>
          </div>
          <button
            onClick={() => setAlertSuccessMsg(null)}
            className="text-emerald-700 hover:text-emerald-900 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-amber-500/10 text-amber-600 rounded-xl">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
                {isBN ? 'কম স্টক অ্যালার্ট ও সাপ্লাই চেইন সেন্টার' : 'Low Stock Alert & Reorder Center'}
                {allAlertItems.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-rose-100 text-rose-700 border border-rose-200">
                    {allAlertItems.length} {isBN ? 'টি আইটেম ঘাটতি' : 'Critical Items'}
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isBN
                  ? 'স্টক ফুরিয়ে যাওয়া বা কম থাকা পণ্যগুলো পর্যবেক্ষণ করুন এবং এক ক্লিকে পারচেজ অর্ডার বা রিস্টক করুন'
                  : 'Automated monitoring of low and depleted inventory with 1-click purchase reorder replenishment'}
              </p>
            </div>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleTriggerAlerts}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
            title="Scan & send stock warning alerts"
          >
            <Bell className="w-4 h-4 text-amber-400" />
            <span>{isBN ? 'সতর্কবার্তা স্ক্যান করুন' : 'Scan & Dispatch Alerts'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrintReorderSheet}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
            title="Print Reorder Worksheet"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>{isBN ? 'রি-অর্ডার শিট প্রিন্ট' : 'Print Reorder Sheet'}</span>
          </button>

          {onOpenCreatePurchase && (
            <button
              type="button"
              onClick={onOpenCreatePurchase}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-blue-500/20 cursor-pointer transition-colors"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>{isBN ? 'নতুন পারচেজ অর্ডার' : 'Create Purchase Bill'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCreateProduct}
            className="px-3.5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-orange-500/20 cursor-pointer transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{isBN ? 'পণ্য যোগ করুন' : 'Add Product'}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Out of Stock */}
        <div
          onClick={() => setActiveTab('OUT_OF_STOCK')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            activeTab === 'OUT_OF_STOCK'
              ? 'bg-rose-50 border-rose-300 ring-2 ring-rose-400/40 shadow-xs'
              : 'bg-white border-slate-200/90 hover:border-rose-200 hover:bg-rose-50/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-rose-700">
              {isBN ? 'স্টক শূন্য (০ স্টক)' : 'Out of Stock (0)'}
            </span>
            <div className="p-2 bg-rose-100 text-rose-600 rounded-xl">
              <PackageX className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-rose-900">{outOfStockItems.length}</span>
            <span className="text-xs text-rose-600 font-semibold">{isBN ? 'টি আইটেম' : 'SKUs'}</span>
          </div>
          <p className="text-[11px] text-rose-600/80 mt-1 font-medium">
            {isBN ? 'তাৎক্ষণিক পারচেজ অর্ডার আবশ্যক' : 'Urgent replenishment required'}
          </p>
        </div>

        {/* Card 2: Low Stock Warning */}
        <div
          onClick={() => setActiveTab('LOW_STOCK')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            activeTab === 'LOW_STOCK'
              ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-400/40 shadow-xs'
              : 'bg-white border-slate-200/90 hover:border-amber-200 hover:bg-amber-50/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
              {isBN ? 'কম স্টক সতর্কতা' : 'Low Stock Warning'}
            </span>
            <div className="p-2 bg-amber-100 text-amber-600 rounded-xl">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-900">{lowStockItems.length}</span>
            <span className="text-xs text-amber-600 font-semibold">{isBN ? 'টি আইটেম' : 'SKUs'}</span>
          </div>
          <p className="text-[11px] text-amber-600/80 mt-1 font-medium">
            {isBN ? 'সীমার নিচে থাকা মজুদ' : 'Inventory below threshold'}
          </p>
        </div>

        {/* Card 3: Total Shortage Units */}
        <div className="p-4 rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
              {isBN ? 'প্রস্তাবিত রি-অর্ডার ইউনিট' : 'Recommended Reorder'}
            </span>
            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-indigo-900">{totalShortageUnits}</span>
            <span className="text-xs text-indigo-600 font-semibold">{isBN ? 'ইউনিট ঘাটতি' : 'Units'}</span>
          </div>
          <p className="text-[11px] text-indigo-600/80 mt-1 font-medium">
            {isBN ? 'নিরাপদ বাফার অর্জনের পরিমাণ' : 'Target buffer safety restock'}
          </p>
        </div>

        {/* Card 4: Estimated Budget */}
        <div className="p-4 rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              {isBN ? 'আনুমানিক ক্রয় বাজেট' : 'Estimated Reorder Cost'}
            </span>
            <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-900">
              {settings.currencySymbol} {totalEstimatedCost.toLocaleString()}
            </span>
          </div>
          <p className="text-[11px] text-emerald-600/80 mt-1 font-medium">
            {isBN ? 'ঘাটতি পূরণে প্রাক্কলিত খরচ' : 'Cost to restore safety stock levels'}
          </p>
        </div>
      </div>

      {/* Filter and Tab Navigation Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
        {/* Tabs & View Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: 'ALL_ALERTS', label: isBN ? 'সব সতর্কতা' : 'All Alerts', count: allAlertItems.length, badgeColor: 'bg-amber-100 text-amber-800' },
              { key: 'OUT_OF_STOCK', label: isBN ? '০ স্টক (আউট অফ স্টক)' : 'Critical Out of Stock', count: outOfStockItems.length, badgeColor: 'bg-rose-100 text-rose-800' },
              { key: 'LOW_STOCK', label: isBN ? 'সীমার নিচে মজুদ' : 'Low Stock Only', count: lowStockItems.length, badgeColor: 'bg-amber-100 text-amber-800' },
              { key: 'ALL_PRODUCTS', label: isBN ? 'সকল প্রোডাক্ট' : 'All Products Catalog', count: products.length, badgeColor: 'bg-slate-100 text-slate-700' }
            ].map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as any)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${activeTab === tab.key ? 'bg-white/20 text-white' : tab.badgeColor}`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Sort Menu */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 font-semibold">{isBN ? 'সাজান:' : 'Sort:'}</span>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            >
              <option value="CRITICAL_FIRST">{isBN ? 'সর্বাধিক জরুরি আগে' : 'Most Critical First'}</option>
              <option value="STOCK_LOW_TO_HIGH">{isBN ? 'সর্বনিম্ন স্টক আগে' : 'Lowest Stock Level'}</option>
              <option value="DEFICIT_COST">{isBN ? 'ঘাটতি বাজেট অনুযায়ী' : 'Highest Restock Cost'}</option>
              <option value="NAME">{isBN ? 'নাম অনুযায়ী (A-Z)' : 'Product Name (A-Z)'}</option>
            </select>
          </div>
        </div>

        {/* Search & Category Filter Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={isBN ? 'পণ্য, SKU, ব্র্যান্ড খুঁজুন...' : 'Search by name, SKU, brand...'}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-semibold"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Layers className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className="w-full sm:w-48 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">{isBN ? 'সকল ক্যাটাগরি' : 'All Categories'}</option>
              {categories.map(c => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Product Table / Cards */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">
              {activeTab === 'ALL_ALERTS' || activeTab === 'OUT_OF_STOCK' || activeTab === 'LOW_STOCK'
                ? isBN
                  ? 'কোনো কম স্টক বা ঘাটতি আইটেম নেই!'
                  : 'No Low Stock or Depleted Inventory!'
                : isBN
                ? 'কোনো পণ্য পাওয়া যায়নি'
                : 'No Products Found'}
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {isBN
                ? 'আপনার ইনভেন্টরির সমস্ত পণ্যের মজুদের পরিমাণ স্বাস্থ্যকর এবং সতর্কবার্তা সীমার উপরে রয়েছে।'
                : 'All products currently meet or exceed their configured safety threshold levels.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 font-extrabold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">{isBN ? 'পণ্য ও কোড' : 'Product & SKU'}</th>
                  <th className="py-3.5 px-4">{isBN ? 'ক্যাটাগরি / ব্র্যান্ড' : 'Category / Brand'}</th>
                  <th className="py-3.5 px-4 text-center">{isBN ? 'বর্তমান মজুদ' : 'Current Stock'}</th>
                  <th className="py-3.5 px-4 text-center">{isBN ? 'সতর্কবার্তা সীমা' : 'Alert Min'}</th>
                  <th className="py-3.5 px-4">{isBN ? 'স্টক হেলথ বার' : 'Stock Health Level'}</th>
                  <th className="py-3.5 px-4 text-center">{isBN ? 'প্রস্তাবিত রি-অর্ডার' : 'Suggested Reorder'}</th>
                  <th className="py-3.5 px-4 text-right">{isBN ? 'আনুমানিক বাজেট' : 'Est. Cost'}</th>
                  <th className="py-3.5 px-4 text-right">{isBN ? 'অ্যাকশন' : 'Quick Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map(prod => {
                  const threshold = prod.minStockAlert ?? 5;
                  const isZero = prod.stockQuantity <= 0;
                  const isLow = prod.stockQuantity > 0 && prod.stockQuantity <= threshold;
                  const percentOfThreshold = Math.min(100, Math.round((prod.stockQuantity / Math.max(1, threshold * 2)) * 100));
                  const suggestedOrder = Math.max(1, threshold * 2 - prod.stockQuantity);
                  const estBudget = suggestedOrder * (prod.purchasePrice || 0);

                  return (
                    <tr
                      key={prod.id}
                      className={`hover:bg-slate-50/60 transition-colors ${
                        isZero ? 'bg-rose-50/20' : isLow ? 'bg-amber-50/20' : ''
                      }`}
                    >
                      {/* Product Name & SKU */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800">{prod.name}</div>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400 font-mono">
                          <span>{prod.sku}</span>
                          {prod.hasImei && (
                            <span className="px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-600 font-bold text-[9px] flex items-center gap-0.5">
                              <Smartphone className="w-2.5 h-2.5" /> IMEI
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Category & Brand */}
                      <td className="py-3.5 px-4 text-slate-600">
                        <div className="font-semibold">{prod.categoryName || 'General'}</div>
                        <div className="text-[11px] text-slate-400">{prod.brandName || '-'}</div>
                      </td>

                      {/* Current Stock */}
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-xl text-xs font-black ${
                            isZero
                              ? 'bg-rose-600 text-white shadow-2xs animate-pulse'
                              : isLow
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {prod.stockQuantity} {prod.unit || 'units'}
                        </span>
                      </td>

                      {/* Alert Min Threshold */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setThresholdProduct(prod);
                            setNewThreshold(prod.minStockAlert ?? 5);
                            setIsThresholdModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 transition-colors font-bold text-xs cursor-pointer"
                          title="Click to edit threshold"
                        >
                          <span>{threshold}</span>
                          <Edit3 className="w-3 h-3 text-slate-400" />
                        </button>
                      </td>

                      {/* Stock Health Bar */}
                      <td className="py-3.5 px-4 min-w-36">
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] font-bold">
                            <span className={isZero ? 'text-rose-600' : isLow ? 'text-amber-600' : 'text-emerald-600'}>
                              {isZero
                                ? isBN ? 'শূন্য মজুদ' : 'Stockout'
                                : isLow
                                ? isBN ? 'কম মজুদ' : 'Low Buffer'
                                : isBN ? 'পর্যাপ্ত মজুদ' : 'Optimal'}
                            </span>
                            <span className="text-slate-400">{percentOfThreshold}%</span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isZero ? 'w-0' : isLow ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.max(4, percentOfThreshold)}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Suggested Reorder */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2 py-1 bg-indigo-50 text-indigo-700 font-extrabold rounded-lg text-xs">
                          +{suggestedOrder} {prod.unit || 'units'}
                        </span>
                      </td>

                      {/* Est Cost */}
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-700">
                        {settings.currencySymbol} {estBudget.toLocaleString()}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Quick Restock Button */}
                          <button
                            type="button"
                            onClick={() => {
                              setRestockProduct(prod);
                              setRestockQty(suggestedOrder);
                              setIsRestockModalOpen(true);
                            }}
                            className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer border border-emerald-200"
                            title="Quick restock / stock adjustment"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>{isBN ? 'রিস্টক' : 'Restock'}</span>
                          </button>

                          {/* Create Purchase Order */}
                          {onOpenCreatePurchase && (
                            <button
                              type="button"
                              onClick={onOpenCreatePurchase}
                              className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer border border-blue-200"
                              title="Create Purchase Order"
                            >
                              <ShoppingCart className="w-3.5 h-3.5" />
                              <span>{isBN ? 'অর্ডার' : 'Order'}</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: Quick Restock Modal */}
      {isRestockModalOpen && restockProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-800">
                  {isBN ? 'দ্রুত মজুদ সমন্বয় / রিস্টক' : 'Quick Stock Replenishment'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsRestockModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRestock} className="space-y-4">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="text-xs font-bold text-slate-800">{restockProduct.name}</div>
                <div className="text-[11px] text-slate-500">
                  SKU: <span className="font-mono">{restockProduct.sku}</span> | Current Stock:{' '}
                  <span className="font-bold text-slate-800">{restockProduct.stockQuantity}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBN ? 'যোগ করার পরিমাণ (Units to Add)' : 'Quantity to Restock (+)'}
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={restockQty}
                  onChange={e => setRestockQty(parseInt(e.target.value) || 1)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-bold"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  {isBN
                    ? `নতুন স্টক হবে: ${restockProduct.stockQuantity + restockQty} ইউনিট`
                    : `New resulting stock will be: ${restockProduct.stockQuantity + restockQty} units`}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBN ? 'মজুদ পরিবর্তনের কারণ' : 'Restock / Adjustment Reason'}
                </label>
                <select
                  value={restockReason}
                  onChange={e => setRestockReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-semibold"
                >
                  <option value="Direct Supplier Restock">Direct Supplier Restock</option>
                  <option value="Physical Stock Audit Correction">Physical Stock Audit Correction</option>
                  <option value="Customer Return / Warranty Restock">Customer Return / Warranty Restock</option>
                  <option value="Warehouse Transfer Inflow">Warehouse Transfer Inflow</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRestockModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {isBN ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{isBN ? 'স্টক সংরক্ষণ করুন' : 'Confirm Restock'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Edit Threshold Modal */}
      {isThresholdModalOpen && thresholdProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-bold text-slate-800">
                  {isBN ? 'সতর্কবার্তা সীমা পরিবর্তন' : 'Update Alert Threshold'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsThresholdModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveThreshold} className="space-y-4">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="text-xs font-bold text-slate-800">{thresholdProduct.name}</div>
                <div className="text-[11px] text-slate-500">
                  SKU: <span className="font-mono">{thresholdProduct.sku}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBN ? 'সর্বনিম্ন স্টক সতর্কবার্তা সীমা' : 'Minimum Low Stock Alert Threshold'}
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={newThreshold}
                  onChange={e => setNewThreshold(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-bold"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  {isBN
                    ? `স্টক এই সংখ্যার সমান বা কম হলে সিস্টেম সতর্কবার্তা তৈরি করবে।`
                    : `System will trigger reorder warnings whenever stock reaches or drops below this count.`}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsThresholdModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  {isBN ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{isBN ? 'সীমা সেভ করুন' : 'Save Threshold'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
