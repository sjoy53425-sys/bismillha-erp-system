import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'EN' | 'BN';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string, defaultText?: string) => string;
}

const translations: Record<string, Record<Language, string>> = {
  // Navigation
  'nav.dashboard': { EN: 'Dashboard Overview', BN: 'ড্যাশবোর্ড সামারি' },
  'nav.sales': { EN: 'Sales & Invoices', BN: 'বিক্রয় ও ইনভয়েস' },
  'nav.invoices': { EN: 'Sales Invoices', BN: 'বিক্রয় ইনভয়েস' },
  'nav.quotations': { EN: 'Quotations & Estimates', BN: 'কোটেশন ও এস্টিমেট' },
  'nav.returns': { EN: 'Sales Returns', BN: 'বিক্রয় ফেরত' },
  'nav.customers': { EN: 'Customers Directory', BN: 'গ্রাহক তালিকা' },
  'nav.statements': { EN: 'Customer Statements', BN: 'গ্রাহক লেজার' },
  'nav.payments_rcvd': { EN: 'Payments Received', BN: 'প্রাপ্ত পেমেন্ট' },
  'nav.inventory': { EN: 'Inventory & IMEIs', BN: 'ইনভেন্টরি ও আইএমইআই' },
  'nav.product_list': { EN: 'Products Stock', BN: 'পণ্য স্টক তালিকা' },
  'nav.categories': { EN: 'Product Categories', BN: 'পণ্য ক্যাটাগরি' },
  'nav.imei_tracking': { EN: 'IMEI / Serial Tracker', BN: 'আইএমইআই / সিরিয়াল ট্র্যাকার' },
  'nav.low_stock': { EN: 'Low Stock Alerts', BN: 'কম স্টক অ্যালার্ট' },
  'nav.purchases': { EN: 'Purchases & Bills', BN: 'ক্রয় ও ভেন্ডর বিল' },
  'nav.vendors': { EN: 'Vendor Management', BN: 'সাপ্লায়ার / ভেন্ডর' },
  'nav.accounting': { EN: 'Accounting & Banking', BN: 'হিসাববিজ্ঞান ও ব্যাংক' },
  'nav.expenses': { EN: 'Expenses & Costs', BN: 'ব্যয় ও অন্যান্য খরচ' },
  'nav.crm': { EN: 'CRM & Sales Pipeline', BN: 'সিআরএম ও সেলস পাইপলাইন' },
  'nav.reports': { EN: 'Reports & Analytics', BN: 'রিপোর্ট ও অ্যানালিটিক্স' },
  'nav.settings': { EN: 'Company Settings', BN: 'কোম্পানি সেটিংস' },

  // Dashboard Items
  'dash.my_wallets': { EN: 'MY WALLETS', BN: 'আমার ওয়ালেট' },
  'dash.balance': { EN: 'Balance', BN: 'মোট ব্যালেন্স' },
  'dash.inflows': { EN: 'Inflows', BN: 'জমা (ইনফ্লো)' },
  'dash.outflows': { EN: 'Outflows', BN: 'খরচ (আউটফ্লো)' },
  'dash.invoice': { EN: 'INVOICE', BN: 'ইনভয়েস' },
  'dash.total_invoices': { EN: 'Total Invoices', BN: 'মোট ইনভয়েস' },
  'dash.total_collection': { EN: 'Total Collection', BN: 'মোট আদায়' },
  'dash.create_invoice': { EN: 'Create an Invoice', BN: 'নতুন ইনভয়েস তৈরি' },
  'dash.cust_vend_prod': { EN: 'CUSTOMER, VENDOR, PRODUCT', BN: 'গ্রাহক, ভেন্ডর ও পণ্য' },
  'dash.customers': { EN: 'Customers', BN: 'জন গ্রাহক' },
  'dash.vendors': { EN: 'Vendors', BN: 'জন ভেন্ডর' },
  'dash.items': { EN: 'Items', BN: 'টি পণ্য' },
  'dash.create_customer': { EN: 'Create Customer', BN: 'গ্রাহক যোগ করুন' },
  'dash.create_vendor': { EN: 'Create Vendor', BN: 'ভেন্ডর যোগ করুন' },
  'dash.create_product': { EN: 'Create Product', BN: 'পণ্য যোগ করুন' },
  'dash.expense_breakdown': { EN: 'EXPENSE BREAKDOWN', BN: 'ব্যয়ের বিবরণী' },
  'dash.add_expense': { EN: 'Add Expense', BN: 'খরচ যোগ করুন' },
  'dash.view_all': { EN: 'View All', BN: 'সব দেখুন' },
  'dash.product_summary': { EN: 'PRODUCT SUMMARY', BN: 'পণ্য সামারি' },
  'dash.out_of_stock': { EN: 'Out of Stock', BN: 'স্টক শেষ' },
  'dash.low_stock_alert': { EN: 'Low Stock Alert', BN: 'কম স্টক সতর্কতা' },
  'dash.expired_products': { EN: 'Expired Products', BN: 'মেয়াদোত্তীর্ণ পণ্য' },
  'dash.no_sales_products': { EN: 'No Sales Products', BN: 'বিক্রয়হীন পণ্য' },
  'dash.sales': { EN: 'SALES', BN: 'বিক্রয়' },
  'dash.total_sales': { EN: 'Total Sales', BN: 'মোট বিক্রয়' },
  'dash.return_amount': { EN: 'Return Amount', BN: 'ফেরত টাকা' },
  'dash.cogs': { EN: 'COGS', BN: 'পণ্য কেনা খরচ (COGS)' },
  'dash.gross_profit': { EN: 'Gross Profit', BN: 'মোট লাভ (গ্রস প্রফিট)' },
  'dash.overdue_invoices': { EN: 'OVERDUE INVOICES', BN: 'বকেয়া ইনভয়েস' },
  'dash.payable_bills': { EN: 'PAYABLE BILLS', BN: 'পরিশোধযোগ্য বিল (পেয়েবল)' },
  'dash.cash_and_bank': { EN: 'CASH & BANK', BN: 'ক্যাশ ও ব্যাংক' },
  'dash.cash_on_hand': { EN: 'Cash on Hand', BN: 'হাতে নগদ ক্যাশ' },
  'dash.accounts_receivable': { EN: 'Accounts Receivable', BN: 'প্রাপ্য হিসাব (রিসিভেবল)' },
  'dash.accounts_payable': { EN: 'Accounts Payable', BN: 'প্রদেয় হিসাব (পেয়েবল)' },
  'dash.create_account': { EN: 'Create Account', BN: 'অ্যাকাউন্ট তৈরি' },
  'dash.cash_bank_activity': { EN: 'CASH & BANK ACTIVITY', BN: 'ক্যাশ ও ব্যাংক লেনদেন' },
  'dash.account': { EN: 'Account', BN: 'অ্যাকাউন্ট' },
  'dash.opening': { EN: 'Opening', BN: 'প্রারম্ভিক' },
  'dash.in': { EN: 'In (+)', BN: 'জমা (+)' },
  'dash.out': { EN: 'Out (-)', BN: 'উত্তোলন (-)' },
  'dash.closing': { EN: 'Closing', BN: 'সমাপনী' },

  // Dates
  'date.today': { EN: 'Today', BN: 'আজ' },
  'date.this_week': { EN: 'This Week', BN: 'এই সপ্তাহ' },
  'date.this_month': { EN: 'This Month', BN: 'এই মাস' },
  'date.this_year': { EN: 'This Year', BN: 'এই বছর' },

  // General
  'search.placeholder': { EN: 'Search IMEIs, Invoices, Customers...', BN: 'আইএমইআই, ইনভয়েস, গ্রাহক খুঁজুন...' }
};

const LanguageContext = createContext<LanguageContextType>({
  language: 'EN',
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: (key: string, defaultText?: string) => defaultText || key
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('bismillah_erp_lang');
    return (saved === 'BN' || saved === 'EN') ? saved : 'EN';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('bismillah_erp_lang', lang);
  };

  const toggleLanguage = () => {
    setLanguage(language === 'EN' ? 'BN' : 'EN');
  };

  const t = (key: string, defaultText?: string): string => {
    if (translations[key] && translations[key][language]) {
      return translations[key][language];
    }
    return defaultText || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
