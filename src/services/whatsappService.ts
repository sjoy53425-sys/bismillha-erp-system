import { SaleInvoice, InstallmentSale, InstallmentSchedule, ServiceJobTicket, CompanySettings } from '../types';
import { ERPStore } from '../db/dataStore';

export interface WhatsAppSendResult {
  success: boolean;
  messageId?: string;
  errorMessage?: string;
  fallbackUrl?: string;
}

export class WhatsAppService {
  /**
   * Format clean international phone number (BD prefix 880 or general international)
   */
  public static sanitizePhone(phone: string): string {
    let clean = phone.replace(/[^0-9+]/g, '');
    if (clean.startsWith('01') && clean.length === 11) {
      clean = '88' + clean;
    } else if (clean.startsWith('+')) {
      clean = clean.substring(1);
    }
    return clean;
  }

  /**
   * Generate formatted plain-text WhatsApp message for Sales Invoice
   */
  public static generateInvoiceText(invoice: SaleInvoice, settings: CompanySettings): string {
    const sym = settings.currencySymbol || '৳';
    const lines: string[] = [];

    lines.push(`🧾 *${settings.companyName.toUpperCase()}*`);
    if (settings.tagline) lines.push(`_${settings.tagline}_`);
    lines.push(`📍 ${settings.address} | 📞 ${settings.phone}`);
    lines.push('━━━━━━━━━━━━━━━━━━━━');
    lines.push(`*INVOICE / CASH MEMO*`);
    lines.push(`📄 Invoice No: *${invoice.invoiceNumber}*`);
    lines.push(`📅 Date: ${new Date(invoice.createdAt || Date.now()).toLocaleDateString()}`);
    lines.push(`👤 Customer: *${invoice.customerName}* (${invoice.customerPhone || 'N/A'})`);
    lines.push('━━━━━━━━━━━━━━━━━━━━');
    lines.push(`*ITEMS PURCHASED:*`);

    invoice.items.forEach((item, index) => {
      lines.push(`${index + 1}. *${item.productName}*`);
      if (item.imei1) {
        lines.push(`   └ IMEI/SN: \`${item.imei1}\``);
      }
      if (item.warrantyMonths) {
        lines.push(`   └ Warranty: ${item.warrantyMonths} Months`);
      }
      lines.push(`   └ Qty: ${item.quantity} × ${sym}${item.unitPrice.toLocaleString()} = *${sym}${(item.quantity * item.unitPrice).toLocaleString()}*`);
    });

    lines.push('━━━━━━━━━━━━━━━━━━━━');
    lines.push(`Subtotal: ${sym}${invoice.subtotal.toLocaleString()}`);
    if (invoice.discount > 0) lines.push(`Discount: -${sym}${invoice.discount.toLocaleString()}`);
    if (invoice.tax > 0) lines.push(`VAT/Tax: +${sym}${invoice.tax.toLocaleString()}`);
    lines.push(`*NET PAYABLE:* *${sym}${invoice.grandTotal.toLocaleString()}*`);
    lines.push(`*Paid Amount:* ${sym}${invoice.paidAmount.toLocaleString()} (${invoice.paymentMethod || 'Cash'})`);

    if (invoice.dueAmount > 0) {
      lines.push(`⚠️ *DUE BALANCE:* *${sym}${invoice.dueAmount.toLocaleString()}*`);
      if (invoice.monthlyInstallment) {
        lines.push(`🗓️ Installment Plan: ${invoice.installmentMonths || 3} Mos @ ${sym}${invoice.monthlyInstallment.toLocaleString()}/mo`);
      }
    } else {
      lines.push(`✅ *PAYMENT STATUS: FULLY PAID*`);
    }

    lines.push('━━━━━━━━━━━━━━━━━━━━');
    lines.push(`Thank you for shopping with *${settings.companyName}*!`);
    if (settings.invoiceFooterTerms) {
      lines.push(`_${settings.invoiceFooterTerms}_`);
    }

    return lines.join('\n');
  }

  /**
   * Generate EMI / Installment Payment Reminder Message
   */
  public static generateInstallmentReminderText(
    agreement: InstallmentSale,
    schedule: InstallmentSchedule,
    settings: CompanySettings
  ): string {
    const sym = settings.currencySymbol || '৳';
    const lines: string[] = [];

    lines.push(`🔔 *PAYMENT REMINDER - ${settings.companyName.toUpperCase()}*`);
    lines.push('━━━━━━━━━━━━━━━━━━━━');
    lines.push(`Dear *${agreement.customerName}*,`);
    lines.push(`This is a friendly reminder regarding your installment payment for Agreement *#${agreement.agreementNo}*.`);
    lines.push(`📱 Item: *${agreement.productDetails}*`);
    lines.push(`━━━━━━━━━━━━━━━━━━━━`);
    lines.push(`📅 Installment No: *#${schedule.installmentNo}*`);
    lines.push(`📆 Due Date: *${schedule.dueDate}*`);
    lines.push(`💰 Amount Due: *${sym}${schedule.amount.toLocaleString()}*`);
    if (schedule.penalty > 0) {
      lines.push(`⚠️ Late Fee/Penalty: ${sym}${schedule.penalty.toLocaleString()}`);
    }
    lines.push(`━━━━━━━━━━━━━━━━━━━━`);
    lines.push(`🏦 *Payment Methods Accepted:*`);
    lines.push(`• Cash at Showroom (${settings.address})`);
    if (settings.bankAccountInfo) {
      lines.push(`• Bank / Mobile Banking: ${settings.bankAccountInfo}`);
    } else {
      lines.push(`• bKash / Nagad / Rocket / Bank Transfer available on request.`);
    }
    lines.push('━━━━━━━━━━━━━━━━━━━━');
    lines.push(`For queries, contact us at 📞 *${settings.phone}*`);
    lines.push(`Thank you for choosing *${settings.companyName}*!`);

    return lines.join('\n');
  }

