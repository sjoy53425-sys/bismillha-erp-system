import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../../context/LanguageContext';
import { ERPStore } from '../../db/dataStore';
import {
  LayoutDashboard,
  CreditCard,
  Receipt,
  ShoppingCart,
  Landmark,
  Package,
  PieChart,
  Lock,
  ChevronDown,
  ChevronRight,
  Megaphone,
  CreditCard as SubIcon,
  Settings,
  HelpCircle,
  Video,
  MessageCircle,
  Phone,
  Linkedin,
  Smartphone,
  Users,
  FileText,
  UserCheck,
  TrendingUp,
  AlertCircle,
  Wrench,
  Building2,
  MessageSquare
} from 'lucide-react';

const AestheticBLogo: React.FC<{ className?: string }> = ({ className = "w-10 h-10" }) => (
  <div className={`${className} shrink-0 flex items-center justify-center rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-amber-500/30 p-1.5 shadow-xl shadow-blue-500/15 ring-1 ring-amber-400/20`}>
    <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
      <defs>
        <linearGradient id="aesBStem" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
        <linearGradient id="aesBTopLoop" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
        <linearGradient id="aesBBotLoop" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="50%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
        <linearGradient id="aesGoldRibbon" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="35%" stopColor="#fbbf24" />
          <stop offset="70%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <filter id="aesGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#3b82f6" floodOpacity="0.4"/>
        </filter>
      </defs>

      {/* Geometric Golden Halo Ring */}
      <circle cx="50" cy="50" r="45" fill="none" stroke="url(#aesGoldRibbon)" strokeWidth="1" strokeDasharray="3 5" opacity="0.35" />

      {/* Main Spine with tapered ends */}
      <path
        d="M 22 16 C 22 13, 32 12, 34 12 L 34 88 C 28 88, 22 86, 22 82 Z"
        fill="url(#aesBStem)"
      />

      {/* Golden Ribbon Stem Accent */}
      <path
        d="M 22 16 C 28 16, 30 22, 30 35 L 30 65 C 30 78, 28 84, 22 84 C 26 80, 26 70, 26 50 C 26 30, 26 20, 22 16 Z"
        fill="url(#aesGoldRibbon)"
        opacity="0.95"
      />

      {/* Upper Loop - Aesthetic Flowing Arc */}
      <path
        d="M 30 14 C 58 12, 78 22, 78 35 C 78 48, 62 52, 34 50 C 56 48, 68 42, 68 35 C 68 26, 52 20, 30 22 Z"
        fill="url(#aesBTopLoop)"
        filter="url(#aesGlow)"
      />

      {/* Lower Loop - Sweeping Ribbon Loop */}
      <path
        d="M 30 48 C 64 48, 86 56, 86 70 C 86 85, 62 88, 30 86 C 58 84, 76 78, 76 70 C 76 60, 56 56, 30 56 Z"
        fill="url(#aesBBotLoop)"
        filter="url(#aesGlow)"
      />

      {/* Interlocking Golden Center Joint */}
      <path
        d="M 30 46 Q 52 46, 60 50 Q 52 54, 30 54 Z"
        fill="url(#aesGoldRibbon)"
      />

      {/* Aesthetic Sparkle Accent */}
      <path
        d="M 78 12 L 81 17 L 86 20 L 81 23 L 78 28 L 75 23 L 70 20 L 75 17 Z"
        fill="url(#aesGoldRibbon)"
      />
    </svg>
  </div>
);

interface SidebarProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

