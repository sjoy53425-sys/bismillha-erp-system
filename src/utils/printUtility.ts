import { SaleInvoice, Customer, PurchaseInvoice, Expense, CompanySettings, SupplierPaymentRecord, CustomerPaymentRecord, Supplier, InstallmentSale, InstallmentSchedule } from '../types';

/**
 * Universal Print Utility for ERP System
 * Works reliably inside iframe sandboxes, standalone tabs, and modal overlays
 * using hidden isolated print iframe with popup/window fallback.
 */

// Helper to escape HTML characters
function escapeHtml(str: string | number | null | undefined): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Core engine that prints HTML content via a hidden isolated iframe.
 * Avoids browser popup blockers and iframe clipping issues.
 */
export function printHtml(htmlContent: string, documentTitle = 'ERP Document'): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      // Remove any existing print iframe
      const oldFrame = document.getElementById('erp-universal-print-frame');
      if (oldFrame) {
        oldFrame.remove();
      }

      // Create hidden iframe
      const iframe = document.createElement('iframe');
      iframe.id = 'erp-universal-print-frame';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.style.visibility = 'hidden';
      iframe.title = documentTitle;

      document.body.appendChild(iframe);

      const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!frameDoc) {
        throw new Error('Unable to access iframe document');
      }

      frameDoc.open();
      frameDoc.write(htmlContent);
      frameDoc.close();

      // Wait for resources/styles to settle, then trigger print
      const executePrint = () => {
        try {
          if (iframe.contentWindow) {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
            resolve(true);
          } else {
            fallbackWindowPrint(htmlContent, documentTitle);
            resolve(true);
          }
        } catch (err) {
          console.warn('Iframe print error, attempting fallback window:', err);
          fallbackWindowPrint(htmlContent, documentTitle);
          resolve(true);
        } finally {
          // Cleanup after 30 seconds
          setTimeout(() => {
            try {
              iframe.remove();
            } catch {
              // ignore
            }
          }, 30000);
        }
      };

      if (iframe.contentDocument?.readyState === 'complete') {
        setTimeout(executePrint, 250);
      } else {
        iframe.onload = () => setTimeout(executePrint, 250);
      }
    } catch (err) {
      console.warn('Print initiation error, trying fallback:', err);
      fallbackWindowPrint(htmlContent, documentTitle);
      resolve(true);
    }
  });
}

function fallbackWindowPrint(htmlContent: string, title: string) {
  try {
    const win = window.open('', '_blank', 'width=900,height=700');
    if (win) {
      win.document.open();
      win.document.write(htmlContent);
      win.document.close();
      win.focus();
      setTimeout(() => {
        try {
          win.print();
          win.close();
        } catch {
          // ignore
        }
      }, 500);
    } else {
      window.print();
    }
  } catch {
    window.print();
  }
}

/**
 * Base CSS styles included in all print templates
 */
const BASE_PRINT_CSS = `
  @page {
    margin: 8mm 10mm 10mm 10mm;
    size: auto;
  }
  *, *::before, *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    color: #0f172a;
    background: #ffffff;
    font-size: 12px;
    line-height: 1.4;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .print-wrapper {
    width: 100%;
    max-width: 100%;
    margin: 0 auto;
    padding: 10px;
  }
  .header {
    border-bottom: 2px solid #0f172a;
    padding-bottom: 12px;
    margin-bottom: 15px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }
  .company-name {
    font-size: 20px;
    font-weight: 800;
    color: #0f172a;
    letter-spacing: -0.5px;
  }
  .company-info {
    font-size: 11px;
    color: #475569;
    margin-top: 3px;
    line-height: 1.35;
  }
  .doc-badge {
    text-align: right;
  }
  .doc-title {
    font-size: 16px;
    font-weight: 800;
    color: #1e293b;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .doc-meta {
    font-size: 11px;
    color: #475569;
    margin-top: 3px;
    line-height: 1.35;
  }
  .table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 10px;
    margin-bottom: 15px;
  }
  .table th {
    background-color: #1e293b !important;
    color: #ffffff !important;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    padding: 7px 8px;
    border: 1px solid #1e293b;
    text-align: left;
  }
  .table td {
    padding: 6px 8px;
    font-size: 11px;
    border: 1px solid #cbd5e1;
    color: #1e293b;
    vertical-align: middle;
  }
  .table tr:nth-child(even) {
    background-color: #f8fafc !important;
  }
  .text-right { text-align: right !important; }
  .text-center { text-align: center !important; }
  .font-bold { font-weight: 700 !important; }
  .font-black { font-weight: 900 !important; }
  .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important; }
  .badge {
    display: inline-block;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 9px;
    font-weight: 700;
    text-transform: uppercase;
  }
  .badge-paid { background: #dcfce7 !important; color: #15803d !important; border: 1px solid #86efac; }
  .badge-partial { background: #fef9c3 !important; color: #a16207 !important; border: 1px solid #fde047; }
  .badge-unpaid { background: #fee2e2 !important; color: #b91c1c !important; border: 1px solid #fca5a5; }
  
  .summary-grid {
    display: flex;
    justify-content: space-between;
    gap: 15px;
    margin-top: 10px;
    margin-bottom: 15px;
  }
  .summary-card {
    flex: 1;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 8px 12px;
  }
  .summary-card-title {
    font-size: 10px;
    font-weight: 700;
    color: #64748b;
    text-transform: uppercase;
  }
  .summary-card-val {
    font-size: 14px;
    font-weight: 800;
    color: #0f172a;
    margin-top: 2px;
  }

  .signatures {
    margin-top: 35px;
    display: flex;
    justify-content: space-between;
    padding-top: 10px;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .sig-line {
    border-top: 1px dashed #64748b;
    width: 160px;
    text-align: center;
    padding-top: 4px;
    font-size: 10px;
    color: #475569;
    font-weight: 600;
  }
  .footer-note {
    margin-top: 20px;
    padding-top: 8px;
    border-top: 1px solid #e2e8f0;
    font-size: 9px;
    color: #64748b;
    text-align: center;
  }
  @media print {
    .no-print { display: none !important; }
    body { background: transparent !important; }
  }
`;

/**
 * 1. Print Sales Invoice (Supports A4, A5, and 80mm POS Thermal)
 */