  /**
   * Generate Service Ticket Update Message
   */
  public static generateServiceUpdateText(ticket: ServiceJobTicket, settings: CompanySettings): string {
    const sym = settings.currencySymbol || '৳';
    const lines: string[] = [];

    lines.push(`🔧 *SERVICE & REPAIR UPDATE - ${settings.companyName.toUpperCase()}*`);
    lines.push('━━━━━━━━━━━━━━━━━━━━');
    lines.push(`Dear *${ticket.customerName}*,`);
    lines.push(`Update on your service job ticket *#${ticket.ticketNumber}*:`);
    lines.push(`📱 Device: *${ticket.brand} ${ticket.modelName}*`);
    if (ticket.serialOrImei) lines.push(`🔢 IMEI/Serial: ${ticket.serialOrImei}`);
    lines.push(`📋 Current Status: *${ticket.stage.toUpperCase()}*`);
    if (ticket.technicianNotes) lines.push(`💬 Technician Note: ${ticket.technicianNotes}`);
    if (ticket.totalCost > 0) lines.push(`💰 Total Estimate/Cost: ${sym}${ticket.totalCost.toLocaleString()}`);
    lines.push('━━━━━━━━━━━━━━━━━━━━');
    if (ticket.stage === 'Ready for Delivery') {
      lines.push(`🎉 *Your device is repaired and ready for pickup at our service counter!*`);
    }
    lines.push(`📞 Hotline: ${settings.phone} | 📍 ${settings.address}`);

    return lines.join('\n');
  }

  /**
   * Get direct WhatsApp Web / API click-to-chat URL
   */
  public static getWhatsAppChatUrl(phone: string, text: string): string {
    const clean = this.sanitizePhone(phone);
    return `https://api.whatsapp.com/send?phone=${clean}&text=${encodeURIComponent(text)}`;
  }

  /**
   * Send WhatsApp message using WhatsApp Cloud API (or fallback to WhatsApp Web link)
   */
  public static async sendWhatsAppMessage(
    recipientPhone: string,
    recipientName: string,
    messageText: string,
    messageType: 'Invoice' | 'Payment Receipt' | 'Installment Reminder' | 'Service Update' | 'Custom'
  ): Promise<WhatsAppSendResult> {
    const settings = ERPStore.getSettings();
    const smsConfig = settings.smsGatewayConfig;
    const cleanPhone = this.sanitizePhone(recipientPhone);
    const clickToChatUrl = this.getWhatsAppChatUrl(recipientPhone, messageText);

    // If Cloud API credentials are provided, invoke Cloud API
    const phoneNumberId = smsConfig?.whatsappPhoneNumberId;
    const accessToken = smsConfig?.whatsappAccessToken;

    if (phoneNumberId && accessToken && (smsConfig?.provider === 'whatsapp_cloud_api' || accessToken.length > 20)) {
      try {
        const endpoint = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;
        const payload = {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: cleanPhone,
          type: 'text',
          text: {
            preview_url: true,
            body: messageText
          }
        };

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          const data = await response.json();
          const messageId = data?.messages?.[0]?.id || `wa-${Date.now()}`;

          // Log in database
          ERPStore.addSmsLog({
            recipientPhone,
            recipientName,
            messageType,
            channel: 'WhatsApp',
            content: messageText,
            status: 'Sent'
          });

          return { success: true, messageId, fallbackUrl: clickToChatUrl };
        } else {
          const errData = await response.json().catch(() => ({}));
          const errMsg = errData?.error?.message || `HTTP ${response.status} WhatsApp Cloud API Error`;
          
          ERPStore.addSmsLog({
            recipientPhone,
            recipientName,
            messageType,
            channel: 'WhatsApp',
            content: messageText,
            status: 'Failed',
            errorMessage: errMsg
          });

          return { success: false, errorMessage: errMsg, fallbackUrl: clickToChatUrl };
        }
      } catch (err: any) {
        ERPStore.addSmsLog({
          recipientPhone,
          recipientName,
          messageType,
          channel: 'WhatsApp',
          content: messageText,
          status: 'Failed',
          errorMessage: err?.message || 'Network error connecting to WhatsApp Cloud API'
        });

        return {
          success: false,
          errorMessage: err?.message || 'Failed to dispatch via WhatsApp Cloud API',
          fallbackUrl: clickToChatUrl
        };
      }
    }

    // Default fallback: direct WhatsApp Web / Click-to-Chat
    ERPStore.addSmsLog({
      recipientPhone,
      recipientName,
      messageType,
      channel: 'WhatsApp',
      content: messageText,
      status: 'Sent'
    });

    return {
      success: true,
      fallbackUrl: clickToChatUrl
    };
  }
}
