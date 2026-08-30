import React, { useState } from 'react';
import {
  X,
  Printer,
  FileText,
  Copy,
  Receipt,
  Layers,
  Sparkles,
  QrCode,
  ShieldCheck,
  Smartphone,
  Eye,
  Check,
  MessageSquare
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { useLanguage } from '../../context/LanguageContext';
import { printInvoice } from '../../utils/printUtility';
import { WhatsAppInvoiceModal } from './WhatsAppInvoiceModal';

interface InvoiceDetailPrintModalProps {
  isOpen?: boolean;
  invoiceId: string | null;
  onClose: () => void;
}

export type PaperSize = 'A4' | 'A5' | 'POS80' | 'POS58';
export type CopyType = 'customer' | 'office' | 'challan';

export const InvoiceDetailPrintModal: React.FC<InvoiceDetailPrintModalProps> = ({
  isOpen = true,
  invoiceId,
  onClose
}) => {
  const { language } = useLanguage();
  const isBN = language === 'BN';

  const [paperSize, setPaperSize] = useState<PaperSize>(() => {
    return (localStorage.getItem('erp_preferred_paper_size') as PaperSize) || 'A4';
  });
  const [preferredPrinter, setPreferredPrinter] = useState<string>(() => {
    return localStorage.getItem('erp_preferred_printer') || 'Default System Printer';
  });
  const [copyType, setCopyType] = useState<CopyType>('customer');
  const [showWatermark, setShowWatermark] = useState<boolean>(true);
  const [showGuarantors, setShowGuarantors] = useState<boolean>(true);
  const [showInstallments, setShowInstallments] = useState<boolean>(true);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);

  if (!isOpen || !invoiceId) return null;

  const invoices = ERPStore.getSaleInvoices();
  const invoice = invoices.find(inv => inv.id === invoiceId);
  const settings = ERPStore.getSettings();

  if (!invoice) return null;

  const handlePaperSizeChange = (size: PaperSize) => {
    setPaperSize(size);
    localStorage.setItem('erp_preferred_paper_size', size);
  };

  const handlePrinterChange = (printer: string) => {
    setPreferredPrinter(printer);
    localStorage.setItem('erp_preferred_printer', printer);
  };

  const handlePrint = () => {
    printInvoice(invoice, settings, {
      paperSize,
      copyType,
      showWatermark,
      showGuarantors,
      showInstallments
    });
  };

  const handleCopyDetails = () => {
    const summaryText = `*INVOICE: ${invoice.invoiceNumber}*\nCompany: ${settings.companyName}\nCustomer: ${invoice.customerName} (${invoice.customerPhone || 'N/A'})\nDate: ${invoice.date}\nTotal: ${settings.currencySymbol} ${invoice.grandTotal.toLocaleString()}\nPaid: ${settings.currencySymbol} ${invoice.paidAmount.toLocaleString()}\nDue: ${settings.currencySymbol} ${invoice.dueAmount.toLocaleString()}\nStatus: ${invoice.paymentStatus}`;
    navigator.clipboard.writeText(summaryText);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2500);
  };

  const getCopyLabel = () => {
    switch (copyType) {
      case 'customer':
        return isBN ? 'গ্রাহক কপি (Customer Copy)' : 'Customer Copy';
      case 'office':
        return isBN ? 'দোকান / অফিস কপি (Office Copy)' : 'Office Copy';
      case 'challan':
        return isBN ? 'ডেলিভারি চালান কপি (Delivery Challan)' : 'Delivery Challan / Gate Pass';
      default:
        return 'Original Copy';
    }
  };

  const isThermal = paperSize === 'POS80' || paperSize === 'POS58';

  return (
    <div className="fixed inset-0 z-50 print-invoice-modal-backdrop bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className={`bg-white w-full rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-4 sm:my-8 animate-in fade-in zoom-in-95 duration-150 print-invoice-modal-card transition-all ${
        paperSize === 'POS58' ? 'max-w-sm' : paperSize === 'POS80' ? 'max-w-lg' : 'max-w-3xl'
      }`}>
        
        {/* ACTION & PRINT OPTIONS HEADER BAR (Hidden when printing) */}
        <div className="bg-slate-900 text-white p-4 print:hidden space-y-3 border-b border-slate-800">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-sm text-white flex items-center gap-2">
                  {isBN ? 'ইনভয়েস প্রিন্ট প্রিভিউ' : 'Invoice Print Preview'}
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-blue-300 font-normal">
                    {invoice.invoiceNumber}
                  </span>
                </span>
                <p className="text-[11px] text-slate-400">
                  {paperSize === 'POS58'
                    ? (isBN ? '৫৮মিমি মিনি থার্মাল পিওএস রসিদ লাইভ প্রিভিউ' : '58mm Mini POS Thermal Receipt Live Preview')
                    : paperSize === 'POS80'
                    ? (isBN ? '৮০মিমি থার্মাল পিওএস রসিদ ফরম্যাট লাইভ প্রিভিউ' : '80mm POS Thermal Receipt Slip Live Preview')
                    : (isBN ? 'এ৪ স্ট্যান্ডার্ড ট্যাক্স ইনভয়েস লাইভ প্রিভিউ' : 'A4 Standard Tax Invoice Live Preview')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-600/30 cursor-pointer transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>
                  {isThermal
                    ? (isBN ? `${paperSize === 'POS58' ? '৫৮মিমি' : '৮০মিমি'} রসিদ প্রিন্ট` : `Print ${paperSize === 'POS58' ? '58mm' : '80mm'} Thermal Slip`)
                    : (isBN ? 'এ৪ ইনভয়েস প্রিন্ট' : 'Print A4 Invoice')}
                </span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 cursor-pointer transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* PRINT PREVIEW LAYOUT TOGGLE & OPTIONS BAR */}
          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Live Layout Preview Switcher */}
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-[11px] font-semibold flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-blue-400" />
                {isBN ? 'প্রিভিউ লেআউট:' : 'Preview Layout:'}
              </span>
              <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800 shadow-inner">
                <button
                  type="button"
                  id="toggle-preview-a4"
                  onClick={() => handlePaperSizeChange('A4')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                    paperSize === 'A4'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>A4 Standard</span>
                </button>

                <button
                  type="button"
                  id="toggle-preview-pos80"
                  onClick={() => handlePaperSizeChange('POS80')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                    paperSize === 'POS80'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>80mm Thermal</span>
                </button>

                <button
                  type="button"
                  id="toggle-preview-pos58"
                  onClick={() => handlePaperSizeChange('POS58')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-all ${
                    paperSize === 'POS58'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>58mm POS</span>
                </button>

                <button
                  type="button"
                  id="toggle-preview-a5"
                  onClick={() => handlePaperSizeChange('A5')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all ${
                    paperSize === 'A5'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>A5 Slip</span>
                </button>
              </div>
            </div>

            {/* Layout Options & Text Copy */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 text-[11px] font-semibold flex items-center gap-1">
                  <Printer className="w-3 h-3 text-blue-400" />
                  {isBN ? 'প্রিফারড প্রিন্টার:' : 'Printer:'}
                </span>
                <select
                  value={preferredPrinter}
                  onChange={e => handlePrinterChange(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-2 py-1 text-[11px] font-bold focus:outline-none focus:border-blue-500 cursor-pointer"
                  title="Select and save your preferred printer"
                >
                  <option value="Default System Printer">Default System Printer</option>
                  <option value="Thermal POS Printer (80mm)">Thermal POS Printer (80mm)</option>
                  <option value="HP LaserJet Office Printer">HP LaserJet Office Printer</option>
                  <option value="Brother Ledger Printer">Brother Ledger Printer</option>
                  <option value="PDF / Virtual Printer">Save as PDF / Virtual</option>
                </select>
              </div>

              {paperSize !== 'POS80' && (
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 text-[11px] font-semibold">{isBN ? 'কপি:' : 'Copy:'}</span>
                  <select
                    value={copyType}
                    onChange={e => setCopyType(e.target.value as CopyType)}
                    className="bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-2.5 py-1 text-[11px] font-bold focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="customer">{isBN ? 'গ্রাহক কপি (Customer Copy)' : 'Customer Copy'}</option>
                    <option value="office">{isBN ? 'অফিস কপি (Office Copy)' : 'Office Copy'}</option>
                    <option value="challan">{isBN ? 'ডেলিভারি চালান (Delivery Challan)' : 'Delivery Challan'}</option>
                  </select>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsWhatsAppOpen(true)}
                className="px-2.5 py-1 bg-emerald-800 hover:bg-emerald-700 text-emerald-100 rounded-lg text-[11px] font-semibold border border-emerald-700 flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Send digital receipt via WhatsApp"
              >
                <MessageSquare className="w-3 h-3 text-emerald-300" />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handleCopyDetails}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-medium border border-slate-700 flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Copy text summary for WhatsApp/SMS"
              >
                {copiedNotice ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-slate-400" />}
                <span>{copiedNotice ? (isBN ? 'কপি হয়েছে!' : 'Copied!') : isBN ? 'টেক্সট কপি' : 'Copy Text'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* PRINTABLE PREVIEW CONTENT CONTAINER */}
        <div className="bg-slate-100 p-3 sm:p-6 flex justify-center items-start min-h-[420px] overflow-x-auto">
          {isThermal ? (
            /* 80mm & 58mm THERMAL RECEIPT PREVIEW (AUTHENTIC ROLL LOOK) */
            <div
              id="printable-invoice-thermal"
              className={`bg-white text-slate-900 w-full p-4 sm:p-5 shadow-xl rounded-sm border border-slate-300 font-mono space-y-3 relative select-text transition-all ${
                paperSize === 'POS58' ? 'max-w-[280px] text-[10.5px]' : 'max-w-[340px] text-xs'
              }`}
              style={{ minHeight: '520px' }}
            >
              {/* Thermal Top Serrated Edge Decoration */}
              <div className="text-center space-y-1 pb-1">
                <h3 className="font-black text-sm uppercase tracking-wider text-slate-950">
                  {settings.companyName}
                </h3>
                <p className="text-[10px] text-slate-600">{settings.address}</p>
                <p className="text-[10px] text-slate-700 font-bold">Phone: {settings.phone}</p>
                {settings.vatNumber && (
                  <p className="text-[9px] text-slate-500">BIN / VAT Reg: {settings.vatNumber}</p>
                )}
                
                <div className="border-b-2 border-dashed border-slate-800 my-2 pt-1" />
                <p className="font-bold text-[11px] tracking-wide text-slate-900">
                  *** CASH MEMO / SALES RECEIPT ***
                </p>
                <p className="text-[9px] text-slate-500 uppercase">{getCopyLabel()}</p>
              </div>

              {/* Order Meta */}
              <div className="border-b border-dashed border-slate-400 pb-2 space-y-0.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-600">Bill No:</span>
                  <span className="font-bold text-slate-950">{invoice.invoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Date:</span>
                  <span>{invoice.date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Customer:</span>
                  <span className="font-bold text-slate-900 truncate max-w-[170px]">{invoice.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Phone:</span>
                  <span>{invoice.customerPhone || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Salesperson:</span>
                  <span>{invoice.salesperson || 'Counter Staff'}</span>
                </div>
              </div>

              {/* Thermal Item Lines */}
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between font-bold border-b border-slate-900 pb-1 text-[10px] uppercase">
                  <span>Item / Particulars</span>
                  <span className="w-10 text-center">Qty</span>
                  <span className="text-right w-20">Amount</span>
                </div>
                
                <div className="divide-y divide-dashed divide-slate-200 py-1 space-y-1.5">
                  {invoice.items.map((item, idx) => (
                    <div key={item.id || idx} className="pt-1">
                      <div className="flex justify-between font-bold text-slate-950">
                        <span className="truncate pr-2">{item.productName}</span>
                        <span className="w-10 text-center font-normal">{item.quantity}</span>
                        <span className="text-right w-20 font-bold">
                          {settings.currencySymbol} {(item.quantity * item.unitPrice).toLocaleString()}
                        </span>
                      </div>
                      {item.imei1 && (
                        <div className="text-[9px] text-blue-700 font-semibold pl-1">
                          IMEI: {item.imei1} {item.imei2 ? `| ${item.imei2}` : ''}
                        </div>
                      )}
                      {item.warrantyMonths ? (
                        <div className="text-[9px] text-emerald-700 pl-1">
                          Warranty: {item.warrantyMonths} Months
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>

              {/* Thermal Totals Calculation */}
              <div className="border-t border-dashed border-slate-400 pt-2 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>{settings.currencySymbol} {invoice.subtotal.toLocaleString()}</span>
                </div>
                {invoice.discount > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Discount:</span>
                    <span>- {settings.currencySymbol} {invoice.discount.toLocaleString()}</span>
                  </div>
                )}
                {invoice.tax > 0 && (
                  <div className="flex justify-between">
                    <span>Tax / VAT:</span>
                    <span>+ {settings.currencySymbol} {invoice.tax.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between font-black text-sm text-slate-950 border-t-2 border-slate-900 border-b-2 py-1 my-1">
                  <span>NET PAYABLE:</span>
                  <span>{settings.currencySymbol} {invoice.grandTotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-800">
                  <span>Paid ({invoice.paymentMethod}):</span>
                  <span>{settings.currencySymbol} {invoice.paidAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-950">
                  <span>BALANCE DUE:</span>
                  <span className={invoice.dueAmount > 0 ? 'text-rose-600 font-black' : 'text-emerald-700'}>
                    {settings.currencySymbol} {invoice.dueAmount.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Installment Plan on Thermal (if applicable) */}
              {invoice.dueAmount > 0 && invoice.monthlyInstallment && (
                <div className="border border-dashed border-amber-300 bg-amber-50/70 p-2 rounded text-[10px] space-y-0.5 text-amber-900">
                  <div className="font-bold uppercase tracking-wider text-center">
                    EMI / Installment Agreement
                  </div>
                  <div className="flex justify-between">
                    <span>Tenure:</span>
                    <span className="font-bold">{invoice.installmentMonths || 3} Months</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Monthly EMI:</span>
                    <span className="font-bold">{settings.currencySymbol} {invoice.monthlyInstallment.toLocaleString()} / mo</span>
                  </div>
                </div>
              )}

              {/* Footer and Simulated Barcode */}
              <div className="border-t-2 border-dashed border-slate-800 pt-3 text-center space-y-1.5">
                <p className="font-bold text-[10px] text-slate-900 uppercase">
                  Thank you for your business!
                </p>
                <p className="text-[9px] text-slate-500">
                  Sold goods are covered by brand warranty terms.
                </p>
                
                {/* Barcode visual */}
                <div className="pt-1.5 flex flex-col items-center">
                  <div className="text-[13px] tracking-widest font-mono font-bold text-slate-950">
                    *{invoice.invoiceNumber}*
                  </div>
                  <div className="text-[8px] text-slate-400 mt-0.5">
                    Authorized Point of Sale
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* A4 / A5 STANDARD TAX INVOICE PREVIEW */
            <div
              id="printable-invoice"
              className="bg-white text-slate-800 w-full max-w-3xl p-6 sm:p-8 space-y-5 shadow-xl rounded-xl border border-slate-200 relative select-text"
            >
              {/* Watermark Stamp (if enabled) */}
              {showWatermark && (
                <div
                  className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none text-center font-black tracking-widest uppercase rotate-[-25deg] print-watermark z-0 ${
                    invoice.paymentStatus === 'Paid'
                      ? 'text-emerald-500/10 text-7xl sm:text-8xl border-8 border-emerald-500/10 p-6 rounded-3xl'
                      : invoice.paymentStatus === 'Partial'
                      ? 'text-amber-500/10 text-6xl sm:text-7xl border-8 border-amber-500/10 p-6 rounded-3xl'
                      : 'text-red-500/10 text-7xl sm:text-8xl border-8 border-red-500/10 p-6 rounded-3xl'
                  }`}
                >
                  {invoice.paymentStatus === 'Paid'
                    ? 'PAID'
                    : invoice.paymentStatus === 'Partial'
                    ? 'PARTIAL DUE'
                    : 'UNPAID / DUE'}
                </div>
              )}

              {/* Copy Type Header Pill */}
              <div className="flex items-center justify-between pb-1 border-b border-slate-200 print-avoid-break">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  {getCopyLabel()}
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  Printed: {new Date().toLocaleDateString()} {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              {/* Header Branding */}
              <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3 print-avoid-break">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-950 uppercase tracking-tight">
                    {settings.companyName}
                  </h2>
                  <p className="text-xs text-slate-600 font-semibold italic mt-0.5">
                    {settings.tagline}
                  </p>
                  <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                    {settings.address}, {settings.city}
                    <br />
                    Phone: <span className="font-bold text-slate-900">{settings.phone}</span> | Email: {settings.email}
                    {settings.vatNumber && (
                      <span className="block text-[11px] text-slate-600 font-medium mt-0.5">
                        BIN / VAT Reg: <strong>{settings.vatNumber}</strong>
                      </span>
                    )}
                  </p>
                </div>

                <div className="text-right">
                  <span className="px-3 py-1 bg-slate-900 text-white font-extrabold text-xs uppercase tracking-wider inline-block rounded-md">
                    {copyType === 'challan' ? 'Delivery Challan' : 'Tax Invoice'}
                  </span>
                  <p className="text-xs font-bold text-slate-900 mt-2">
                    Invoice #: <span className="font-mono text-slate-950 font-black">{invoice.invoiceNumber}</span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Date: <span className="font-semibold text-slate-900">{invoice.date}</span>
                  </p>
                </div>
              </div>

              {/* Customer & Order Metadata Box */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs print-avoid-break">
                <div>
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                    Billed To (গ্রাহকের তথ্য)
                  </span>
                  <p className="font-bold text-slate-950 text-sm">{invoice.customerName}</p>
                  <p className="text-slate-700 font-medium mt-0.5">
                    Customer ID: <span className="font-mono font-bold text-slate-900">{invoice.customerId}</span>
                  </p>
                  <p className="text-slate-700 font-medium mt-0.5">
                    Phone: <span className="font-semibold text-slate-900">{invoice.customerPhone || 'N/A'}</span>
                  </p>
                  {invoice.customerAddress && (
                    <p className="text-slate-700 font-medium mt-0.5">Address: {invoice.customerAddress}</p>
                  )}
                  <p className="text-slate-600 mt-0.5">
                    Payment Method: <span className="font-bold text-slate-800">{invoice.paymentMethod}</span>
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                    Sales & Store Details (বিক্রয় বিবরণ)
                  </span>
                  <p className="text-slate-700">Salesperson: <span className="font-bold text-slate-900">{invoice.salesperson}</span></p>
                  <p className="text-slate-700 mt-0.5">Warehouse: <span className="font-bold text-slate-900">{invoice.warehouse}</span></p>
                  <p className="mt-1">
                    Payment Status:{' '}
                    <span
                      className={`inline-block px-2 py-0.5 rounded font-extrabold text-[10px] uppercase border ${
                        invoice.paymentStatus === 'Paid'
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                          : invoice.paymentStatus === 'Partial'
                          ? 'bg-amber-50 text-amber-900 border-amber-300'
                          : 'bg-red-50 text-red-900 border-red-300'
                      }`}
                    >
                      {invoice.paymentStatus}
                    </span>
                  </p>
                </div>
              </div>

              {/* Items Table */}
              <div className="border border-slate-300 rounded-xl overflow-hidden print-avoid-break">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-white font-bold">
                    <tr>
                      <th className="p-2.5 w-8 text-center">#</th>
                      <th className="p-2.5">Item Description & Specifications</th>
                      <th className="p-2.5 text-center w-14">Qty</th>
                      {copyType !== 'challan' && (
                        <>
                          <th className="p-2.5 text-right w-28">Unit Price ({settings.currencySymbol})</th>
                          <th className="p-2.5 text-right w-28">Total ({settings.currencySymbol})</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-medium">
                    {invoice.items.map((item, idx) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="p-2.5 text-center font-semibold text-slate-500">{idx + 1}</td>
                        <td className="p-2.5">
                          <p className="font-bold text-slate-950 text-xs">{item.productName}</p>
                          {item.imei1 && (
                            <p className="text-[11px] font-mono text-slate-800 font-bold mt-0.5">
                              IMEI / Serial: <span className="bg-slate-100 px-1 py-0.5 rounded border border-slate-200">{item.imei1}</span>
                              {item.imei2 && <span className="ml-1 bg-slate-100 px-1 py-0.5 rounded border border-slate-200">{item.imei2}</span>}
                            </p>
                          )}
                          {item.warrantyMonths ? (
                            <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                              Official Warranty: {item.warrantyMonths} Months
                            </p>
                          ) : null}
                          {item.sku && (
                            <p className="text-[10px] text-slate-500 font-mono">SKU: {item.sku}</p>
                          )}
                        </td>
                        <td className="p-2.5 text-center font-bold text-slate-900">{item.quantity}</td>
                        {copyType !== 'challan' && (
                          <>
                            <td className="p-2.5 text-right font-mono text-slate-800">{item.unitPrice.toLocaleString()}</td>
                            <td className="p-2.5 text-right font-mono font-bold text-slate-950">
                              {item.total.toLocaleString()}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Description & Installment Schedule Box */}
              {showInstallments && (invoice.dueAmount > 0 || invoice.installmentMonths) && (
                <div className="installment-schedule-box bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2 text-xs print-avoid-break">
                  <span className="font-extrabold text-slate-900 uppercase tracking-wider block text-[10px] border-b border-slate-200 pb-1">
                    🗓️ Installment / EMI Payment Plan (কিস্তি ও বকেয়া পরিশোধ তালিকা)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="text-[9px] text-slate-500 font-bold block uppercase">Down Payment Received</span>
                      <span className="text-xs font-black text-slate-900 font-mono">
                        {settings.currencySymbol} {(invoice.downPayment ?? invoice.paidAmount).toLocaleString()}
                      </span>
                    </div>

                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="text-[9px] text-slate-500 font-bold block uppercase">Remaining Due</span>
                      <span className="text-xs font-black text-red-700 font-mono">
                        {settings.currencySymbol} {invoice.dueAmount.toLocaleString()}
                      </span>
                    </div>

                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="text-[9px] text-slate-500 font-bold block uppercase">Payment Tenure</span>
                      <span className="text-xs font-black text-slate-900 font-mono">
                        {invoice.installmentMonths || 1} Months
                      </span>
                    </div>

                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="text-[9px] text-slate-500 font-bold block uppercase">Monthly Installment</span>
                      <span className="text-xs font-black text-emerald-800 font-mono">
                        {settings.currencySymbol}{' '}
                        {(invoice.monthlyInstallment || Math.round(invoice.dueAmount / (invoice.installmentMonths || 1))).toLocaleString()} / mo
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Guarantor Details Box */}
              {showGuarantors && (invoice.guarantor1Name || invoice.guarantor2Name) && (
                <div className="guarantor-details-box bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-2 print-avoid-break">
                  <span className="font-extrabold text-slate-900 uppercase tracking-wider block text-[10px] border-b border-slate-200 pb-1">
                    Guarantors & References (জামিনদার ও রেফারেন্স)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {invoice.guarantor1Name && (
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <span className="font-bold text-slate-800 text-[10px] block uppercase border-b border-slate-100 pb-0.5 mb-1">
                          1st Guarantor (১ম জামিনদার)
                        </span>
                        <p className="font-bold text-slate-900">{invoice.guarantor1Name}</p>
                        {invoice.guarantor1Phone && <p className="text-slate-700 text-[11px] mt-0.5">Phone: {invoice.guarantor1Phone}</p>}
                        {invoice.guarantor1Address && <p className="text-slate-600 text-[11px] mt-0.5">Address: {invoice.guarantor1Address}</p>}
                      </div>
                    )}
                    {invoice.guarantor2Name && (
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <span className="font-bold text-slate-800 text-[10px] block uppercase border-b border-slate-100 pb-0.5 mb-1">
                          2nd Guarantor (২য় জামিনদার)
                        </span>
                        <p className="font-bold text-slate-900">{invoice.guarantor2Name}</p>
                        {invoice.guarantor2Phone && <p className="text-slate-700 text-[11px] mt-0.5">Phone: {invoice.guarantor2Phone}</p>}
                        {invoice.guarantor2Address && <p className="text-slate-600 text-[11px] mt-0.5">Address: {invoice.guarantor2Address}</p>}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Summary Math & Terms */}
              {copyType !== 'challan' && (
                <div className="invoice-summary-box flex flex-col sm:flex-row justify-between items-start gap-4 text-xs print-avoid-break">
                  <div className="sm:w-1/2 space-y-2">
                    {invoice.notes && (
                      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                        <span className="font-bold text-slate-900 block text-[10px]">Notes / Remarks:</span>
                        <p className="text-slate-700 font-medium mt-0.5">{invoice.notes}</p>
                      </div>
                    )}

                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-[10px] text-slate-600 leading-relaxed">
                      <span className="font-bold text-slate-900 block mb-0.5">Terms & Conditions (শর্তাবলী):</span>
                      <p className="whitespace-pre-line">{settings.invoiceFooterTerms}</p>
                    </div>
                  </div>

                  <div className="sm:w-1/2 w-full space-y-1.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <div className="flex justify-between font-semibold text-slate-700">
                      <span>Subtotal (সাবটোটাল):</span>
                      <span className="font-mono">{settings.currencySymbol} {invoice.subtotal.toLocaleString()}</span>
                    </div>

                    {invoice.discount > 0 && (
                      <div className="flex justify-between font-semibold text-slate-800">
                        <span>Discount (ছাড়):</span>
                        <span className="font-mono">- {settings.currencySymbol} {invoice.discount.toLocaleString()}</span>
                      </div>
                    )}

                    {invoice.tax > 0 && (
                      <div className="flex justify-between font-semibold text-slate-700">
                        <span>Tax / VAT (ভ্যাট):</span>
                        <span className="font-mono">+ {settings.currencySymbol} {invoice.tax.toLocaleString()}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-sm sm:text-base font-black text-slate-950 border-t-2 border-slate-900 pt-1.5">
                      <span>Grand Total (সর্বমোট):</span>
                      <span className="font-mono">{settings.currencySymbol} {invoice.grandTotal.toLocaleString()}</span>
                    </div>

                    <div className="flex justify-between font-bold text-slate-900 pt-1">
                      <span>{invoice.dueAmount > 0 ? 'Paid / Down Payment (জমা):' : 'Paid Amount (পরিশোধিত):'}</span>
                      <span className="font-mono">{settings.currencySymbol} {invoice.paidAmount.toLocaleString()}</span>
                    </div>

                    {invoice.dueAmount > 0 && (
                      <div className="flex justify-between font-black text-red-700 border-t border-dashed border-slate-300 pt-1 text-sm">
                        <span>Due Balance (বকেয়া):</span>
                        <span className="font-mono">{settings.currencySymbol} {invoice.dueAmount.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Authenticity QR Verification and Signatures Footer */}
              <div className="invoice-signatures pt-8 flex justify-between items-end text-xs text-slate-700 font-medium print-avoid-break">
                <div className="text-center border-t border-slate-400 pt-1 w-36">
                  <p className="font-bold text-slate-900">Customer Signature</p>
                  <p className="text-[9px] text-slate-500">গ্রাহকের স্বাক্ষর</p>
                </div>

                {/* QR Verification Simulation */}
                <div className="text-center flex flex-col items-center">
                  <div className="p-1 bg-white border border-slate-300 rounded mb-1">
                    <QrCode className="w-8 h-8 text-slate-900" />
                  </div>
                  <span className="text-[8px] font-mono text-slate-500 uppercase tracking-tight">
                    Auth: {invoice.invoiceNumber.slice(0, 10)}
                  </span>
                </div>

                <div className="text-center border-t border-slate-400 pt-1 w-44">
                  <p className="font-bold text-slate-900">Authorized Signature</p>
                  <p className="text-[9px] text-slate-500 font-normal">{settings.companyName}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* WhatsApp Modal */}
      <WhatsAppInvoiceModal
        isOpen={isWhatsAppOpen}
        onClose={() => setIsWhatsAppOpen(false)}
        invoice={invoice}
      />
    </div>
  );
};
