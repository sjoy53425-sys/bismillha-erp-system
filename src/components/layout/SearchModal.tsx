import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  X,
  Smartphone,
  FileText,
  Package,
  Users,
  Building2,
  Calendar,
  Filter,
  DollarSign,
  TrendingDown,
  RotateCcw,
  ArrowRight,
  ChevronDown,
  Tag,
  Clock,
  Sparkles,
  SlidersHorizontal,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Hash,
  Layers,
  ArrowUpDown,
  BookOpen,
  Receipt,
  ShoppingBag,
  CreditCard,
  Briefcase
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { useLanguage } from '../../context/LanguageContext';
import {
  SaleInvoice,
  PurchaseInvoice,
  SalesReturn,
  Expense,
  Transaction,
  ImeiRecord,
  Product,
  Customer,
  Supplier,
  DateFilterType
} from '../../types';

export type SearchDocumentType =
  | 'all'
  | 'invoice'
  | 'purchase'
  | 'return'
  | 'expense'
  | 'transaction'
  | 'imei'
  | 'product'
  | 'customer'
  | 'supplier';

export type SearchDatePreset =
  | 'all'
  | 'today'
  | 'yesterday'
  | 'last7days'
  | 'thisMonth'
  | 'thisYear'
  | 'custom';

export type SearchStatusFilter = 'all' | 'paid' | 'partial' | 'due' | 'in_stock' | 'sold';

