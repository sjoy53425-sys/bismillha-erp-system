import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Plus,
  Trash2,
  Printer,
  Save,
  User,
  ShoppingBag,
  CreditCard,
  Search,
  CheckCircle2,
  DollarSign,
  Calendar,
  ShieldCheck,
  Building,
  AlertCircle,
  Clock,
  Receipt,
  FileText
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { Product, PaymentMethod, InstallmentSchedule } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { printInvoice, printInstallmentSchedule } from '../../utils/printUtility';

interface DueSaleInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInvoiceCreated?: (invoiceId: string) => void;
  onSwitchToCashSale?: () => void;
  onSwitchToCollection?: () => void;
}

interface InvoiceItemState {
  productId: string;
  productName: string;
  categoryName?: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tax: number;
  imei1?: string;
  imei2?: string;
  imeiRecordId?: string;
  warrantyMonths?: number;
  availableStock: number;
}

export const DueSaleInvoiceModal: React.FC<DueSaleInvoiceModalProps> = ({
  isOpen,
  onClose,
  onInvoiceCreated,
  onSwitchToCashSale,
  onSwitchToCollection
}) => {
  const { language } = useLanguage();
  const { toast } = useToast();
  const isBN = language === 'BN';

  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState(ERPStore.getCustomers());
  const [warehouses, setWarehouses] = useState(ERPStore.getWarehouses());
  const settings = ERPStore.getSettings();
  const sym = settings.currencySymbol || '৳';

  // Customer Selection
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerNid, setCustomerNid] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerExistingDue, setCustomerExistingDue] = useState(0);

  // Guarantors / References
  const [showGuarantors, setShowGuarantors] = useState(true);
  const [guarantor1Name, setGuarantor1Name] = useState('');
  const [guarantor1Phone, setGuarantor1Phone] = useState('');
  const [guarantor1Address, setGuarantor1Address] = useState('');
  const [guarantor2Name, setGuarantor2Name] = useState('');
  const [guarantor2Phone, setGuarantor2Phone] = useState('');
  const [guarantor2Address, setGuarantor2Address] = useState('');

  // Invoice Items
  const [items, setItems] = useState<InvoiceItemState[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState('Main Warehouse / Showroom');
  const [salesperson, setSalesperson] = useState(settings.userName || 'Authorized Staff');

  // Pricing & Discounts
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [taxPercent, setTaxPercent] = useState<number>(0);

  // Installment / Due Plan Setup
  const [downPayment, setDownPayment] = useState<number>(0);
  const [downPaymentMethod, setDownPaymentMethod] = useState<PaymentMethod>('Cash');
  const [interestRatePercent, setInterestRatePercent] = useState<number>(0); // 0% flat interest
  const [installmentCount, setInstallmentCount] = useState<number>(6); // 6 months default
  const [frequency, setFrequency] = useState<'Monthly' | 'Weekly' | 'Bi-Weekly'>('Monthly');
  const [firstDueDate, setFirstDueDate] = useState<string>(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return d.toISOString().split('T')[0];
  });
  const [notes, setNotes] = useState('');

  // Product Search
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [showProductDropdown, setShowProductDropdown] = useState(false);

  // Customer Search
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      if (!productSearchQuery.trim()) return true;
      const q = productSearchQuery.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        (p.categoryName && p.categoryName.toLowerCase().includes(q))
      );
    });
  }, [products, productSearchQuery]);

  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      if (!customerSearchQuery.trim()) return true;
      const q = customerSearchQuery.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        (c.phone && c.phone.toLowerCase().includes(q)) ||
        (c.customerId && c.customerId.toLowerCase().includes(q))
      );
    });
  }, [customers, customerSearchQuery]);

  useEffect(() => {
    if (isOpen) {
      const prods = ERPStore.getProducts();
      const custs = ERPStore.getCustomers();
      setProducts(prods);
      setCustomers(custs);
      setWarehouses(ERPStore.getWarehouses());

      if (custs.length > 0 && !selectedCustomerId) {
        const firstCust = custs[0];
        setSelectedCustomerId(firstCust.id);
        setCustomerName(firstCust.name);
        setCustomerPhone(firstCust.phone || '');
        setCustomerNid(firstCust.nidNumber || '');
        setCustomerAddress(firstCust.address || '');
        setCustomerExistingDue(firstCust.totalDue || 0);
        if (firstCust.guarantor1?.name) {
          setGuarantor1Name(firstCust.guarantor1.name);
          setGuarantor1Phone(firstCust.guarantor1.phone || '');
          setGuarantor1Address(firstCust.guarantor1.address || '');
        }
      }

      setItems([]);
    }
  }, [isOpen]);

  const handleCustomerChange = async (custId: string) => {
    setSelectedCustomerId(custId);
    const cust = customers.find(c => c.id === custId || c.customerId === custId);
    if (cust) {
      setCustomerName(cust.name);
      setCustomerPhone(cust.phone || '');
      setCustomerNid(cust.nidNumber || '');
      setCustomerAddress(cust.address || '');
      setCustomerExistingDue(cust.totalDue || 0);
      if (cust.guarantor1?.name) {
        setGuarantor1Name(cust.guarantor1.name);
        setGuarantor1Phone(cust.guarantor1.phone || '');
        setGuarantor1Address(cust.guarantor1.address || '');
      }
    }
  };

  const addItem = (product?: Product) => {
    const prod = product || products[0];
    if (!prod) return;

    setItems([
      ...items,
      {
        productId: prod.id,
        productName: prod.name,
        categoryName: prod.categoryName,
        quantity: 1,
        unitPrice: prod.sellingPrice,
        discount: 0,
        tax: 0,
        warrantyMonths: prod.warrantyMonths || 12,
        availableStock: prod.stockQuantity
      }
    ]);
    setProductSearchQuery('');
    setShowProductDropdown(false);
  };

  const updateItem = async (index: number, updates: Partial<InvoiceItemState>) => {
    const updated = [...items];
    updated[index] = { ...updated[index], ...updates };
    setItems(updated);
  };

  const removeItem = async (index: number) => {
    const updated = items.filter((_, i) => i !== index);
    setItems(updated);
  };

  // Pricing Calculations
  const subtotal = items.reduce((sum, item) => {
    const lineGross = item.quantity * item.unitPrice;
    const lineNet = Math.max(0, lineGross - (item.discount || 0));
    return sum + lineNet;
  }, 0);

  const discountedSubtotal = Math.max(0, subtotal - (discountValue || 0));
  const calculatedTax = Math.round((discountedSubtotal * (taxPercent || 0)) / 100);
  const grandTotal = discountedSubtotal + calculatedTax;

  // Installment Calculations
  const principalBalance = Math.max(0, grandTotal - (downPayment || 0));
  const totalInterest = Math.round((principalBalance * (interestRatePercent || 0)) / 100);
  const totalPayableInstallment = principalBalance + totalInterest;
  const monthlyInstallment = installmentCount > 0
    ? Math.round(totalPayableInstallment / installmentCount)
    : 0;

  // Generate dynamic schedules preview
  const previewSchedules: InstallmentSchedule[] = [];
  if (installmentCount > 0) {
    const baseDate = new Date(firstDueDate || new Date());
    for (let i = 1; i <= installmentCount; i++) {
      const dueDate = new Date(baseDate);
      if (frequency === 'Weekly') {
        dueDate.setDate(dueDate.getDate() + (i - 1) * 7);
      } else if (frequency === 'Bi-Weekly') {
        dueDate.setDate(dueDate.getDate() + (i - 1) * 14);
      } else {
        dueDate.setMonth(dueDate.getMonth() + (i - 1));
      }

      previewSchedules.push({
        installmentNo: i,
        dueDate: dueDate.toISOString().split('T')[0],
        amount: monthlyInstallment,
        principalAmount: Math.round(principalBalance / installmentCount),
        interestAmount: Math.round(totalInterest / installmentCount),
        paidAmount: 0,
        status: 'Pending',
        penalty: 0
      });
    }
  }

  // Handle Save
  const handleSaveInvoice = async (andPrint = false) => {
    if (items.length === 0) {
      toast.error(isBN ? 'ত্রুটি' : 'Error', isBN ? 'অনুগ্রহ করে পণ্য যোগ করুন' : 'Please add items to invoice');
      return;
    }

    if (!customerName.trim()) {
      toast.error(isBN ? 'ত্রুটি' : 'Error', isBN ? 'গ্রাহকের নাম আবশ্যক' : 'Customer name is required');
      return;
    }

    try {
      const date = new Date().toISOString().split('T')[0];

      // 1. Create Sale Invoice Record
      const invoiceData = {
        customerId: selectedCustomerId || undefined,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        guarantor1Name: guarantor1Name.trim(),
        guarantor1Phone: guarantor1Phone.trim(),
        guarantor1Address: guarantor1Address.trim(),
        guarantor2Name: guarantor2Name.trim(),
        guarantor2Phone: guarantor2Phone.trim(),
        guarantor2Address: guarantor2Address.trim(),
        salesperson,
        warehouse: selectedWarehouse,
        items: items.map(it => ({
          productId: it.productId,
          productName: it.productName,
          quantity: Number(it.quantity) || 1,
          unitPrice: Number(it.unitPrice) || 0,
          discount: Number(it.discount) || 0,
          tax: Number(it.tax) || 0,
          imei1: it.imei1,
          imei2: it.imei2,
          imeiRecordId: it.imeiRecordId,
          warrantyMonths: it.warrantyMonths
        })),
        discount: discountValue,
        tax: calculatedTax,
        paidAmount: downPayment, // down payment paid at inception
        paymentMethod: downPaymentMethod,
        saveAsNewCustomer: true,
        installmentMonths: installmentCount,
        monthlyInstallment,
        description: `Installment/Credit Sale Agreement (${installmentCount} ${frequency} Installments)`,
        notes: notes.trim()
      };

      const createdInvoice = await ERPStore.createInvoice(invoiceData);

      // 2. Create Active Installment Contract Agreement
      const maturityDateObj = new Date(date);
      maturityDateObj.setMonth(maturityDateObj.getMonth() + installmentCount);
      const maturityDateStr = maturityDateObj.toISOString().split('T')[0];

      ERPStore.createInstallmentSale({
        agreementNo: `EMI-${createdInvoice.invoiceNumber.replace('INV-', '')}`,
        invoiceId: createdInvoice.id,
        customerId: selectedCustomerId || createdInvoice.customerId || 'cust-direct',
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        guarantorName: guarantor1Name.trim() || undefined,
        guarantorPhone: guarantor1Phone.trim() || undefined,
        guarantorNid: customerNid.trim() || undefined,
        guarantorAddress: guarantor1Address.trim() || undefined,
        productDetails: items.map(i => `${i.productName} (x${i.quantity})${i.imei1 ? ` [IMEI: ${i.imei1}]` : ''}`).join(', '),
        productId: items[0]?.productId,
        totalProductPrice: grandTotal,
        downPayment,
        principalBalance,
        interestRatePercent,
        totalInterest,
        totalPayable: totalPayableInstallment,
        installmentCount,
        frequency,
        startDate: date,
        maturityDate: maturityDateStr,
        status: 'Active',
        schedules: previewSchedules,
        totalPaid: 0,
        remainingDue: totalPayableInstallment,
        notes: notes.trim()
      });

      toast.success(
        isBN ? 'সফল হয়েছে' : 'Success',
        isBN
          ? `বাকিতে/কিস্তি বিক্রয় চালান ${createdInvoice.invoiceNumber} সফলভাবে তৈরি হয়েছে!`
          : `Due/Installment sale ${createdInvoice.invoiceNumber} created successfully!`
      );

      if (andPrint) {
        printInstallmentSchedule(createdInvoice, [], settings);
      }

      if (onInvoiceCreated) {
        onInvoiceCreated(createdInvoice.id);
      }

      onClose();
    } catch (err: any) {
      console.error('Failed to create installment sale:', err);
      toast.error(isBN ? 'ত্রুটি' : 'Error', err.message || 'Error creating installment sale');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh]"
      >
        {/* Header with High-Contrast Blue Theme for Due/Installment Sale */}
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white px-5 py-4 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center backdrop-blur-xs shadow-inner">
              <FileText className="w-6 h-6 text-blue-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black tracking-tight">
                  {isBN ? 'বাকিতে ও কিস্তি বিক্রয় চালান (Due / Installment Sale)' : 'Due / Installment Sale Invoice'}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-blue-500/30 text-blue-100 text-[10px] font-bold uppercase tracking-wider border border-blue-400/30">
                  Hire Purchase / EMI
                </span>
              </div>
              <p className="text-xs text-blue-100/80">
                {isBN
                  ? 'ডাউন পেমেন্ট, মাসিক কিস্তি সিডিউল এবং জামিনদার চুক্তিনামা তৈরি করুন'
                  : 'Credit & hire-purchase invoicing with automated EMI schedules & guarantor contracts'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onSwitchToCashSale && (
              <button
                type="button"
                onClick={onSwitchToCashSale}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20 transition-all cursor-pointer"
                title="Switch to Cash Sale"
              >
                <DollarSign className="w-3.5 h-3.5 text-emerald-200" />
                <span>{isBN ? 'নগদ বিক্রয়' : 'Cash Sale'}</span>
              </button>
            )}

            {onSwitchToCollection && (
              <button
                type="button"
                onClick={onSwitchToCollection}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20 transition-all cursor-pointer"
                title="Switch to Installment Collection"
              >
                <Receipt className="w-3.5 h-3.5 text-purple-200" />
                <span>{isBN ? 'কিস্তি আদায়' : 'Collect EMI'}</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/50">
          {/* Section 1: Customer KYC & Guarantor Details */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  {isBN ? '১. ঋণগ্রহীতা গ্রাহকের বিবরণ (Customer KYC)' : '1. Customer KYC & Credit Profile'}
                </h3>
              </div>
              {customerExistingDue > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold font-mono">
                  Existing Due: {sym}{customerExistingDue.toLocaleString()}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div className="relative">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'গ্রাহক খুঁজুন / নির্বাচন' : 'Search / Select Customer'}
                </label>
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus-within:ring-2 focus-within:ring-blue-500 focus-within:bg-white focus-within:border-transparent transition-all">
                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={customerSearchQuery}
                    onChange={(e) => {
                      setCustomerSearchQuery(e.target.value);
                      setShowCustomerDropdown(true);
                    }}
                    onFocus={() => setShowCustomerDropdown(true)}
                    placeholder={isBN ? 'নাম বা ফোন নম্বর দিয়ে খুঁজুন...' : 'Search by name or phone...'}
                    className="w-full text-xs bg-transparent focus:outline-none"
                  />
                  {customerSearchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerSearchQuery('');
                        setSelectedCustomerId('');
                        setCustomerName('');
                        setCustomerPhone('');
                        setCustomerNid('');
                        setCustomerAddress('');
                        setCustomerExistingDue(0);
                      }}
                      className="text-slate-400 hover:text-slate-600 text-xs"
                    >
                      ×
                    </button>
                  )}
                </div>

                {/* Customer Dropdown */}
                {showCustomerDropdown && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-30 max-h-60 overflow-y-auto p-1">
                    {filteredCustomers.length === 0 ? (
                      <div className="p-3 text-center text-xs text-slate-500">
                        {isBN ? 'কোনো গ্রাহক পাওয়া যায়নি' : 'No customers found'}
                      </div>
                    ) : (
                      filteredCustomers.slice(0, 25).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            handleCustomerChange(c.id);
                            setCustomerSearchQuery(c.name);
                            setShowCustomerDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 rounded-lg flex items-center justify-between text-xs transition-colors cursor-pointer"
                        >
                          <div>
                            <div className="font-bold text-slate-800">{c.name}</div>
                            <div className="text-[10px] text-slate-500">
                              Phone: {c.phone || 'N/A'} | ID: {c.customerId || c.id.slice(0, 6)}
                            </div>
                          </div>
                          {c.totalDue > 0 && (
                            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded">
                              Due: {sym}{c.totalDue.toLocaleString()}
                            </span>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'গ্রাহকের নাম' : 'Customer Name *'}
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'মোবাইল নম্বর' : 'Phone Number *'}
                </label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'জাতীয় পরিচয়পত্র (NID)' : 'National ID (NID)'}
                </label>
                <input
                  type="text"
                  value={customerNid}
                  onChange={(e) => setCustomerNid(e.target.value)}
                  placeholder="10 or 17 digit NID"
                  className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Guarantors Toggle & Section */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowGuarantors(!showGuarantors)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{showGuarantors ? '▼ জামিনদার তথ্য লুকান (Guarantors)' : '▶ জামিনদার তথ্য যোগ করুন (Guarantors)'}</span>
              </button>

              {showGuarantors && (
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-slate-700">১ম জামিনদার (1st Guarantor):</div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={guarantor1Name}
                        onChange={(e) => setGuarantor1Name(e.target.value)}
                        placeholder="Guarantor 1 Name"
                        className="text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                      />
                      <input
                        type="text"
                        value={guarantor1Phone}
                        onChange={(e) => setGuarantor1Phone(e.target.value)}
                        placeholder="Phone Number"
                        className="text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-slate-700">২য় জামিনদার (2nd Guarantor - Optional):</div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={guarantor2Name}
                        onChange={(e) => setGuarantor2Name(e.target.value)}
                        placeholder="Guarantor 2 Name"
                        className="text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                      />
                      <input
                        type="text"
                        value={guarantor2Phone}
                        onChange={(e) => setGuarantor2Phone(e.target.value)}
                        placeholder="Phone Number"
                        className="text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Products & IMEI Details */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  {isBN ? '২. কিস্তিতে বিক্রয়কৃত পণ্য (Product & Serial/IMEI)' : '2. Financed Products & IMEI'}
                </h3>
              </div>

              {/* Quick Product Search Input */}
              <div className="relative w-full sm:w-80">
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus-within:ring-2 focus-within:ring-blue-500 focus-within:bg-white focus-within:border-transparent transition-all">
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={productSearchQuery}
                    onChange={(e) => {
                      setProductSearchQuery(e.target.value);
                      setShowProductDropdown(true);
                    }}
                    onFocus={() => setShowProductDropdown(true)}
                    placeholder={isBN ? 'বারকোড বা পণ্যের নাম দিয়ে খুঁজুন...' : 'Search product or scan barcode...'}
                    className="w-full text-xs bg-transparent focus:outline-none"
                  />
                  {productSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setProductSearchQuery('')}
                      className="text-slate-400 hover:text-slate-600 text-xs"
                    >
                      ×
                    </button>
                  )}
                </div>

                {/* Dropdown Results */}
                {showProductDropdown && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-20 max-h-60 overflow-y-auto p-1">
                    {filteredProducts.length === 0 ? (
                      <div className="p-3 text-center text-xs text-slate-500">
                        {isBN ? 'কোনো পণ্য পাওয়া যায়নি' : 'No products found'}
                      </div>
                    ) : (
                      filteredProducts.slice(0, 25).map((prod) => (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => {
                            addItem(prod);
                            setProductSearchQuery('');
                            setShowProductDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 rounded-lg flex items-center justify-between text-xs transition-colors cursor-pointer"
                        >
                          <div>
                            <div className="font-bold text-slate-800">{prod.name}</div>
                            <div className="text-[10px] text-slate-500">
                              Stock: <strong className={prod.stockQuantity > 0 ? 'text-emerald-600' : 'text-rose-600'}>{prod.stockQuantity}</strong> | SKU: {prod.sku || 'N/A'}
                            </div>
                          </div>
                          <div className="font-mono font-bold text-blue-700">
                            {sym}{prod.sellingPrice.toLocaleString()}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase bg-slate-50/70">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">{isBN ? 'পণ্য ও বিবরণ' : 'Product & IMEI'}</th>
                    <th className="py-2.5 px-3 text-center">{isBN ? 'পরিমাণ' : 'Qty'}</th>
                    <th className="py-2.5 px-3 text-right">{isBN ? 'মূল্য' : 'Selling Price'}</th>
                    <th className="py-2.5 px-3 text-right">{isBN ? 'মোট' : 'Total'}</th>
                    <th className="py-2.5 px-2 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {items.map((item, idx) => {
                    const lineTotal = item.quantity * item.unitPrice;
                    return (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3 text-slate-400 font-bold text-[11px]">{idx + 1}</td>
                        <td className="py-2.5 px-3">
                          <select
                            value={item.productId}
                            onChange={(e) => {
                              const found = products.find(p => p.id === e.target.value);
                              if (found) {
                                updateItem(idx, {
                                  productId: found.id,
                                  productName: found.name,
                                  categoryName: found.categoryName,
                                  unitPrice: found.sellingPrice,
                                  warrantyMonths: found.warrantyMonths || 12
                                });
                              }
                            }}
                            className="w-full text-xs font-bold text-slate-800 bg-transparent border-0 focus:ring-0 cursor-pointer p-0"
                          >
                            {products.map(p => (
                              <option key={p.id} value={p.id}>
                                {p.name} (Stock: {p.stockQuantity}) - {sym}{p.sellingPrice}
                              </option>
                            ))}
                          </select>
                          <div className="flex items-center gap-2 mt-1">
                            <input
                              type="text"
                              value={item.imei1 || ''}
                              onChange={(e) => updateItem(idx, { imei1: e.target.value })}
                              placeholder="IMEI / Serial Number"
                              className="text-[11px] font-mono px-2 py-0.5 bg-slate-50 border border-slate-200 rounded w-48"
                            />
                            <span className="text-[10px] text-emerald-600 font-bold">
                              Warranty: {item.warrantyMonths || 12}M
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateItem(idx, { quantity: Math.max(1, parseInt(e.target.value) || 1) })}
                            className="w-12 text-center font-bold text-xs border border-slate-200 rounded px-1 py-1"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1 font-mono font-bold text-slate-700">
                            <span>{sym}</span>
                            <input
                              type="number"
                              value={item.unitPrice}
                              onChange={(e) => updateItem(idx, { unitPrice: parseFloat(e.target.value) || 0 })}
                              className="w-24 text-right font-mono font-bold text-xs bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5"
                            />
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-black text-blue-700">
                          {sym}{lineTotal.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="text-slate-300 hover:text-rose-600 p-1 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={() => addItem()}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100/80 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBN ? '+ আরেকটি পণ্য যোগ করুন' : '+ Add Item'}</span>
            </button>
          </div>

          {/* Section 3: Installment & EMI Calculation Engine */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Calendar className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                {isBN ? '৩. কিস্তি হিসাব ও শর্তাবলী (Installment Plan Calculator)' : '3. Installment Plan & EMI Calculator'}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'ডাউন পেমেন্ট (অগ্রিম জমা)' : 'Down Payment (Advance)'}
                </label>
                <div className="relative">
                  <span className="absolute left-2.5 top-2 text-xs font-mono font-bold text-slate-400">{sym}</span>
                  <input
                    type="number"
                    value={downPayment}
                    onChange={(e) => setDownPayment(parseFloat(e.target.value) || 0)}
                    className="w-full pl-6 pr-3 py-1.5 text-sm font-mono font-black text-emerald-700 bg-emerald-50/40 border border-emerald-300 rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'জমার মাধ্যম' : 'Payment Method'}
                </label>
                <select
                  value={downPaymentMethod}
                  onChange={(e) => setDownPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="Cash">Cash in Hand</option>
                  <option value="bKash">bKash Merchant</option>
                  <option value="Nagad">Nagad Personal/Agent</option>
                  <option value="Bank Transfer">Bank Deposit</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'কিস্তির সংখ্যা (মাস)' : 'Installment Tenure (Months)'}
                </label>
                <select
                  value={installmentCount}
                  onChange={(e) => setInstallmentCount(parseInt(e.target.value) || 1)}
                  className="w-full text-xs font-bold text-blue-700 px-3 py-2 bg-blue-50/50 border border-blue-200 rounded-lg"
                >
                  <option value="3">3 Months (3 Installments)</option>
                  <option value="6">6 Months (6 Installments)</option>
                  <option value="9">9 Months (9 Installments)</option>
                  <option value="12">12 Months (1 Year)</option>
                  <option value="18">18 Months (1.5 Years)</option>
                  <option value="24">24 Months (2 Years)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? '১ম কিস্তির তারিখ' : 'First Due Date'}
                </label>
                <input
                  type="date"
                  value={firstDueDate}
                  onChange={(e) => setFirstDueDate(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            {/* Financial Summary & Monthly EMI Highlight Banner */}
            <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 shadow-md">
              <div>
                <div className="text-[10px] text-blue-300 font-bold uppercase">মোট পণ্যের মূল্য</div>
                <div className="text-base font-mono font-black">{sym}{grandTotal.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[10px] text-emerald-300 font-bold uppercase">ডাউন পেমেন্ট জমা</div>
                <div className="text-base font-mono font-black text-emerald-400">-{sym}{downPayment.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[10px] text-rose-300 font-bold uppercase">মোট বাকি ঋণ (Principal)</div>
                <div className="text-base font-mono font-black text-rose-300">{sym}{principalBalance.toLocaleString()}</div>
              </div>
              <div className="bg-white/10 p-2 rounded-lg border border-white/20 text-right">
                <div className="text-[10px] text-amber-300 font-bold uppercase">মাসিক কিস্তি (Monthly EMI)</div>
                <div className="text-lg sm:text-xl font-mono font-black text-amber-300">
                  {sym}{monthlyInstallment.toLocaleString()} <span className="text-[10px] text-white">/মাস</span>
                </div>
              </div>
            </div>

            {/* Visual Installment Schedules Table */}
            <div>
              <div className="text-[11px] font-bold text-slate-700 uppercase mb-2">
                {isBN ? 'কিস্তি পরিশোধ সিডিউল টাইমলাইন' : 'Installment Schedule Timeline'}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                {previewSchedules.map((sch) => (
                  <div
                    key={sch.installmentNo}
                    className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-center"
                  >
                    <div className="text-[10px] font-bold text-slate-500 uppercase">
                      কিস্তি #{sch.installmentNo}
                    </div>
                    <div className="text-xs font-mono font-black text-blue-700 mt-0.5">
                      {sym}{sch.amount.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                      {sch.dueDate}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="bg-slate-100 border-t border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 transition-all cursor-pointer"
          >
            {isBN ? 'বাতিল' : 'Cancel'}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSaveInvoice(false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-xs transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isBN ? 'সংরক্ষণ করুন' : 'Save Agreement'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveInvoice(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-600/20 transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{isBN ? 'সংরক্ষণ ও কিস্তি চুক্তি প্রিন্ট' : 'Save & Print Contract'}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