interface MenuItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  locked?: boolean;
  children?: { id: string; label: string; route: string; locked?: boolean }[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentRoute,
  onNavigate,
  collapsed,
  isMobileOpen,
  onCloseMobile
}) => {
  const { language, t } = useLanguage();
  const [lowStockCount, setLowStockCount] = useState<number>(0);
  const [settings, setSettings] = useState(ERPStore.getSettings());
  const [supportMessage, setSupportMessage] = useState<string | null>(null);

  useEffect(() => {
    const updateStats = () => {
      setLowStockCount(ERPStore.getLowStockCount());
      setSettings(ERPStore.getSettings());
    };

    updateStats();
    window.addEventListener('erp_database_updated', updateStats);
    return () => window.removeEventListener('erp_database_updated', updateStats);
  }, []);

  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({
    sales: true,
    purchase: false,
    products: false,
    accounting: false,
    inventory: true,
    reports: false,
    crm: false,
    settings: false
  });

  const toggleSubmenu = (key: string) => {
    setOpenSubmenus(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleLinkClick = (route: string) => {
    onNavigate(route);
    if (isMobileOpen) onCloseMobile();
  };

  const isBN = language === 'BN';

  const menuSections: { title: string; items: MenuItem[] }[] = [
    {
      title: isBN ? 'প্রধান মেনু' : 'MENU',
      items: [
        {
          id: 'dashboard',
          label: isBN ? 'ড্যাশবোর্ড' : 'Dashboard',
          icon: <LayoutDashboard className="w-5 h-5" />
        },
        {
          id: 'sales',
          label: isBN ? 'বিক্রয় ও কাস্টমার' : 'Sales & Payment',
          icon: <CreditCard className="w-5 h-5" />,
          children: [
            { id: 'sales-invoice', label: isBN ? 'ইনভয়েস তালিকা' : 'Invoice', route: 'sales-invoice' },
            { id: 'installments', label: isBN ? 'কিস্তি ও ইএমআই বিক্রয়' : 'EMI & Hire Purchase', route: 'installments' },
            { id: 'sales-payment-rcvd', label: isBN ? 'পাওনা ও কিস্তি আদায় (Receivable)' : 'Receivables & Installments', route: 'sales-payment-rcvd' },
            { id: 'sales-customer', label: isBN ? 'গ্রাহক তালিকা' : 'Customer', route: 'sales-customer' },
            { id: 'sales-statement', label: isBN ? 'গ্রাহক লেজার' : 'Customer Statement', route: 'sales-statement' },
            { id: 'sales-return', label: isBN ? 'বিক্রয় ফেরত' : 'Invoice Return', route: 'sales-return' },
            { id: 'sales-quotation', label: isBN ? 'কোটেশন' : 'Quotation', route: 'sales-quotation' },
            { id: 'sales-report', label: isBN ? 'বিক্রয় রিপোর্ট' : 'Sales Report', route: 'sales-report' }
          ]
        },
        {
          id: 'service',
          label: isBN ? 'ওয়ারেন্টি ও সার্ভিসিং' : 'Warranty & Service',
          icon: <Wrench className="w-5 h-5" />,
          children: [
            { id: 'service-tickets', label: isBN ? 'সার্ভিস ও মেরামত ট্র্যাকিং' : 'Service Jobs & Claims', route: 'service' }
          ]
        },
        {
          id: 'purchase',
          label: isBN ? 'ক্রয় ও ভেন্ডর' : 'Purchase',
          icon: <Receipt className="w-5 h-5" />,
          children: [
            { id: 'purchase-bills', label: isBN ? 'ভেন্ডর বিল' : 'Vendor Bills', route: 'purchase-bills' },
            { id: 'purchase-payment-made', label: isBN ? 'দেনা ও বিল পরিশোধ (Payable)' : 'Payables & Supplier Payments', route: 'purchase-payment-made' },
            { id: 'purchase-items', label: isBN ? 'ক্রয় পন্য' : 'Purchase Items', route: 'purchase-items' },
            { id: 'purchase-vendors', label: isBN ? 'ভেন্ডর তালিকা' : 'Vendors List', route: 'purchase-vendors' },
            { id: 'purchase-vendor-stmt', label: isBN ? 'ভেন্ডর স্টেটমেন্ট' : 'Vendor Statement', route: 'purchase-vendor-stmt' },
            { id: 'purchase-returns', label: isBN ? 'ক্রয় ফেরত' : 'Purchase Returns', route: 'purchase-returns' }
          ]
        },
        {
          id: 'products',
          label: isBN ? 'পণ্য ও সেবা' : 'Product & Service',
          icon: <ShoppingCart className="w-5 h-5" />,
          children: [
            { id: 'prod-list', label: isBN ? 'পণ্য তালিকা' : 'Products', route: 'prod-list' },
            { id: 'prod-category', label: isBN ? 'ক্যাটাগরি' : 'Categories', route: 'prod-category' },
            { id: 'prod-brand', label: isBN ? 'ব্র্যান্ডস' : 'Brands', route: 'prod-brand' },
            { id: 'prod-units', label: isBN ? 'ইউনিট' : 'Units', route: 'prod-units' },
            { id: 'prod-variants', label: isBN ? 'ভ্যারিয়েন্ট' : 'Product Variants', route: 'prod-variants' }
          ]
        },
        {
          id: 'accounting',
          label: isBN ? 'হিসাববিজ্ঞান' : 'Accounting',
          icon: <Landmark className="w-5 h-5" />,
          locked: false,
          children: [
            { id: 'acc-chart', label: isBN ? 'চার্ট অব অ্যাকাউন্টস' : 'Chart of Accounts', route: 'acc-chart' },
            { id: 'acc-cash-bank', label: isBN ? 'ক্যাশ ও ব্যাংক ওয়ালেট' : 'Cash & Bank Wallets', route: 'acc-cash-bank' },
            { id: 'acc-receivable', label: isBN ? 'গ্রাহক পাওনা ও কিস্তি (Receivable)' : 'Accounts Receivable (Installments)', route: 'acc-receivable' },
            { id: 'acc-payable', label: isBN ? 'সাপ্লায়ার দেনা ও পরিশোধ (Payable)' : 'Accounts Payable (Disbursals)', route: 'acc-payable' },
            { id: 'acc-expense', label: isBN ? 'ব্যয় ও খরচ' : 'Expenses', route: 'acc-expense' },
            { id: 'acc-journal', label: isBN ? 'জাবেদা ও খতিয়ান' : 'Journal & Ledger', route: 'acc-journal' }
          ]
        },
        {
          id: 'inventory',
          label: isBN ? 'ইনভেন্টরি' : 'Inventory',
          icon: <Package className="w-5 h-5" />,
          locked: false,
          children: [
            { id: 'inv-stock', label: isBN ? 'স্টক তালিকা' : 'Stock List', route: 'inv-stock' },
            { id: 'inv-warehouses', label: isBN ? 'ওয়্যারহাউজ ও ট্রান্সফার' : 'Warehouses & Stock Transfer', route: 'inv-warehouses' },
            { id: 'inv-imei', label: isBN ? 'আইএমইআই ট্র্যাকিং' : 'IMEI / Serial Tracking', route: 'inv-imei' },
            { id: 'inv-low-stock', label: isBN ? 'কম স্টক অ্যালার্ট' : 'Low Stock Alert', route: 'inv-low-stock' },
            { id: 'inv-adjustment', label: isBN ? 'স্টক অ্যাডজাস্টমেন্ট' : 'Stock Adjustment', route: 'inv-adjustment' }
          ]
        },
        {
          id: 'crm',
          label: isBN ? 'সিআরএম' : 'CRM',
          icon: <Users className="w-5 h-5" />,
          children: [
            { id: 'crm-leads', label: isBN ? 'লিডস পাইপলাইন' : 'Leads Pipeline', route: 'crm-leads' },
            { id: 'crm-contacts', label: isBN ? 'যোগাযোগ তালিকা' : 'Contacts', route: 'crm-contacts' },
            { id: 'crm-activities', label: isBN ? 'ফলো-আপ কার্যক্রম' : 'Follow-ups & Activities', route: 'crm-activities' }
          ]
        },
        {
          id: 'reports',
          label: isBN ? 'রিপোর্টস' : 'Reports',
          icon: <PieChart className="w-5 h-5" />,
          children: [
            { id: 'rep-daily', label: isBN ? 'দৈনিক অডিট রিপোর্ট' : 'Daily Report', route: 'rep-daily' },
            { id: 'rep-monthly', label: isBN ? 'মাসিক রিপোর্ট' : 'Monthly Report', route: 'rep-monthly' },
            { id: 'rep-yearly', label: isBN ? 'বার্ষিক রিপোর্ট' : 'Yearly Report', route: 'rep-yearly' },
            { id: 'rep-sales', label: isBN ? 'বিক্রয় রিপোর্ট' : 'Sales Report', route: 'rep-sales' },
            { id: 'rep-purchase', label: isBN ? 'ক্রয় রিপোর্ট' : 'Purchase Report', route: 'rep-purchase' },
            { id: 'rep-pnl', label: isBN ? 'লাভ-ক্ষতি (P&L)' : 'Profit & Loss', route: 'rep-pnl' },
            { id: 'rep-due', label: isBN ? 'বকেয়া হিসাব' : 'Customer/Supplier Due', route: 'rep-due' },
            { id: 'rep-imei', label: isBN ? 'আইএমইআই স্টক রিপোর্ট' : 'IMEI Stock Report', route: 'rep-imei' },
            { id: 'rep-login-history', label: isBN ? 'ইউজার লগইন হিস্টোরি' : 'User Login History', route: 'rep-login-history' }
          ]
        }
      ]
    },
    {
      title: isBN ? 'এডমিন সেটিংস' : 'ADMINISTRATION',
      items: [
        {
          id: 'marketing',
          label: isBN ? 'মার্কেটিং' : 'Marketing',
          icon: <Megaphone className="w-5 h-5" />,
          children: [
            { id: 'mkt-campaigns', label: isBN ? 'ক্যাম্পেইনস' : 'Campaigns', route: 'mkt-campaigns' }
          ]
        },
        {
          id: 'subscription',
          label: isBN ? 'সাবস্ক্রিপশন' : 'Subscription',
          icon: <SubIcon className="w-5 h-5" />
        },
        {
          id: 'settings',
          label: isBN ? 'কোম্পানি সেটিংস' : 'Settings',
          icon: <Settings className="w-5 h-5" />,
          children: [
            { id: 'set-company', label: isBN ? 'প্রতিষ্ঠানের তথ্য' : 'Company Settings', route: 'set-company' },
            { id: 'sms-gateway', label: isBN ? 'এসএমএস ও হোয়াটসঅ্যাপ গেটওয়ে' : 'SMS & WhatsApp Gateway', route: 'sms-gateway' },
            { id: 'set-roles', label: isBN ? 'ইউজার ও পারমিশন' : 'User Management & Roles', route: 'set-roles' },
            { id: 'set-backup', label: isBN ? 'ব্যাকআপ ও রিস্টোর' : 'Backup & Restore', route: 'set-backup' }
          ]
        }
      ]
    }
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 bg-white border-r border-slate-200 transition-all duration-300 ease-in-out flex flex-col ${
          collapsed ? 'w-20' : 'w-64'
        } ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100 shrink-0">
          <div
            className="flex items-center gap-3 cursor-pointer overflow-hidden"
            onClick={() => handleLinkClick('dashboard')}
          >
            {/* Aesthetic 'B' Monogram Logo */}
            {settings.logoUrl ? (
              <div className="w-10 h-10 shrink-0 flex items-center justify-center rounded-2xl bg-white border border-slate-200 p-1 shadow-sm">
                <img src={settings.logoUrl} alt="Logo" className="max-w-full max-h-full object-contain" />
              </div>
            ) : (
              <AestheticBLogo className="w-10 h-10" />
            )}
            {!collapsed && (
              <div className="overflow-hidden">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-slate-900 text-sm sm:text-base tracking-wider uppercase font-sans truncate" style={{ maxWidth: '140px' }} title={settings.companyName}>
                    {settings.companyName ? settings.companyName.split(' ')[0] : 'BISMILLAH'}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold rounded-md tracking-widest shadow-xs">
                    ERP
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 font-medium tracking-tight mt-0.5">
                  Make your business Simple
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Navigation List */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 custom-scrollbar">
          {menuSections.map(section => (
            <div key={section.title} className="space-y-1">
              {!collapsed && (
                <div className="px-3 text-[11px] font-bold text-slate-400 tracking-wider uppercase mb-2">
                  {section.title}
                </div>
              )}

              {section.items.map(item => {
                const isActive =
                  currentRoute === item.id ||
                  (item.children &&
                    item.children.some(child => child.route === currentRoute));
                const isOpen = openSubmenus[item.id];

                if (!item.children) {
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleLinkClick(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white font-semibold shadow-xs'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
                      }`}
                      title={collapsed ? item.label : undefined}
                    >
                      <span className="shrink-0">{item.icon}</span>
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                }

                return (
                  <div key={item.id} className="space-y-1">
                    <button
                      onClick={() => toggleSubmenu(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors relative ${
                        isActive
                          ? 'text-blue-600 bg-blue-50/70 font-semibold'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
                      }`}
                      title={collapsed ? item.label : undefined}
                    >
                      <div className="flex items-center gap-3 truncate">
                        <span className="shrink-0 relative">
                          {item.icon}
                          {collapsed && item.id === 'inventory' && lowStockCount > 0 && (
                            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-white" />
                          )}
                        </span>
                        {!collapsed && (
                          <span className="truncate flex items-center gap-1.5">
                            {item.label}
                            {item.locked && (
                              <Lock className="w-3.5 h-3.5 text-slate-400 inline shrink-0" />
                            )}
                          </span>
                        )}
                      </div>
                      {!collapsed && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.id === 'inventory' && lowStockCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                              {lowStockCount}
                            </span>
                          )}
                          <span className="text-slate-400">
                            {isOpen ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </span>
                        </div>
                      )}
                    </button>

                    {/* Submenu links with smooth motion animation */}
                    <AnimatePresence initial={false}>
                      {!collapsed && isOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="pl-9 pr-2 space-y-1 py-1 overflow-hidden"
                        >
                          {item.children.map(child => {
                            const isChildActive = currentRoute === child.route;
                            const isLowStockItem = child.id === 'inv-low-stock';

                            return (
                              <button
                                key={child.id}
                                onClick={() => handleLinkClick(child.route)}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-all text-left group ${
                                  isChildActive
                                    ? 'text-blue-600 font-bold bg-blue-50/80 shadow-2xs'
                                    : 'text-slate-500 hover:text-blue-600 hover:bg-slate-50'
                                }`}
                              >
                                <div className="flex items-center gap-2 truncate">
                                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${
                                    isChildActive ? 'bg-blue-600 ring-2 ring-blue-200' : 'bg-slate-300 group-hover:bg-blue-400'
                                  }`} />
                                  <span className="truncate">{child.label}</span>
                                  {child.locked && (
                                    <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                                  )}
                                </div>
                                {isLowStockItem && lowStockCount > 0 && (
                                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-rose-600 text-white shadow-xs animate-pulse shrink-0">
                                    {lowStockCount}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Bottom Support Widget (as in screenshot) */}
        {!collapsed && (
          <div className="p-3 border-t border-slate-100 bg-slate-50/50 shrink-0">
            <div className="p-3 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/30 text-center space-y-2">
              <p className="text-[11px] font-semibold text-slate-700 leading-snug">
                Having any problem or facing any issue?
              </p>
              {supportMessage && (
                <div className="p-1.5 bg-emerald-100 border border-emerald-300 text-emerald-800 text-[10px] font-semibold rounded-md animate-in fade-in">
                  {supportMessage}
                </div>
              )}
              <div className="flex items-center justify-center gap-2">
                <button
                  onClick={() => {
                    setSupportMessage('Support ticket created. Representative will assist you.');
                    setTimeout(() => setSupportMessage(null), 4000);
                  }}
                  className="px-2.5 py-1 bg-blue-600 text-white rounded-md text-[11px] font-medium flex items-center gap-1 shadow-2xs hover:bg-blue-700 cursor-pointer"
                >
                  <HelpCircle className="w-3 h-3" /> Report
                </button>
                <button
                  onClick={() => {
                    setSupportMessage('Loading ERP Video Tutorials guide...');
                    setTimeout(() => setSupportMessage(null), 4000);
                  }}
                  className="px-2.5 py-1 bg-red-600 text-white rounded-md text-[11px] font-medium flex items-center gap-1 shadow-2xs hover:bg-red-700 cursor-pointer"
                >
                  <Video className="w-3 h-3" /> Tutorials
                </button>
              </div>
              <div className="pt-1 border-t border-slate-200/60">
                <span className="text-[10px] text-slate-400 font-medium block mb-1">
                  For Instant Support
                </span>
                <div className="flex items-center justify-center gap-2">
                  <a
                    href="https://messenger.com"
                    target="_blank"
                    rel="noreferrer"
                    className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center hover:opacity-90"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href="https://wa.me/8801711889900"
                    target="_blank"
                    rel="noreferrer"
                    className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center hover:opacity-90"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href="https://linkedin.com"
                    target="_blank"
                    rel="noreferrer"
                    className="w-6 h-6 rounded-full bg-blue-700 text-white flex items-center justify-center hover:opacity-90"
                  >
                    <Linkedin className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
};