export type SearchSortOption = 'relevance' | 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: string) => void;
  onSelectInvoice: (invoiceId: string) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onSelectInvoice
}) => {
  const { language } = useLanguage();
  const isBN = language === 'BN';

  // Input & Filter States
  const [query, setQuery] = useState('');
  const [docType, setDocType] = useState<SearchDocumentType>('all');
  const [datePreset, setDatePreset] = useState<SearchDatePreset>('all');
  const [customFromDate, setCustomFromDate] = useState('');
  const [customToDate, setCustomToDate] = useState('');
  const [statusFilter, setStatusFilter] = useState<SearchStatusFilter>('all');
  const [minAmount, setMinAmount] = useState<string>('');
  const [maxAmount, setMaxAmount] = useState<string>('');
  const [sortBy, setSortBy] = useState<SearchSortOption>('relevance');

  // UI state toggles
  const [showAdvancedPanel, setShowAdvancedPanel] = useState(false);
  const [showSyntaxHelper, setShowSyntaxHelper] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);

  const inputRef = useRef<HTMLInputElement>(null);
  const resultsContainerRef = useRef<HTMLDivElement>(null);

  // Focus on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } else {
      setQuery('');
      setDocType('all');
      setDatePreset('all');
      setCustomFromDate('');
      setCustomToDate('');
      setStatusFilter('all');
      setMinAmount('');
      setMaxAmount('');
      setSortBy('relevance');
      setShowAdvancedPanel(false);
      setShowSyntaxHelper(false);
      setSelectedIndex(-1);
    }
  }, [isOpen]);

  // Global keydown handler for Escape & shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Parse inline query parameters from search string (e.g., "type:invoice status:paid min:5000 iPhone")
  const parsedSearch = useMemo(() => {
    let cleanQuery = query;
    let extractedDocType: SearchDocumentType | null = null;
    let extractedStatus: SearchStatusFilter | null = null;
    let extractedMinAmount: number | null = null;
    let extractedMaxAmount: number | null = null;
    let extractedDatePreset: SearchDatePreset | null = null;

    // Match type:...
    const typeMatch = cleanQuery.match(/(?:type|doc|is):([a-zA-Z]+)/i);
    if (typeMatch) {
      const val = typeMatch[1].toLowerCase();
      if (val === 'invoice' || val === 'inv' || val === 'sale' || val === 'sales') extractedDocType = 'invoice';
      else if (val === 'purchase' || val === 'po' || val === 'bill' || val === 'pur') extractedDocType = 'purchase';
      else if (val === 'return' || val === 'ret' || val === 'refund') extractedDocType = 'return';
      else if (val === 'expense' || val === 'exp' || val === 'cost') extractedDocType = 'expense';
      else if (val === 'tx' || val === 'transaction' || val === 'journal' || val === 'jv') extractedDocType = 'transaction';
      else if (val === 'imei' || val === 'serial') extractedDocType = 'imei';
      else if (val === 'product' || val === 'prod' || val === 'item' || val === 'stock') extractedDocType = 'product';
      else if (val === 'customer' || val === 'cust' || val === 'client') extractedDocType = 'customer';
      else if (val === 'supplier' || val === 'sup' || val === 'vendor') extractedDocType = 'supplier';
      cleanQuery = cleanQuery.replace(typeMatch[0], '');
    }

    // Match status:...
    const statusMatch = cleanQuery.match(/status:([a-zA-Z_]+)/i);
    if (statusMatch) {
      const val = statusMatch[1].toLowerCase();
      if (val === 'paid') extractedStatus = 'paid';
      else if (val === 'partial') extractedStatus = 'partial';
      else if (val === 'due' || val === 'unpaid' || val === 'overdue') extractedStatus = 'due';
      else if (val === 'in_stock' || val === 'instock' || val === 'stock') extractedStatus = 'in_stock';
      else if (val === 'sold') extractedStatus = 'sold';
      cleanQuery = cleanQuery.replace(statusMatch[0], '');
    }

    // Match min:... or amount:>...
    const minMatch = cleanQuery.match(/(?:min|amount>|gt:)(\d+)/i);
    if (minMatch) {
      extractedMinAmount = Number(minMatch[1]);
      cleanQuery = cleanQuery.replace(minMatch[0], '');
    }

    // Match max:... or amount:<...
    const maxMatch = cleanQuery.match(/(?:max|amount<|lt:)(\d+)/i);
    if (maxMatch) {
      extractedMaxAmount = Number(maxMatch[1]);
      cleanQuery = cleanQuery.replace(maxMatch[0], '');
    }

    // Match date:...
    const dateMatch = cleanQuery.match(/date:([a-zA-Z0-9_-]+)/i);
    if (dateMatch) {
      const val = dateMatch[1].toLowerCase();
      if (val === 'today') extractedDatePreset = 'today';
      else if (val === 'yesterday') extractedDatePreset = 'yesterday';
      else if (val === 'week' || val === '7days') extractedDatePreset = 'last7days';
      else if (val === 'month' || val === '30days') extractedDatePreset = 'thisMonth';
      else if (val === 'year') extractedDatePreset = 'thisYear';
      cleanQuery = cleanQuery.replace(dateMatch[0], '');
    }

    return {
      text: cleanQuery.trim().toLowerCase(),
      effectiveDocType: extractedDocType || docType,
      effectiveStatus: extractedStatus || statusFilter,
      effectiveMinAmount: extractedMinAmount !== null ? extractedMinAmount : (minAmount ? Number(minAmount) : null),
      effectiveMaxAmount: extractedMaxAmount !== null ? extractedMaxAmount : (maxAmount ? Number(maxAmount) : null),
      effectiveDatePreset: extractedDatePreset || datePreset
    };
  }, [query, docType, statusFilter, minAmount, maxAmount, datePreset]);

  // Date range verification helper
  const isDateInRange = (dateStr?: string): boolean => {
    if (!dateStr) return true;
    const { effectiveDatePreset } = parsedSearch;
    if (effectiveDatePreset === 'all') return true;

    const target = new Date(dateStr);
    if (isNaN(target.getTime())) return true;

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (effectiveDatePreset === 'today') {
      const d = new Date(target.getFullYear(), target.getMonth(), target.getDate());
      return d.getTime() === today.getTime();
    }

    if (effectiveDatePreset === 'yesterday') {
      const yest = new Date(today);
      yest.setDate(today.getDate() - 1);
      const d = new Date(target.getFullYear(), target.getMonth(), target.getDate());
      return d.getTime() === yest.getTime();
    }

    if (effectiveDatePreset === 'last7days') {
      const sevenDaysAgo = new Date(today);
      sevenDaysAgo.setDate(today.getDate() - 7);
      return target >= sevenDaysAgo && target <= now;
    }

    if (effectiveDatePreset === 'thisMonth') {
      return target.getFullYear() === now.getFullYear() && target.getMonth() === now.getMonth();
    }

    if (effectiveDatePreset === 'thisYear') {
      return target.getFullYear() === now.getFullYear();
    }

    if (effectiveDatePreset === 'custom') {
      if (customFromDate && new Date(dateStr) < new Date(customFromDate + 'T00:00:00')) {
        return false;
      }
      if (customToDate && new Date(dateStr) > new Date(customToDate + 'T23:59:59')) {
        return false;
      }
      return true;
    }

    return true;
  };

  // Amount in range helper
  const isAmountInRange = (amount?: number): boolean => {
    if (amount === undefined || amount === null) return true;
    const { effectiveMinAmount, effectiveMaxAmount } = parsedSearch;
    if (effectiveMinAmount !== null && amount < effectiveMinAmount) return false;
    if (effectiveMaxAmount !== null && amount > effectiveMaxAmount) return false;
    return true;
  };

  // Unified Search Results Query Engine
  const searchResults = useMemo(() => {
    const { text, effectiveDocType, effectiveStatus } = parsedSearch;
    const hasQueryOrFilters =
      text.length > 0 ||
      effectiveDocType !== 'all' ||
      effectiveStatus !== 'all' ||
      parsedSearch.effectiveMinAmount !== null ||
      parsedSearch.effectiveMaxAmount !== null ||
      parsedSearch.effectiveDatePreset !== 'all';

    if (!hasQueryOrFilters) {
      return {
        invoices: [],
        purchases: [],
        returns: [],
        expenses: [],
        transactions: [],
        imeis: [],
        products: [],
        customers: [],
        suppliers: [],
        totalCount: 0
      };
    }

    // 1. Sales Invoices
    let invoices: SaleInvoice[] = [];
    if (effectiveDocType === 'all' || effectiveDocType === 'invoice') {
      invoices = ERPStore.getSaleInvoices().filter(inv => {
        // Date filter
        if (!isDateInRange(inv.date)) return false;

        // Amount filter
        if (!isAmountInRange(inv.grandTotal)) return false;

        // Status filter
        if (effectiveStatus === 'paid' && inv.paymentStatus !== 'Paid') return false;
        if (effectiveStatus === 'partial' && inv.paymentStatus !== 'Partial') return false;
        if (effectiveStatus === 'due' && inv.paymentStatus !== 'Unpaid' && inv.paymentStatus !== 'Partial') return false;

        // Text query
        if (!text) return true;
        const matchesNumber = inv.invoiceNumber ? inv.invoiceNumber.toLowerCase().includes(text) : false;
        const matchesCustomer = inv.customerName ? inv.customerName.toLowerCase().includes(text) : false;
        const matchesPhone = inv.customerPhone ? inv.customerPhone.toLowerCase().includes(text) : false;
        const matchesSalesperson = inv.salesperson ? inv.salesperson.toLowerCase().includes(text) : false;
        const matchesItems = inv.items?.some(
          it =>
            (it.productName ? it.productName.toLowerCase().includes(text) : false) ||
            (it.sku ? it.sku.toLowerCase().includes(text) : false) ||
            (it.imei1 ? it.imei1.toLowerCase().includes(text) : false)
        );
        const matchesNotes = inv.notes ? inv.notes.toLowerCase().includes(text) : false;

        return matchesNumber || matchesCustomer || matchesPhone || matchesSalesperson || matchesItems || matchesNotes;
      });
    }

    // 2. Purchase Invoices / Orders
    let purchases: PurchaseInvoice[] = [];
    if (effectiveDocType === 'all' || effectiveDocType === 'purchase') {
      purchases = ERPStore.getPurchaseInvoices().filter(pur => {
        if (!isDateInRange(pur.date)) return false;
        if (!isAmountInRange(pur.grandTotal)) return false;

        if (effectiveStatus === 'paid' && pur.paymentStatus !== 'Paid') return false;
        if (effectiveStatus === 'partial' && pur.paymentStatus !== 'Partial') return false;
        if (effectiveStatus === 'due' && pur.paymentStatus !== 'Unpaid' && pur.paymentStatus !== 'Partial') return false;

        if (!text) return true;
        const matchesNumber = pur.purchaseNumber ? pur.purchaseNumber.toLowerCase().includes(text) : false;
        const matchesSupplier = pur.supplierName ? pur.supplierName.toLowerCase().includes(text) : false;
        const matchesPhone = pur.supplierPhone ? pur.supplierPhone.toLowerCase().includes(text) : false;
        const matchesItems = pur.items?.some(
          it =>
            (it.productName ? it.productName.toLowerCase().includes(text) : false) ||
            (it.sku ? it.sku.toLowerCase().includes(text) : false) ||
            it.imeis?.some(
              im =>
                (im.imei1 ? im.imei1.toLowerCase().includes(text) : false) ||
                (im.imei2 ? im.imei2.toLowerCase().includes(text) : false) ||
                (im.serialNumber ? im.serialNumber.toLowerCase().includes(text) : false)
            )
        );
        const matchesNotes = pur.notes ? pur.notes.toLowerCase().includes(text) : false;

        return matchesNumber || matchesSupplier || matchesPhone || matchesItems || matchesNotes;
      });
    }

    // 3. Sales Returns
    let returns: SalesReturn[] = [];
    if (effectiveDocType === 'all' || effectiveDocType === 'return') {
      returns = ERPStore.getSalesReturns().filter(ret => {
        if (!isDateInRange(ret.date)) return false;
        if (!isAmountInRange(ret.refundAmount)) return false;

        if (!text) return true;
        const matchesNumber = ret.returnNumber.toLowerCase().includes(text);
        const matchesInv = ret.invoiceNumber.toLowerCase().includes(text);
        const matchesCust = ret.customerName.toLowerCase().includes(text);
        const matchesProd = ret.productName.toLowerCase().includes(text);
        const matchesImei = ret.imei1 ? ret.imei1.toLowerCase().includes(text) : false;
        const matchesReason = ret.reason ? ret.reason.toLowerCase().includes(text) : false;

        return matchesNumber || matchesInv || matchesCust || matchesProd || matchesImei || matchesReason;
      });
    }

    // 4. Expenses
    let expenses: Expense[] = [];
    if (effectiveDocType === 'all' || effectiveDocType === 'expense') {
      expenses = ERPStore.getExpenses().filter(exp => {
        if (!isDateInRange(exp.date)) return false;
        if (!isAmountInRange(exp.amount)) return false;

        if (!text) return true;
        const matchesNumber = exp.expenseNumber.toLowerCase().includes(text);
        const matchesCat = exp.category.toLowerCase().includes(text);
        const matchesAccount = exp.accountName.toLowerCase().includes(text);
        const matchesPayee = exp.payee ? exp.payee.toLowerCase().includes(text) : false;
        const matchesDesc = exp.description ? exp.description.toLowerCase().includes(text) : false;

        return matchesNumber || matchesCat || matchesAccount || matchesPayee || matchesDesc;
      });
    }

    // 5. Financial Transactions
    let transactions: Transaction[] = [];
    if (effectiveDocType === 'all' || effectiveDocType === 'transaction') {
      transactions = ERPStore.getTransactions().filter(tx => {
        if (!isDateInRange(tx.date)) return false;
        if (!isAmountInRange(tx.amount)) return false;

        if (!text) return true;
        const matchesNumber = tx.transactionNumber.toLowerCase().includes(text);
        const matchesAccount = tx.accountName.toLowerCase().includes(text);
        const matchesType = tx.type.toLowerCase().includes(text);
        const matchesRef = tx.reference ? tx.reference.toLowerCase().includes(text) : false;
        const matchesPayee = tx.payeeOrPayer ? tx.payeeOrPayer.toLowerCase().includes(text) : false;
        const matchesDesc = tx.description ? tx.description.toLowerCase().includes(text) : false;

        return matchesNumber || matchesAccount || matchesType || matchesRef || matchesPayee || matchesDesc;
      });
    }

    // 6. IMEI Records
    let imeis: ImeiRecord[] = [];
    if (effectiveDocType === 'all' || effectiveDocType === 'imei') {
      imeis = ERPStore.getImeiRecords().filter(im => {
        if (!isDateInRange(im.saleDate || im.purchaseDate)) return false;
        if (!isAmountInRange(im.sellingPrice || im.purchasePrice)) return false;

        if (effectiveStatus === 'in_stock' && im.status !== 'IN_STOCK') return false;
        if (effectiveStatus === 'sold' && im.status !== 'SOLD') return false;

        if (!text) return true;
        const matchesImei1 = im.imei1.toLowerCase().includes(text);
        const matchesImei2 = im.imei2 ? im.imei2.toLowerCase().includes(text) : false;
        const matchesSerial = im.serialNumber ? im.serialNumber.toLowerCase().includes(text) : false;
        const matchesProd = im.productName.toLowerCase().includes(text);
        const matchesBrand = im.brandName ? im.brandName.toLowerCase().includes(text) : false;
        const matchesCust = im.customerName ? im.customerName.toLowerCase().includes(text) : false;
        const matchesSupp = im.supplierName ? im.supplierName.toLowerCase().includes(text) : false;
        const matchesInv = im.saleInvoiceId ? im.saleInvoiceId.toLowerCase().includes(text) : false;
        const matchesPur = im.purchaseInvoiceId ? im.purchaseInvoiceId.toLowerCase().includes(text) : false;

        return (
          matchesImei1 ||
          matchesImei2 ||
          matchesSerial ||
          matchesProd ||
          matchesBrand ||
          matchesCust ||
          matchesSupp ||
          matchesInv ||
          matchesPur
        );
      });
    }

    // 7. Products & Stock
    let products: Product[] = [];
    if (effectiveDocType === 'all' || effectiveDocType === 'product') {
      products = ERPStore.getProducts().filter(prod => {
        if (!isDateInRange(prod.createdAt)) return false;
        if (!isAmountInRange(prod.sellingPrice)) return false;

        if (effectiveStatus === 'in_stock' && prod.stockQuantity <= 0) return false;
        if (effectiveStatus === 'due' && prod.stockQuantity > prod.minStockAlert) return false; // low stock filter

        if (!text) return true;
        const matchesName = prod.name.toLowerCase().includes(text);
        const matchesSku = prod.sku.toLowerCase().includes(text);
        const matchesBrand = prod.brandName ? prod.brandName.toLowerCase().includes(text) : false;
        const matchesCat = prod.categoryName ? prod.categoryName.toLowerCase().includes(text) : false;
        const matchesColor = prod.color ? prod.color.toLowerCase().includes(text) : false;

        return matchesName || matchesSku || matchesBrand || matchesCat || matchesColor;
      });
    }

    // 8. Customers
    let customers: Customer[] = [];
    if (effectiveDocType === 'all' || effectiveDocType === 'customer') {
      customers = ERPStore.getCustomers().filter(cust => {
        if (!isDateInRange(cust.createdAt)) return false;
        if (!isAmountInRange(cust.totalSales)) return false;

        if (effectiveStatus === 'due' && (cust.totalDue || 0) <= 0) return false;
        if (effectiveStatus === 'paid' && (cust.totalDue || 0) > 0) return false;

        if (!text) return true;
        const matchesName = cust.name.toLowerCase().includes(text);
        const matchesCode = cust.customerId ? cust.customerId.toLowerCase().includes(text) : false;
        const matchesPhone = cust.phone ? cust.phone.includes(text) : false;
        const matchesEmail = cust.email ? cust.email.toLowerCase().includes(text) : false;
        const matchesAddress = cust.address ? cust.address.toLowerCase().includes(text) : false;
        const matchesCompany = cust.company ? cust.company.toLowerCase().includes(text) : false;

        return matchesName || matchesCode || matchesPhone || matchesEmail || matchesAddress || matchesCompany;
      });
    }

    // 9. Suppliers
    let suppliers: Supplier[] = [];
    if (effectiveDocType === 'all' || effectiveDocType === 'supplier') {
      suppliers = ERPStore.getSuppliers().filter(supp => {
        if (!isDateInRange(supp.createdAt)) return false;
        if (!isAmountInRange(supp.totalPurchases)) return false;

        if (effectiveStatus === 'due' && (supp.totalDue || 0) <= 0) return false;

        if (!text) return true;
        const matchesName = supp.name.toLowerCase().includes(text);
        const matchesCode = supp.supplierId ? supp.supplierId.toLowerCase().includes(text) : false;
        const matchesPhone = supp.phone ? supp.phone.includes(text) : false;
        const matchesEmail = supp.email ? supp.email.toLowerCase().includes(text) : false;
        const matchesCompany = supp.company ? supp.company.toLowerCase().includes(text) : false;

        return matchesName || matchesCode || matchesPhone || matchesEmail || matchesCompany;
      });
    }

    // Apply Sorting
    if (sortBy === 'date_desc') {
      invoices.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      purchases.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      returns.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      expenses.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } else if (sortBy === 'date_asc') {
      invoices.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      purchases.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      returns.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      expenses.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      transactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    } else if (sortBy === 'amount_desc') {
      invoices.sort((a, b) => b.grandTotal - a.grandTotal);
      purchases.sort((a, b) => b.grandTotal - a.grandTotal);
      expenses.sort((a, b) => b.amount - a.amount);
      returns.sort((a, b) => b.refundAmount - a.refundAmount);
    } else if (sortBy === 'amount_asc') {
      invoices.sort((a, b) => a.grandTotal - b.grandTotal);
      purchases.sort((a, b) => a.grandTotal - b.grandTotal);
      expenses.sort((a, b) => a.amount - b.amount);
      returns.sort((a, b) => a.refundAmount - b.refundAmount);
    }

    const totalCount =
      invoices.length +
      purchases.length +
      returns.length +
      expenses.length +
      transactions.length +
      imeis.length +
      products.length +
      customers.length +
      suppliers.length;

    return {
      invoices,
      purchases,
      returns,
      expenses,
      transactions,
      imeis,
      products,
      customers,
      suppliers,
      totalCount
    };
  }, [parsedSearch, customFromDate, customToDate, sortBy]);

  // Flattened list for keyboard navigation
  const flattenedResults = useMemo(() => {
    const list: { type: string; id: string; action: () => void }[] = [];
    searchResults.invoices.forEach(inv => {
      list.push({
        type: 'invoice',
        id: inv.id,
        action: () => {
          onClose();
          onSelectInvoice(inv.id);
        }
      });
    });
    searchResults.purchases.forEach(pur => {
      list.push({
        type: 'purchase',
        id: pur.id,
        action: () => {
          onClose();
          onNavigate('purchase-bills');
        }
      });
    });
    searchResults.returns.forEach(ret => {
      list.push({
        type: 'return',
        id: ret.id,
        action: () => {
          onClose();
          onNavigate('sales-return');
        }
      });
    });
    searchResults.expenses.forEach(exp => {
      list.push({
        type: 'expense',
        id: exp.id,
        action: () => {
          onClose();
          onNavigate('acc-expense');
        }
      });
    });
    searchResults.transactions.forEach(tx => {
      list.push({
        type: 'transaction',
        id: tx.id,
        action: () => {
          onClose();
          onNavigate('acc-journal');
        }
      });
    });
    searchResults.imeis.forEach(im => {
      list.push({
        type: 'imei',
        id: im.id,
        action: () => {
          onClose();
          onNavigate('inv-imei');
        }
      });
    });
    searchResults.products.forEach(p => {
      list.push({
        type: 'product',
        id: p.id,
        action: () => {
          onClose();
          onNavigate('prod-list');
        }
      });
    });
    searchResults.customers.forEach(c => {
      list.push({
        type: 'customer',
        id: c.id,
        action: () => {
          onClose();
          onNavigate('sales-customer');
        }
      });
    });
    searchResults.suppliers.forEach(s => {
      list.push({
        type: 'supplier',
        id: s.id,
        action: () => {
          onClose();
          onNavigate('purchase-vendors');
        }
      });
    });
    return list;
  }, [searchResults, onClose, onSelectInvoice, onNavigate]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < flattenedResults.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : flattenedResults.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < flattenedResults.length) {
        flattenedResults[selectedIndex].action();
      } else if (flattenedResults.length > 0) {
        flattenedResults[0].action();
      }
    }
  };

  const handleClearFilters = () => {
    setQuery('');
    setDocType('all');
    setDatePreset('all');
    setCustomFromDate('');
    setCustomToDate('');
    setStatusFilter('all');
    setMinAmount('');
    setMaxAmount('');
    setSortBy('relevance');
  };

  const handleAppendQueryParam = (param: string) => {
    setQuery(prev => {
      const clean = prev.trim();
      return clean ? `${clean} ${param}` : param;
    });
    inputRef.current?.focus();
  };

  if (!isOpen) return null;

  // Active filters count
  const hasActiveFilters =
    docType !== 'all' ||
    datePreset !== 'all' ||
    statusFilter !== 'all' ||
    Boolean(minAmount) ||
    Boolean(maxAmount) ||
    Boolean(customFromDate) ||
    Boolean(customToDate);

  const documentTypeTabs: { id: SearchDocumentType; label: string; icon: React.ReactNode; count: number }[] = [
    { id: 'all', label: isBN ? 'সকল ডকুমেন্ট' : 'All Types', icon: <Layers className="w-3.5 h-3.5" />, count: searchResults.totalCount },
    { id: 'invoice', label: isBN ? 'বিক্রয় ইনভয়েস' : 'Sales Invoices', icon: <FileText className="w-3.5 h-3.5 text-emerald-600" />, count: searchResults.invoices.length },
    { id: 'purchase', label: isBN ? 'ক্রয় বিল / অর্ডার' : 'Purchase Orders', icon: <ShoppingBag className="w-3.5 h-3.5 text-blue-600" />, count: searchResults.purchases.length },
    { id: 'return', label: isBN ? 'বিক্রয় ফেরত' : 'Returns', icon: <RotateCcw className="w-3.5 h-3.5 text-amber-600" />, count: searchResults.returns.length },
    { id: 'expense', label: isBN ? 'খরচ ভাউচার' : 'Expenses', icon: <TrendingDown className="w-3.5 h-3.5 text-rose-600" />, count: searchResults.expenses.length },
    { id: 'transaction', label: isBN ? 'জার্নাল ট্রানজ্যাকশন' : 'Transactions', icon: <CreditCard className="w-3.5 h-3.5 text-indigo-600" />, count: searchResults.transactions.length },
    { id: 'imei', label: isBN ? 'IMEI ও ডিভাইস' : 'IMEIs & Devices', icon: <Smartphone className="w-3.5 h-3.5 text-sky-600" />, count: searchResults.imeis.length },
    { id: 'product', label: isBN ? 'পণ্য ও স্টক' : 'Products & Stock', icon: <Package className="w-3.5 h-3.5 text-orange-600" />, count: searchResults.products.length },
    { id: 'customer', label: isBN ? 'গ্রাহক' : 'Customers', icon: <Users className="w-3.5 h-3.5 text-purple-600" />, count: searchResults.customers.length },
    { id: 'supplier', label: isBN ? 'ভেন্ডর / সাপ্লায়ার' : 'Vendors', icon: <Building2 className="w-3.5 h-3.5 text-teal-600" />, count: searchResults.suppliers.length }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center pt-8 sm:pt-14 p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[88vh]">
        
        {/* ================= TOP SEARCH BAR & QUERY CONTROLS ================= */}
        <div className="p-4 bg-white border-b border-slate-200/90 shrink-0 space-y-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Search className="w-5 h-5" />
            </div>

            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                placeholder={
                  isBN
                    ? 'যেকোনো ডকুমেন্ট বা ডেটা খুঁজুন (e.g. INV-2026-001, PUR-, IMEI, Customer, type:invoice, date:today)...'
                    : 'Search across all ERP documents (e.g. INV-2026-001, PUR-001, IMEI, Customer, type:invoice, date:today)...'
                }
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={handleInputKeyDown}
                className="w-full text-sm sm:text-base font-semibold border-none focus:outline-hidden text-slate-900 placeholder-slate-400 pr-8"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Syntax Cheatsheet Toggle */}
            <button
              type="button"
              onClick={() => setShowSyntaxHelper(!showSyntaxHelper)}
              title={isBN ? 'সার্চ কুয়েরি কমান্ড নির্দেশিকা' : 'Search Query Syntax Guide'}
              className={`p-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                showSyntaxHelper ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span className="hidden sm:inline">{isBN ? 'সিনট্যাক্স' : 'Syntax'}</span>
            </button>

            {/* Advanced Filters Panel Toggle */}
            <button
              type="button"
              onClick={() => setShowAdvancedPanel(!showAdvancedPanel)}
              className={`p-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                showAdvancedPanel || hasActiveFilters
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">{isBN ? 'ফিল্টার' : 'Filters'}</span>
              {hasActiveFilters && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              )}
            </button>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Document Type Selector Tabs (Invoices vs Purchase Orders vs Returns vs Expenses etc.) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin text-xs">
            {documentTypeTabs.map(tab => {
              const isActive = (parsedSearch.effectiveDocType || docType) === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setDocType(tab.id);
                    // Remove inline type: query if user clicks tab
                    if (query.includes('type:')) {
                      setQuery(prev => prev.replace(/(?:type|doc|is):[a-zA-Z]+/gi, '').trim());
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer text-xs ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100/90 text-slate-600 hover:bg-slate-200/90 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Date Presets Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mr-1">
                <Calendar className="w-3 h-3 text-slate-500" />
                {isBN ? 'তারিখ:' : 'Date:'}
              </span>
              {(
                [
                  { id: 'all', label: isBN ? 'সকল সময়' : 'All Time' },
                  { id: 'today', label: isBN ? 'আজ' : 'Today' },
                  { id: 'yesterday', label: isBN ? 'গতকাল' : 'Yesterday' },
                  { id: 'last7days', label: isBN ? 'গত ৭ দিন' : 'Last 7 Days' },
                  { id: 'thisMonth', label: isBN ? 'চলতি মাস' : 'This Month' },
                  { id: 'thisYear', label: isBN ? 'চলতি বছর' : 'This Year' },
                  { id: 'custom', label: isBN ? 'নির্দিষ্ট তারিখ...' : 'Custom...' }
                ] as const
              ).map(dp => {
                const isActive = (parsedSearch.effectiveDatePreset || datePreset) === dp.id;
                return (
                  <button
                    key={dp.id}
                    type="button"
                    onClick={() => {
                      setDatePreset(dp.id);
                      if (dp.id === 'custom') setShowAdvancedPanel(true);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-blue-100 text-blue-800 border border-blue-200'
                        : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {dp.label}
                  </button>
                );
              })}
            </div>

            {/* Results Count & Reset */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-extrabold text-slate-700">
                {searchResults.totalCount} {isBN ? 'টি ফলাফল' : 'results'}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="text-[11px] font-bold text-rose-600 hover:text-rose-800 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{isBN ? 'রিসেট' : 'Reset'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ================= SYNTAX CHEATSHEET HELPER (COLLAPSIBLE) ================= */}
        {showSyntaxHelper && (
          <div className="p-4 bg-gradient-to-br from-indigo-900 to-slate-900 text-white shrink-0 space-y-3 border-b border-indigo-950 animate-in fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <h4 className="text-xs font-extrabold tracking-wide uppercase text-indigo-200">
                  {isBN ? 'স্মার্ট সার্চ ও কুয়েরি কমান্ড নির্দেশিকা' : 'Advanced Query Syntax & Parameters'}
                </h4>
              </div>
              <button
                onClick={() => setShowSyntaxHelper(false)}
                className="text-xs text-indigo-300 hover:text-white"
              >
                ✕ Close
              </button>
            </div>

            <p className="text-[11px] text-indigo-200/90 leading-relaxed">
              {isBN
                ? 'সার্চ বক্সে সাধারণ টেক্সটের সাথে নিচের কমান্ডগুলো টাইপ করে দ্রুত ফিল্টার করুন:'
                : 'Power users can type inline query prefixes directly in the search bar to filter instantaneously:'}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div
                onClick={() => handleAppendQueryParam('type:invoice')}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl cursor-pointer transition-colors border border-white/10"
              >
                <code className="text-amber-300 font-mono font-bold block text-[11px]">type:invoice</code>
                <span className="text-[10px] text-slate-200">{isBN ? 'বিক্রয় ইনভয়েস' : 'Sales Invoices'}</span>
              </div>

              <div
                onClick={() => handleAppendQueryParam('type:purchase')}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl cursor-pointer transition-colors border border-white/10"
              >
                <code className="text-amber-300 font-mono font-bold block text-[11px]">type:purchase</code>
                <span className="text-[10px] text-slate-200">{isBN ? 'ক্রয় বিল / অর্ডার' : 'Purchase Orders'}</span>
              </div>

              <div
                onClick={() => handleAppendQueryParam('status:paid')}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl cursor-pointer transition-colors border border-white/10"
              >
                <code className="text-emerald-300 font-mono font-bold block text-[11px]">status:paid</code>
                <span className="text-[10px] text-slate-200">{isBN ? 'পরিশোধিত বিল' : 'Paid Documents'}</span>
              </div>

              <div
                onClick={() => handleAppendQueryParam('status:due')}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl cursor-pointer transition-colors border border-white/10"
              >
                <code className="text-rose-300 font-mono font-bold block text-[11px]">status:due</code>
                <span className="text-[10px] text-slate-200">{isBN ? 'বকেয়া / আনপেইড' : 'Due / Unpaid items'}</span>
              </div>

              <div
                onClick={() => handleAppendQueryParam('min:5000')}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl cursor-pointer transition-colors border border-white/10"
              >
                <code className="text-sky-300 font-mono font-bold block text-[11px]">min:5000</code>
                <span className="text-[10px] text-slate-200">{isBN ? 'নূন্যতম পরিমাণ ৳' : 'Min Amount ৳'}</span>
              </div>

              <div
                onClick={() => handleAppendQueryParam('max:50000')}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl cursor-pointer transition-colors border border-white/10"
              >
                <code className="text-sky-300 font-mono font-bold block text-[11px]">max:50000</code>
                <span className="text-[10px] text-slate-200">{isBN ? 'সর্বোচ্চ পরিমাণ ৳' : 'Max Amount ৳'}</span>
              </div>

              <div
                onClick={() => handleAppendQueryParam('date:today')}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl cursor-pointer transition-colors border border-white/10"
              >
                <code className="text-teal-300 font-mono font-bold block text-[11px]">date:today</code>
                <span className="text-[10px] text-slate-200">{isBN ? 'আজকের এন্ট্রি' : "Today's records"}</span>
              </div>

              <div
                onClick={() => handleAppendQueryParam('type:imei')}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-xl cursor-pointer transition-colors border border-white/10"
              >
                <code className="text-purple-300 font-mono font-bold block text-[11px]">type:imei</code>
                <span className="text-[10px] text-slate-200">{isBN ? 'আইএমইআই সিরিয়াল' : 'IMEI Tracker'}</span>
              </div>
            </div>
          </div>
        )}

        {/* ================= ADVANCED FILTERS PANEL (COLLAPSIBLE) ================= */}
        {showAdvancedPanel && (
          <div className="p-4 bg-slate-50 border-b border-slate-200 shrink-0 space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                {isBN ? 'অ্যাডভান্সড প্যারামিটার ও রেঞ্জ ফিল্টার' : 'Advanced Query Parameters & Range Filters'}
              </span>
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
              >
                {isBN ? 'সব ফিল্টার মুছুন' : 'Clear All Filters'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              {/* Custom Date Range Picker */}
              <div className="sm:col-span-2 p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                <label className="block font-bold text-slate-700 text-[11px]">
                  {isBN ? 'কাস্টম তারিখ রেঞ্জ (Custom Date Range)' : 'Custom Date Range (From - To)'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-slate-400 block mb-1">{isBN ? 'শুরু:' : 'From:'}</span>
                    <input
                      type="date"
                      value={customFromDate}
                      onChange={e => {
                        setCustomFromDate(e.target.value);
                        setDatePreset('custom');
                      }}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block mb-1">{isBN ? 'শেষ:' : 'To:'}</span>
                    <input
                      type="date"
                      value={customToDate}
                      onChange={e => {
                        setCustomToDate(e.target.value);
                        setDatePreset('custom');
                      }}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold"
                    />
                  </div>
                </div>
              </div>

              {/* Status Filter */}
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                <label className="block font-bold text-slate-700 text-[11px]">
                  {isBN ? 'পেমেন্ট / স্টক স্ট্যাটাস' : 'Payment & Stock Status'}
                </label>
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value as any)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
                >
                  <option value="all">{isBN ? 'সকল স্ট্যাটাস' : 'All Statuses'}</option>
                  <option value="paid">{isBN ? 'পরিশোধিত (Paid)' : 'Paid'}</option>
                  <option value="partial">{isBN ? 'আংশিক (Partial)' : 'Partial'}</option>
                  <option value="due">{isBN ? 'বকেয়া / আনপেইড (Due/Unpaid)' : 'Due / Unpaid'}</option>
                  <option value="in_stock">{isBN ? 'ইন-স্টক (In Stock)' : 'In Stock'}</option>
                  <option value="sold">{isBN ? 'বিক্রিত (Sold)' : 'Sold'}</option>
                </select>
              </div>

              {/* Amount Range */}
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                <label className="block font-bold text-slate-700 text-[11px]">
                  {isBN ? 'টাকার পরিমাণ (Amount ৳)' : 'Amount Range (৳)'}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    placeholder="Min ৳"
                    value={minAmount}
                    onChange={e => setMinAmount(e.target.value)}
                    className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold"
                  />
                  <input
                    type="number"
                    placeholder="Max ৳"
                    value={maxAmount}
                    onChange={e => setMaxAmount(e.target.value)}
                    className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold"
                  />
                </div>
              </div>
            </div>

            {/* Sorting Row */}
            <div className="flex items-center justify-between pt-1 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-500 text-[11px] flex items-center gap-1">
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  {isBN ? 'সাজান:' : 'Sort By:'}
                </span>
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value as any)}
                  className="p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800"
                >
                  <option value="relevance">{isBN ? 'প্রাসঙ্গিকতা (Default)' : 'Relevance'}</option>
                  <option value="date_desc">{isBN ? 'তারিখ (নতুন থেকে পুরাতন)' : 'Date: Newest First'}</option>
                  <option value="date_asc">{isBN ? 'তারিখ (পুরাতন থেকে নতুন)' : 'Date: Oldest First'}</option>
                  <option value="amount_desc">{isBN ? 'পরিমাণ (সর্বোচ্চ থেকে সর্বনিম্ন)' : 'Amount: High to Low'}</option>
                  <option value="amount_asc">{isBN ? 'পরিমাণ (সর্বনিম্ন থেকে সর্বোচ্চ)' : 'Amount: Low to High'}</option>
                </select>
              </div>

              <span className="text-[11px] text-slate-400">
                {isBN ? 'কিবোর্ডের ↑ ↓ ও Enter দিয়ে ফলাফল ব্রাউজ করুন' : 'Use ↑ ↓ arrows and Enter to navigate results'}
              </span>
            </div>
          </div>
        )}

        {/* ================= SEARCH RESULTS LIST ================= */}
        <div
          ref={resultsContainerRef}
          className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6 text-xs bg-slate-50/40"
        >
          {searchResults.totalCount === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-700">
                {!query.trim() && !hasActiveFilters
                  ? isBN
                    ? 'যেকোনো ইনভয়েস, পারচেস অর্ডার, আইএমইআই বা কাস্টমার খুঁজতে টাইপ করুন'
                    : 'Type anything to search across Invoices, Purchase Orders, IMEIs, Stock & Customers...'
                  : isBN
                  ? 'কোনো ফলাফল পাওয়া যায়নি'
                  : 'No matching records found'}
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                {!query.trim() && !hasActiveFilters
                  ? isBN
                    ? 'উদাহরণস্বরূপ "INV-2026", "PUR-", "iPhone 15", "0171...", "type:invoice" অথবা উপরের ক্যাটাগরি ট্যাবে ক্লিক করুন।'
                    : 'Search by Invoice Number, Purchase Bill, IMEI / Serial, Phone Number, Customer, or Vendor name.'
                  : isBN
                  ? 'আপনার সার্চ কুয়েরি বা ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।'
                  : 'Try broadening your query keywords, clearing amount constraints, or expanding date ranges.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isBN ? 'ফিল্টার রিসেট করুন' : 'Reset All Filters'}</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {/* ================= 1. SALES INVOICES ================= */}
              {searchResults.invoices.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-emerald-800 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-emerald-600" />
                      {isBN ? 'বিক্রয় ইনভয়েস' : 'Sales Invoices'}
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px]">
                        {searchResults.invoices.length}
                      </span>
                    </span>
                    <button
                      onClick={() => {
                        onClose();
                        onNavigate('sales-invoice');
                      }}
                      className="text-[11px] font-bold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isBN ? 'ইনভয়েস তালিকায় যান' : 'View Invoices Directory'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {searchResults.invoices.map(inv => (
                      <div
                        key={inv.id}
                        onClick={() => {
                          onClose();
                          onSelectInvoice(inv.id);
                        }}
                        className="p-3 bg-white hover:bg-emerald-50/70 rounded-xl border border-slate-200/90 hover:border-emerald-300 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-all group"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-extrabold text-slate-900 group-hover:text-emerald-700 text-sm">
                              {inv.invoiceNumber}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                inv.paymentStatus === 'Paid'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : inv.paymentStatus === 'Partial'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {inv.paymentStatus}
                            </span>
                            <span className="text-slate-400 text-[11px] flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> {inv.date}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-slate-600 text-xs flex-wrap">
                            <span className="font-bold text-slate-800 flex items-center gap-1">
                              <Users className="w-3 h-3 text-slate-400" /> {inv.customerName}
                            </span>
                            {inv.customerPhone && (
                              <span className="text-slate-400 text-[11px]">({inv.customerPhone})</span>
                            )}
                            {inv.items?.length > 0 && (
                              <span className="text-slate-500 text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">
                                {inv.items.length} {isBN ? 'টি আইটেম' : 'items'}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-right sm:shrink-0 flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                          <span className="text-sm font-extrabold text-emerald-700">
                            ৳ {inv.grandTotal.toLocaleString()}
                          </span>
                          {inv.dueAmount > 0 && (
                            <span className="text-[11px] font-bold text-rose-600">
                              {isBN ? 'বকেয়া:' : 'Due:'} ৳ {inv.dueAmount.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= 2. PURCHASE ORDERS & BILLS ================= */}
              {searchResults.purchases.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-blue-800 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                      <ShoppingBag className="w-4 h-4 text-blue-600" />
                      {isBN ? 'ক্রয় বিল ও ভেন্ডর অর্ডার (Purchase Orders)' : 'Purchase Orders & Supplier Bills'}
                      <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px]">
                        {searchResults.purchases.length}
                      </span>
                    </span>
                    <button
                      onClick={() => {
                        onClose();
                        onNavigate('purchase-bills');
                      }}
                      className="text-[11px] font-bold text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isBN ? 'ক্রয় তালিকায় যান' : 'View Purchases Directory'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {searchResults.purchases.map(pur => (
                      <div
                        key={pur.id}
                        onClick={() => {
                          onClose();
                          onNavigate('purchase-bills');
                        }}
                        className="p-3 bg-white hover:bg-blue-50/70 rounded-xl border border-slate-200/90 hover:border-blue-300 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-all group"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-extrabold text-slate-900 group-hover:text-blue-700 text-sm">
                              {pur.purchaseNumber}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                pur.paymentStatus === 'Paid'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : pur.paymentStatus === 'Partial'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {pur.paymentStatus}
                            </span>
                            <span className="text-slate-400 text-[11px] flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> {pur.date}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-slate-600 text-xs flex-wrap">
                            <span className="font-bold text-slate-800 flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-slate-400" /> {pur.supplierName}
                            </span>
                            {pur.supplierPhone && (
                              <span className="text-slate-400 text-[11px]">({pur.supplierPhone})</span>
                            )}
                            {pur.items?.length > 0 && (
                              <span className="text-slate-500 text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">
                                {pur.items.length} {isBN ? 'টি আইটেম' : 'items'}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-right sm:shrink-0 flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                          <span className="text-sm font-extrabold text-blue-700">
                            ৳ {pur.grandTotal.toLocaleString()}
                          </span>
                          {pur.dueAmount > 0 && (
                            <span className="text-[11px] font-bold text-rose-600">
                              {isBN ? 'বকেয়া:' : 'Payable:'} ৳ {pur.dueAmount.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= 3. SALES RETURNS ================= */}
              {searchResults.returns.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-amber-800 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                      <RotateCcw className="w-4 h-4 text-amber-600" />
                      {isBN ? 'বিক্রয় ফেরত (Sales Returns)' : 'Sales Returns'}
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px]">
                        {searchResults.returns.length}
                      </span>
                    </span>
                    <button
                      onClick={() => {
                        onClose();
                        onNavigate('sales-return');
                      }}
                      className="text-[11px] font-bold text-amber-700 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isBN ? 'রিটার্ন তালিকায় যান' : 'View Returns'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {searchResults.returns.map(ret => (
                      <div
                        key={ret.id}
                        onClick={() => {
                          onClose();
                          onNavigate('sales-return');
                        }}
                        className="p-3 bg-white hover:bg-amber-50/70 rounded-xl border border-slate-200/90 hover:border-amber-300 shadow-2xs flex items-center justify-between gap-3 cursor-pointer transition-all group"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-extrabold text-slate-900 group-hover:text-amber-700 text-sm">
                              {ret.returnNumber}
                            </span>
                            <span className="text-slate-500 text-[11px]">
                              Inv: <span className="font-mono font-bold text-slate-800">{ret.invoiceNumber}</span>
                            </span>
                            <span className="text-slate-400 text-[11px] flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> {ret.date}
                            </span>
                          </div>

                          <div className="text-slate-600 text-xs flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-800">{ret.customerName}</span>
                            <span>•</span>
                            <span className="text-slate-700 font-medium">{ret.productName}</span>
                            {ret.reason && (
                              <span className="text-slate-400 text-[11px]">({ret.reason})</span>
                            )}
                          </div>
                        </div>

                        <div className="text-right sm:shrink-0">
                          <span className="text-sm font-extrabold text-amber-700">
                            - ৳ {ret.refundAmount.toLocaleString()}
                          </span>
                          <span className="text-[10px] block text-slate-400 font-bold">Refunded</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= 4. EXPENSES & COSTS ================= */}
              {searchResults.expenses.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-rose-800 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                      <TrendingDown className="w-4 h-4 text-rose-600" />
                      {isBN ? 'ব্যয় ও খরচ ভাউচার (Expenses)' : 'Operating Expenses & Vouchers'}
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px]">
                        {searchResults.expenses.length}
                      </span>
                    </span>
                    <button
                      onClick={() => {
                        onClose();
                        onNavigate('acc-expense');
                      }}
                      className="text-[11px] font-bold text-rose-700 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isBN ? 'খরচ তালিকায় যান' : 'View Expenses'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {searchResults.expenses.map(exp => (
                      <div
                        key={exp.id}
                        onClick={() => {
                          onClose();
                          onNavigate('acc-expense');
                        }}
                        className="p-3 bg-white hover:bg-rose-50/70 rounded-xl border border-slate-200/90 hover:border-rose-300 shadow-2xs flex items-center justify-between gap-3 cursor-pointer transition-all group"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-extrabold text-slate-900 group-hover:text-rose-700 text-sm">
                              {exp.expenseNumber}
                            </span>
                            <span className="px-2 py-0.5 bg-rose-50 text-rose-700 rounded text-[10px] font-bold">
                              {exp.category}
                            </span>
                            <span className="text-slate-400 text-[11px] flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> {exp.date}
                            </span>
                          </div>

                          <div className="text-slate-600 text-xs flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-slate-800">{exp.description}</span>
                            {exp.payee && (
                              <span className="text-slate-400 text-[11px]">Payee: {exp.payee}</span>
                            )}
                            <span className="text-slate-500 text-[11px] font-mono">
                              Account: {exp.accountName}
                            </span>
                          </div>
                        </div>

                        <div className="text-right sm:shrink-0">
                          <span className="text-sm font-extrabold text-rose-700">
                            ৳ {exp.amount.toLocaleString()}
                          </span>
                          <span className="text-[10px] block text-slate-400 font-bold">{exp.paymentMethod}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= 5. TRANSACTIONS ================= */}
              {searchResults.transactions.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-indigo-800 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-indigo-600" />
                      {isBN ? 'ব্যাংক ও ক্যাশ ট্রানজ্যাকশন (Transactions)' : 'Financial Transactions & Journal Vouchers'}
                      <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px]">
                        {searchResults.transactions.length}
                      </span>
                    </span>
                    <button
                      onClick={() => {
                        onClose();
                        onNavigate('acc-journal');
                      }}
                      className="text-[11px] font-bold text-indigo-700 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isBN ? 'জার্নাল লেজারে যান' : 'View General Journal'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {searchResults.transactions.slice(0, 5).map(tx => (
                      <div
                        key={tx.id}
                        onClick={() => {
                          onClose();
                          onNavigate('acc-journal');
                        }}
                        className="p-3 bg-white hover:bg-indigo-50/70 rounded-xl border border-slate-200/90 hover:border-indigo-300 shadow-2xs flex items-center justify-between gap-3 cursor-pointer transition-all group"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-extrabold text-slate-900 group-hover:text-indigo-700 text-sm">
                              {tx.transactionNumber}
                            </span>
                            <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[10px] font-bold">
                              {tx.type}
                            </span>
                            <span className="text-slate-400 text-[11px] flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> {tx.date}
                            </span>
                          </div>

                          <div className="text-slate-600 text-xs flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-800">{tx.accountName}</span>
                            {tx.payeeOrPayer && <span>• {tx.payeeOrPayer}</span>}
                            {tx.reference && <span className="text-slate-400 text-[11px]">Ref: {tx.reference}</span>}
                          </div>
                        </div>

                        <div className="text-right sm:shrink-0">
                          <span className="text-sm font-extrabold text-indigo-700">
                            ৳ {tx.amount.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= 6. IMEIS & SERIALS ================= */}
              {searchResults.imeis.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sky-800 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-sky-600" />
                      {isBN ? 'ম্যাচিং IMEI ও সিরিয়াল রেকর্ড' : 'Matching IMEIs & Serial Numbers'}
                      <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[10px]">
                        {searchResults.imeis.length}
                      </span>
                    </span>
                    <button
                      onClick={() => {
                        onClose();
                        onNavigate('inv-imei');
                      }}
                      className="text-[11px] font-bold text-sky-700 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isBN ? 'আইএমইআই ট্র্যাকার' : 'Open IMEI Tracker'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {searchResults.imeis.slice(0, 6).map(im => (
                      <div
                        key={im.id}
                        onClick={() => {
                          onClose();
                          onNavigate('inv-imei');
                        }}
                        className="p-3 bg-white hover:bg-sky-50 rounded-xl border border-slate-200/90 hover:border-sky-300 shadow-2xs flex items-center justify-between gap-3 cursor-pointer transition-all group"
                      >
                        <div className="space-y-0.5">
                          <span className="font-mono font-extrabold text-sky-700 block text-xs">
                            IMEI: {im.imei1}
                          </span>
                          <span className="text-slate-900 font-bold text-xs block">{im.productName}</span>
                          <div className="text-[11px] text-slate-500 flex items-center gap-2">
                            {im.color && <span>Color: {im.color}</span>}
                            {im.customerName && <span>Sold to: {im.customerName}</span>}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span
                            className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                              im.status === 'IN_STOCK'
                                ? 'bg-emerald-100 text-emerald-800'
                                : im.status === 'SOLD'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {im.status}
                          </span>
                          {im.sellingPrice && (
                            <span className="block text-[11px] font-bold text-slate-700 pt-1">
                              ৳ {im.sellingPrice.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= 7. PRODUCTS & INVENTORY ================= */}
              {searchResults.products.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-orange-800 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                      <Package className="w-4 h-4 text-orange-600" />
                      {isBN ? 'পণ্য ও ইনভেন্টরি স্টক (Products)' : 'Products & Inventory Catalog'}
                      <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[10px]">
                        {searchResults.products.length}
                      </span>
                    </span>
                    <button
                      onClick={() => {
                        onClose();
                        onNavigate('prod-list');
                      }}
                      className="text-[11px] font-bold text-orange-700 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isBN ? 'পণ্য ক্যাটালগ' : 'Open Product List'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {searchResults.products.slice(0, 6).map(prod => (
                      <div
                        key={prod.id}
                        onClick={() => {
                          onClose();
                          onNavigate('prod-list');
                        }}
                        className="p-3 bg-white hover:bg-orange-50 rounded-xl border border-slate-200/90 hover:border-orange-300 shadow-2xs flex items-center justify-between gap-3 cursor-pointer transition-all group"
                      >
                        <div className="space-y-0.5">
                          <span className="font-bold text-slate-900 group-hover:text-orange-700 text-xs block">
                            {prod.name}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            SKU: {prod.sku} {prod.brandName ? `• ${prod.brandName}` : ''}
                          </span>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-xs font-extrabold text-slate-900 block">
                            ৳ {prod.sellingPrice?.toLocaleString() || 0}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              prod.stockQuantity <= prod.minStockAlert
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            Stock: {prod.stockQuantity}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= 8. CUSTOMERS ================= */}
              {searchResults.customers.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-purple-800 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-purple-600" />
                      {isBN ? 'গ্রাহক ডিরেক্টরি (Customers)' : 'Customers & Accounts'}
                      <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px]">
                        {searchResults.customers.length}
                      </span>
                    </span>
                    <button
                      onClick={() => {
                        onClose();
                        onNavigate('sales-customer');
                      }}
                      className="text-[11px] font-bold text-purple-700 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isBN ? 'গ্রাহক তালিকা' : 'View Customers'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {searchResults.customers.slice(0, 6).map(cust => (
                      <div
                        key={cust.id}
                        onClick={() => {
                          onClose();
                          onNavigate('sales-customer');
                        }}
                        className="p-3 bg-white hover:bg-purple-50 rounded-xl border border-slate-200/90 hover:border-purple-300 shadow-2xs flex items-center justify-between gap-3 cursor-pointer transition-all group"
                      >
                        <div className="space-y-0.5">
                          <span className="font-bold text-slate-900 group-hover:text-purple-700 text-xs block">
                            {cust.name}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {cust.phone} {cust.customerId ? `• ${cust.customerId}` : ''}
                          </span>
                        </div>

                        <div className="text-right shrink-0">
                          {cust.totalDue > 0 ? (
                            <span className="text-xs font-extrabold text-rose-600 block">
                              Due: ৳ {cust.totalDue.toLocaleString()}
                            </span>
                          ) : (
                            <span className="text-xs font-extrabold text-emerald-600 block">Clear</span>
                          )}
                          <span className="text-[10px] text-slate-400 font-medium">
                            Sales: ৳ {(cust.totalSales || 0).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= 9. SUPPLIERS ================= */}
              {searchResults.suppliers.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-teal-800 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-teal-600" />
                      {isBN ? 'সাপ্লায়ার ও ভেন্ডর (Suppliers)' : 'Suppliers & Vendors'}
                      <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px]">
                        {searchResults.suppliers.length}
                      </span>
                    </span>
                    <button
                      onClick={() => {
                        onClose();
                        onNavigate('purchase-vendors');
                      }}
                      className="text-[11px] font-bold text-teal-700 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isBN ? 'ভেন্ডর তালিকা' : 'View Vendors'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {searchResults.suppliers.slice(0, 6).map(supp => (
                      <div
                        key={supp.id}
                        onClick={() => {
                          onClose();
                          onNavigate('purchase-vendors');
                        }}
                        className="p-3 bg-white hover:bg-teal-50 rounded-xl border border-slate-200/90 hover:border-teal-300 shadow-2xs flex items-center justify-between gap-3 cursor-pointer transition-all group"
                      >
                        <div className="space-y-0.5">
                          <span className="font-bold text-slate-900 group-hover:text-teal-700 text-xs block">
                            {supp.name}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {supp.phone} {supp.company ? `• ${supp.company}` : ''}
                          </span>
                        </div>

                        <div className="text-right shrink-0">
                          {supp.totalDue > 0 ? (
                            <span className="text-xs font-extrabold text-rose-600 block">
                              Payable: ৳ {supp.totalDue.toLocaleString()}
                            </span>
                          ) : (
                            <span className="text-xs font-extrabold text-emerald-600 block">Clear</span>
                          )}
                          <span className="text-[10px] text-slate-400 font-medium">
                            Purchases: ৳ {(supp.totalPurchases || 0).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* ================= FOOTER / KEYBOARD SHORTCUTS ================= */}
        <div className="p-3 bg-slate-100/90 border-t border-slate-200/80 shrink-0 flex flex-wrap items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 font-medium">
              <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-mono text-slate-700">
                ↑
              </kbd>
              <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-mono text-slate-700">
                ↓
              </kbd>{' '}
              {isBN ? 'ব্রাউজ' : 'Navigate'}
            </span>
            <span className="flex items-center gap-1 font-medium">
              <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-mono text-slate-700">
                ↵ Enter
              </kbd>{' '}
              {isBN ? 'খুলুন' : 'Open'}
            </span>
            <span className="flex items-center gap-1 font-medium">
              <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-mono text-slate-700">
                Esc
              </kbd>{' '}
              {isBN ? 'বন্ধ করুন' : 'Close'}
            </span>
          </div>

          <div className="text-slate-400 font-medium hidden sm:block">
            {isBN ? 'বিসমিল্লাহ টেলিকম অ্যান্ড ইলেকট্রনিক্স ইআরপি' : 'Bismillah Telecom & Electronics ERP Search Engine'}
          </div>
        </div>

      </div>
    </div>
  );
};
