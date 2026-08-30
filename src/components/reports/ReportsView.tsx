import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  FileSpreadsheet,
  Download,
  Printer,
  Search,
  Calendar,
  Filter,
  Users,
  Smartphone,
  ShieldCheck,
  KeyRound,
  Clock,
  Laptop,
  Globe,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  MapPin,
  Copy,
  Check,
  Plus,
  X,
  UserCheck,
  Monitor,
  Tablet,
  Activity,
  Layers,
  Sparkles,
  CalendarDays
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { printTableReport } from '../../utils/printUtility';
import { DailyReportTab } from './DailyReportTab';
import { MonthlyReportTab } from './MonthlyReportTab';
import { YearlyReportTab } from './YearlyReportTab';
import { LoginFrequencyChart } from './LoginFrequencyChart';

interface ReportsViewProps {
  activeRoute?: string;
}

type ReportTab = 'daily' | 'monthly' | 'yearly' | 'sales' | 'purchase' | 'profit' | 'due' | 'imei' | 'login-history';

export const ReportsView: React.FC<ReportsViewProps> = ({ activeRoute }) => {
  const getTabFromRoute = (route?: string): ReportTab => {
    switch (route) {
      case 'rep-daily':
      case 'daily-report':
        return 'daily';
      case 'rep-monthly':
      case 'monthly-report':
        return 'monthly';
      case 'rep-yearly':
      case 'yearly-report':
        return 'yearly';
      case 'rep-purchase':
        return 'purchase';
      case 'rep-pnl':
        return 'profit';
      case 'rep-due':
        return 'due';
      case 'rep-imei':
        return 'imei';
      case 'rep-login-history':
      case 'rep-user-logins':
      case 'login-history':
        return 'login-history';
      case 'sales-report':
      case 'rep-sales':
      default:
        return 'daily';
    }
  };

  const [tab, setTab] = useState<ReportTab>(getTabFromRoute(activeRoute));
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY' | 'THIS_MONTH' | 'LAST_MONTH'>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [userFilter, setUserFilter] = useState<string>('ALL');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [copiedIp, setCopiedIp] = useState<string | null>(null);

  // Quick simulate modal
  const [isSimulateModalOpen, setIsSimulateModalOpen] = useState(false);
  const [simUserId, setSimUserId] = useState('usr-2');
  const [simStatus, setSimStatus] = useState<'Success' | 'Failed'>('Success');
  const [simMethod, setSimMethod] = useState<'Password' | 'Quick PIN' | 'Biometric / Fingerprint' | 'Master Session'>('Quick PIN');
  const [simIp, setSimIp] = useState('103.145.72.18');
  const [simDevice, setSimDevice] = useState('Windows 11 / POS Terminal Counter 2');
  const [simBranch, setSimBranch] = useState('Main Showroom (Multiplan Center)');
  const [dbVer, setDbVer] = useState(0);

  useEffect(() => {
    if (activeRoute) {
      setTab(getTabFromRoute(activeRoute));
    }
  }, [activeRoute]);

  useEffect(() => {
    const handleDbChange = () => setDbVer(v => v + 1);
    window.addEventListener('erp_database_updated', handleDbChange);
    return () => window.removeEventListener('erp_database_updated', handleDbChange);
  }, []);

  const metrics = ERPStore.getDashboardMetrics();
  const settings = ERPStore.getSettings();
  const invoices = ERPStore.getSaleInvoices();
  const purchases = ERPStore.getPurchaseInvoices();
  const customers = ERPStore.getCustomers();
  const suppliers = ERPStore.getSuppliers();
  const imeiRecords = ERPStore.getImeiRecords();
  const expenses = ERPStore.getExpenses();
  const users = ERPStore.getUsers();
  const loginLogs = ERPStore.getUserLoginHistory();

  // Helper for Date Filtering
  const isWithinDateFilter = (dateStr: string) => {
    if (dateFilter === 'ALL') return true;
    if (!dateStr) return false;
    const d = new Date(dateStr);
    const now = new Date();
    if (dateFilter === 'TODAY') {
      return d.toISOString().split('T')[0] === now.toISOString().split('T')[0];
    }
    if (dateFilter === 'THIS_MONTH') {
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }
    if (dateFilter === 'LAST_MONTH') {
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return d.getFullYear() === lastMonth.getFullYear() && d.getMonth() === lastMonth.getMonth();
    }
    return true;
  };

  // Helper for CSV Export
  const exportToCSV = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => `"${String(val ?? '').replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper to copy IP
  const handleCopyIp = (ip: string) => {
    const cleanIp = ip.split(' ')[0];
    navigator.clipboard.writeText(cleanIp);
    setCopiedIp(cleanIp);
    setTimeout(() => setCopiedIp(null), 2000);
  };

  // Handle Quick Record
  const handleSimulateLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const targetUser = users.find(u => u.id === simUserId);
    ERPStore.recordUserLogin({
      userId: simUserId,
      userName: targetUser?.name,
      userRole: targetUser?.role,
      ipAddress: simIp,
      device: simDevice,
      branch: simBranch,
      status: simStatus,
      loginMethod: simMethod,
      details: simStatus === 'Success'
        ? `Authenticated via ${simMethod} from ${simDevice}`
        : `Failed login attempt with incorrect credentials on ${simDevice}`
    });
    setIsSimulateModalOpen(false);
  };

  // Helper to pick device icon
  const getDeviceIcon = (deviceStr: string) => {
    const d = deviceStr.toLowerCase();
    if (d.includes('mobile') || d.includes('android') || d.includes('iphone') || d.includes('phone')) {
      return <Smartphone className="w-3.5 h-3.5 text-indigo-500" />;
    }
    if (d.includes('ipad') || d.includes('tablet')) {
      return <Tablet className="w-3.5 h-3.5 text-purple-500" />;
    }
    if (d.includes('pos') || d.includes('terminal') || d.includes('counter')) {
      return <Monitor className="w-3.5 h-3.5 text-blue-500" />;
    }
    return <Laptop className="w-3.5 h-3.5 text-slate-500" />;
  };

  // ================= 1. Sales Report Filtering =================
  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch =
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inv.customerPhone && inv.customerPhone.includes(searchTerm));
    const matchesDate = isWithinDateFilter(inv.date);
    const matchesStatus = statusFilter === 'ALL' || inv.paymentStatus === statusFilter;
    return matchesSearch && matchesDate && matchesStatus;
  });

  const totalSalesAmount = filteredInvoices.reduce((sum, i) => sum + i.grandTotal, 0);
  const totalSalesPaid = filteredInvoices.reduce((sum, i) => sum + i.paidAmount, 0);
  const totalSalesDue = filteredInvoices.reduce((sum, i) => sum + i.dueAmount, 0);

  // ================= 2. Purchase Report Filtering =================
  const filteredPurchases = purchases.filter(pur => {
    const matchesSearch =
      pur.purchaseNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pur.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (pur.supplierPhone && pur.supplierPhone.includes(searchTerm));
    const matchesDate = isWithinDateFilter(pur.date);
    const matchesStatus = statusFilter === 'ALL' || pur.paymentStatus === statusFilter;
    return matchesSearch && matchesDate && matchesStatus;
  });

  const totalPurchaseAmount = filteredPurchases.reduce((sum, p) => sum + p.grandTotal, 0);
  const totalPurchasePaid = filteredPurchases.reduce((sum, p) => sum + p.paidAmount, 0);
  const totalPurchaseDue = filteredPurchases.reduce((sum, p) => sum + p.dueAmount, 0);

  // ================= 3. P&L Report Calculations =================
  const filteredExpenses = expenses.filter(e => isWithinDateFilter(e.date));
  const totalExpensesAmount = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Expenses grouped by category
  const expenseCategories = filteredExpenses.reduce((acc, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
    return acc;
  }, {} as Record<string, number>);

  const grossProfit = totalSalesAmount - metrics.cogs;
  const netProfit = grossProfit - totalExpensesAmount;
  const grossMarginPercent = totalSalesAmount > 0 ? (grossProfit / totalSalesAmount) * 100 : 0;
  const netProfitPercent = totalSalesAmount > 0 ? (netProfit / totalSalesAmount) * 100 : 0;

  // ================= 4. Due Report Calculation =================
  const customerDues = customers.filter(c => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm);
    return matchesSearch && c.totalDue > 0;
  });

  const supplierDues = suppliers.filter(s => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.phone.includes(searchTerm);
    return matchesSearch && s.totalDue > 0;
  });

  const totalCustomerReceivables = customers.reduce((sum, c) => sum + c.totalDue, 0);
  const totalSupplierPayables = suppliers.reduce((sum, s) => sum + s.totalDue, 0);

  // ================= 5. IMEI Report Filtering =================
  const filteredImei = imeiRecords.filter(imei => {
    const matchesSearch =
      imei.imei1.toLowerCase().includes(searchTerm.toLowerCase()) ||
      imei.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (imei.customerName && imei.customerName.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === 'ALL' || imei.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const inStockImeiCount = imeiRecords.filter(i => i.status === 'IN_STOCK').length;
  const soldImeiCount = imeiRecords.filter(i => i.status === 'SOLD').length;
  const imeiValuation = imeiRecords
    .filter(i => i.status === 'IN_STOCK')
    .reduce((sum, i) => sum + i.purchasePrice, 0);

  // ================= 6. User Login History Filtering =================
  const filteredLoginLogs = loginLogs.filter(log => {
    const targetUser = users.find(u => u.id === log.userId);
    const term = searchTerm.toLowerCase().trim();
    const matchesSearch = !term || (
      log.userName.toLowerCase().includes(term) ||
      log.userRole.toLowerCase().includes(term) ||
      log.ipAddress.toLowerCase().includes(term) ||
      log.device.toLowerCase().includes(term) ||
      log.details.toLowerCase().includes(term) ||
      (log.branch && log.branch.toLowerCase().includes(term)) ||
      (targetUser && targetUser.email.toLowerCase().includes(term)) ||
      (targetUser && targetUser.phone && targetUser.phone.includes(term))
    );

    const matchesDate = isWithinDateFilter(log.timestamp);
    const matchesUser = userFilter === 'ALL' || log.userId === userFilter;
    const matchesRole = roleFilter === 'ALL' || log.userRole === roleFilter;
    
    let matchesStatus = true;
    if (statusFilter === 'Success') {
      matchesStatus = log.status === 'Success' || log.action === 'LOGIN';
    } else if (statusFilter === 'Failed') {
      matchesStatus = log.status === 'Failed' || log.action === 'FAILED_LOGIN';
    } else if (statusFilter === 'Warning') {
      matchesStatus = log.status === 'Warning' || log.action === 'ACCESS_REQUESTED';
    }

    return matchesSearch && matchesDate && matchesUser && matchesRole && matchesStatus;
  });

  const totalLoginEvents = filteredLoginLogs.length;
  const successfulLogins = filteredLoginLogs.filter(l => l.status === 'Success' || l.action === 'LOGIN').length;
  const failedLogins = filteredLoginLogs.filter(l => l.status === 'Failed' || l.action === 'FAILED_LOGIN').length;
  const uniqueUsersActive = new Set(filteredLoginLogs.map(l => l.userId)).size;
  const uniqueIpCount = new Set(filteredLoginLogs.map(l => l.ipAddress.split(' ')[0])).size;

  // Export Trigger
  const handleExportCSV = () => {
    if (tab === 'sales') {
      const headers = ['Invoice #', 'Date', 'Customer Name', 'Phone', 'Grand Total', 'Paid Amount', 'Due Amount', 'Payment Method', 'Status'];
      const rows = filteredInvoices.map(i => [
        i.invoiceNumber,
        i.date,
        i.customerName,
        i.customerPhone,
        i.grandTotal,
        i.paidAmount,
        i.dueAmount,
        i.paymentMethod,
        i.paymentStatus
      ]);
      exportToCSV('Sales_Report', headers, rows);
    } else if (tab === 'purchase') {
      const headers = ['Purchase #', 'Date', 'Supplier Name', 'Phone', 'Warehouse', 'Grand Total', 'Paid Amount', 'Due Amount', 'Status'];
      const rows = filteredPurchases.map(p => [
        p.purchaseNumber,
        p.date,
        p.supplierName,
        p.supplierPhone,
        p.warehouse,
        p.grandTotal,
        p.paidAmount,
        p.dueAmount,
        p.paymentStatus
      ]);
      exportToCSV('Purchase_Report', headers, rows);
    } else if (tab === 'profit') {
      const headers = ['Financial Line Item', 'Amount (BDT)'];
      const rows = [
        ['Gross Sales Revenue', totalSalesAmount],
        ['Cost of Goods Sold (COGS)', metrics.cogs],
        ['Gross Profit', grossProfit],
        ['Total Operating Expenses', totalExpensesAmount],
        ...Object.entries(expenseCategories).map(([cat, amt]) => [`  - Expense: ${cat}`, amt]),
        ['Net Operating Profit / (Loss)', netProfit]
      ];
      exportToCSV('Profit_Loss_Statement', headers, rows);
    } else if (tab === 'due') {
      const headers = ['Type', 'Name', 'Phone', 'Due Balance (BDT)'];
      const rows = [
        ...customerDues.map(c => ['Customer Receivable', c.name, c.phone, c.totalDue]),
        ...supplierDues.map(s => ['Supplier Payable', s.name, s.phone, s.totalDue])
      ];
      exportToCSV('Customer_Supplier_Due_Report', headers, rows);
    } else if (tab === 'imei') {
      const headers = ['IMEI / Serial #', 'Product Model', 'Status', 'Purchase Date', 'Purchase Cost', 'Selling Price', 'Customer Name', 'Sale Date'];
      const rows = filteredImei.map(i => [
        i.imei1,
        i.productName,
        i.status,
        i.purchaseDate,
        i.purchasePrice,
        i.sellingPrice || 0,
        i.customerName || 'N/A',
        i.saleDate || 'N/A'
      ]);
      exportToCSV('IMEI_Stock_Audit_Report', headers, rows);
    } else if (tab === 'login-history') {
      const headers = [
        'Timestamp',
        'Staff Name',
        'Role',
        'User Email',
        'IP Address',
        'Device / Browser',
        'Branch Location',
        'Auth Method',
        'Status',
        'Details'
      ];
      const rows = filteredLoginLogs.map(l => {
        const u = users.find(usr => usr.id === l.userId);
        return [
          l.timestamp,
          l.userName,
          l.userRole,
          u?.email || 'N/A',
          l.ipAddress,
          l.device,
          l.branch || u?.branch || 'Main Showroom',
          l.loginMethod || 'Password',
          l.status || (l.action === 'FAILED_LOGIN' ? 'Failed' : 'Success'),
          l.details
        ];
      });
      exportToCSV('User_Login_History_Audit_Report', headers, rows);
    }
  };

  const handlePrintReport = () => {
    const metaDate = dateFilter === 'ALL'
      ? 'All Time'
      : dateFilter === 'TODAY'
      ? 'Today'
      : dateFilter === 'THIS_MONTH'
      ? 'This Month'
      : 'Last Month';

    if (tab === 'sales') {
      printTableReport({
        title: 'Sales & Collection Summary Report',
        subtitle: `Generated for period: ${metaDate}`,
        companySettings: settings,
        metaInfo: [
          { label: 'Date Filter', value: metaDate },
          { label: 'Payment Status', value: statusFilter },
          { label: 'Total Invoices', value: `${filteredInvoices.length}` }
        ],
        summaryCards: [
          { label: 'Gross Sales Revenue', value: `${settings.currencySymbol} ${totalSalesAmount.toLocaleString()}` },
          { label: 'Total Collected', value: `${settings.currencySymbol} ${totalSalesPaid.toLocaleString()}` },
          { label: 'Accounts Receivable', value: `${settings.currencySymbol} ${totalSalesDue.toLocaleString()}` }
        ],
        headers: ['Invoice #', 'Date', 'Customer Name & Phone', 'Payment Mode', 'Total Amount', 'Paid Amount', 'Due Amount', 'Status'],
        alignments: ['left', 'left', 'left', 'left', 'right', 'right', 'right', 'center'],
        rows: filteredInvoices.map(i => [
          i.invoiceNumber,
          i.date,
          `${i.customerName} (${i.customerPhone || 'N/A'})`,
          i.paymentMethod,
          `${settings.currencySymbol} ${i.grandTotal.toLocaleString()}`,
          `${settings.currencySymbol} ${i.paidAmount.toLocaleString()}`,
          `${settings.currencySymbol} ${i.dueAmount.toLocaleString()}`,
          i.paymentStatus
        ]),
        orientation: 'landscape'
      });
    } else if (tab === 'purchase') {
      printTableReport({
        title: 'Purchase & Vendor Bills Audit',
        subtitle: `Generated for period: ${metaDate}`,
        companySettings: settings,
        metaInfo: [
          { label: 'Date Filter', value: metaDate },
          { label: 'Bill Status', value: statusFilter },
          { label: 'Total Purchase Orders', value: `${filteredPurchases.length}` }
        ],
        summaryCards: [
          { label: 'Gross Purchases', value: `${settings.currencySymbol} ${totalPurchaseAmount.toLocaleString()}` },
          { label: 'Disbursed Payments', value: `${settings.currencySymbol} ${totalPurchasePaid.toLocaleString()}` },
          { label: 'Accounts Payable', value: `${settings.currencySymbol} ${totalPurchaseDue.toLocaleString()}` }
        ],
        headers: ['PO Bill #', 'Date', 'Supplier / Vendor Name', 'Warehouse', 'Grand Total', 'Paid Amount', 'Due Amount', 'Status'],
        alignments: ['left', 'left', 'left', 'left', 'right', 'right', 'right', 'center'],
        rows: filteredPurchases.map(p => [
          p.purchaseNumber,
          p.date,
          `${p.supplierName} (${p.supplierPhone || 'N/A'})`,
          p.warehouse || 'Central Warehouse',
          `${settings.currencySymbol} ${p.grandTotal.toLocaleString()}`,
          `${settings.currencySymbol} ${p.paidAmount.toLocaleString()}`,
          `${settings.currencySymbol} ${p.dueAmount.toLocaleString()}`,
          p.paymentStatus
        ]),
        orientation: 'landscape'
      });
    } else if (tab === 'profit') {
      printTableReport({
        title: 'Profit & Loss Statement (Income Statement)',
        subtitle: `Financial Performance for period: ${metaDate}`,
        companySettings: settings,
        metaInfo: [
          { label: 'Accounting Period', value: metaDate },
          { label: 'Gross Margin Ratio', value: `${grossMarginPercent.toFixed(1)}%` },
          { label: 'Net Profit Margin', value: `${netProfitPercent.toFixed(1)}%` }
        ],
        summaryCards: [
          { label: 'Gross Revenue', value: `${settings.currencySymbol} ${totalSalesAmount.toLocaleString()}` },
          { label: 'Gross Profit', value: `${settings.currencySymbol} ${grossProfit.toLocaleString()}` },
          { label: 'Net Operating Profit', value: `${settings.currencySymbol} ${netProfit.toLocaleString()}` }
        ],
        headers: ['Financial Statement Line Item', 'Accounting Classification', 'Amount (BDT)'],
        alignments: ['left', 'left', 'right'],
        rows: [
          ['Gross Sales Revenue', 'Operating Revenue', `${settings.currencySymbol} ${totalSalesAmount.toLocaleString()}`],
          ['Less: Cost of Goods Sold (COGS)', 'Direct Product Cost', `(${settings.currencySymbol} ${metrics.cogs.toLocaleString()})`],
          ['= Gross Operating Profit', 'Gross Margin', `${settings.currencySymbol} ${grossProfit.toLocaleString()}`],
          ['Less: Total Operating Expenses', 'Operating Overhead', `(${settings.currencySymbol} ${totalExpensesAmount.toLocaleString()})`],
          ...Object.entries(expenseCategories).map(([cat, amt]) => [
            `  • Expense Category: ${cat}`,
            'Operating Overhead',
            `${settings.currencySymbol} ${amt.toLocaleString()}`
          ]),
          ['= NET OPERATING PROFIT / (LOSS)', 'Bottom Line Net Income', `${settings.currencySymbol} ${netProfit.toLocaleString()}`]
        ],
        orientation: 'portrait'
      });
    } else if (tab === 'due') {
      const allDues = [
        ...customerDues.map(c => ({ type: 'Customer (Receivable)', name: c.name, phone: c.phone || 'N/A', amount: c.totalDue })),
        ...supplierDues.map(s => ({ type: 'Supplier (Payable)', name: s.name, phone: s.phone || 'N/A', amount: s.totalDue }))
      ];

      printTableReport({
        title: 'Customer & Supplier Ledger Due Balances',
        subtitle: `Aged Outstanding Receivables and Vendor Payables`,
        companySettings: settings,
        metaInfo: [
          { label: 'Report Date', value: new Date().toLocaleDateString() },
          { label: 'Total Due Accounts', value: `${allDues.length}` }
        ],
        summaryCards: [
          { label: 'Customer Receivables', value: `${settings.currencySymbol} ${totalCustomerReceivables.toLocaleString()}` },
          { label: 'Supplier Payables', value: `${settings.currencySymbol} ${totalSupplierPayables.toLocaleString()}` },
          { label: 'Net Working Capital Due', value: `${settings.currencySymbol} ${(totalCustomerReceivables - totalSupplierPayables).toLocaleString()}` }
        ],
        headers: ['Account Classification', 'Party / Contact Name', 'Phone Contact', 'Outstanding Due Balance'],
        alignments: ['left', 'left', 'left', 'right'],
        rows: allDues.map(d => [
          d.type,
          d.name,
          d.phone,
          `${settings.currencySymbol} ${d.amount.toLocaleString()}`
        ]),
        orientation: 'portrait'
      });
    } else if (tab === 'imei') {
      printTableReport({
        title: 'IMEI / Serial Number Stock & Traceability Audit',
        subtitle: `Device Inventory Status & Sales History`,
        companySettings: settings,
        metaInfo: [
          { label: 'Status Filter', value: statusFilter },
          { label: 'Total Tracked Devices', value: `${filteredImei.length}` }
        ],
        summaryCards: [
          { label: 'In-Stock Devices', value: `${inStockImeiCount} Units` },
          { label: 'Sold Devices', value: `${soldImeiCount} Units` },
          { label: 'In-Stock Valuation', value: `${settings.currencySymbol} ${imeiValuation.toLocaleString()}` }
        ],
        headers: ['IMEI 1 / Serial #', 'Product Model', 'Stock Status', 'Purchase Date', 'Cost Price', 'Sale Price', 'Customer & Invoice', 'Sale Date'],
        alignments: ['left', 'left', 'center', 'left', 'right', 'right', 'left', 'left'],
        rows: filteredImei.map(i => [
          i.imei1,
          i.productName,
          i.status,
          i.purchaseDate || 'N/A',
          `${settings.currencySymbol} ${i.purchasePrice.toLocaleString()}`,
          i.sellingPrice ? `${settings.currencySymbol} ${i.sellingPrice.toLocaleString()}` : '-',
          i.customerName ? `${i.customerName} (${i.saleInvoiceId || ''})` : '-',
          i.saleDate || '-'
        ]),
        orientation: 'landscape'
      });
    } else if (tab === 'login-history') {
      printTableReport({
        title: 'User Login & Security Audit Trail',
        subtitle: `Security events and staff authentication sessions`,
        companySettings: settings,
        metaInfo: [
          { label: 'Total Events', value: `${filteredLoginLogs.length}` },
          { label: 'Audit Date', value: new Date().toLocaleDateString() }
        ],
        summaryCards: [
          { label: 'Total Logins', value: `${filteredLoginLogs.length} Events` },
          { label: 'Successful', value: `${filteredLoginLogs.filter(l => l.action === 'LOGIN' || l.status === 'Success').length}` },
          { label: 'Failed Alerts', value: `${filteredLoginLogs.filter(l => l.action === 'FAILED_LOGIN' || l.status === 'Failed').length}` }
        ],
        headers: ['Timestamp', 'Staff Name', 'Role', 'IP Address', 'Device', 'Branch', 'Method', 'Status', 'Details'],
        alignments: ['left', 'left', 'left', 'left', 'left', 'left', 'left', 'center', 'left'],
        rows: filteredLoginLogs.map(l => [
          l.timestamp,
          l.userName,
          l.userRole,
          l.ipAddress,
          l.device,
          l.branch || 'Main Showroom',
          l.loginMethod || 'Password',
          l.status || (l.action === 'FAILED_LOGIN' ? 'Failed' : 'Success'),
          l.details
        ]),
        orientation: 'landscape'
      });
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-blue-600" />
            Executive Reports & Analytics
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time Financial P&L, Sales Invoicing, Vendor Bills, IMEI Stock Audits & User Login Security Records
          </p>
        </div>

        <div className="flex items-center gap-2">
          {tab === 'login-history' && (
            <button
              onClick={() => setIsSimulateModalOpen(true)}
              className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-blue-200 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Record / Test Login
            </button>
          )}

          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-emerald-200 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-600" /> Export Excel/CSV
          </button>

          <button
            onClick={handlePrintReport}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-slate-900/10 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Print Report
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-2 sm:gap-4 text-xs font-bold overflow-x-auto pb-1">
        <button
          onClick={() => {
            setTab('daily');
            setSearchTerm('');
            setStatusFilter('ALL');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
            tab === 'daily'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Calendar className="w-4 h-4 text-blue-600" />
          Daily Audit Report
        </button>

        <button
          onClick={() => {
            setTab('monthly');
            setSearchTerm('');
            setStatusFilter('ALL');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
            tab === 'monthly'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CalendarDays className="w-4 h-4 text-indigo-600" />
          Monthly Financials
        </button>

        <button
          onClick={() => {
            setTab('yearly');
            setSearchTerm('');
            setStatusFilter('ALL');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
            tab === 'yearly'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4 text-emerald-600" />
          Yearly Statement
        </button>

        <button
          onClick={() => {
            setTab('sales');
            setSearchTerm('');
            setStatusFilter('ALL');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
            tab === 'sales'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Sales & Collection
        </button>

        <button
          onClick={() => {
            setTab('purchase');
            setSearchTerm('');
            setStatusFilter('ALL');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
            tab === 'purchase'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          Purchase & Vendor Bills
        </button>

        <button
          onClick={() => {
            setTab('profit');
            setSearchTerm('');
            setStatusFilter('ALL');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
            tab === 'profit'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Profit & Loss (P&L)
        </button>

        <button
          onClick={() => {
            setTab('due');
            setSearchTerm('');
            setStatusFilter('ALL');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
            tab === 'due'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          Customer & Supplier Due
        </button>

        <button
          onClick={() => {
            setTab('imei');
            setSearchTerm('');
            setStatusFilter('ALL');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
            tab === 'imei'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          IMEI Stock Audit
        </button>

        <button
          onClick={() => {
            setTab('login-history');
            setSearchTerm('');
            setStatusFilter('ALL');
            setUserFilter('ALL');
            setRoleFilter('ALL');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
            tab === 'login-history'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-blue-600" />
          User Login History
          <span className="ml-1 px-1.5 py-0.5 bg-blue-100 text-blue-700 text-[10px] rounded-full font-bold">
            {loginLogs.length}
          </span>
        </button>
      </div>

      {/* Specialized Comprehensive Reports */}
      {tab === 'daily' && <DailyReportTab />}
      {tab === 'monthly' && <MonthlyReportTab />}
      {tab === 'yearly' && <YearlyReportTab />}

      {/* Global Filter Bar */}
      {['sales', 'purchase', 'profit', 'due', 'imei', 'login-history'].includes(tab) && (
      <div className="flex flex-col lg:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder={
              tab === 'sales'
                ? 'Search invoice # or customer...'
                : tab === 'purchase'
                ? 'Search bill # or supplier...'
                : tab === 'due'
                ? 'Search customer or vendor name...'
                : tab === 'imei'
                ? 'Search IMEI # or handset model...'
                : 'Search user name, email, IP address, device...'
            }
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          {/* User selector for Login History */}
          {tab === 'login-history' && (
            <>
              <div className="flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-slate-400" />
                <select
                  value={userFilter}
                  onChange={e => setUserFilter(e.target.value)}
                  className="p-1.5 text-xs border border-slate-300 rounded-lg font-medium bg-slate-50 max-w-[150px]"
                >
                  <option value="ALL">All Staff Members</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-slate-400" />
                <select
                  value={roleFilter}
                  onChange={e => setRoleFilter(e.target.value)}
                  className="p-1.5 text-xs border border-slate-300 rounded-lg font-medium bg-slate-50"
                >
                  <option value="ALL">All Roles</option>
                  <option value="Super Admin">Super Admin</option>
                  <option value="Admin">Admin</option>
                  <option value="Manager">Manager</option>
                  <option value="Sales Staff">Sales Staff</option>
                  <option value="Accountant">Accountant</option>
                  <option value="Inventory Manager">Inventory Manager</option>
                </select>
              </div>
            </>
          )}

          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-slate-400" />
            <select
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value as any)}
              className="p-1.5 text-xs border border-slate-300 rounded-lg font-medium bg-slate-50"
            >
              <option value="ALL">All Time</option>
              <option value="TODAY">Today</option>
              <option value="THIS_MONTH">This Month</option>
              <option value="LAST_MONTH">Last Month</option>
            </select>
          </div>

          {(tab === 'sales' || tab === 'purchase' || tab === 'imei' || tab === 'login-history') && (
            <div className="flex items-center gap-1.5">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="p-1.5 text-xs border border-slate-300 rounded-lg font-medium bg-slate-50"
              >
                <option value="ALL">All Statuses</option>
                {tab === 'imei' ? (
                  <>
                    <option value="IN_STOCK">In Stock</option>
                    <option value="SOLD">Sold</option>
                    <option value="RETURNED">Returned</option>
                  </>
                ) : tab === 'login-history' ? (
                  <>
                    <option value="Success">Success Logins</option>
                    <option value="Failed">Failed Attempts</option>
                    <option value="Warning">Requests / Flags</option>
                  </>
                ) : (
                  <>
                    <option value="Paid">Paid</option>
                    <option value="Partial">Partial</option>
                    <option value="Unpaid">Unpaid</option>
                  </>
                )}
              </select>
            </div>
          )}
        </div>
      </div>
      )}

      {/* ================= TAB 1: SALES REPORT ================= */}
      {tab === 'sales' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Invoiced Sales</span>
              <span className="text-xl font-black text-slate-900 mt-1 block">
                {settings.currencySymbol} {totalSalesAmount.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block">{filteredInvoices.length} invoices generated</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">Payment Collected</span>
              <span className="text-xl font-black text-emerald-700 mt-1 block">
                {settings.currencySymbol} {totalSalesPaid.toLocaleString()}
              </span>
              <span className="text-[10px] text-emerald-600 font-semibold mt-1 block">Cash / Bank / Wallet</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-rose-500 uppercase tracking-wider block">Unpaid Customer Due</span>
              <span className="text-xl font-black text-rose-600 mt-1 block">
                {settings.currencySymbol} {totalSalesDue.toLocaleString()}
              </span>
              <span className="text-[10px] text-rose-500 font-semibold mt-1 block">Pending Collection</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Invoice #</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4 text-right">Grand Total ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 text-right">Paid ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 text-right">Due ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredInvoices.map(inv => (
                    <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-600">{inv.invoiceNumber}</td>
                      <td className="py-3.5 px-4 text-slate-600">{inv.date}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800">{inv.customerName}</div>
                        {inv.customerPhone && <div className="text-[10px] text-slate-400">{inv.customerPhone}</div>}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                        ৳ {inv.grandTotal.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-emerald-600">
                        ৳ {inv.paidAmount.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-rose-600">
                        ৳ {inv.dueAmount.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                            inv.paymentStatus === 'Paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : inv.paymentStatus === 'Partial'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {inv.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredInvoices.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-400 font-medium">
                        No sales invoices found matching filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: PURCHASE REPORT ================= */}
      {tab === 'purchase' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Vendor Purchases</span>
              <span className="text-xl font-black text-slate-900 mt-1 block">
                {settings.currencySymbol} {totalPurchaseAmount.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block">{filteredPurchases.length} bills recorded</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">Paid to Suppliers</span>
              <span className="text-xl font-black text-emerald-700 mt-1 block">
                {settings.currencySymbol} {totalPurchasePaid.toLocaleString()}
              </span>
              <span className="text-[10px] text-emerald-600 font-semibold mt-1 block">Cleared Bills</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-rose-500 uppercase tracking-wider block">Accounts Payable Due</span>
              <span className="text-xl font-black text-rose-600 mt-1 block">
                {settings.currencySymbol} {totalPurchaseDue.toLocaleString()}
              </span>
              <span className="text-[10px] text-rose-500 font-semibold mt-1 block">Pending Supplier Payment</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Purchase Bill #</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Supplier / Vendor</th>
                    <th className="py-3.5 px-4 text-right">Bill Total ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 text-right">Paid ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 text-right">Payable Due ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredPurchases.map(pur => (
                    <tr key={pur.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-600">{pur.purchaseNumber}</td>
                      <td className="py-3.5 px-4 text-slate-600">{pur.date}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-800">{pur.supplierName}</td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                        ৳ {pur.grandTotal.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-emerald-600">
                        ৳ {pur.paidAmount.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-rose-600">
                        ৳ {pur.dueAmount.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                            pur.paymentStatus === 'Paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : pur.paymentStatus === 'Partial'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {pur.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 3: PROFIT & LOSS (P&L) ================= */}
      {tab === 'profit' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Sales Revenue</span>
              <span className="text-xl font-black text-slate-900 mt-1 block">
                {settings.currencySymbol} {totalSalesAmount.toLocaleString()}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Cost of Goods (COGS)</span>
              <span className="text-xl font-black text-slate-700 mt-1 block">
                {settings.currencySymbol} {metrics.cogs.toLocaleString()}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">Gross Profit</span>
              <span className="text-xl font-black text-emerald-700 mt-1 block">
                {settings.currencySymbol} {grossProfit.toLocaleString()}
              </span>
              <span className="text-[10px] text-emerald-600 font-bold mt-1 block">{grossMarginPercent.toFixed(1)}% Gross Margin</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider block">Net Operating Profit</span>
              <span className={`text-xl font-black mt-1 block ${netProfit >= 0 ? 'text-blue-700' : 'text-rose-600'}`}>
                {settings.currencySymbol} {netProfit.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-500 font-bold mt-1 block">{netProfitPercent.toFixed(1)}% Net Margin</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5">
            <h3 className="font-bold text-slate-800 text-sm mb-3">Operating Expenses Breakdown</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {Object.entries(expenseCategories).map(([category, amount]) => (
                <div key={category} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-700">{category}</span>
                  <span className="text-xs font-mono font-bold text-rose-600">৳ {amount.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 4: CUSTOMER & SUPPLIER DUE ================= */}
      {tab === 'due' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">Total Customer Receivables</span>
              <span className="text-xl font-black text-emerald-700 mt-1 block">
                {settings.currencySymbol} {totalCustomerReceivables.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block">{customerDues.length} customers with outstanding balances</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider block">Total Supplier Payables</span>
              <span className="text-xl font-black text-rose-700 mt-1 block">
                {settings.currencySymbol} {totalSupplierPayables.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block">{supplierDues.length} vendors with pending payables</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Party Type</th>
                    <th className="py-3.5 px-4">Name</th>
                    <th className="py-3.5 px-4">Phone</th>
                    <th className="py-3.5 px-4 text-right">Outstanding Due ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {customerDues.map(c => (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold rounded-full">
                          Customer
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">{c.name}</td>
                      <td className="py-3.5 px-4 text-slate-600">{c.phone}</td>
                      <td className="py-3.5 px-4 text-right font-bold text-emerald-700">
                        ৳ {c.totalDue.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                          Receivable
                        </span>
                      </td>
                    </tr>
                  ))}
                  {supplierDues.map(s => (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold rounded-full">
                          Supplier
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">{s.name}</td>
                      <td className="py-3.5 px-4 text-slate-600">{s.phone}</td>
                      <td className="py-3.5 px-4 text-right font-bold text-rose-700">
                        ৳ {s.totalDue.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold rounded-full">
                          Payable Pending
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 5: IMEI STOCK AUDIT ================= */}
      {tab === 'imei' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider block">In Stock IMEI Handsets</span>
              <span className="text-xl font-black text-blue-900 mt-1 block">{inStockImeiCount} units</span>
              <span className="text-[10px] text-slate-500 mt-1 block">Available for sale</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">Sold IMEI Handsets</span>
              <span className="text-xl font-black text-emerald-700 mt-1 block">{soldImeiCount} units</span>
              <span className="text-[10px] text-emerald-600 font-semibold mt-1 block">In Customer Hands</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider block">IMEI Inventory Valuation</span>
              <span className="text-xl font-black text-indigo-900 mt-1 block">
                {settings.currencySymbol} {imeiValuation.toLocaleString()}
              </span>
              <span className="text-[10px] text-indigo-600 font-semibold mt-1 block">At Purchase Cost</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <th className="py-3.5 px-4">IMEI / Serial #</th>
                    <th className="py-3.5 px-4">Handset / Model</th>
                    <th className="py-3.5 px-4">Purchase Date</th>
                    <th className="py-3.5 px-4 text-right">Cost Price ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 text-right">Selling Price ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4">Customer Name</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredImei.map(i => (
                    <tr key={i.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{i.imei1}</td>
                      <td className="py-3.5 px-4 font-bold text-blue-900">{i.productName}</td>
                      <td className="py-3.5 px-4 text-slate-600">{i.purchaseDate}</td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-700">
                        ৳ {i.purchasePrice.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                        {i.sellingPrice ? `৳ ${i.sellingPrice.toLocaleString()}` : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {i.customerName || <span className="text-slate-400 italic">In Store Stock</span>}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                            i.status === 'IN_STOCK'
                              ? 'bg-blue-100 text-blue-800'
                              : i.status === 'SOLD'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {i.status === 'IN_STOCK' ? 'In Stock' : i.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredImei.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-400 font-medium">
                        No IMEI records found matching filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 6: USER LOGIN HISTORY REPORT ================= */}
      {tab === 'login-history' && (
        <div className="space-y-5">
          {/* 30-Day Login Frequency & Activity Pattern Visualizer */}
          <LoginFrequencyChart logs={loginLogs} users={users} />

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Logins Recorded</span>
                <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
                  <Activity className="w-4 h-4" />
                </div>
              </div>
              <span className="text-2xl font-black text-slate-900 mt-2 block">{totalLoginEvents}</span>
              <div className="flex items-center gap-1.5 mt-1 text-[10px] text-emerald-600 font-bold">
                <CheckCircle2 className="w-3 h-3" />
                <span>{successfulLogins} successful logins ({totalLoginEvents ? Math.round((successfulLogins / totalLoginEvents) * 100) : 100}%)</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Staff Users</span>
                <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <span className="text-2xl font-black text-indigo-900 mt-2 block">{uniqueUsersActive}</span>
              <span className="text-[10px] text-slate-500 font-medium mt-1 block">Out of {users.length} total staff accounts</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Unique IP Addresses</span>
                <div className="p-1.5 bg-purple-50 text-purple-600 rounded-lg">
                  <Globe className="w-4 h-4" />
                </div>
              </div>
              <span className="text-2xl font-black text-purple-900 mt-2 block">{uniqueIpCount}</span>
              <span className="text-[10px] text-purple-600 font-semibold mt-1 block">Showroom LAN & Remote VPN</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Failed / Flagged Logins</span>
                <div className="p-1.5 bg-rose-50 text-rose-600 rounded-lg">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              </div>
              <span className={`text-2xl font-black mt-2 block ${failedLogins > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                {failedLogins}
              </span>
              <span className="text-[10px] text-rose-500 font-semibold mt-1 block">
                {failedLogins === 0 ? 'Zero security alerts' : 'Incorrect PIN or password attempts'}
              </span>
            </div>
          </div>

          {/* User Login Audit Table */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">User Authentication & Login History Report</h3>
                  <p className="text-[11px] text-slate-500">Chronological audit trail of login timestamps, client IP addresses, workstations, and security events</p>
                </div>
              </div>

              <div className="text-xs text-slate-500 font-medium">
                Showing <strong className="text-slate-800">{filteredLoginLogs.length}</strong> of {loginLogs.length} authentication entries
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Staff Member & Role</th>
                    <th className="py-3.5 px-4">Login Timestamp</th>
                    <th className="py-3.5 px-4">IP Address & Network</th>
                    <th className="py-3.5 px-4">Device & Client</th>
                    <th className="py-3.5 px-4">Branch / Terminal</th>
                    <th className="py-3.5 px-4">Auth Method</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4">Details / Trigger</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredLoginLogs.map(log => {
                    const u = users.find(usr => usr.id === log.userId);
                    const cleanIp = log.ipAddress.split(' ')[0];
                    const isCopied = copiedIp === cleanIp;
                    const isSuccess = log.status === 'Success' || log.action === 'LOGIN';
                    const isFailed = log.status === 'Failed' || log.action === 'FAILED_LOGIN';
                    const isSuperAdmin = log.userRole === 'Super Admin';

                    return (
                      <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                        {/* User info */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            {u?.avatar ? (
                              <img
                                src={u.avatar}
                                alt={log.userName}
                                className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
                                {log.userName.substring(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-900">{log.userName}</span>
                                {isSuperAdmin && (
                                  <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 text-[9px] font-extrabold rounded-sm uppercase tracking-wide">
                                    Master
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span
                                  className={`px-1.5 py-0.2 text-[9px] font-bold rounded-sm ${
                                    isSuperAdmin
                                      ? 'bg-purple-100 text-purple-800'
                                      : log.userRole === 'Admin'
                                      ? 'bg-blue-100 text-blue-800'
                                      : log.userRole === 'Manager'
                                      ? 'bg-indigo-100 text-indigo-800'
                                      : log.userRole === 'Accountant'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {log.userRole}
                                </span>
                                {u?.email && <span className="text-[10px] text-slate-400 truncate max-w-[130px]">{u.email}</span>}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Timestamp */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-slate-800 font-semibold">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{log.timestamp}</span>
                          </div>
                        </td>

                        {/* IP Address */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200/80 text-[11px]">
                              {cleanIp}
                            </span>
                            <button
                              onClick={() => handleCopyIp(log.ipAddress)}
                              title="Copy IP Address"
                              className="p-1 text-slate-400 hover:text-blue-600 rounded-md transition-colors cursor-pointer"
                            >
                              {isCopied ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>

                        {/* Device / Client */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-slate-700">
                            {getDeviceIcon(log.device)}
                            <span className="font-medium truncate max-w-[160px]" title={log.device}>
                              {log.device}
                            </span>
                          </div>
                        </td>

                        {/* Branch / Terminal */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate max-w-[140px]" title={log.branch || u?.branch || 'Main Showroom'}>
                              {log.branch || u?.branch || 'Main Showroom'}
                            </span>
                          </div>
                        </td>

                        {/* Authentication Method */}
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-semibold rounded-md border border-slate-200/80">
                            {log.loginMethod || 'Password'}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 text-center">
                          {isSuccess ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                              <CheckCircle2 className="w-3 h-3" /> Success
                            </span>
                          ) : isFailed ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-rose-100 text-rose-800 text-[10px] font-bold rounded-full">
                              <XCircle className="w-3 h-3" /> Failed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold rounded-full">
                              <AlertTriangle className="w-3 h-3" /> Warning
                            </span>
                          )}
                        </td>

                        {/* Details */}
                        <td className="py-3.5 px-4 text-slate-600 text-[11px] max-w-[200px] truncate" title={log.details}>
                          {log.details}
                        </td>
                      </tr>
                    );
                  })}

                  {filteredLoginLogs.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center py-10 text-slate-400 font-medium">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <ShieldCheck className="w-8 h-8 text-slate-300" />
                          <p>No user login history records found matching your filters.</p>
                          <button
                            onClick={() => {
                              setSearchTerm('');
                              setUserFilter('ALL');
                              setRoleFilter('ALL');
                              setStatusFilter('ALL');
                              setDateFilter('ALL');
                            }}
                            className="text-xs text-blue-600 font-bold hover:underline cursor-pointer"
                          >
                            Clear all filters
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Record / Simulate Login Modal */}
      {isSimulateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-blue-100 text-blue-600 rounded-lg">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Record / Test Login Event</h3>
                  <p className="text-[11px] text-slate-500">Add a live user authentication entry to the login history audit report</p>
                </div>
              </div>
              <button
                onClick={() => setIsSimulateModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSimulateLogin} className="p-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Staff User</label>
                <select
                  value={simUserId}
                  onChange={e => {
                    setSimUserId(e.target.value);
                    const u = users.find(usr => usr.id === e.target.value);
                    if (u?.branch) setSimBranch(u.branch);
                  }}
                  className="w-full p-2 border border-slate-300 rounded-lg font-medium bg-slate-50"
                >
                  {users.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role}) - {u.branch}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Auth Result / Status</label>
                  <select
                    value={simStatus}
                    onChange={e => setSimStatus(e.target.value as any)}
                    className="w-full p-2 border border-slate-300 rounded-lg font-medium bg-slate-50"
                  >
                    <option value="Success">Success (Authenticated)</option>
                    <option value="Failed">Failed Attempt (Wrong PIN/Pass)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Authentication Method</label>
                  <select
                    value={simMethod}
                    onChange={e => setSimMethod(e.target.value as any)}
                    className="w-full p-2 border border-slate-300 rounded-lg font-medium bg-slate-50"
                  >
                    <option value="Quick PIN">Quick PIN (POS Terminal)</option>
                    <option value="Password">Password & Email</option>
                    <option value="Master Session">Master Session</option>
                    <option value="Biometric / Fingerprint">Biometric / Fingerprint</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">IP Address</label>
                <input
                  type="text"
                  value={simIp}
                  onChange={e => setSimIp(e.target.value)}
                  placeholder="e.g. 103.145.72.18"
                  className="w-full p-2 border border-slate-300 rounded-lg font-mono"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Device / Client Workstation</label>
                <input
                  type="text"
                  value={simDevice}
                  onChange={e => setSimDevice(e.target.value)}
                  placeholder="e.g. Windows 11 / POS Terminal Counter 2"
                  className="w-full p-2 border border-slate-300 rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Branch / Showroom</label>
                <input
                  type="text"
                  value={simBranch}
                  onChange={e => setSimBranch(e.target.value)}
                  placeholder="e.g. Main Showroom (Multiplan Center)"
                  className="w-full p-2 border border-slate-300 rounded-lg"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsSimulateModalOpen(false)}
                  className="px-3.5 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md shadow-blue-600/20 transition-all cursor-pointer"
                >
                  Record Login Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
