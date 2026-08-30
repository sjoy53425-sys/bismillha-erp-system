import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend
} from 'recharts';
import {
  TrendingUp,
  Calendar,
  DollarSign,
  Receipt,
  ArrowUpRight,
  PlusCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Sparkles,
  Layers
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { useLanguage } from '../../context/LanguageContext';
import { DailyWorkSummaryModal } from './DailyWorkSummaryModal';

interface DailySalesRevenueChartProps {
  onNavigate: (route: string) => void;
  onOpenCreateInvoice: () => void;
}

export const DailySalesRevenueChart: React.FC<DailySalesRevenueChartProps> = ({
  onNavigate,
  onOpenCreateInvoice
}) => {
  const { language, t } = useLanguage();
  const isBN = language === 'BN';

  const [activeView, setActiveView] = useState<'revenue' | 'comparison' | 'volume'>('revenue');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const [isDailyWorkModalOpen, setIsDailyWorkModalOpen] = useState(false);
  const [selectedModalDate, setSelectedModalDate] = useState<string | undefined>(undefined);

  const handleOpenDayWork = (dateStr?: string) => {
    setSelectedModalDate(dateStr);
    setIsDailyWorkModalOpen(true);
  };

  // Re-fetch data on real-time database changes
  useEffect(() => {
    const handleUpdate = () => {
      setDataVersion(v => v + 1);
    };
    window.addEventListener('erp_database_updated', handleUpdate);
    return () => {
      window.removeEventListener('erp_database_updated', handleUpdate);
    };
  }, []);

  const settings = ERPStore.getSettings();
  const symbol = settings.currencySymbol || '৳';

  const formatCurrency = (val: number) => {
    return `${symbol} ${val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  };

  const salesData = useMemo(() => {
    return ERPStore.getDailySalesLast7Days();
  }, [dataVersion]);

  const {
    days,
    total7DayRevenue,
    total7DayPaid,
    total7DayDue,
    total7DayInvoices,
    avgDailyRevenue,
    peakDay
  } = salesData;

  const collectionRate = total7DayRevenue > 0
    ? Math.round((total7DayPaid / total7DayRevenue) * 100)
    : 100;

  // Custom Chart Tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900/95 text-white p-3.5 rounded-xl shadow-xl border border-slate-700/80 backdrop-blur-md text-xs min-w-[200px] z-50">
          <div className="flex items-center justify-between border-b border-slate-700 pb-2 mb-2">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-400" />
              {data.label}
            </span>
            {data.isToday && (
              <span className="px-1.5 py-0.5 bg-blue-500/20 text-blue-300 rounded text-[10px] font-bold border border-blue-400/30">
                {isBN ? 'আজ' : 'Today'}
              </span>
            )}
          </div>

          <div className="space-y-1.5 font-medium">
            <div className="flex justify-between items-center text-slate-300">
              <span>{isBN ? 'মোট রাজস্ব:' : 'Total Revenue:'}</span>
              <span className="font-extrabold text-blue-400 text-sm">
                {formatCurrency(data.revenue)}
              </span>
            </div>

            <div className="flex justify-between items-center text-slate-300">
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                {isBN ? 'নগদ আদায়:' : 'Collected (Paid):'}
              </span>
              <span className="font-bold text-emerald-300">
                {formatCurrency(data.paidAmount)}
              </span>
            </div>

            {data.dueAmount > 0 && (
              <div className="flex justify-between items-center text-slate-300">
                <span className="flex items-center gap-1 text-amber-400">
                  <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                  {isBN ? 'বকেয়া ব্যালেন্স:' : 'Due Balance:'}
                </span>
                <span className="font-bold text-amber-300">
                  {formatCurrency(data.dueAmount)}
                </span>
              </div>
            )}

            <div className="border-t border-slate-800 pt-1.5 mt-1 flex justify-between text-slate-400 text-[11px]">
              <span>{isBN ? 'ইনভয়েস সংখ্যা:' : 'Invoices:'} <strong className="text-slate-200">{data.invoiceCount}</strong></span>
              <span>{isBN ? 'পণ্য আইটেম:' : 'Items Sold:'} <strong className="text-slate-200">{data.itemCount}</strong></span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.05 }}
      className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all p-5 sm:p-6"
    >
      {/* Top Header & View Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
              <BarChart3 className="w-4 h-4" />
            </span>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-2">
              {isBN ? 'দৈনিক বিক্রয় রাজস্ব (গত ৭ দিন)' : 'Daily Sales Revenue (Last 7 Days)'}
            </h2>
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
              <Sparkles className="w-3 h-3 text-emerald-600" />
              {isBN ? 'রিয়েল-টাইম' : 'Live ERP Data'}
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium pl-8">
            {isBN
              ? 'সর্বশেষ ৭ দিনের দৈনিক ইনভয়েস বিক্রয় আয় ও আদায় পর্যবেক্ষণ'
              : 'Daily invoice volume and gross revenue trends calculated across all stores'}
          </p>
        </div>

        {/* View Mode Switcher & Open Day Summary Action */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleOpenDayWork()}
            className="px-3 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-blue-600/20 transition-all cursor-pointer"
            title="View Complete Daily Transactions, Collections, Sales & Purchases"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{isBN ? 'আজকের পূর্ণাঙ্গ হিসাব' : "Today's Full Work"}</span>
          </button>

          <div className="flex items-center gap-1 p-1 bg-slate-100/80 rounded-xl border border-slate-200/70">
            <button
              onClick={() => setActiveView('revenue')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeView === 'revenue'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBN ? 'মোট রাজস্ব' : 'Revenue'}
            </button>
            <button
              onClick={() => setActiveView('comparison')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeView === 'comparison'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBN ? 'আদায় বনাম বকেয়া' : 'Paid vs Due'}
            </button>
            <button
              onClick={() => setActiveView('volume')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeView === 'volume'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBN ? 'ইনভয়েস' : 'Volume'}
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stats Summary Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
        <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100/80">
          <span className="text-[11px] font-bold text-blue-700 block uppercase tracking-wider">
            {isBN ? '৭ দিনের মোট বিক্রয়' : '7-Day Revenue'}
          </span>
          <span className="text-lg font-black text-blue-900 block mt-0.5">
            {formatCurrency(total7DayRevenue)}
          </span>
          <span className="text-[10px] text-blue-600 font-semibold block mt-0.5">
            {total7DayInvoices} {isBN ? 'টি সম্পন্ন ইনভয়েস' : 'invoices processed'}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100/80">
          <span className="text-[11px] font-bold text-emerald-700 block uppercase tracking-wider">
            {isBN ? 'নগদ আদায় হার' : 'Collection Rate'}
          </span>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-lg font-black text-emerald-900">
              {collectionRate}%
            </span>
            <span className="text-[11px] font-bold text-emerald-700">
              ({formatCurrency(total7DayPaid)})
            </span>
          </div>
          <span className="text-[10px] text-emerald-600 font-semibold block mt-0.5">
            {isBN ? 'বকেয়া:' : 'Pending due:'} {formatCurrency(total7DayDue)}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-100/80">
          <span className="text-[11px] font-bold text-indigo-700 block uppercase tracking-wider">
            {isBN ? 'দৈনিক গড় রাজস্ব' : 'Daily Average'}
          </span>
          <span className="text-lg font-black text-indigo-900 block mt-0.5">
            {formatCurrency(avgDailyRevenue)}
          </span>
          <span className="text-[10px] text-indigo-600 font-semibold block mt-0.5">
            {isBN ? 'প্রতিদিন গড় বিক্রয়' : 'Average per day'}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-100/80">
          <span className="text-[11px] font-bold text-amber-700 block uppercase tracking-wider">
            {isBN ? 'সর্বোচ্চ বিক্রয়ের দিন' : 'Peak Sales Day'}
          </span>
          <span className="text-base font-black text-amber-900 block mt-0.5 truncate">
            {peakDay ? peakDay.label : 'N/A'}
          </span>
          <span className="text-[10px] text-amber-700 font-bold block mt-0.5">
            {peakDay ? formatCurrency(peakDay.revenue) : `${symbol} 0`}
          </span>
        </div>
      </div>

      {/* Main Recharts Bar Chart Area */}
      <div className="h-64 sm:h-72 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={days}
            margin={{ top: 15, right: 10, left: -10, bottom: 5 }}
            onMouseMove={state => {
              if (state && state.activeTooltipIndex !== undefined) {
                const idx = Number(state.activeTooltipIndex);
                if (!isNaN(idx)) setHoveredIndex(idx);
              }
            }}
            onMouseLeave={() => setHoveredIndex(null)}
          >
            <defs>
              {/* Primary Revenue Gradient */}
              <linearGradient id="salesRevenueGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563eb" stopOpacity={0.95} />
                <stop offset="100%" stopColor="#60a5fa" stopOpacity={0.7} />
              </linearGradient>

              {/* Peak Day Highlight Gradient */}
              <linearGradient id="peakDayGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1d4ed8" stopOpacity={1} />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.9} />
              </linearGradient>

              {/* Paid Amount Gradient */}
              <linearGradient id="paidAmountGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#059669" stopOpacity={0.95} />
                <stop offset="100%" stopColor="#34d399" stopOpacity={0.7} />
              </linearGradient>

              {/* Due Amount Gradient */}
              <linearGradient id="dueAmountGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.95} />
                <stop offset="100%" stopColor="#fbbf24" stopOpacity={0.7} />
              </linearGradient>

              {/* Invoice Volume Gradient */}
              <linearGradient id="volumeGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.95} />
                <stop offset="100%" stopColor="#a78bfa" stopOpacity={0.7} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />

            <XAxis
              dataKey="label"
              tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
            />

            <YAxis
              tick={{ fill: '#64748b', fontSize: 11 }}
              tickFormatter={val => {
                if (activeView === 'volume') return `${val}`;
                if (val >= 1000000) return `${symbol}${(val / 1000000).toFixed(1)}M`;
                if (val >= 1000) return `${symbol}${(val / 1000).toFixed(0)}k`;
                return `${symbol}${val}`;
              }}
              axisLine={false}
              tickLine={false}
            />

            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />

            {/* Render bars based on active view */}
            {activeView === 'revenue' && (
              <Bar
                dataKey="revenue"
                name={isBN ? 'দৈনিক বিক্রয় রাজস্ব' : 'Daily Revenue'}
                radius={[6, 6, 0, 0]}
                maxBarSize={48}
                onClick={(entry: any) => {
                  if (entry && entry.date) handleOpenDayWork(entry.date);
                }}
                className="cursor-pointer"
              >
                {days.map((entry, index) => {
                  const isPeak = peakDay && entry.date === peakDay.date && entry.revenue > 0;
                  const isHovered = hoveredIndex === index;
                  return (
                    <Cell
                      key={`cell-${index}`}
                      cursor="pointer"
                      onClick={() => handleOpenDayWork(entry.date)}
                      fill={
                        isHovered
                          ? '#1d4ed8'
                          : isPeak
                          ? 'url(#peakDayGradient)'
                          : 'url(#salesRevenueGradient)'
                      }
                      stroke={isPeak ? '#1e40af' : 'none'}
                      strokeWidth={isPeak ? 1.5 : 0}
                    />
                  );
                })}
              </Bar>
            )}

            {activeView === 'comparison' && (
              <>
                <Bar
                  dataKey="paidAmount"
                  name={isBN ? 'নগদ আদায়' : 'Collected (Paid)'}
                  fill="url(#paidAmountGradient)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={32}
                  className="cursor-pointer"
                  onClick={(entry: any) => {
                    if (entry && entry.date) handleOpenDayWork(entry.date);
                  }}
                />
                <Bar
                  dataKey="dueAmount"
                  name={isBN ? 'বকেয়া' : 'Due Balance'}
                  fill="url(#dueAmountGradient)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={32}
                  className="cursor-pointer"
                  onClick={(entry: any) => {
                    if (entry && entry.date) handleOpenDayWork(entry.date);
                  }}
                />
              </>
            )}

            {activeView === 'volume' && (
              <Bar
                dataKey="invoiceCount"
                name={isBN ? 'ইনভয়েস সংখ্যা' : 'Invoices Count'}
                fill="url(#volumeGradient)"
                radius={[6, 6, 0, 0]}
                maxBarSize={44}
                className="cursor-pointer"
                onClick={(entry: any) => {
                  if (entry && entry.date) handleOpenDayWork(entry.date);
                }}
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Days to Sale Interactive Cards Row (Click to view full work) */}
      <div className="mt-4 pt-3 border-t border-slate-100">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-blue-600" />
            {isBN ? 'দিনভিত্তিক পূর্ণাঙ্গ কাজের খতিয়ান (ক্লিক করুন)' : 'Daily Work Telemetry (Click Day to Open)'}
          </span>
          <span className="text-[10px] text-blue-600 font-semibold">
            {isBN ? 'যেকোনো দিনে ক্লিক করে সারাদিনের হিসাব ও ক্লোজিং দেখুন' : 'Click any day card to view transactions & closing'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {days.map(d => {
            const isToday = d.date === new Date().toISOString().split('T')[0];
            return (
              <button
                key={d.date}
                type="button"
                onClick={() => handleOpenDayWork(d.date)}
                className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer group hover:scale-[1.02] ${
                  isToday
                    ? 'bg-blue-50/70 border-blue-300 ring-1 ring-blue-500/30'
                    : 'bg-white hover:bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition-colors">
                    {d.label}
                  </span>
                  {isToday && (
                    <span className="px-1.5 py-0.2 rounded-full bg-blue-600 text-white text-[9px] font-extrabold">
                      {isBN ? 'আজ' : 'Today'}
                    </span>
                  )}
                </div>
                <div className="text-xs font-black text-slate-900 mt-1">
                  {formatCurrency(d.revenue)}
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1 font-medium">
                  <span className="text-emerald-600 font-bold">{formatCurrency(d.paidAmount)}</span>
                  <span>{d.invoiceCount} {isBN ? 'বিল' : 'inv'}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Legend & Quick Actions Footer */}
      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-slate-600 font-medium">
          {activeView === 'revenue' && (
            <>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-blue-600" />
                <span>{isBN ? 'দৈনিক মোট রাজস্ব' : 'Daily Gross Revenue'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-blue-900 ring-1 ring-blue-700" />
                <span>{isBN ? 'সর্বোচ্চ বিক্রয় পিক দিন' : 'Peak Sales Day'}</span>
              </div>
            </>
          )}

          {activeView === 'comparison' && (
            <>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-emerald-600" />
                <span>{isBN ? 'নগদ আদায় (Paid)' : 'Collected (Paid)'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-amber-500" />
                <span>{isBN ? 'বকেয়া (Due)' : 'Outstanding (Due)'}</span>
              </div>
            </>
          )}

          {activeView === 'volume' && (
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-md bg-purple-600" />
              <span>{isBN ? 'প্রতিদিনের ইনভয়েস সংখ্যা' : 'Invoices Processed'}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={() => handleOpenDayWork()}
            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-emerald-200"
          >
            <Calendar className="w-3.5 h-3.5 text-emerald-600" />
            <span>{isBN ? 'দৈনিক ক্লোজিং শিট' : 'Daily Day Sheet'}</span>
          </button>
          <button
            onClick={onOpenCreateInvoice}
            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>{isBN ? 'নতুন বিক্রয়' : 'New Sale'}</span>
          </button>
          <button
            onClick={() => onNavigate('sales-invoice')}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <span>{isBN ? 'সকল ইনভয়েস' : 'View All Invoices'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Daily Full Work & Day Closing Modal */}
      <DailyWorkSummaryModal
        isOpen={isDailyWorkModalOpen}
        onClose={() => setIsDailyWorkModalOpen(false)}
        initialDate={selectedModalDate}
        onNavigate={onNavigate}
        onOpenCreateInvoice={onOpenCreateInvoice}
      />
    </motion.div>
  );
};
