import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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
  Scan,
  Store,
  Phone,
  Receipt,
  FileText
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { Product, PaymentMethod } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { printInvoice } from '../../utils/printUtility';

interface CashSaleInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInvoiceCreated?: (invoiceId: string) => void;
  onSwitchToDueSale?: () => void;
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

export const CashSaleInvoiceModal: React.FC<CashSaleInvoiceModalProps> = ({
  isOpen,
  onClose,
  onInvoiceCreated,
  onSwitchToDueSale,
  onSwitchToCollection
}) => {
  const { language, t } = useLanguage();
  const { toast } = useToast();
  const isBN = language === 'BN';

  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState(ERPStore.getCustomers());
  const [warehouses, setWarehouses] = useState(ERPStore.getWarehouses());
  const settings = ERPStore.getSettings();
  const sym = settings.currencySymbol || '৳';

  // Customer state
  const [isWalkIn, setIsWalkIn] = useState(true);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');

  // Invoice Items
  const [items, setItems] = useState<InvoiceItemState[]>([]);
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [selectedWarehouse, setSelectedWarehouse] = useState('Main Warehouse / Showroom');
  const [salesperson, setSalesperson] = useState(settings.userName || 'Authorized Staff');

  // Pricing & Discounts
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [taxPercent, setTaxPercent] = useState<number>(0);

  // Cash / Payment handling
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [amountTendered, setAmountTendered] = useState<number>(0);
  const [notes, setNotes] = useState('');

  // Quick product search dropdown visibility
  const [showProductDropdown, setShowProductDropdown] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const prods = ERPStore.getProducts();
      setProducts(prods);
      setCustomers(ERPStore.getCustomers());
      setWarehouses(ERPStore.getWarehouses());
      setItems([]);
    }
  }, [isOpen]);

  // Handle Customer Selection
  const handleCustomerChange = async (custId: string) => {
    setSelectedCustomerId(custId);
    if (custId === 'walk-in' || !custId) {
      setIsWalkIn(true);
      setCustomerName('Walk-in Customer');
      setCustomerPhone('');
      setCustomerAddress('');
    } else {
      setIsWalkIn(false);
      const cust = customers.find(c => c.id === custId || c.customerId === custId);
      if (cust) {
        setCustomerName(cust.name);
        setCustomerPhone(cust.phone || '');
        setCustomerAddress(cust.address || '');
      }
    }
  };

  const handlePhoneChange = async (phone: string) => {
    setCustomerPhone(phone);
    if (phone.trim().length >= 6) {
      const existing = customers.find(c => c.phone && c.phone.trim() === phone.trim());
      if (existing) {
        setSelectedCustomerId(existing.id);
        setCustomerName(existing.name);
        setCustomerAddress(existing.address || '');
        setIsWalkIn(false);
      }
    }
  };

  // Item management
  const addItem = (product?: Product) => {
    const prod = product || products[0];
    if (!prod) return;

    // Check if already in list
    const existingIndex = items.findIndex(i => i.productId === prod.id);
    if (existingIndex > -1 && !prod.hasImei) {
      const updated = [...items];
      updated[existingIndex].quantity += 1;
      setItems(updated);
    } else {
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
    }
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

  // Calculations
  const subtotal = items.reduce((sum, item) => {
    const lineGross = item.quantity * item.unitPrice;
    const lineNet = Math.max(0, lineGross - (item.discount || 0));
    return sum + lineNet;
  }, 0);

  const calculatedDiscount = discountType === 'percent'
    ? Math.round((subtotal * (discountValue || 0)) / 100)
    : (discountValue || 0);

  const discountedSubtotal = Math.max(0, subtotal - calculatedDiscount);
  const calculatedTax = Math.round((discountedSubtotal * (taxPercent || 0)) / 100);
  const grandTotal = discountedSubtotal + calculatedTax;

  // Auto-sync tendered amount when grand total changes
  useEffect(() => {
    if (amountTendered === 0 || amountTendered < grandTotal) {
      setAmountTendered(grandTotal);
    }
  }, [grandTotal]);

  const changeReturn = Math.max(0, amountTendered - grandTotal);

  // Search filtered products
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      if (!productSearchQuery.trim()) return true;
      const q = productSearchQuery.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.categoryName && p.categoryName.toLowerCase().includes(q))
      );
    });
  }, [products, productSearchQuery]);

  // Submission handler
  const handleSaveInvoice = async (andPrint = false, printFormat: 'a4' | 'pos' = 'pos') => {
    if (items.length === 0) {
      toast.error(isBN ? 'ত্রুটি' : 'Error', isBN ? 'অনুগ্রহ করে অন্তত একটি পণ্য যোগ করুন' : 'Please add at least one product');
      return;
    }

    if (!customerName.trim()) {
      toast.error(isBN ? 'ত্রুটি' : 'Error', isBN ? 'গ্রাহকের নাম প্রয়োজন' : 'Customer name is required');
      return;
    }

    try {
      const invoiceData = {
        customerId: isWalkIn ? undefined : selectedCustomerId,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        saveAsNewCustomer: Boolean(customerPhone.trim().length >= 6),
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
        discount: calculatedDiscount,
        tax: calculatedTax,
        paidAmount: grandTotal, // 100% paid for cash sale
        paymentMethod,
        description: `Cash Sale Invoice - ${paymentMethod}`,
        notes: notes.trim()
      };

      const createdInvoice = await ERPStore.createInvoice(invoiceData);

      toast.success(
        isBN ? 'সফল হয়েছে' : 'Success',
        isBN
          ? `নগদ বিক্রয় চালান ${createdInvoice.invoiceNumber} সফলভাবে তৈরি হয়েছে!`
          : `Cash invoice ${createdInvoice.invoiceNumber} created successfully!`
      );

      if (andPrint) {
        printInvoice(createdInvoice, settings, {
          paperSize: printFormat === 'pos' ? 'POS80' : 'A4',
          copyType: 'customer'
        });
      }

      if (onInvoiceCreated) {
        onInvoiceCreated(createdInvoice.id);
      }

      onClose();
    } catch (err: any) {
      console.error('Failed to create cash invoice:', err);
      toast.error(isBN ? 'ত্রুটি' : 'Error', err.message || 'Error creating invoice');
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
        {/* Top Header with Distinct Green Styling for Cash Sale */}
        <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 text-white px-5 py-4 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center backdrop-blur-xs shadow-inner">
              <DollarSign className="w-6 h-6 text-emerald-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black tracking-tight">
                  {isBN ? 'নগদ বিক্রয় চালান (Cash Sale Invoice)' : 'Cash Sale Invoice'}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/30 text-emerald-100 text-[10px] font-bold uppercase tracking-wider border border-emerald-400/30">
                  Instant Payment
                </span>
              </div>
              <p className="text-xs text-emerald-100/80">
                {isBN
                  ? 'সহজ ও দ্রুত নগদ বিক্রি রশিদ — কোনো জটিল কিস্তি বা জামিনদার ফর্ম নেই'
                  : 'Fast POS & spot cash sales with instant receipt generation'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Switch Buttons */}
            {onSwitchToDueSale && (
              <button
                type="button"
                onClick={onSwitchToDueSale}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20 transition-all cursor-pointer"
                title="Switch to Credit / Installment Sale"
              >
                <FileText className="w-3.5 h-3.5 text-blue-200" />
                <span>{isBN ? 'বাকিতে / কিস্তি চালান' : 'Due / Installment Sale'}</span>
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
          {/* Section 1: Customer & Sales Location */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3 pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  {isBN ? 'গ্রাহক ও শাখা নির্বাচন' : 'Customer & Outlet'}
                </h3>
              </div>

              {/* Walk-in vs Existing Customer Toggle */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => handleCustomerChange('walk-in')}
                  className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                    isWalkIn
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isBN ? 'সাধারণ কাস্টমার (Walk-in)' : 'Walk-in Customer'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (customers.length > 0) {
                      handleCustomerChange(customers[0].id);
                    }
                  }}
                  className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                    !isWalkIn
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isBN ? 'নিবন্ধিত গ্রাহক (Registered)' : 'Select Customer'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {!isWalkIn ? (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isBN ? 'গ্রাহকের তালিকা' : 'Select Customer'}
                  </label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => handleCustomerChange(e.target.value)}
                    className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone || 'No phone'}) - {sym}{c.totalDue > 0 ? `Due: ${c.totalDue}` : 'Clear'}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isBN ? 'কাস্টমার নাম' : 'Customer Name'}
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Walk-in Customer"
                    className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'মোবাইল নম্বর' : 'Phone Number'}
                </label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'ওয়্যারহাউস / শোরুম' : 'Warehouse / Outlet'}
                </label>
                <select
                  value={selectedWarehouse}
                  onChange={(e) => setSelectedWarehouse(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none"
                >
                  {warehouses.map((wh) => (
                    <option key={wh.id} value={wh.name}>
                      {wh.name}
                    </option>
                  ))}
                  {warehouses.length === 0 && (
                    <option value="Main Warehouse / Showroom">Main Warehouse / Showroom</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'বিক্রয়কর্মী' : 'Salesperson'}
                </label>
                <input
                  type="text"
                  value={salesperson}
                  onChange={(e) => setSalesperson(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Products & Items Table */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  {isBN ? 'বিক্রয়কৃত পণ্যসমূহ' : 'Purchased Items'}
                </h3>
              </div>

              {/* Quick Product Search Input */}
              <div className="relative w-full sm:w-80">
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus-within:ring-2 focus-within:ring-emerald-500 focus-within:bg-white focus-within:border-transparent transition-all">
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
                          onClick={() => addItem(prod)}
                          className="w-full text-left px-3 py-2 hover:bg-emerald-50 rounded-lg flex items-center justify-between text-xs transition-colors cursor-pointer"
                        >
                          <div>
                            <div className="font-bold text-slate-800">{prod.name}</div>
                            <div className="text-[10px] text-slate-500">
                              Stock: <strong className={prod.stockQuantity > 0 ? 'text-emerald-600' : 'text-rose-600'}>{prod.stockQuantity}</strong> | SKU: {prod.sku || 'N/A'}
                            </div>
                          </div>
                          <div className="font-mono font-bold text-emerald-700">
                            {sym}{prod.sellingPrice.toLocaleString()}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase bg-slate-50/70">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">{isBN ? 'পণ্য' : 'Product'}</th>
                    <th className="py-2.5 px-3 text-center">{isBN ? 'পরিমাণ' : 'Qty'}</th>
                    <th className="py-2.5 px-3 text-right">{isBN ? 'দর' : 'Unit Price'}</th>
                    <th className="py-2.5 px-3 text-right">{isBN ? 'ছাড়' : 'Discount'}</th>
                    <th className="py-2.5 px-3 text-right">{isBN ? 'মোট' : 'Total'}</th>
                    <th className="py-2.5 px-2 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {items.map((item, idx) => {
                    const lineTotal = Math.max(0, (item.quantity * item.unitPrice) - (item.discount || 0));
                    return (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3 text-slate-400 font-bold text-[11px]">
                          {idx + 1}
                        </td>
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
                                  availableStock: found.stockQuantity
                                });
                              }
                            }}
                            className="w-full text-xs font-bold text-slate-800 bg-transparent border-0 focus:ring-0 cursor-pointer p-0"
                          >
                            {products.map(p => (
                              <option key={p.id} value={p.id}>
                                {p.name} (Stock: {p.stockQuantity})
                              </option>
                            ))}
                          </select>
                          <div className="text-[10px] text-slate-400">
                            Category: {item.categoryName || 'General'}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
                            <button
                              type="button"
                              onClick={() => updateItem(idx, { quantity: Math.max(1, item.quantity - 1) })}
                              className="px-2 py-0.5 text-slate-500 hover:bg-slate-100 font-bold"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => updateItem(idx, { quantity: Math.max(1, parseInt(e.target.value) || 1) })}
                              className="w-10 text-center font-bold text-xs border-0 focus:outline-none p-0"
                            />
                            <button
                              type="button"
                              onClick={() => updateItem(idx, { quantity: item.quantity + 1 })}
                              className="px-2 py-0.5 text-slate-500 hover:bg-slate-100 font-bold"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1 font-mono font-bold text-slate-700">
                            <span>{sym}</span>
                            <input
                              type="number"
                              value={item.unitPrice}
                              onChange={(e) => updateItem(idx, { unitPrice: parseFloat(e.target.value) || 0 })}
                              className="w-20 text-right font-mono font-bold text-xs bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 focus:bg-white focus:outline-none"
                            />
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1 font-mono text-slate-600">
                            <span>{sym}</span>
                            <input
                              type="number"
                              value={item.discount}
                              onChange={(e) => updateItem(idx, { discount: parseFloat(e.target.value) || 0 })}
                              className="w-16 text-right font-mono text-xs bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 focus:bg-white focus:outline-none"
                            />
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-black text-emerald-700">
                          {sym}{lineTotal.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="text-slate-300 hover:text-rose-600 p-1 rounded transition-colors"
                            title="Remove item"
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
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-700 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100/80 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBN ? '+ আরেকটি পণ্য যোগ করুন' : '+ Add Another Item'}</span>
            </button>
          </div>

          {/* Section 3: Financial Summary & Instant Cash Payment Mode */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Payment Method Selector & Change Calculator */}
            <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  {isBN ? 'নগদ গ্রহণ ও পরিশোধের মাধ্যম' : 'Payment Method & Change'}
                </h3>
              </div>

              {/* Payment Mode Pills */}
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {(['Cash', 'bKash', 'Nagad', 'Card', 'Bank Transfer'] as PaymentMethod[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMethod(mode)}
                    className={`py-2 px-2 text-center text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                      paymentMethod === mode
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isBN ? 'প্রাপ্ত নগদ টাকা' : 'Amount Received'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-2 text-xs font-mono font-bold text-slate-400">{sym}</span>
                    <input
                      type="number"
                      value={amountTendered}
                      onChange={(e) => setAmountTendered(parseFloat(e.target.value) || 0)}
                      className="w-full pl-6 pr-3 py-1.5 text-sm font-mono font-black text-emerald-800 bg-emerald-50/50 border border-emerald-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isBN ? 'ফেরতযোগ্য টাকা (Change)' : 'Change Return'}
                  </label>
                  <div className="px-3 py-1.5 text-sm font-mono font-black text-emerald-700 bg-slate-100 border border-slate-200 rounded-lg">
                    {sym}{changeReturn.toLocaleString()}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'মন্তব্য বা রেফারেন্স' : 'Notes / Reference'}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={isBN ? 'কোনো বিশেষ নোট থাকলে লিখুন...' : 'Optional payment remarks or transaction ID'}
                  className="w-full text-xs px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Calculations Box */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-xl p-4 shadow-md flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>{isBN ? 'উপমোট (Subtotal):' : 'Subtotal:'}</span>
                  <span className="font-mono font-bold text-white">{sym}{subtotal.toLocaleString()}</span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <span>{isBN ? 'ইনভয়েস ডিসকাউন্ট:' : 'Invoice Discount:'}</span>
                    <button
                      type="button"
                      onClick={() => setDiscountType(discountType === 'fixed' ? 'percent' : 'fixed')}
                      className="px-1.5 py-0.5 rounded bg-slate-700 text-[10px] font-mono text-emerald-300 uppercase"
                    >
                      {discountType === 'fixed' ? sym : '%'}
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                      className="w-16 text-right font-mono text-xs bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5 text-white focus:outline-none"
                    />
                    <span className="font-mono text-rose-300">(-{sym}{calculatedDiscount.toLocaleString()})</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <span>{isBN ? 'ভ্যাট / ট্যাক্স (%):' : 'VAT / Tax (%):'}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={taxPercent}
                      onChange={(e) => setTaxPercent(parseFloat(e.target.value) || 0)}
                      className="w-12 text-right font-mono text-xs bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5 text-white focus:outline-none"
                    />
                    <span className="font-mono text-emerald-300">(+{sym}{calculatedTax.toLocaleString()})</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-700/80">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {isBN ? 'সর্বমোট প্রদেয় (Grand Total):' : 'Net Grand Total:'}
                  </span>
                  <span className="text-xl sm:text-2xl font-mono font-black text-emerald-400">
                    {sym}{grandTotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] text-emerald-300 mt-1">
                  <span>{isBN ? 'পরিশোধের স্থিতি:' : 'Payment Status:'}</span>
                  <span className="font-bold uppercase tracking-wider">
                    {isBN ? 'পরিশোধিত (100% Full Paid)' : '100% Full Paid'}
                  </span>
                </div>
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
            {/* Save Only */}
            <button
              type="button"
              onClick={() => handleSaveInvoice(false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-xs transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isBN ? 'সংরক্ষণ করুন' : 'Save Only'}</span>
            </button>

            {/* Save & Print POS 80mm Slip */}
            <button
              type="button"
              onClick={() => handleSaveInvoice(true, 'pos')}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{isBN ? 'সংরক্ষণ ও POS প্রিন্ট (80mm)' : 'Save & POS Print (80mm)'}</span>
            </button>

            {/* Save & Print A4 Invoice */}
            <button
              type="button"
              onClick={() => handleSaveInvoice(true, 'a4')}
              className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{isBN ? 'A4 ইনভয়েস প্রিন্ট' : 'Save & A4 Print'}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