export function printInvoice(
  invoice: SaleInvoice,
  settings: CompanySettings,
  options: {
    paperSize?: 'A4' | 'A5' | 'POS80' | 'POS58';
    copyType?: 'customer' | 'office' | 'challan';
    showWatermark?: boolean;
    showGuarantors?: boolean;
    showInstallments?: boolean;
  } = {}
) {
  const {
    paperSize = 'A4',
    copyType = 'customer',
    showWatermark = true,
    showGuarantors = true,
    showInstallments = true
  } = options;

  const copyLabel =
    copyType === 'customer'
      ? 'CUSTOMER COPY / গ্রাহক কপি'
      : copyType === 'office'
      ? 'OFFICE / ACCOUNTS COPY'
      : 'DELIVERY CHALLAN & GATE PASS';

  const sym = settings.currencySymbol || '৳';

  // POS 80mm & 58mm Thermal Receipt Layout
  if (paperSize === 'POS80' || paperSize === 'POS58') {
    const is58 = paperSize === 'POS58';
    const pageWidth = is58 ? '58mm' : '80mm';
    const bodyWidth = is58 ? '50mm' : '74mm';
    const fontSize = is58 ? '10px' : '11px';

    const thermalHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Receipt-${invoice.invoiceNumber}</title>
        <style>
          @page { size: ${pageWidth} auto; margin: 2mm 2.5mm; }
          *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Courier New", monospace;
            font-size: ${fontSize};
            color: #000;
            background: #fff;
            width: ${bodyWidth};
            margin: 0 auto;
            line-height: 1.3;
          }
          .center { text-align: center; }
          .right { text-align: right; }
          .bold { font-weight: bold; }
          .divider { border-bottom: 1px dashed #000; margin: 4px 0; }
          .double-divider { border-bottom: 2px solid #000; margin: 5px 0; }
          table { width: 100%; border-collapse: collapse; margin: 4px 0; font-size: ${is58 ? '9.5px' : '10.5px'}; }
          th { text-align: left; border-bottom: 1px solid #000; padding: 2px 0; font-size: ${is58 ? '9px' : '10px'}; }
          td { padding: 2px 0; vertical-align: top; }
          .logo-text { font-size: ${is58 ? '13px' : '15px'}; font-weight: 900; letter-spacing: 0.3px; }
          .barcode { letter-spacing: 2px; font-family: monospace; font-size: 11px; margin-top: 4px; }
        </style>
      </head>
      <body>
        <div class="center">
          <div class="logo-text">${escapeHtml(settings.companyName)}</div>
          <div style="font-size: ${is58 ? '9px' : '10px'};">${escapeHtml(settings.address)}</div>
          <div style="font-size: ${is58 ? '9px' : '10px'};">Phone: ${escapeHtml(settings.phone)}</div>
          ${settings.vatNumber ? `<div style="font-size: 9px;">BIN/VAT: ${escapeHtml(settings.vatNumber)}</div>` : ''}
          <div class="double-divider"></div>
          <div class="bold">*** CASH MEMO / SALES RECEIPT ***</div>
          <div style="font-size: 9px;">${copyLabel}</div>
        </div>

        <div class="divider"></div>
        <div><strong>Bill No:</strong> ${escapeHtml(invoice.invoiceNumber)}</div>
        <div><strong>Date:</strong> ${escapeHtml(invoice.date)} | ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        <div><strong>Customer:</strong> ${escapeHtml(invoice.customerName)}</div>
        <div><strong>Phone:</strong> ${escapeHtml(invoice.customerPhone || 'N/A')}</div>
        <div><strong>Salesperson:</strong> ${escapeHtml(invoice.salesperson || 'Counter Staff')}</div>
        <div class="divider"></div>

        <table>
          <thead>
            <tr>
              <th style="width: 50%;">ITEM</th>
              <th class="right" style="width: 15%;">QTY</th>
              <th class="right" style="width: 35%;">AMOUNT</th>
            </tr>
          </thead>
          <tbody>
            ${invoice.items
              .map(
                (item) => `
              <tr>
                <td>
                  <div class="bold">${escapeHtml(item.productName)}</div>
                  ${item.imei1 ? `<div style="font-size: 8.5px; font-family: monospace;">IMEI: ${escapeHtml(item.imei1)}</div>` : ''}
                  ${item.warrantyMonths ? `<div style="font-size: 8.5px;">Warranty: ${item.warrantyMonths} Mos</div>` : ''}
                </td>
                <td class="right">${item.quantity}</td>
                <td class="right">${sym}${(item.quantity * item.unitPrice).toLocaleString()}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>

        <div class="divider"></div>
        <table style="font-size: ${is58 ? '10px' : '11px'};">
          <tr>
            <td>Subtotal:</td>
            <td class="right">${sym}${invoice.subtotal.toLocaleString()}</td>
          </tr>
          ${
            invoice.discount > 0
              ? `<tr><td>Discount:</td><td class="right">-${sym}${invoice.discount.toLocaleString()}</td></tr>`
              : ''
          }
          ${
            invoice.tax > 0
              ? `<tr><td>Tax / VAT:</td><td class="right">+${sym}${invoice.tax.toLocaleString()}</td></tr>`
              : ''
          }
          <tr class="bold" style="font-size: ${is58 ? '11.5px' : '13px'};">
            <td>NET PAYABLE:</td>
            <td class="right">${sym}${invoice.grandTotal.toLocaleString()}</td>
          </tr>
          <tr>
            <td>Paid (${escapeHtml(invoice.paymentMethod)}):</td>
            <td class="right">${sym}${invoice.paidAmount.toLocaleString()}</td>
          </tr>
          <tr class="bold">
            <td>BALANCE DUE:</td>
            <td class="right">${sym}${invoice.dueAmount.toLocaleString()}</td>
          </tr>
        </table>

        ${
          invoice.dueAmount > 0 && invoice.monthlyInstallment
            ? `
          <div class="divider"></div>
          <div class="bold" style="font-size: 9.5px; background: #eee; padding: 3px; text-align: center;">
            INSTALLMENT: ${invoice.installmentMonths || 3} Mos @ ${sym}${invoice.monthlyInstallment.toLocaleString()}/mo
          </div>
        `
            : ''
        }

        <div class="double-divider"></div>
        <div class="center" style="font-size: 9.5px; margin-top: 5px;">
          <div class="bold">THANK YOU FOR YOUR BUSINESS!</div>
          <div>Sold goods are covered by warranty terms.</div>
          <div class="barcode">*${escapeHtml(invoice.invoiceNumber)}*</div>
          <div style="font-size: 8px; margin-top: 3px; color: #555;">Bismillah Electronics & Furniture POS</div>
        </div>
      </body>
      </html>
    `;
    return printHtml(thermalHtml, `Invoice-${invoice.invoiceNumber}`);
  }

  // Standard A4 / A5 Tax Invoice Layout
  const isA5 = paperSize === 'A5';
  const pageCss = isA5
    ? `@page { size: A5 landscape; margin: 6mm 8mm; } body { font-size: 10.5px; }`
    : `@page { size: A4 portrait; margin: 8mm 10mm; } body { font-size: 11px; }`;

  const standardHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Tax Invoice - ${escapeHtml(invoice.invoiceNumber)}</title>
      <style>
        ${BASE_PRINT_CSS}
        ${pageCss}
        .invoice-card {
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          background: #ffffff;
          padding: 16px;
          position: relative;
        }
        .watermark {
          position: absolute;
          top: 38%;
          left: 50%;
          transform: translate(-50%, -50%) rotate(-25deg);
          font-size: ${isA5 ? '50px' : '75px'};
          font-weight: 900;
          color: rgba(15, 23, 42, 0.05);
          text-transform: uppercase;
          pointer-events: none;
          z-index: 0;
          white-space: nowrap;
        }
        .meta-box {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          padding: 10px 12px;
          font-size: 11px;
        }
        .meta-box h4 {
          font-size: 10px;
          text-transform: uppercase;
          color: #475569;
          font-weight: 800;
          border-bottom: 1px solid #e2e8f0;
          padding-bottom: 3px;
          margin-bottom: 5px;
        }
        .total-box {
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 8px 12px;
          width: 260px;
          margin-left: auto;
        }
        .total-row {
          display: flex;
          justify-content: space-between;
          padding: 3px 0;
          font-size: 11px;
        }
        .total-row.grand {
          border-top: 1.5px solid #0f172a;
          border-bottom: 1.5px solid #0f172a;
          padding: 5px 0;
          font-size: 13px;
          font-weight: 800;
          color: #0f172a;
          margin: 4px 0;
        }
      </style>
    </head>
    <body>
      <div class="print-wrapper">
        <div class="invoice-card">
          ${showWatermark ? `<div class="watermark">${invoice.dueAmount === 0 ? 'PAID IN FULL' : 'TAX INVOICE'}</div>` : ''}

          <!-- Header -->
          <div class="header" style="position: relative; z-index: 1; display: flex; align-items: flex-start; justify-content: space-between;">
            <div style="display: flex; gap: 12px; align-items: flex-start;">
              ${settings.logoUrl ? `<img src="${settings.logoUrl}" alt="Logo" style="max-height: 48px; max-width: 120px; object-fit: contain; border-radius: 4px;" />` : ''}
              <div>
                <div class="company-name">${escapeHtml(settings.companyName)}</div>
                <div class="company-info">
                  <div>${escapeHtml(settings.address)}</div>
                  <div>Phone: <strong>${escapeHtml(settings.phone)}</strong> | Email: ${escapeHtml(settings.email)}</div>
                  ${settings.vatNumber ? `<div>BIN / Trade License / VAT Reg: <strong>${escapeHtml(settings.vatNumber)}</strong></div>` : ''}
                  ${settings.invoiceHeaderNote ? `<div style="margin-top: 2px; color: #1e40af; font-weight: 600;">${escapeHtml(settings.invoiceHeaderNote)}</div>` : ''}
                </div>
              </div>
            </div>
            <div class="doc-badge">
              <div class="doc-title">TAX INVOICE / বিল</div>
              <div class="doc-meta">
                <span class="badge ${invoice.paymentStatus === 'Paid' ? 'badge-paid' : invoice.paymentStatus === 'Partial' ? 'badge-partial' : 'badge-unpaid'}">
                  ${invoice.paymentStatus}
                </span>
              </div>
              <div class="doc-meta" style="margin-top: 4px;">
                <strong>Invoice No:</strong> <span class="font-mono font-bold">${escapeHtml(invoice.invoiceNumber)}</span><br>
                <strong>Date:</strong> ${escapeHtml(invoice.date)}<br>
                <span style="font-size: 9px; font-weight: 700; color: #2563eb;">${copyLabel}</span>
              </div>
            </div>
          </div>

          <!-- Customer & Sale Parameters Grid -->
          <div style="display: flex; gap: 12px; margin-bottom: 12px; position: relative; z-index: 1;">
            <div class="meta-box" style="flex: 1.2;">
              <h4>Customer Information / গ্রাহকের বিবরণ</h4>
              <div style="font-weight: 800; font-size: 13px; color: #0f172a;">${escapeHtml(invoice.customerName)}</div>
              <div>Phone: <strong>${escapeHtml(invoice.customerPhone || 'N/A')}</strong></div>
              <div>Address: ${escapeHtml(invoice.customerAddress || 'Showroom Counter Sale')}</div>
              ${invoice.customerId ? `<div>Customer Code: <span class="font-mono font-bold">${escapeHtml(invoice.customerId)}</span></div>` : ''}
            </div>

            <div class="meta-box" style="flex: 0.8;">
              <h4>Billing & Dispatch Terms</h4>
              <div>Salesperson: <strong>${escapeHtml(invoice.salesperson || 'General Counter')}</strong></div>
              <div>Branch/Warehouse: <strong>${escapeHtml(invoice.warehouse || 'Main Outlet')}</strong></div>
              <div>Payment Mode: <strong>${escapeHtml(invoice.paymentMethod)}</strong></div>
            </div>
          </div>

          <!-- Line Items Table -->
          <table class="table" style="position: relative; z-index: 1;">
            <thead>
              <tr>
                <th style="width: 5%; text-align: center;">#</th>
                <th style="width: 45%;">Item Description & Serial / IMEI</th>
                <th class="text-right" style="width: 15%;">Unit Price</th>
                <th class="text-center" style="width: 10%;">Qty</th>
                <th class="text-right" style="width: 10%;">Disc</th>
                <th class="text-right" style="width: 15%;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${invoice.items
                .map(
                  (item, idx) => `
                <tr>
                  <td class="text-center font-bold">${idx + 1}</td>
                  <td>
                    <div class="font-bold" style="font-size: 11.5px; color: #0f172a;">${escapeHtml(item.productName)}</div>
                    ${
                      item.imei1
                        ? `<div class="font-mono" style="font-size: 9.5px; color: #2563eb; margin-top: 1px;">
                            IMEI-1: <strong>${escapeHtml(item.imei1)}</strong> ${item.imei2 ? `| IMEI-2: ${escapeHtml(item.imei2)}` : ''}
                          </div>`
                        : ''
                    }
                    ${item.warrantyMonths ? `<div style="font-size: 9px; color: #16a34a;">Official Warranty: ${item.warrantyMonths} Months</div>` : ''}
                  </td>
                  <td class="text-right font-mono">${sym}${item.unitPrice.toLocaleString()}</td>
                  <td class="text-center font-bold">${item.quantity}</td>
                  <td class="text-right font-mono">${item.discount > 0 ? `${sym}${item.discount.toLocaleString()}` : '-'}</td>
                  <td class="text-right font-mono font-bold">${sym}${(item.quantity * item.unitPrice - item.discount + item.tax).toLocaleString()}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>

          <!-- Totals and Installments -->
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 15px; margin-top: 5px; position: relative; z-index: 1;">
            <div style="flex: 1;">
              ${
                showInstallments && invoice.dueAmount > 0 && invoice.monthlyInstallment
                  ? `
                <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; padding: 8px 12px; font-size: 10.5px;">
                  <div style="font-weight: 800; color: #92400e; text-transform: uppercase; margin-bottom: 2px;">
                    Installment Payment Agreement (কিস্তি সুবিধা)
                  </div>
                  <div>• Remaining Due: <strong>${sym}${invoice.dueAmount.toLocaleString()}</strong></div>
                  <div>• Installment Plan: <strong>${invoice.installmentMonths || 3} Equal Monthly Installments</strong></div>
                  <div>• Monthly Installment: <strong style="color: #b45309; font-size: 12px;">${sym}${invoice.monthlyInstallment.toLocaleString()} / Month</strong></div>
                </div>
              `
                  : `
                <div style="font-size: 10px; color: #475569; line-height: 1.4;">
                  <strong>Terms & Conditions:</strong><br>
                  <div style="white-space: pre-line;">${escapeHtml(settings.invoiceFooterTerms)}</div>
                  ${settings.bankAccountInfo ? `<div style="margin-top: 4px; padding-top: 4px; border-top: 1px dashed #cbd5e1; font-weight: 600; color: #1e40af;">Bank / Payment Info: ${escapeHtml(settings.bankAccountInfo)}</div>` : ''}
                </div>
              `
              }

              ${
                showGuarantors && (invoice.guarantor1Name || invoice.guarantor2Name)
                  ? `
                <div style="margin-top: 8px; font-size: 10px; color: #475569; background: #f1f5f9; padding: 6px 10px; border-radius: 4px;">
                  <strong>Installment Guarantor:</strong> ${escapeHtml(invoice.guarantor1Name || '')} (${escapeHtml(invoice.guarantor1Phone || '')})
                  ${invoice.guarantor2Name ? ` | ${escapeHtml(invoice.guarantor2Name)} (${escapeHtml(invoice.guarantor2Phone || '')})` : ''}
                </div>
              `
                  : ''
              }
            </div>

            <div class="total-box">
              <div class="total-row">
                <span>Subtotal:</span>
                <span class="font-mono font-bold">${sym}${invoice.subtotal.toLocaleString()}</span>
              </div>
              ${
                invoice.discount > 0
                  ? `<div class="total-row" style="color: #dc2626;">
                      <span>Special Discount:</span>
                      <span class="font-mono">-${sym}${invoice.discount.toLocaleString()}</span>
                    </div>`
                  : ''
              }
              ${
                invoice.tax > 0
                  ? `<div class="total-row">
                      <span>VAT / Tax (${invoice.tax}%):</span>
                      <span class="font-mono">+${sym}${invoice.tax.toLocaleString()}</span>
                    </div>`
                  : ''
              }
              <div class="total-row grand">
                <span>GRAND TOTAL:</span>
                <span class="font-mono">${sym}${invoice.grandTotal.toLocaleString()}</span>
              </div>
              <div class="total-row" style="color: #16a34a;">
                <span>Paid / Collected:</span>
                <span class="font-mono font-bold">${sym}${invoice.paidAmount.toLocaleString()}</span>
              </div>
              <div class="total-row" style="color: ${invoice.dueAmount > 0 ? '#dc2626' : '#16a34a'}; font-weight: 800;">
                <span>Net Due Amount:</span>
                <span class="font-mono">${sym}${invoice.dueAmount.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <!-- Signatures -->
          <div class="signatures" style="position: relative; z-index: 1;">
            <div class="sig-line">Customer Signature</div>
            <div class="sig-line">Prepared By (${escapeHtml(invoice.salesperson || 'Staff')})</div>
            <div class="sig-line">Authorized Signatory & Seal</div>
          </div>

          <!-- Footer -->
          <div class="footer-note">
            This is a computer-generated tax invoice verified by ERP Mobile Suite. Generated on ${new Date().toLocaleString()}
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  return printHtml(standardHtml, `Invoice-${invoice.invoiceNumber}`);
}

/**
 * 2. Print Universal Table Report (Sales Report, Purchases, Financials, Stocks, Audit)
 */
export function printTableReport(options: {
  title: string;
  subtitle?: string;
  companySettings: CompanySettings;
  metaInfo?: { label: string; value: string }[];
  summaryCards?: { label: string; value: string }[];
  headers: string[];
  rows: (string | number)[][];
  alignments?: ('left' | 'center' | 'right')[];
  footerNotes?: string;
  orientation?: 'portrait' | 'landscape';
}) {
  const {
    title,
    subtitle,
    companySettings,
    metaInfo = [],
    summaryCards = [],
    headers,
    rows,
    alignments = [],
    footerNotes,
    orientation = 'landscape'
  } = options;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${escapeHtml(title)}</title>
      <style>
        ${BASE_PRINT_CSS}
        @page {
          size: A4 ${orientation};
          margin: 8mm 10mm;
        }
      </style>
    </head>
    <body>
      <div class="print-wrapper">
        <!-- Header -->
        <div class="header">
          <div>
            <div class="company-name">${escapeHtml(companySettings.companyName)}</div>
            <div class="company-info">
              <div>${escapeHtml(companySettings.address)} | Phone: ${escapeHtml(companySettings.phone)}</div>
              ${companySettings.vatNumber ? `<div>BIN / Tax Registration: ${escapeHtml(companySettings.vatNumber)}</div>` : ''}
            </div>
          </div>
          <div class="doc-badge">
            <div class="doc-title">${escapeHtml(title)}</div>
            ${subtitle ? `<div class="doc-meta" style="font-weight: 600;">${escapeHtml(subtitle)}</div>` : ''}
            <div class="doc-meta">Printed on: ${new Date().toLocaleString()}</div>
          </div>
        </div>

        <!-- Meta Info Bar -->
        ${
          metaInfo.length > 0
            ? `
          <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 12px; margin-bottom: 12px; display: flex; flex-wrap: wrap; gap: 15px; font-size: 11px;">
            ${metaInfo
              .map(
                (m) => `
              <div><strong>${escapeHtml(m.label)}:</strong> ${escapeHtml(m.value)}</div>
            `
              )
              .join('')}
          </div>
        `
            : ''
        }

        <!-- Summary KPI Cards -->
        ${
          summaryCards.length > 0
            ? `
          <div class="summary-grid">
            ${summaryCards
              .map(
                (c) => `
              <div class="summary-card">
                <div class="summary-card-title">${escapeHtml(c.label)}</div>
                <div class="summary-card-val">${escapeHtml(c.value)}</div>
              </div>
            `
              )
              .join('')}
          </div>
        `
            : ''
        }

        <!-- Data Table -->
        <table class="table">
          <thead>
            <tr>
              ${headers
                .map((h, i) => {
                  const align = alignments[i] || 'left';
                  return `<th class="text-${align}">${escapeHtml(h)}</th>`;
                })
                .join('')}
            </tr>
          </thead>
          <tbody>
            ${
              rows.length > 0
                ? rows
                    .map(
                      (row) => `
                <tr>
                  ${row
                    .map((cell, i) => {
                      const align = alignments[i] || 'left';
                      return `<td class="text-${align}">${escapeHtml(cell)}</td>`;
                    })
                    .join('')}
                </tr>
              `
                    )
                    .join('')
                : `<tr><td colspan="${headers.length}" class="text-center" style="padding: 20px; color: #64748b;">No records available to display.</td></tr>`
            }
          </tbody>
        </table>

        <!-- Signatures and Footer -->
        <div class="signatures">
          <div class="sig-line">Prepared By (Operator)</div>
          <div class="sig-line">Department Manager / Audit</div>
          <div class="sig-line">Executive Authorization</div>
        </div>

        <div class="footer-note">
          ${footerNotes ? `${escapeHtml(footerNotes)} • ` : ''} ERP Management System Real-Time Data Export
        </div>
      </div>
    </body>
    </html>
  `;

  return printHtml(html, title);
}

/**
 * 3. Print Customer KYC & Financial Profile Dossier
 */
export function printCustomerProfile(
  customer: Customer,
  companySettings: CompanySettings,
  invoices: SaleInvoice[] = []
) {
  const sym = companySettings.currencySymbol || '৳';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Customer Dossier - ${escapeHtml(customer.name)} (${escapeHtml(customer.customerId)})</title>
      <style>
        ${BASE_PRINT_CSS}
        @page { size: A4 portrait; margin: 8mm 10mm; }
        .grid-2 { display: flex; gap: 12px; margin-bottom: 12px; }
        .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; font-size: 11px; }
        .box h4 { font-size: 10.5px; text-transform: uppercase; color: #1e293b; font-weight: 800; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 6px; }
      </style>
    </head>
    <body>
      <div class="print-wrapper">
        <div class="header">
          <div>
            <div class="company-name">${escapeHtml(companySettings.companyName)}</div>
            <div class="company-info">${escapeHtml(companySettings.address)} | Phone: ${escapeHtml(companySettings.phone)}</div>
          </div>
          <div class="doc-badge">
            <div class="doc-title">CUSTOMER KYC & FINANCIAL PROFILE</div>
            <div class="doc-meta">
              <strong>ID:</strong> <span class="font-mono font-bold">${escapeHtml(customer.customerId)}</span><br>
              Date: ${new Date().toLocaleDateString()}
            </div>
          </div>
        </div>

        <!-- KPI Summary Cards -->
        <div class="summary-grid">
          <div class="summary-card">
            <div class="summary-card-title">Customer Group</div>
            <div class="summary-card-val">${escapeHtml(customer.customerGroup || 'Retail')}</div>
          </div>
          <div class="summary-card">
            <div class="summary-card-title">Credit Limit</div>
            <div class="summary-card-val">${sym}${(customer.creditLimit || 0).toLocaleString()}</div>
          </div>
          <div class="summary-card">
            <div class="summary-card-title">Total Invoiced</div>
            <div class="summary-card-val">${sym}${(customer.totalSales || 0).toLocaleString()}</div>
          </div>
          <div class="summary-card">
            <div class="summary-card-title" style="color: #dc2626;">Current Due Balance</div>
            <div class="summary-card-val" style="color: #dc2626;">${sym}${(customer.totalDue || 0).toLocaleString()}</div>
          </div>
        </div>

        <!-- Details Grid -->
        <div class="grid-2">
          <div class="box" style="flex: 1;">
            <h4>Personal & Contact Verification</h4>
            <div><strong>Full Name:</strong> ${escapeHtml(customer.name)}</div>
            <div><strong>Primary Phone:</strong> ${escapeHtml(customer.phone)}</div>
            <div><strong>Alternative Phone:</strong> ${escapeHtml(customer.alternativePhone || 'N/A')}</div>
            <div><strong>WhatsApp:</strong> ${escapeHtml(customer.whatsapp || 'N/A')}</div>
            <div><strong>Email:</strong> ${escapeHtml(customer.email || 'N/A')}</div>
            <div><strong>Address:</strong> ${escapeHtml(customer.address || 'N/A')}</div>
            <div><strong>City / Division:</strong> ${escapeHtml(customer.city || 'Dhaka')}, ${escapeHtml(customer.division || 'Dhaka')}</div>
          </div>

          <div class="box" style="flex: 1;">
            <h4>KYC & Corporate Identifiers</h4>
            <div><strong>NID / National ID:</strong> <span class="font-mono font-bold">${escapeHtml(customer.nidNumber || 'Not Provided')}</span></div>
            <div><strong>Trade License No:</strong> <span class="font-mono font-bold">${escapeHtml(customer.tradeLicenseNumber || 'N/A')}</span></div>
            <div><strong>Company Name:</strong> ${escapeHtml(customer.company || 'Individual')}</div>
            <div><strong>Designation:</strong> ${escapeHtml(customer.designation || 'N/A')}</div>
            <div><strong>Account Status:</strong> <span class="badge badge-paid">${escapeHtml(customer.status || 'Active')}</span></div>
            <div><strong>Registration Date:</strong> ${escapeHtml(customer.createdAt)}</div>
          </div>
        </div>

        <!-- Guarantors -->
        ${
          customer.guarantor1?.name || customer.guarantor2?.name
            ? `
          <div class="box" style="margin-bottom: 12px;">
            <h4>Registered Loan / Installment Guarantors</h4>
            <div style="display: flex; gap: 20px;">
              ${
                customer.guarantor1?.name
                  ? `
                <div style="flex: 1;">
                  <strong>Guarantor 1:</strong> ${escapeHtml(customer.guarantor1.name)} (${escapeHtml(customer.guarantor1.phone || '')})<br>
                  Address: ${escapeHtml(customer.guarantor1.address || 'N/A')}<br>
                  NID: ${escapeHtml(customer.guarantor1.nid || 'N/A')}
                </div>
              `
                  : ''
              }
              ${
                customer.guarantor2?.name
                  ? `
                <div style="flex: 1;">
                  <strong>Guarantor 2:</strong> ${escapeHtml(customer.guarantor2.name)} (${escapeHtml(customer.guarantor2.phone || '')})<br>
                  Address: ${escapeHtml(customer.guarantor2.address || 'N/A')}<br>
                  NID: ${escapeHtml(customer.guarantor2.nid || 'N/A')}
                </div>
              `
                  : ''
              }
            </div>
          </div>
        `
            : ''
        }

        <!-- Invoices History -->
        <div style="font-weight: 800; font-size: 11px; text-transform: uppercase; margin-bottom: 4px; color: #1e293b;">
          Transaction Ledger & Invoice History (${invoices.length} Records)
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>Invoice #</th>
              <th>Date</th>
              <th class="text-right">Grand Total</th>
              <th class="text-right">Paid</th>
              <th class="text-right">Due</th>
              <th class="text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            ${
              invoices.length > 0
                ? invoices
                    .map(
                      (inv) => `
                <tr>
                  <td class="font-mono font-bold">${escapeHtml(inv.invoiceNumber)}</td>
                  <td>${escapeHtml(inv.date)}</td>
                  <td class="text-right font-mono">${sym}${inv.grandTotal.toLocaleString()}</td>
                  <td class="text-right font-mono">${sym}${inv.paidAmount.toLocaleString()}</td>
                  <td class="text-right font-mono font-bold" style="color: ${inv.dueAmount > 0 ? '#dc2626' : '#16a34a'};">${sym}${inv.dueAmount.toLocaleString()}</td>
                  <td class="text-center"><span class="badge ${inv.paymentStatus === 'Paid' ? 'badge-paid' : 'badge-unpaid'}">${inv.paymentStatus}</span></td>
                </tr>
              `
                    )
                    .join('')
                : `<tr><td colspan="6" class="text-center">No invoice history logged for this customer.</td></tr>`
            }
          </tbody>
        </table>

        <!-- Signatures -->
        <div class="signatures">
          <div class="sig-line">Customer Signature</div>
          <div class="sig-line">Credit & KYC Officer</div>
          <div class="sig-line">Branch Manager</div>
        </div>
      </div>
    </body>
    </html>
  `;

  return printHtml(html, `Customer-${customer.customerId}`);
}

/**
 * 4. Print Purchase Bill / Supplier Order
 */
export function printPurchaseBill(purchase: PurchaseInvoice, settings: CompanySettings) {
  const sym = settings.currencySymbol || '৳';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Purchase Bill - ${escapeHtml(purchase.purchaseNumber)}</title>
      <style>
        ${BASE_PRINT_CSS}
        @page { size: A4 portrait; margin: 8mm 10mm; }
        .meta-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; font-size: 11px; }
      </style>
    </head>
    <body>
      <div class="print-wrapper">
        <div class="header">
          <div>
            <div class="company-name">${escapeHtml(settings.companyName)}</div>
            <div class="company-info">${escapeHtml(settings.address)} | Phone: ${escapeHtml(settings.phone)}</div>
          </div>
          <div class="doc-badge">
            <div class="doc-title">PURCHASE BILL / GOODS RECEIPT</div>
            <div class="doc-meta">
              <strong>Bill No:</strong> <span class="font-mono font-bold">${escapeHtml(purchase.purchaseNumber)}</span><br>
              <strong>Date:</strong> ${escapeHtml(purchase.date)}<br>
              <span class="badge ${purchase.paymentStatus === 'Paid' ? 'badge-paid' : 'badge-unpaid'}">${purchase.paymentStatus}</span>
            </div>
          </div>
        </div>

        <div style="display: flex; gap: 12px; margin-bottom: 12px;">
          <div class="meta-box" style="flex: 1;">
            <div style="font-weight: 800; font-size: 10.5px; text-transform: uppercase; color: #475569; margin-bottom: 4px;">Vendor / Supplier Details</div>
            <div style="font-size: 13px; font-weight: 800; color: #0f172a;">${escapeHtml(purchase.supplierName)}</div>
            <div>Phone: ${escapeHtml(purchase.supplierPhone || 'N/A')}</div>
            <div>Receiving Warehouse: <strong>${escapeHtml(purchase.warehouse)}</strong></div>
          </div>
          <div class="meta-box" style="flex: 1;">
            <div style="font-weight: 800; font-size: 10.5px; text-transform: uppercase; color: #475569; margin-bottom: 4px;">Financial Settlement</div>
            <div>Grand Total: <strong>${sym}${purchase.grandTotal.toLocaleString()}</strong></div>
            <div>Paid Amount: <strong style="color: #16a34a;">${sym}${purchase.paidAmount.toLocaleString()}</strong></div>
            <div>Payable Due: <strong style="color: #dc2626;">${sym}${purchase.dueAmount.toLocaleString()}</strong></div>
          </div>
        </div>

        <table class="table">
          <thead>
            <tr>
              <th style="width: 5%;">#</th>
              <th style="width: 50%;">Product Item & Specifications</th>
              <th class="text-center" style="width: 15%;">Quantity</th>
              <th class="text-right" style="width: 15%;">Unit Cost</th>
              <th class="text-right" style="width: 15%;">Total Cost</th>
            </tr>
          </thead>
          <tbody>
            ${purchase.items
              .map(
                (item, idx) => `
              <tr>
                <td class="text-center font-bold">${idx + 1}</td>
                <td>
                  <div class="font-bold">${escapeHtml(item.productName)}</div>
                </td>
                <td class="text-center font-bold">${item.quantity}</td>
                <td class="text-right font-mono">${sym}${item.unitCost.toLocaleString()}</td>
                <td class="text-right font-mono font-bold">${sym}${(item.quantity * item.unitCost).toLocaleString()}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>

        <div style="display: flex; justify-content: flex-end; margin-top: 10px;">
          <div style="width: 250px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; font-size: 11px;">
            <div style="display: flex; justify-content: space-between; padding: 3px 0;">
              <span>Subtotal:</span>
              <span class="font-mono font-bold">${sym}${purchase.subtotal.toLocaleString()}</span>
            </div>
            ${
              purchase.tax > 0
                ? `<div style="display: flex; justify-content: space-between; padding: 3px 0;">
                    <span>Tax:</span>
                    <span class="font-mono">+${sym}${purchase.tax.toLocaleString()}</span>
                  </div>`
                : ''
            }
            <div style="display: flex; justify-content: space-between; padding: 5px 0; border-top: 1.5px solid #0f172a; border-bottom: 1.5px solid #0f172a; font-weight: 800; font-size: 13px;">
              <span>Grand Total:</span>
              <span class="font-mono">${sym}${purchase.grandTotal.toLocaleString()}</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 3px 0; color: #16a34a;">
              <span>Paid:</span>
              <span class="font-mono font-bold">${sym}${purchase.paidAmount.toLocaleString()}</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 3px 0; color: #dc2626; font-weight: 800;">
              <span>Payable Due:</span>
              <span class="font-mono">${sym}${purchase.dueAmount.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div class="signatures">
          <div class="sig-line">Goods Receiver & Storekeeper</div>
          <div class="sig-line">Supplier Delivery Representative</div>
          <div class="sig-line">Accounts Approved</div>
        </div>
      </div>
    </body>
    </html>
  `;

  return printHtml(html, `Purchase-${purchase.purchaseNumber}`);
}

/**
 * 5. Print Expense / Payment Voucher
 */
export function printExpenseVoucher(expense: Expense, settings: CompanySettings) {
  const sym = settings.currencySymbol || '৳';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Payment Voucher - ${escapeHtml(expense.expenseNumber)}</title>
      <style>
        ${BASE_PRINT_CSS}
        @page { size: A5 landscape; margin: 6mm 8mm; }
        .voucher-box { border: 2px solid #1e293b; border-radius: 8px; padding: 14px; }
      </style>
    </head>
    <body>
      <div class="print-wrapper">
        <div class="voucher-box">
          <div class="header" style="margin-bottom: 10px;">
            <div>
              <div class="company-name">${escapeHtml(settings.companyName)}</div>
              <div class="company-info">${escapeHtml(settings.address)} | Phone: ${escapeHtml(settings.phone)}</div>
            </div>
            <div class="doc-badge">
              <div class="doc-title">DEBIT / EXPENSE VOUCHER</div>
              <div class="doc-meta">
                <strong>Voucher No:</strong> <span class="font-mono font-bold">${escapeHtml(expense.expenseNumber)}</span><br>
                <strong>Date:</strong> ${escapeHtml(expense.date)}
              </div>
            </div>
          </div>

          <table class="table" style="margin-bottom: 10px;">
            <tbody>
              <tr>
                <td style="width: 25%; font-weight: 700; background: #f1f5f9;">Expense Category:</td>
                <td style="width: 75%; font-weight: 800; font-size: 13px; color: #1e293b;">${escapeHtml(expense.category)}</td>
              </tr>
              <tr>
                <td style="font-weight: 700; background: #f1f5f9;">Paid To (Payee):</td>
                <td style="font-weight: 700;">${escapeHtml(expense.payee || 'General Expense')}</td>
              </tr>
              <tr>
                <td style="font-weight: 700; background: #f1f5f9;">Payment Mode / Account:</td>
                <td>${escapeHtml(expense.paymentMethod)} ${expense.accountName ? `(${escapeHtml(expense.accountName)})` : ''}</td>
              </tr>
              <tr>
                <td style="font-weight: 700; background: #f1f5f9;">Description / Purpose:</td>
                <td>${escapeHtml(expense.description || 'Operating Expenditure')}</td>
              </tr>
              <tr style="background: #f8fafc;">
                <td style="font-weight: 800; font-size: 13px;">AMOUNT PAID:</td>
                <td style="font-weight: 900; font-size: 16px; color: #0f172a;" class="font-mono">
                  ${sym}${expense.amount.toLocaleString()}
                </td>
              </tr>
            </tbody>
          </table>

          <div class="signatures" style="margin-top: 25px;">
            <div class="sig-line">Receiver Signature</div>
            <div class="sig-line">Prepared By (Cashier)</div>
            <div class="sig-line">Authorized By (Manager)</div>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  return printHtml(html, `Voucher-${expense.expenseNumber}`);
}

/**
 * 6. Print Customer Money Receipt / Installment Voucher
 */
export function printCustomerPaymentReceipt(
  payment: CustomerPaymentRecord,
  settings: CompanySettings,
  customer?: Customer,
  invoice?: SaleInvoice
) {
  const sym = settings.currencySymbol || '৳';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Money Receipt - ${escapeHtml(payment.receiptNumber)}</title>
      <style>
        ${BASE_PRINT_CSS}
        @page { size: A5 landscape; margin: 6mm 8mm; }
        .receipt-card {
          border: 2px solid #0f172a;
          border-radius: 8px;
          padding: 14px;
          background: #ffffff;
          position: relative;
        }
        .stamp-watermark {
          position: absolute;
          top: 48%;
          left: 50%;
          transform: translate(-50%, -50%) rotate(-15deg);
          font-size: 52px;
          font-weight: 900;
          color: rgba(16, 185, 129, 0.08);
          border: 4px dashed rgba(16, 185, 129, 0.15);
          padding: 6px 20px;
          border-radius: 12px;
          pointer-events: none;
          text-transform: uppercase;
        }
      </style>
    </head>
    <body>
      <div class="print-wrapper">
        <div class="receipt-card">
          <div class="stamp-watermark">RECEIVED / আদায়কৃত</div>

          <!-- Header -->
          <div class="header" style="margin-bottom: 10px; padding-bottom: 8px;">
            <div>
              <div class="company-name" style="font-size: 18px;">${escapeHtml(settings.companyName)}</div>
              <div class="company-info">
                <div>${escapeHtml(settings.address)} | Mobile: <strong>${escapeHtml(settings.phone)}</strong></div>
                ${settings.vatNumber ? `<div>BIN / Tax Reg: <strong>${escapeHtml(settings.vatNumber)}</strong></div>` : ''}
              </div>
            </div>
            <div class="doc-badge">
              <div class="doc-title" style="font-size: 15px; color: #047857;">MONEY RECEIPT / জমার রসিদ</div>
              <div class="doc-meta">
                <strong>Receipt No:</strong> <span class="font-mono font-bold" style="color: #0f172a;">${escapeHtml(payment.receiptNumber)}</span><br>
                <strong>Date:</strong> ${escapeHtml(payment.date)}
              </div>
            </div>
          </div>

          <!-- Customer & Payment Context Grid -->
          <div style="display: flex; gap: 12px; margin-bottom: 10px; font-size: 11px;">
            <div style="flex: 1.2; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px;">
              <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #475569; border-bottom: 1px solid #e2e8f0; padding-bottom: 3px; margin-bottom: 4px;">
                Customer Information / গ্রাহক বিবরণ
              </div>
              <div style="font-size: 13px; font-weight: 800; color: #0f172a;">${escapeHtml(payment.customerName)}</div>
              <div>Phone: <strong>${escapeHtml(payment.customerPhone || customer?.phone || 'N/A')}</strong></div>
              ${customer?.address ? `<div>Address: ${escapeHtml(customer.address)}</div>` : ''}
              ${payment.customerId ? `<div>Customer Code: <span class="font-mono font-bold">${escapeHtml(payment.customerId)}</span></div>` : ''}
            </div>

            <div style="flex: 0.8; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px;">
              <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #475569; border-bottom: 1px solid #e2e8f0; padding-bottom: 3px; margin-bottom: 4px;">
                Settlement Details / হিসাব খাত
              </div>
              <div>Collection Type: <strong style="color: #1d4ed8;">${escapeHtml(payment.paymentType)} ${payment.installmentMonthIndex ? `(#Month ${payment.installmentMonthIndex})` : ''}</strong></div>
              <div>Payment Mode: <strong>${escapeHtml(payment.paymentMethod)}</strong></div>
              <div>Deposited To: <strong>${escapeHtml(payment.accountName || 'Cash Account')}</strong></div>
              ${payment.invoiceNumber ? `<div>Linked Invoice: <strong class="font-mono">${escapeHtml(payment.invoiceNumber)}</strong></div>` : ''}
            </div>
          </div>

          <!-- Transaction Summary Table -->
          <table class="table" style="margin-bottom: 10px;">
            <thead>
              <tr>
                <th style="width: 50%;">Description / Purpose</th>
                <th style="width: 25%; text-align: center;">Trx / Reference</th>
                <th style="width: 25%; text-align: right;">Amount Received</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <div style="font-weight: 800; font-size: 12px; color: #0f172a;">
                    ${escapeHtml(payment.paymentType)} ${payment.installmentMonthIndex ? `(Installment Month #${payment.installmentMonthIndex})` : ''}
                  </div>
                  ${payment.invoiceNumber ? `<div style="font-size: 10px; color: #475569;">Against Invoice: ${escapeHtml(payment.invoiceNumber)}</div>` : ''}
                  ${payment.notes ? `<div style="font-size: 10px; color: #64748b; font-style: italic;">Remarks: ${escapeHtml(payment.notes)}</div>` : ''}
                </td>
                <td class="text-center font-mono font-bold" style="font-size: 11px;">
                  ${payment.referenceNumber ? escapeHtml(payment.referenceNumber) : '—'}
                </td>
                <td class="text-right font-mono" style="font-weight: 900; font-size: 15px; color: #047857;">
                  ${sym}${payment.amount.toLocaleString()}
                </td>
              </tr>
            </tbody>
          </table>

          <!-- Amount In Words & Current Dues -->
          <div style="display: flex; justify-content: space-between; align-items: center; background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 6px; padding: 6px 10px; margin-bottom: 12px; font-size: 11px;">
            <div style="color: #065f46; font-weight: 700;">
              Total Received: <span style="font-size: 13px; font-weight: 900;">${sym}${payment.amount.toLocaleString()}</span> (Official Credit Acknowledged)
            </div>
            ${
              invoice
                ? `<div style="color: #991b1b; font-weight: 700;">
                    Remaining Invoice Due: <strong class="font-mono">${sym}${invoice.dueAmount.toLocaleString()}</strong>
                  </div>`
                : customer && customer.totalDue > 0
                ? `<div style="color: #991b1b; font-weight: 700;">
                    Customer Total Due: <strong class="font-mono">${sym}${customer.totalDue.toLocaleString()}</strong>
                  </div>`
                : ''
            }
          </div>

          <!-- 3-part Signatures -->
          <div class="signatures" style="margin-top: 15px;">
            <div class="sig-line">Depositor / Customer</div>
            <div class="sig-line">Received By (${escapeHtml(payment.receivedBy || 'Cashier')})</div>
            <div class="sig-line">Authorized Signatory & Seal</div>
          </div>

          <div class="footer-note" style="margin-top: 8px;">
            Computer generated official receipt. Thank you for your prompt installment payment.
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  return printHtml(html, `Receipt-${payment.receiptNumber}`);
}

/**
 * 7. Print Customer Installment Agreement & Ledger Schedule
 */
export function printInstallmentSchedule(
  invoice: SaleInvoice,
  payments: CustomerPaymentRecord[],
  settings: CompanySettings,
  customer?: Customer
) {
  const sym = settings.currencySymbol || '৳';
  const installmentMonths = invoice.installmentMonths || 3;
  const monthlyAmount = invoice.monthlyInstallment || Math.round((invoice.grandTotal - (invoice.downPayment || invoice.paidAmount || 0)) / installmentMonths);

  const custName = invoice.customerName || customer?.name || 'Walk-in Customer';
  const custPhone = invoice.customerPhone || customer?.phone || 'N/A';
  const custAddress = invoice.customerAddress || customer?.address || 'N/A';

  // Generate Installment Schedule Rows
  const invoiceDate = new Date(invoice.date || new Date().toISOString().split('T')[0]);
  const installmentPayments = payments.filter(
    p => p.invoiceId === invoice.id || p.invoiceNumber === invoice.invoiceNumber
  );

  const scheduleRows = Array.from({ length: installmentMonths }, (_, idx) => {
    const monthNum = idx + 1;
    const dueDate = new Date(invoiceDate);
    dueDate.setMonth(dueDate.getMonth() + monthNum);
    const dueDateStr = dueDate.toISOString().split('T')[0];
    const isPastDue = new Date() > dueDate;

    // Matching payments
    const matchPay = installmentPayments.find(p => p.installmentMonthIndex === monthNum);
    const paidSoFar = matchPay ? matchPay.amount : 0;
    const isPaid = paidSoFar >= monthlyAmount;
    const isPartial = paidSoFar > 0 && paidSoFar < monthlyAmount;

    let status = 'Upcoming';
    let statusClass = 'background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe;';
    if (isPaid) {
      status = 'Paid';
      statusClass = 'background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0;';
    } else if (isPartial) {
      status = 'Partial';
      statusClass = 'background: #fffbeb; color: #b45309; border: 1px solid #fde68a;';
    } else if (isPastDue) {
      status = 'Overdue';
      statusClass = 'background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca;';
    }

    return {
      monthNum,
      dueDateStr,
      monthlyAmount,
      paidSoFar,
      status,
      statusClass,
      receiptNumber: matchPay ? matchPay.receiptNumber : '—',
      paymentDate: matchPay ? matchPay.date : '—'
    };
  });

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Installment Schedule - ${escapeHtml(invoice.invoiceNumber)}</title>
      <style>
        ${BASE_PRINT_CSS}
        @page { size: A4 portrait; margin: 8mm 10mm; }
        .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; font-size: 11px; }
        .box h4 { font-size: 10.5px; text-transform: uppercase; color: #1e293b; font-weight: 800; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 6px; }
      </style>
    </head>
    <body>
      <div class="print-wrapper">
        <!-- Header -->
        <div class="header" style="display: flex; align-items: flex-start; justify-content: space-between;">
          <div style="display: flex; gap: 12px; align-items: flex-start;">
            ${settings.logoUrl ? `<img src="${settings.logoUrl}" alt="Logo" style="max-height: 48px; max-width: 120px; object-fit: contain; border-radius: 4px;" />` : ''}
            <div>
              <div class="company-name">${escapeHtml(settings.companyName)}</div>
              <div class="company-info">${escapeHtml(settings.address)} | Mobile: ${escapeHtml(settings.phone)}</div>
              ${settings.vatNumber ? `<div class="company-info">BIN / Tax Reg: ${escapeHtml(settings.vatNumber)}</div>` : ''}
              ${settings.invoiceHeaderNote ? `<div style="margin-top: 2px; color: #1e40af; font-weight: 600;">${escapeHtml(settings.invoiceHeaderNote)}</div>` : ''}
            </div>
          </div>
          <div class="doc-badge">
            <div class="doc-title" style="color: #1e40af;">INSTALLMENT LOAN / EMI SCHEDULE</div>
            <div class="doc-meta">
              <strong>Agreement No:</strong> <span class="font-mono font-bold">${escapeHtml(invoice.invoiceNumber)}</span><br>
              <strong>Date:</strong> ${escapeHtml(invoice.date)}
            </div>
          </div>
        </div>

        <!-- KPI Grid -->
        <div class="summary-grid">
          <div class="summary-card">
            <div class="summary-card-title">Total Bill Value</div>
            <div class="summary-card-val">${sym}${invoice.grandTotal.toLocaleString()}</div>
          </div>
          <div class="summary-card">
            <div class="summary-card-title">Down Payment</div>
            <div class="summary-card-val" style="color: #047857;">${sym}${(invoice.downPayment || invoice.paidAmount || 0).toLocaleString()}</div>
          </div>
          <div class="summary-card">
            <div class="summary-card-title">Financed Balance (EMI)</div>
            <div class="summary-card-val" style="color: #b45309;">${sym}${invoice.dueAmount.toLocaleString()}</div>
          </div>
          <div class="summary-card">
            <div class="summary-card-title">Monthly EMI</div>
            <div class="summary-card-val" style="color: #1d4ed8;">${sym}${monthlyAmount.toLocaleString()} / mo</div>
          </div>
        </div>

        <!-- Customer & Guarantor Details -->
        <div style="display: flex; gap: 12px; margin-bottom: 12px;">
          <div class="box" style="flex: 1;">
            <h4>Customer Information / ঋণগ্রহীতার বিবরণ</h4>
            <div><strong>Name:</strong> ${escapeHtml(custName)}</div>
            <div><strong>Phone:</strong> ${escapeHtml(custPhone)}</div>
            <div><strong>Address:</strong> ${escapeHtml(custAddress)}</div>
            ${customer?.nidNumber ? `<div><strong>NID:</strong> <span class="font-mono font-bold">${escapeHtml(customer.nidNumber)}</span></div>` : ''}
          </div>

          <div class="box" style="flex: 1;">
            <h4>Registered Guarantors / জামিনদার</h4>
            ${
              invoice.guarantor1Name || customer?.guarantor1?.name
                ? `<div><strong>Guarantor 1:</strong> ${escapeHtml(invoice.guarantor1Name || customer?.guarantor1?.name || '')} (${escapeHtml(invoice.guarantor1Phone || customer?.guarantor1?.phone || '')})</div>`
                : `<div><strong>Guarantor 1:</strong> Verified on KYC File</div>`
            }
            ${
              invoice.guarantor2Name || customer?.guarantor2?.name
                ? `<div><strong>Guarantor 2:</strong> ${escapeHtml(invoice.guarantor2Name || customer?.guarantor2?.name || '')} (${escapeHtml(invoice.guarantor2Phone || customer?.guarantor2?.phone || '')})</div>`
                : ''
            }
            <div><strong>Sales Branch:</strong> ${escapeHtml(invoice.warehouse || 'Main Outlet')}</div>
            <div><strong>Tenure:</strong> <strong>${installmentMonths} Months (${installmentMonths} Installments)</strong></div>
          </div>
        </div>

        <!-- Purchased Product Items -->
        <div style="font-weight: 800; font-size: 11px; text-transform: uppercase; margin-bottom: 4px; color: #1e293b;">
          Purchased Financed Items
        </div>
        <table class="table" style="margin-bottom: 12px;">
          <thead>
            <tr>
              <th style="width: 5%;">#</th>
              <th style="width: 55%;">Product Description & IMEI / Serial</th>
              <th class="text-center" style="width: 15%;">Quantity</th>
              <th class="text-right" style="width: 25%;">Total Price</th>
            </tr>
          </thead>
          <tbody>
            ${invoice.items
              .map(
                (item, idx) => `
              <tr>
                <td class="text-center font-bold">${idx + 1}</td>
                <td>
                  <strong>${escapeHtml(item.productName)}</strong>
                  ${item.imei1 ? `<div class="font-mono" style="font-size: 9.5px; color: #2563eb;">IMEI: ${escapeHtml(item.imei1)}</div>` : ''}
                </td>
                <td class="text-center font-bold">${item.quantity}</td>
                <td class="text-right font-mono font-bold">${sym}${(item.quantity * item.unitPrice).toLocaleString()}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>

        <!-- Monthly Installment Ledger Table with Badges -->
        <div style="font-weight: 800; font-size: 11px; text-transform: uppercase; margin-bottom: 4px; color: #1e293b;">
          Monthly Installment Schedule & Payment Tracking (মাসিক কিস্তি বিবরণী)
        </div>
        <table class="table">
          <thead>
            <tr>
              <th style="width: 12%; text-align: center;">Installment #</th>
              <th style="width: 18%;">Scheduled Due Date</th>
              <th class="text-right" style="width: 18%;">EMI Target</th>
              <th class="text-right" style="width: 18%;">Paid Amount</th>
              <th class="text-center" style="width: 16%;">Status Badge</th>
              <th class="text-right" style="width: 18%;">Receipt No & Date</th>
            </tr>
          </thead>
          <tbody>
            ${scheduleRows
              .map(
                (row) => `
              <tr>
                <td class="text-center font-mono font-bold">Month #${row.monthNum}</td>
                <td class="font-mono">${escapeHtml(row.dueDateStr)}</td>
                <td class="text-right font-mono font-bold">${sym}${row.monthlyAmount.toLocaleString()}</td>
                <td class="text-right font-mono" style="font-weight: 700; color: ${row.paidSoFar > 0 ? '#047857' : '#64748b'};">
                  ${row.paidSoFar > 0 ? `${sym}${row.paidSoFar.toLocaleString()}` : '—'}
                </td>
                <td class="text-center">
                  <span style="display: inline-block; padding: 2px 8px; border-radius: 12px; font-size: 10px; font-weight: 800; text-transform: uppercase; ${row.statusClass}">
                    ${row.status}
                  </span>
                </td>
                <td class="text-right font-mono" style="font-size: 10px;">
                  ${row.receiptNumber !== '—' ? `<strong>${escapeHtml(row.receiptNumber)}</strong><br><span style="color:#64748b;">${escapeHtml(row.paymentDate)}</span>` : '—'}
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>

        <!-- Terms -->
        <div style="font-size: 9.5px; color: #475569; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px; margin-bottom: 15px; line-height: 1.4;">
          <strong>Installment Terms & Agreement (শর্তাবলী):</strong><br>
          <div style="white-space: pre-line;">${escapeHtml(settings.invoiceFooterTerms)}</div>
          ${settings.bankAccountInfo ? `<div style="margin-top: 4px; padding-top: 4px; border-top: 1px dashed #cbd5e1; font-weight: 600; color: #1e40af;">Bank / Payment Info: ${escapeHtml(settings.bankAccountInfo)}</div>` : ''}
        </div>

        <!-- 4-part Signatures -->
        <div class="signatures">
          <div class="sig-line">Customer Signature</div>
          <div class="sig-line">Guarantor Signature</div>
          <div class="sig-line">Loan / Sales Officer</div>
          <div class="sig-line">Branch Manager / Approved</div>
        </div>
      </div>
    </body>
    </html>
  `;

  return printHtml(html, `Installment-Schedule-${invoice.invoiceNumber}`);
}

/**
 * 8. Print Supplier Payment Voucher (Disbursement Voucher)
 */
export function printSupplierPaymentVoucher(
  payment: SupplierPaymentRecord,
  settings: CompanySettings,
  supplier?: Supplier,
  purchaseInvoice?: PurchaseInvoice
) {
  const sym = settings.currencySymbol || '৳';
  const companyName = settings.companyName || 'BISMILLHA ELECTRONICS FURNITURE';
  const companyPhone = settings.phone || '+880 1700-000000';
  const companyAddress = settings.address || 'Dhaka, Bangladesh';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Payment-Voucher-${payment.paymentNumber}</title>
      <style>
        ${BASE_PRINT_CSS}
        @page { size: A4 portrait; margin: 10mm 12mm; }
        .voucher-header {
          background: #0f172a;
          color: white;
          padding: 8px 12px;
          border-radius: 6px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
        }
      </style>
    </head>
    <body>
      <div class="print-wrapper">
        <!-- Top Company Header -->
        <div class="header">
          <div class="company-brand">
            <h1>${escapeHtml(companyName)}</h1>
            <p>${escapeHtml(companyAddress)}</p>
            <p>Phone: ${escapeHtml(companyPhone)} ${settings.email ? `| Email: ${escapeHtml(settings.email)}` : ''}</p>
          </div>
          <div class="doc-meta">
            <h2>PAYMENT VOUCHER</h2>
            <div class="sub">ডেবিট / পেমেন্ট ভাউচার</div>
            <div class="font-mono font-bold" style="font-size: 13px; color: #1e293b; margin-top: 4px;">
              Voucher #: ${escapeHtml(payment.paymentNumber)}
            </div>
            <div style="font-size: 10px; color: #64748b; margin-top: 2px;">
              Date: <strong>${escapeHtml(payment.date)}</strong>
            </div>
          </div>
        </div>

        <div class="divider"></div>

        <!-- Payee & Payment Info Grid -->
        <div style="display: flex; justify-content: space-between; gap: 20px; margin-bottom: 15px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px;">
          <div style="flex: 1.2;">
            <div style="font-size: 9.5px; font-weight: 800; text-transform: uppercase; color: #64748b; margin-bottom: 4px;">
              Payee Supplier / Vendor Information (সরবরাহকারীর তথ্য)
            </div>
            <div style="font-size: 14px; font-weight: 800; color: #0f172a;">
              ${escapeHtml(payment.supplierName || supplier?.name)}
            </div>
            ${supplier?.company ? `<div style="font-size: 11px; font-weight: 600; color: #334155;">Company: ${escapeHtml(supplier.company)}</div>` : ''}
            ${payment.supplierPhone || supplier?.phone ? `<div style="font-size: 11px; color: #475569;">Contact: ${escapeHtml(payment.supplierPhone || supplier?.phone)}</div>` : ''}
            ${supplier?.address ? `<div style="font-size: 10px; color: #64748b;">Address: ${escapeHtml(supplier.address)}</div>` : ''}
          </div>

          <div style="flex: 1; border-left: 1px solid #e2e8f0; padding-left: 16px;">
            <div style="font-size: 9.5px; font-weight: 800; text-transform: uppercase; color: #64748b; margin-bottom: 4px;">
              Disbursement Particulars (পরিশোধের বিবরণ)
            </div>
            <div style="font-size: 11px; color: #334155; line-height: 1.6;">
              <div><strong>Payment Type:</strong> ${escapeHtml(payment.paymentType)}</div>
              <div><strong>Paid Through:</strong> ${escapeHtml(payment.paymentMethod)} (${escapeHtml(payment.accountName)})</div>
              ${payment.purchaseInvoiceNumber ? `<div><strong>Purchase Bill Ref:</strong> ${escapeHtml(payment.purchaseInvoiceNumber)}</div>` : ''}
              ${payment.referenceNumber ? `<div><strong>Ref / Cheque #:</strong> ${escapeHtml(payment.referenceNumber)}</div>` : ''}
            </div>
          </div>
        </div>

        <!-- Particulars Table -->
        <table class="table" style="margin-bottom: 15px;">
          <thead>
            <tr>
              <th style="width: 8%; text-align: center;">SL</th>
              <th style="width: 52%;">Description / Particulars (বিবরণ)</th>
              <th style="width: 20%; text-align: center;">Payment Method</th>
              <th class="text-right" style="width: 20%;">Amount (${sym})</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="text-center font-bold">1</td>
              <td>
                <strong>Payment disbursed towards ${escapeHtml(payment.paymentType)}</strong>
                ${payment.purchaseInvoiceNumber ? `<div style="font-size: 10px; color: #64748b;">Against Purchase Bill Ref: <strong>${escapeHtml(payment.purchaseInvoiceNumber)}</strong></div>` : ''}
                ${payment.notes ? `<div style="font-size: 10px; color: #64748b; margin-top: 2px;">Note: ${escapeHtml(payment.notes)}</div>` : ''}
              </td>
              <td class="text-center">
                <span style="font-weight: 700; color: #334155;">${escapeHtml(payment.paymentMethod)}</span>
                <div style="font-size: 9.5px; color: #64748b;">${escapeHtml(payment.accountName)}</div>
              </td>
              <td class="text-right font-mono font-bold" style="font-size: 13px; color: #0f172a;">
                ${sym}${payment.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr style="background: #f1f5f9;">
              <td colspan="3" class="text-right font-black" style="font-size: 12px;">Total Paid (মোট পরিশোধিত):</td>
              <td class="text-right font-mono font-black" style="font-size: 14px; color: #047857;">
                ${sym}${payment.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </td>
            </tr>
          </tfoot>
        </table>

        <!-- Signatures -->
        <div class="signatures">
          <div class="sig-line">Prepared / Entered By</div>
          <div class="sig-line">Accountant / Checked</div>
          <div class="sig-line">Payee / Supplier Received</div>
          <div class="sig-line">Authorized Signatory</div>
        </div>

        <div class="footer-note">
          Computer generated official disbursement payment voucher &bull; ${escapeHtml(companyName)}
        </div>
      </div>
    </body>
    </html>
  `;

  return printHtml(html, `Payment-Voucher-${payment.paymentNumber}`);
}

/**
 * Print Hire Purchase / EMI Installment Agreement Contract (A4)
 */
export function printInstallmentAgreement(
  sale: InstallmentSale,
  settings: CompanySettings
): Promise<boolean> {
  const companyName = settings.companyName || 'Bismillah Electronics And Furniture';
  const companyAddress = settings.address || 'Central Road, Commercial Area';
  const companyPhone = settings.phone || '+880 1700-000000';
  const sym = settings.currencySymbol || '৳';

  const scheduleRows = sale.schedules
    .map(
      (sc) => `
      <tr>
        <td style="text-align: center; font-weight: bold;">#${sc.installmentNo}</td>
        <td style="font-family: monospace;">${escapeHtml(sc.dueDate)}</td>
        <td style="text-align: right; font-weight: bold;">${sym}${sc.amount.toLocaleString()}</td>
        <td style="text-align: right; color: #047857;">${sc.paidAmount > 0 ? sym + sc.paidAmount.toLocaleString() : '—'}</td>
        <td style="text-align: center;">
          <span style="font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; ${
            sc.status === 'Paid'
              ? 'background: #dcfce7; color: #15803d;'
              : 'background: #f1f5f9; color: #475569;'
          }">
            ${sc.status}
          </span>
        </td>
      </tr>
    `
    )
    .join('');

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>EMI Agreement - ${escapeHtml(sale.agreementNo)}</title>
      <style>
        ${BASE_PRINT_CSS}
        .header {
          border-bottom: 2px solid #1e3a8a;
          padding-bottom: 10px;
          margin-bottom: 12px;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }
        .company-brand h1 {
          font-size: 20px;
          font-weight: 900;
          color: #1e3a8a;
          letter-spacing: -0.5px;
        }
        .company-brand p {
          font-size: 11px;
          color: #475569;
        }
        .doc-meta {
          text-align: right;
        }
        .doc-meta h2 {
          font-size: 15px;
          font-weight: 900;
          color: #0f172a;
        }
        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-bottom: 14px;
        }
        .info-box {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          padding: 10px 12px;
          font-size: 11px;
        }
        .info-box h3 {
          font-size: 10px;
          font-weight: 800;
          text-transform: uppercase;
          color: #1e3a8a;
          margin-bottom: 6px;
          border-bottom: 1px dashed #cbd5e1;
          padding-bottom: 3px;
        }
        .terms-box {
          background: #fffbeb;
          border: 1px solid #fef3c7;
          border-radius: 6px;
          padding: 10px 12px;
          font-size: 10px;
          color: #92400e;
          line-height: 1.45;
          margin-bottom: 14px;
        }
        .terms-box h4 {
          font-weight: 800;
          text-transform: uppercase;
          margin-bottom: 4px;
        }
      </style>
    </head>
    <body>
      <div class="print-wrapper">
        <div class="header">
          <div class="company-brand">
            <h1>${escapeHtml(companyName)}</h1>
            <p>${escapeHtml(companyAddress)}</p>
            <p>Phone: ${escapeHtml(companyPhone)} | Email: ${escapeHtml(settings.email || '')}</p>
          </div>
          <div class="doc-meta">
            <h2>HIRE PURCHASE / EMI AGREEMENT</h2>
            <div style="font-size: 11px; color: #64748b;">কিস্তি বিক্রয় চুক্তিপত্র</div>
            <div style="font-family: monospace; font-weight: bold; font-size: 13px; color: #1e3a8a; margin-top: 4px;">
              Agreement #: ${escapeHtml(sale.agreementNo)}
            </div>
            <div style="font-size: 10px; color: #64748b;">Date: <strong>${escapeHtml(sale.startDate)}</strong></div>
          </div>
        </div>

        <div class="info-grid">
          <div class="info-box">
            <h3>Customer Particulars (ক্রেতার বিবরণ)</h3>
            <div style="font-weight: bold; font-size: 13px; color: #0f172a;">${escapeHtml(sale.customerName)}</div>
            <div>Phone: <strong>${escapeHtml(sale.customerPhone)}</strong></div>
            <div>Address: ${escapeHtml(sale.customerAddress)}</div>
          </div>

          <div class="info-box">
            <h3>Guarantor Particulars (জামিনদারের বিবরণ)</h3>
            <div style="font-weight: bold; font-size: 13px; color: #0f172a;">${escapeHtml(sale.guarantorName || 'N/A')}</div>
            <div>Phone: <strong>${escapeHtml(sale.guarantorPhone || 'N/A')}</strong></div>
            <div>NID / ID: ${escapeHtml(sale.guarantorNid || 'N/A')}</div>
            <div>Address: ${escapeHtml(sale.guarantorAddress || 'N/A')}</div>
          </div>
        </div>

        <div class="info-box" style="margin-bottom: 14px;">
          <h3>Financed Product & Commercial Terms (পণ্যের তথ্য ও কিস্তি শর্ত)</h3>
          <div style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 8px; margin-top: 4px;">
            <div>
              <div style="color: #64748b; font-size: 10px;">Item Description:</div>
              <div style="font-weight: bold; color: #0f172a;">${escapeHtml(sale.productDetails)}</div>
            </div>
            <div>
              <div style="color: #64748b; font-size: 10px;">Cash Price:</div>
              <div style="font-weight: bold;">${sym}${sale.totalProductPrice.toLocaleString()}</div>
            </div>
            <div>
              <div style="color: #64748b; font-size: 10px;">Down Payment:</div>
              <div style="font-weight: bold; color: #047857;">${sym}${sale.downPayment.toLocaleString()}</div>
            </div>
            <div>
              <div style="color: #64748b; font-size: 10px;">Total Payable:</div>
              <div style="font-weight: bold; color: #1e3a8a;">${sym}${sale.totalPayable.toLocaleString()}</div>
            </div>
          </div>
        </div>

        <h4 style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #1e3a8a; margin-bottom: 4px;">
          Installment Repayment Schedule (পরিশোধের সময়সূচী - মোট ${sale.installmentCount} কিস্তি)
        </h4>

        <table class="table" style="margin-bottom: 12px;">
          <thead>
            <tr>
              <th style="width: 10%; text-align: center;">Installment #</th>
              <th style="width: 25%;">Due Date</th>
              <th style="width: 25%; text-align: right;">Amount (${sym})</th>
              <th style="width: 25%; text-align: right;">Paid Amount</th>
              <th style="width: 15%; text-align: center;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${scheduleRows}
          </tbody>
        </table>

        <div class="terms-box">
          <h4>Terms & Conditions of Hire Purchase (চুক্তিপত্রের সাধারণ শর্তাবলী)</h4>
          1. The product remains the property of the company until all installments and dues are settled in full.<br/>
          2. The purchaser agrees to pay each monthly installment on or before the due date.<br/>
          3. In case of failure to pay 2 consecutive installments, the seller reserves the right to repossess the goods or take legal action.<br/>
          4. The guarantor assumes full joint and several financial liability for the settlement of this hire purchase agreement.
        </div>

        <div class="signatures" style="margin-top: 25px;">
          <div class="sig-line">Purchaser (ক্রেতার স্বাক্ষর)</div>
          <div class="sig-line">Guarantor (জামিনদারের স্বাক্ষর)</div>
          <div class="sig-line">Sales Officer</div>
          <div class="sig-line">Authorized Showroom Manager</div>
        </div>

        <div class="footer-note" style="margin-top: 15px;">
          Official Bismillah Electronics And Furniture Hire Purchase Agreement &bull; Printed on ${new Date().toLocaleDateString()}
        </div>
      </div>
    </body>
    </html>
  `;

  return printHtml(html, `EMI-Agreement-${sale.agreementNo}`);
}

/**
 * Print EMI Installment Payment Receipt (80mm Thermal Slip or A4)
 */
export function printInstallmentReceipt(
  sale: InstallmentSale,
  schedule: InstallmentSchedule,
  settings: CompanySettings,
  paperSize: '80mm' | '58mm' | 'A4' = '80mm'
): Promise<boolean> {
  const companyName = settings.companyName || 'Bismillah Electronics And Furniture';
  const companyAddress = settings.address || 'Central Road, Commercial Area';
  const companyPhone = settings.phone || '+880 1700-000000';
  const sym = settings.currencySymbol || '৳';

  const isThermal = paperSize === '80mm' || paperSize === '58mm';
  const widthMm = paperSize === '58mm' ? '58mm' : '80mm';

  if (isThermal) {
    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>EMI Receipt #${schedule.installmentNo}</title>
        <style>
          @page {
            margin: 2mm 3mm;
            size: ${widthMm} auto;
          }
          *, *::before, *::after {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace;
            color: #000;
            background: #fff;
            font-size: 11px;
            line-height: 1.35;
            width: ${widthMm};
            margin: 0 auto;
          }
          .thermal-center { text-align: center; }
          .thermal-bold { font-weight: bold; }
          .thermal-line { border-top: 1px dashed #000; margin: 5px 0; }
          .thermal-double { border-top: 1px solid #000; border-bottom: 1px solid #000; padding: 4px 0; margin: 5px 0; }
          .row { display: flex; justify-content: space-between; margin-bottom: 2px; }
        </style>
      </head>
      <body>
        <div style="padding: 4px;">
          <div class="thermal-center">
            <div class="thermal-bold" style="font-size: 13px;">${escapeHtml(companyName)}</div>
            <div style="font-size: 10px;">${escapeHtml(companyAddress)}</div>
            <div style="font-size: 10px;">Tel: ${escapeHtml(companyPhone)}</div>
            <div class="thermal-line"></div>
            <div class="thermal-bold" style="font-size: 12px; text-transform: uppercase;">EMI PAYMENT RECEIPT</div>
            <div style="font-size: 9.5px;">কিস্তি জমার মানি রসিদ</div>
          </div>

          <div class="thermal-line"></div>

          <div class="row"><span>Agreement #:</span><span class="thermal-bold">${escapeHtml(sale.agreementNo)}</span></div>
          <div class="row"><span>Installment #:</span><span class="thermal-bold">#${schedule.installmentNo} of ${sale.installmentCount}</span></div>
          <div class="row"><span>Date:</span><span>${schedule.paidDate || new Date().toISOString().split('T')[0]}</span></div>
          <div class="row"><span>Customer:</span><span class="thermal-bold">${escapeHtml(sale.customerName)}</span></div>
          <div class="row"><span>Phone:</span><span>${escapeHtml(sale.customerPhone)}</span></div>
          <div class="row"><span>Item:</span><span>${escapeHtml(sale.productDetails)}</span></div>

          <div class="thermal-double">
            <div class="row thermal-bold" style="font-size: 12px;">
              <span>Amount Paid:</span>
              <span>${sym}${(schedule.paidAmount || schedule.amount).toLocaleString()}</span>
            </div>
            ${schedule.penalty > 0 ? `<div class="row" style="font-size: 10px;"><span>Late Penalty:</span><span>${sym}${schedule.penalty.toLocaleString()}</span></div>` : ''}
            <div class="row" style="font-size: 10px;">
              <span>Method:</span>
              <span>${escapeHtml(schedule.paymentMethod || 'Cash')}</span>
            </div>
          </div>

          <div class="row" style="font-size: 10.5px;">
            <span>Remaining Due:</span>
            <span class="thermal-bold">${sym}${sale.remainingDue.toLocaleString()}</span>
          </div>

          <div class="thermal-line"></div>
          <div class="thermal-center" style="font-size: 9.5px; margin-top: 6px;">
            Thank you for paying on time!<br/>
            সময়মত কিস্তি পরিশোধের জন্য ধন্যবাদ।<br/>
            *** Computer Generated Slip ***
          </div>
        </div>
      </body>
      </html>
    `;
    return printHtml(html, `EMI-Slip-${sale.agreementNo}-${schedule.installmentNo}`);
  }

  // A4 Format
  return printInstallmentAgreement(sale, settings);
}
