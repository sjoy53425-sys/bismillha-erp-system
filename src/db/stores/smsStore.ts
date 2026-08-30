import { SmsGatewayConfig, SmsLog } from '../../types';
import { ERPDatabase } from '../../types';

export class SmsStore {
  public static getSmsGatewayConfig(db: ERPDatabase): SmsGatewayConfig {
    return db.settings.smsGatewayConfig || {
      enabled: true,
      provider: 'click_to_chat',
      senderId: 'BISMILLHA',
      autoSendInvoice: true,
      autoSendPaymentReceipt: true,
      autoSendInstallmentReminder: true,
      autoSendServiceUpdate: true,
      invoiceSmsTemplate: 'Dear {customer_name}, thank you for your purchase from BISMILLHA ELECTRONICS FURNITURE. Invoice #{invoice_no} total ৳{total_amount}. Paid: ৳{paid_amount}, Due: ৳{due_amount}.',
      paymentSmsTemplate: 'Dear {customer_name}, received payment of ৳{payment_amount} for invoice #{invoice_no}. Remaining due: ৳{due_amount}. Thank you!',
      installmentSmsTemplate: 'Dear {customer_name}, EMI #{installment_no} of ৳{amount} for Agreement #{agreement_no} is due on {due_date}. Please clear to avoid late penalties.',
      serviceSmsTemplate: 'Dear {customer_name}, your service ticket #{ticket_no} for {item_name} is now {status}. Estimated ready date: {ready_date}.'
    };
  }

  public static updateSmsGatewayConfig(db: ERPDatabase, config: Partial<SmsGatewayConfig>): SmsGatewayConfig {
    const current = this.getSmsGatewayConfig(db);
    db.settings.smsGatewayConfig = { ...current, ...config };
    return db.settings.smsGatewayConfig;
  }

  public static getSmsLogs(db: ERPDatabase): SmsLog[] {
    return db.smsLogs || [];
  }

  public static logSms(db: ERPDatabase, log: Omit<SmsLog, 'id' | 'sentAt'>): SmsLog {
    if (!db.smsLogs) db.smsLogs = [];

    const newLog: SmsLog = {
      ...log,
      id: 'sms-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      sentAt: new Date().toISOString()
    };

    db.smsLogs.unshift(newLog);
    return newLog;
  }

  /**
   * Helper to format templates with placeholder tags
   */
  public static formatMessage(template: string, variables: Record<string, string | number>): string {
    let result = template;
    for (const [key, value] of Object.entries(variables)) {
      result = result.replace(new RegExp(`{${key}}`, 'g'), String(value));
    }
    return result;
  }

  /**
   * Generates a direct WhatsApp click-to-chat web URL
   */
  public static generateWhatsAppUrl(phone: string, message: string): string {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const encodedMsg = encodeURIComponent(message);
    return `https://wa.me/${cleanPhone}?text=${encodedMsg}`;
  }

  /**
   * Dispatches SMS or opens WhatsApp based on configured provider
   */
  public static async dispatchMessage(
    db: ERPDatabase,
    params: {
      phone: string;
      customerName: string;
      message: string;
      messageType: 'Invoice' | 'Payment Receipt' | 'Installment Reminder' | 'Service Update' | 'Custom';
      channel: 'SMS' | 'WhatsApp';
    }
  ): Promise<{ success: boolean; url?: string; message: string }> {
    const config = this.getSmsGatewayConfig(db);

    if (params.channel === 'WhatsApp' || config.provider === 'click_to_chat') {
      const url = this.generateWhatsAppUrl(params.phone, params.message);
      this.logSms(db, {
        recipientPhone: params.phone,
        recipientName: params.customerName,
        messageType: params.messageType,
        channel: params.channel,
        content: params.message,
        status: 'Sent'
      });
      return { success: true, url, message: 'WhatsApp message link generated' };
    }

    // Direct Gateway dispatch simulation
    this.logSms(db, {
      recipientPhone: params.phone,
      recipientName: params.customerName,
      messageType: params.messageType,
      channel: params.channel,
      content: params.message,
      status: 'Sent'
    });

    return {
      success: true,
      message: `SMS queued and sent to ${params.phone} via ${config.provider.toUpperCase()} Gateway.`
    };
  }
}
