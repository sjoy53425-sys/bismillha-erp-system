import React, { useState } from 'react';
import { X, Plus, Trash2, Printer, Search, Smartphone, Calendar, CreditCard, FileText, User, Receipt, Check, Sparkles } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { PaymentMethod } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { printInvoice } from '../../utils/printUtility';

interface CreateInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInvoiceCreated: (invoiceId: string) => void;
}

export const CreateInvoiceModal: React.FC<CreateInvoiceModalProps> = ({
  isOpen,
  onClose,
  onInvoiceCreated
}) => {
  const { language, t } = useLanguage();
  const customers = ERPStore.getCustomers();
  const lastCustomer = ERPStore.getLastCustomer();
  const nextCustomerId = ERPStore.getNextCustomerId();
  const products = ERPStore.getProducts();
  const imeiRecords = ERPStore.getImeiRecords().filter(r => r.status === 'IN_STOCK');
  const settings = ERPStore.getSettings();

  const [selectedCustomerOption, setSelectedCustomerOption] = useState<string>('custom');
  const [customerIdCode, setCustomerIdCode] = useState<string>(ERPStore.getNextCustomerId());
  const [customerName, setCustomerName] = useState<string>('Cash Customer');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [customerAddress, setCustomerAddress] = useState<string>('');
  const [guarantor1Name, setGuarantor1Name] = useState<string>('');
  const [guarantor1Phone, setGuarantor1Phone] = useState<string>('');
  const [guarantor1Address, setGuarantor1Address] = useState<string>('');
  const [guarantor2Name, setGuarantor2Name] = useState<string>('');
  const [guarantor2Phone, setGuarantor2Phone] = useState<string>('');
  const [guarantor2Address, setGuarantor2Address] = useState<string>('');
  const [saveAsNewCustomer, setSaveAsNewCustomer] = useState<boolean>(false);

  const [salesperson, setSalesperson] = useState('Shoyaiv Ahmed');
  const [warehouse, setWarehouse] = useState('Main Store');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [discount, setDiscount] = useState<number>(0);
  const [tax, setTax] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [installmentMonths, setInstallmentMonths] = useState<number>(3);

  const handleSelectCustomerOption = (optId: string) => {
    setSelectedCustomerOption(optId);
    if (optId === 'custom') {
      setCustomerIdCode(ERPStore.getNextCustomerId());
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
      setSaveAsNewCustomer(false);
    } else {
      const found = customers.find(c => c.id === optId);
      if (found) {
        setCustomerIdCode(found.customerId || found.id);
        setCustomerName(found.name);
        setCustomerPhone(found.phone || '');
        setCustomerAddress(found.address || '');
        setSaveAsNewCustomer(false);
      }
    }
  };

  const handleCustomerNameChange = (val: string) => {
    setCustomerName(val);
    const matched = customers.find(c => c.name.toLowerCase() === val.trim().toLowerCase());
    if (matched) {
      setSelectedCustomerOption(matched.id);
      setCustomerIdCode(matched.customerId || matched.id);
      if (matched.phone) setCustomerPhone(matched.phone);
      if (matched.address) setCustomerAddress(matched.address);
    } else if (selectedCustomerOption !== 'custom') {
      setSelectedCustomerOption('custom');
      setCustomerIdCode(ERPStore.getNextCustomerId());
    }
  };

  const [defaultPrintFormat, setDefaultPrintFormat] = useState<'A4' | 'POS80'>('A4');

  const [items, setItems] = useState<
    {
      productId: string;
      imeiRecordId?: string;
      imei1?: string;
      quantity: number;
      unitPrice: number;
      discount: number;
      tax: number;
    }[]
  >([
    {
      productId: products[0]?.id || '',
      quantity: 1,
      unitPrice: products[0]?.sellingPrice || 0,
      discount: 0,
      tax: 0
    }
  ]);

  if (!isOpen) return null;

  const handleAddItem = () => {
    const defaultProd = products[0];
    setItems(prev => [
      ...prev,
      {
        productId: defaultProd?.id || '',
        quantity: 1,
        unitPrice: defaultProd?.sellingPrice || 0,
        discount: 0,
        tax: 0
      }
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleProductChange = (index: number, productId: string) => {
    const prod = products.find(p => p.id === productId);
    setItems(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        productId,
        unitPrice: prod?.sellingPrice || 0,
        imeiRecordId: undefined,
        imei1: undefined
      };
      return updated;
    });
  };

  const handleImeiChange = (index: number, imeiRecordId: string) => {
    const rec = imeiRecords.find(r => r.id === imeiRecordId);
    setItems(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        imeiRecordId,
        imei1: rec?.imei1,
        unitPrice: rec?.sellingPrice || updated[index].unitPrice
      };
      return updated;
    });
  };

  // Calculate totals
  const itemsSubtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice - item.discount + item.tax,
    0
  );
  const grandTotal = Math.max(0, itemsSubtotal - discount + tax);
  const dueAmount = Math.max(0, grandTotal - paidAmount);
  const validMonths = Math.max(1, installmentMonths || 1);
  const monthlyInstallment = dueAmount > 0 ? Math.round((dueAmount / validMonths) * 100) / 100 : 0;

  const processCreateInvoice = (actionType: 'save_only' | 'save_and_print', printFormat: 'A4' | 'POS80' = defaultPrintFormat) => {
    if (!customerName.trim()) {
      alert('Please enter a customer name.');
      return;
    }
    if (items.length === 0) {
      alert('Please add at least one product item.');
      return;
    }

    const createdInv = ERPStore.createInvoice({
      customerId: selectedCustomerOption !== 'custom' ? selectedCustomerOption : undefined,
      customCustomerId: customerIdCode.trim(),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerAddress: customerAddress.trim(),
      guarantor1Name: guarantor1Name.trim(),
      guarantor1Phone: guarantor1Phone.trim(),
      guarantor1Address: guarantor1Address.trim(),
      guarantor2Name: guarantor2Name.trim(),
      guarantor2Phone: guarantor2Phone.trim(),
      guarantor2Address: guarantor2Address.trim(),
      saveAsNewCustomer: saveAsNewCustomer && selectedCustomerOption === 'custom',
      salesperson,
      warehouse,
      items,
      discount,
      tax,
      paidAmount,
      paymentMethod,
      installmentMonths: (dueAmount > 0 || paymentMethod === 'Credit') ? validMonths : undefined,
      monthlyInstallment: (dueAmount > 0 || paymentMethod === 'Credit') ? monthlyInstallment : undefined
    });

    if (actionType === 'save_and_print') {
      printInvoice(createdInv, settings, {
        paperSize: printFormat,
        copyType: 'customer',
        showWatermark: true,
        showInstallments: true,
        showGuarantors: true
      });
    }

    onInvoiceCreated(createdInv.id);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    processCreateInvoice('save_and_print', defaultPrintFormat);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-800 text-white flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-blue-400" />
              Create Sales Invoice
            </h3>
            <p className="text-xs text-slate-300">
              Generate official tax sale bill with IMEI & inventory updates
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-700 text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Section 1: Customer Details & Invoice Parameters */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-2 gap-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-blue-600 text-white rounded-lg">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                    {language === 'BN' ? 'গ্রাহকের তথ্য (Customer Details)' : 'CUSTOMER INFORMATION'}
                  </h4>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {language === 'BN'
                      ? 'পূর্বে যুক্ত গ্রাহক নির্বাচন করুন অথবা যেকোনো নতুন নাম টাইপ করুন'
                      : 'Select a previously added customer or write any custom name for this sale'}
                  </p>
                </div>
              </div>

              {/* Quick Select Previously Added Customers List */}
              {customers.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-600">
                    {language === 'BN' ? 'সংরক্ষিত গ্রাহক তালিকা:' : 'Previously Added Customers List:'}
                  </span>
                  <select
                    value={selectedCustomerOption}
                    onChange={e => handleSelectCustomerOption(e.target.value)}
                    className="text-xs p-1.5 bg-white border border-blue-400 rounded-lg font-bold text-blue-900 shadow-2xs focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="custom">
                      {language === 'BN' ? '✍️ যেকোনো নাম টাইপ করুন (Write Any Name)' : '✍️ Write Any Custom Name'}
                    </option>
                    {lastCustomer && (
                      <option value={lastCustomer.id} className="font-bold bg-amber-100 text-amber-950">
                        ⚡ LAST CUSTOMER: {lastCustomer.name} [{lastCustomer.customerId || lastCustomer.id}]
                      </option>
                    )}
                    <optgroup label="Saved Customers">
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.phone || 'No Phone'}) — [{c.customerId || c.id}]
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              )}
            </div>

            {/* Last Customer ID Highlight Banner */}
            {lastCustomer && (
              <div className="bg-amber-50/90 border border-amber-300 rounded-lg p-2.5 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-amber-500 text-white px-2 py-0.5 rounded shadow-2xs">
                    {language === 'BN' ? 'সর্বশেষ কাস্টমার আইডি:' : 'LAST CUSTOMER ID:'}
                  </span>
                  <span className="font-black text-xs text-amber-950 bg-amber-200/80 px-2 py-0.5 rounded border border-amber-300">
                    {lastCustomer.customerId || lastCustomer.id}
                  </span>
                  <span className="text-[11px] font-bold text-amber-900">
                    {lastCustomer.name} {lastCustomer.phone ? `(${lastCustomer.phone})` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectCustomerOption(lastCustomer.id)}
                  className="text-[11px] font-bold bg-amber-600 hover:bg-amber-700 active:scale-95 text-white px-3 py-1 rounded-md shadow-2xs transition-all flex items-center gap-1 cursor-pointer"
                >
                  <span>{language === 'BN' ? 'সর্বশেষ গ্রাহক নির্বাচন করুন' : '⚡ Use Last Customer ID'}</span>
                </button>
              </div>
            )}

            {/* Inputs Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3">
              {/* Customer ID (Always visible) */}
              <div className="md:col-span-1">
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1 flex items-center justify-between">
                  <span>Customer ID *</span>
                  <span className="text-[9px] text-blue-600 font-bold uppercase">(ID Code)</span>
                </label>
                <input
                  type="text"
                  value={customerIdCode}
                  onChange={e => setCustomerIdCode(e.target.value)}
                  placeholder="CUST-1001"
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-black text-slate-800"
                  required
                />
                {lastCustomer && (
                  <p className="text-[10px] font-bold text-amber-800 mt-1 flex items-center gap-1">
                    <span>Last ID:</span>
                    <span className="font-black text-amber-950 bg-amber-100 px-1 rounded border border-amber-300">
                      {lastCustomer.customerId || lastCustomer.id}
                    </span>
                  </p>
                )}
              </div>

              {/* Write Any Customer Name */}
              <div className="md:col-span-2">
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1 flex items-center justify-between">
                  <span>Customer Name (Write Any Name) *</span>
                  {selectedCustomerOption !== 'custom' && (
                    <span className="text-[9px] text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                      Linked
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={e => handleCustomerNameChange(e.target.value)}
                  placeholder="Write any customer name (e.g. Rahim, Walk-in)..."
                  className="w-full text-xs p-2 bg-white border-2 border-blue-400 rounded-lg focus:ring-2 focus:ring-blue-500 font-bold text-slate-900 shadow-2xs"
                  required
                />
              </div>

              {/* Customer Phone */}
              <div className="md:col-span-1">
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  Customer Phone
                </label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={e => setCustomerPhone(e.target.value)}
                  placeholder="017xxxxxxxx"
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium text-slate-800"
                />
              </div>

              {/* Customer Address */}
              <div className="md:col-span-1">
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  {language === 'BN' ? 'গ্রাহকের ঠিকানা' : 'Customer Address'}
                </label>
                <input
                  type="text"
                  value={customerAddress}
                  onChange={e => setCustomerAddress(e.target.value)}
                  placeholder="e.g. House 12, Mirpur, Dhaka"
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium text-slate-800"
                />
              </div>

              {/* Save as New Customer Option */}
              <div className="md:col-span-1 flex items-end">
                <label className="flex items-center gap-2 p-2 bg-white border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-100 w-full text-xs font-semibold text-slate-700 select-none">
                  <input
                    type="checkbox"
                    checked={saveAsNewCustomer}
                    onChange={e => setSaveAsNewCustomer(e.target.checked)}
                    disabled={selectedCustomerOption !== 'custom'}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                  />
                  <span className="text-[10px] leading-tight font-bold">
                    {language === 'BN' ? 'তালিকায় সেভ করুন' : 'Save to Customer List'}
                  </span>
                </label>
              </div>
            </div>

            {/* Operations Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Salesperson
                </label>
                <input
                  type="text"
                  value={salesperson}
                  onChange={e => setSalesperson(e.target.value)}
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Warehouse / Store
                </label>
                <input
                  type="text"
                  value={warehouse}
                  onChange={e => setWarehouse(e.target.value)}
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={e => {
                    const selected = e.target.value as PaymentMethod;
                    setPaymentMethod(selected);
                    if (selected === 'Credit' && (paidAmount >= grandTotal || paidAmount === 0) && grandTotal > 0) {
                      setPaidAmount(Math.round(grandTotal * 0.2)); // Suggest 20% down payment on credit sale
                    }
                  }}
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium"
                >
                  <option value="Cash">Cash</option>
                  <option value="bKash">bKash Mobile Banking</option>
                  <option value="Nagad">Nagad Mobile Banking</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card Payment</option>
                  <option value="Credit">Credit (Due Payment)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Items Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Invoice Product Line Items
              </h4>
              <button
                type="button"
                onClick={handleAddItem}
                className="px-3 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-semibold flex items-center gap-1 border border-blue-200"
              >
                <Plus className="w-3.5 h-3.5" /> Add Product
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-2.5">Product</th>
                    <th className="p-2.5">Select IMEI / Serial</th>
                    <th className="p-2.5 w-20">Qty</th>
                    <th className="p-2.5 w-28">Unit Price ({settings.currencySymbol})</th>
                    <th className="p-2.5 w-24">Discount</th>
                    <th className="p-2.5 w-28 text-right">Total</th>
                    <th className="p-2.5 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {items.map((item, idx) => {
                    const prod = products.find(p => p.id === item.productId);
                    const availImeis = imeiRecords.filter(r => r.productId === item.productId);
                    const lineTotal =
                      item.quantity * item.unitPrice - item.discount + item.tax;

                    return (
                      <tr key={idx} className="hover:bg-slate-50">
                        {/* Product Picker */}
                        <td className="p-2.5">
                          <select
                            value={item.productId}
                            onChange={e => handleProductChange(idx, e.target.value)}
                            className="w-full text-xs p-1.5 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 font-medium"
                          >
                            {products.map(p => (
                              <option key={p.id} value={p.id}>
                                {p.name} (Stock: {p.stockQuantity})
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* IMEI Selection if applicable */}
                        <td className="p-2.5">
                          {prod?.hasImei ? (
                            <select
                              value={item.imeiRecordId || ''}
                              onChange={e => handleImeiChange(idx, e.target.value)}
                              className="w-full text-xs p-1.5 border border-amber-300 bg-amber-50/50 rounded focus:ring-1 focus:ring-amber-500 font-medium text-amber-900"
                            >
                              <option value="">Select IMEI Number</option>
                              {availImeis.map(im => (
                                <option key={im.id} value={im.id}>
                                  IMEI: {im.imei1} ({im.color || 'Standard'})
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-slate-400 text-[11px] italic">
                              Non-IMEI product
                            </span>
                          )}
                        </td>

                        {/* Qty */}
                        <td className="p-2.5">
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={e => {
                              const q = parseInt(e.target.value) || 1;
                              setItems(prev => {
                                const u = [...prev];
                                u[idx].quantity = q;
                                return u;
                              });
                            }}
                            className="w-full text-xs p-1.5 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 text-center font-bold"
                          />
                        </td>

                        {/* Price */}
                        <td className="p-2.5">
                          <input
                            type="number"
                            value={item.unitPrice}
                            onChange={e => {
                              const p = parseFloat(e.target.value) || 0;
                              setItems(prev => {
                                const u = [...prev];
                                u[idx].unitPrice = p;
                                return u;
                              });
                            }}
                            className="w-full text-xs p-1.5 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 font-bold"
                          />
                        </td>

                        {/* Discount */}
                        <td className="p-2.5">
                          <input
                            type="number"
                            value={item.discount}
                            onChange={e => {
                              const d = parseFloat(e.target.value) || 0;
                              setItems(prev => {
                                const u = [...prev];
                                u[idx].discount = d;
                                return u;
                              });
                            }}
                            className="w-full text-xs p-1.5 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500"
                          />
                        </td>

                        {/* Line Total */}
                        <td className="p-2.5 text-right font-extrabold text-blue-900">
                          {lineTotal.toLocaleString()}
                        </td>

                        {/* Delete line */}
                        <td className="p-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="text-red-500 hover:text-red-700 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3: Guarantors & Payment Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
            <div className="space-y-4">
              <div className="border-b border-slate-200 pb-1.5 flex items-center justify-between">
                <h5 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-600" />
                  <span>{language === 'BN' ? 'জামিনদার / গ্যারান্টর বিবরণ (Guarantors Details)' : 'GUARANTORS & REFERENCE DETAILS'}</span>
                </h5>
                <span className="text-[10px] text-slate-500 font-semibold">
                  {language === 'BN' ? 'বকেয়া/কিস্তি বিক্রয়ের জন্য প্রয়োজনীয়' : 'For credit & installment sales'}
                </span>
              </div>

              {/* 1st Guarantor Box */}
              <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                  <span className="text-[11px] font-black text-blue-900 uppercase">
                    {language === 'BN' ? '১ম জামিনদার (1st Guarantor)' : '1ST GUARANTOR'}
                  </span>
                  <span className="text-[9px] font-bold text-slate-400">Primary Guarantor</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                      {language === 'BN' ? '১ম জামিনদারের নাম' : 'Name'}
                    </label>
                    <input
                      type="text"
                      value={guarantor1Name}
                      onChange={e => setGuarantor1Name(e.target.value)}
                      placeholder="1st Guarantor Name"
                      className="w-full text-xs p-1.5 bg-slate-50 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                      {language === 'BN' ? 'ফোন নম্বর' : 'Phone'}
                    </label>
                    <input
                      type="text"
                      value={guarantor1Phone}
                      onChange={e => setGuarantor1Phone(e.target.value)}
                      placeholder="017xxxxxxxx"
                      className="w-full text-xs p-1.5 bg-slate-50 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 font-medium"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                    {language === 'BN' ? '১ম জামিনদারের ঠিকানা' : 'Address'}
                  </label>
                  <input
                    type="text"
                    value={guarantor1Address}
                    onChange={e => setGuarantor1Address(e.target.value)}
                    placeholder="Full address of 1st Guarantor"
                    className="w-full text-xs p-1.5 bg-slate-50 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 font-medium"
                  />
                </div>
              </div>

              {/* 2nd Guarantor Box */}
              <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2 shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                  <span className="text-[11px] font-black text-blue-900 uppercase">
                    {language === 'BN' ? '২য় জামিনদার (2nd Guarantor)' : '2ND GUARANTOR'}
                  </span>
                  <span className="text-[9px] font-bold text-slate-400">Secondary Guarantor</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                      {language === 'BN' ? '২য় জামিনদারের নাম' : 'Name'}
                    </label>
                    <input
                      type="text"
                      value={guarantor2Name}
                      onChange={e => setGuarantor2Name(e.target.value)}
                      placeholder="2nd Guarantor Name"
                      className="w-full text-xs p-1.5 bg-slate-50 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                      {language === 'BN' ? 'ফোন নম্বর' : 'Phone'}
                    </label>
                    <input
                      type="text"
                      value={guarantor2Phone}
                      onChange={e => setGuarantor2Phone(e.target.value)}
                      placeholder="018xxxxxxxx"
                      className="w-full text-xs p-1.5 bg-slate-50 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 font-medium"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                    {language === 'BN' ? '২য় জামিনদারের ঠিকানা' : 'Address'}
                  </label>
                  <input
                    type="text"
                    value={guarantor2Address}
                    onChange={e => setGuarantor2Address(e.target.value)}
                    placeholder="Full address of 2nd Guarantor"
                    className="w-full text-xs p-1.5 bg-slate-50 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 font-medium"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between font-semibold text-slate-600">
                <span>Subtotal:</span>
                <span>{settings.currencySymbol} {itemsSubtotal.toLocaleString()}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-600">Overall Discount:</span>
                <input
                  type="number"
                  value={discount}
                  onChange={e => setDiscount(parseFloat(e.target.value) || 0)}
                  className="w-28 text-xs p-1 border border-slate-300 rounded text-right font-bold"
                />
              </div>

              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-600">Tax / VAT ({settings.currencySymbol}):</span>
                <input
                  type="number"
                  value={tax}
                  onChange={e => setTax(parseFloat(e.target.value) || 0)}
                  className="w-28 text-xs p-1 border border-slate-300 rounded text-right font-bold"
                />
              </div>

              <div className="flex justify-between text-base font-extrabold text-blue-900 border-t border-slate-300 pt-2">
                <span>Grand Total:</span>
                <span>{settings.currencySymbol} {grandTotal.toLocaleString()}</span>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="font-extrabold text-emerald-800 text-xs block">
                      {language === 'BN' ? 'ডাউন পেমেন্ট / অগ্রিম পরিশোধ:' : 'Down Payment / Paid Amount:'}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">
                      {language === 'BN' ? 'বিক্রয়ের সময় সংগৃহীত ডাউন পেমেন্ট' : 'Initial upfront payment collected'}
                    </span>
                  </div>
                  <input
                    type="number"
                    value={paidAmount}
                    onChange={e => setPaidAmount(parseFloat(e.target.value) || 0)}
                    className="w-28 text-xs p-1.5 border-2 border-emerald-500 bg-emerald-50/80 rounded-lg text-right font-black text-emerald-900 shadow-2xs focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Quick Down Payment Percentage Presets */}
                <div className="flex flex-wrap items-center justify-end gap-1 pt-0.5">
                  <span className="text-[10px] font-bold text-slate-400 mr-1">
                    {language === 'BN' ? 'ডাউন পেমেন্ট %:' : 'Quick %:'}
                  </span>
                  {[0, 10, 20, 25, 30, 50, 100].map(pct => {
                    const calcVal = Math.round((grandTotal * pct) / 100);
                    const isSelected = paidAmount === calcVal;
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setPaidAmount(calcVal)}
                        className={`text-[10px] px-2 py-0.5 rounded font-extrabold transition-all border ${
                          isSelected
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                        }`}
                      >
                        {pct === 0 ? '0%' : pct === 100 ? '100% (Full)' : `${pct}%`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between text-sm font-bold text-red-600 border-t border-dashed border-slate-300 pt-2">
                <span>{language === 'BN' ? 'অবশিষ্ট বকেয়া (Remaining Due):' : 'Remaining Due Balance:'}</span>
                <span>{settings.currencySymbol} {dueAmount.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Section 4: DOWN PAYMENT & MONTHLY INSTALLMENT PLAN (Triggered on Due or Credit Payment) */}
          {(dueAmount > 0 || paymentMethod === 'Credit') && (
            <div className="bg-gradient-to-r from-amber-50 via-amber-50/50 to-slate-50 p-4 rounded-xl border-2 border-amber-300 space-y-4 shadow-sm animate-in fade-in duration-200">
              <div className="flex flex-wrap items-center justify-between border-b border-amber-200 pb-2 gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-amber-500 text-white rounded-lg">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center gap-2">
                      <span>{language === 'BN' ? 'ডাউন পেমেন্ট ও কিস্তি পরিশোধ প্ল্যান' : 'DOWN PAYMENT & MONTHLY INSTALLMENT PLAN'}</span>
                      <span className="text-[10px] bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-bold">
                        {paymentMethod === 'Credit' ? 'Credit Sale Active' : 'Due Billing Active'}
                      </span>
                    </h5>
                    <p className="text-[11px] text-amber-800 font-medium">
                      {language === 'BN'
                        ? 'ডাউন পেমেন্ট গ্রহণ করুন এবং অবশিষ্ট বকেয়া টাকার কিস্তির মেয়াদ (মাস) নির্ধারণ করুন'
                        : 'Collect upfront down payment and specify monthly payment duration for remaining due balance'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-200">
                    {language === 'BN' ? 'ডাউন পেমেন্ট:' : 'Down Payment:'} {settings.currencySymbol} {paidAmount.toLocaleString()} ({Math.round((paidAmount / Math.max(1, grandTotal)) * 100)}%)
                  </span>
                  <span className="text-xs font-black text-red-700 bg-red-100 px-2.5 py-1 rounded-full border border-red-200">
                    {language === 'BN' ? 'অবশিষ্ট বকেয়া:' : 'Due:'} {settings.currencySymbol} {dueAmount.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Months Selector */}
                <div>
                  <label className="block text-xs font-extrabold text-slate-800 mb-1">
                    {language === 'BN' ? 'পরিশোধের মেয়াদ (কত মাস লাগবে?)' : 'Installment Duration (Months)'} *
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="60"
                      value={installmentMonths}
                      onChange={e => setInstallmentMonths(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full text-sm p-2 bg-white border border-amber-400 rounded-lg font-black text-amber-950 text-center shadow-xs focus:ring-2 focus:ring-amber-500"
                    />
                    <span className="text-xs font-bold text-amber-900 shrink-0">
                      {language === 'BN' ? 'মাস' : 'Months'}
                    </span>
                  </div>

                  {/* Quick Select Preset Pills */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {[1, 2, 3, 6, 9, 12, 18, 24].map(m => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setInstallmentMonths(m)}
                        className={`text-[11px] px-2.5 py-0.5 rounded-md font-bold transition-all border ${
                          installmentMonths === m
                            ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-100'
                        }`}
                      >
                        {m} {language === 'BN' ? 'মাস' : 'Mos'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Monthly Installment Rate Result */}
                <div className="bg-white p-3 rounded-xl border border-amber-300 shadow-xs flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-extrabold text-amber-900 uppercase tracking-wide block">
                      {language === 'BN' ? 'মাসিক কিস্তির পরিমাণ (Monthly EMI)' : 'Monthly Installment Amount'}
                    </span>
                    <span className="text-2xl font-black text-emerald-700 block tracking-tight mt-1">
                      {settings.currencySymbol} {monthlyInstallment.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 mt-2 block bg-slate-100 p-1 rounded text-center">
                    {language === 'BN'
                      ? `বকেয়া ৳${dueAmount.toLocaleString()} ÷ ${installmentMonths} মাস = ৳${monthlyInstallment.toLocaleString()}/মাস`
                      : `Due ${settings.currencySymbol}${dueAmount.toLocaleString()} over ${installmentMonths} months`}
                  </span>
                </div>

                {/* Installment Summary Card */}
                <div className="bg-amber-100/60 p-3 rounded-xl border border-amber-300/80 flex flex-col justify-between text-xs">
                  <div>
                    <span className="font-bold text-amber-950 block mb-1">
                      {language === 'BN' ? 'ক্যালকুলেশন সারাংশ:' : 'Installment Breakdown:'}
                    </span>
                    <ul className="space-y-1 text-[11px] text-amber-900 font-medium">
                      <li>• {language === 'BN' ? 'মোট বিক্রয় মূল্য:' : 'Grand Total:'} <strong>{settings.currencySymbol} {grandTotal.toLocaleString()}</strong></li>
                      <li>• {language === 'BN' ? 'ডাউন পেমেন্ট:' : 'Down Payment:'} <strong className="text-emerald-700">{settings.currencySymbol} {paidAmount.toLocaleString()}</strong></li>
                      <li>• {language === 'BN' ? 'অবশিষ্ট বকেয়া:' : 'Remaining Due:'} <strong className="text-red-700">{settings.currencySymbol} {dueAmount.toLocaleString()}</strong></li>
                      <li>• {language === 'BN' ? 'মাসিক কিস্তি:' : 'Monthly EMI:'} <strong className="text-emerald-700">{settings.currencySymbol} {monthlyInstallment.toLocaleString()}/mo ({installmentMonths} {language === 'BN' ? 'মাস' : 'M'})</strong></li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-200">
            {/* Print Format Option */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">
                {language === 'BN' ? 'প্রিন্ট পেপার সাইজ:' : 'Print Layout:'}
              </span>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-300">
                <button
                  type="button"
                  onClick={() => setDefaultPrintFormat('A4')}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                    defaultPrintFormat === 'A4'
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  📄 A4 Standard
                </button>
                <button
                  type="button"
                  onClick={() => setDefaultPrintFormat('POS80')}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                    defaultPrintFormat === 'POS80'
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  🧾 80mm POS Thermal
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 flex-wrap">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => processCreateInvoice('save_only')}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold border border-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4 text-slate-600" />
                <span>Save Only</span>
              </button>

              <button
                type="button"
                onClick={() => processCreateInvoice('save_and_print', 'POS80')}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow-md shadow-amber-600/20 flex items-center gap-1.5 transition-all active:scale-98 cursor-pointer"
                title="Save & Print 80mm POS Thermal Receipt immediately"
              >
                <Receipt className="w-4 h-4" />
                <span>Save & Print POS (80mm)</span>
              </button>

              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-md shadow-blue-500/20 flex items-center gap-1.5 transition-all active:scale-98 cursor-pointer"
                title="Save and print A4 invoice"
              >
                <Printer className="w-4 h-4" />
                <span>Save & Print A4 Invoice</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
