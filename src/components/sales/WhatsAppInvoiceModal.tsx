import React, { useState } from 'react';
import { X, Send, MessageSquare, Check, Phone, FileText, AlertCircle, Sparkles, ExternalLink } from 'lucide-react';
import { SaleInvoice } from '../../types';
import { ERPStore } from '../../db/dataStore';
import { WhatsAppService } from '../../services/whatsappService';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';

interface WhatsAppInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: SaleInvoice;
}

export const WhatsAppInvoiceModal: React.FC<WhatsAppInvoiceModalProps> = ({
  isOpen,
  onClose,
  invoice
}) => {
  const { language } = useLanguage();
  const isBN = language === 'BN';
  const { addToast } = useToast();

  const settings = ERPStore.getSettings();
  const [phoneNumber, setPhoneNumber] = useState(invoice.customerPhone || '');
  const [templateType, setTemplateType] = useState<'invoice' | 'reminder' | 'installment'>('invoice');
  const [customNote, setCustomNote] = useState('');
  const [isSending, setIsSending] = useState(false);

  if (!isOpen) return null;

  const generatedMessage = WhatsAppService.generateInvoiceText(invoice, settings);

  const handleSend = async () => {
    if (!phoneNumber.trim()) {
      addToast({
        type: 'warning',
        title: 'Phone Number Required',
        message: 'Please enter a valid customer phone number.'
      });
      return;
    }

    setIsSending(true);

    try {
      const result = await WhatsAppService.sendWhatsAppMessage(
        phoneNumber,
        invoice.customerName || 'Customer',
        generatedMessage,
        'Invoice'
      );

      if (result.success) {
        addToast({
          type: 'success',
          title: 'WhatsApp Dispatched',
          message: `Message ID: ${result.messageId || 'Sent'}`
        });
        onClose();
      } else {
        const chatUrl = WhatsAppService.getWhatsAppChatUrl(phoneNumber, generatedMessage);
        window.open(chatUrl, '_blank');
        addToast({
          type: 'info',
          title: 'WhatsApp Web Opened',
          message: 'Opening WhatsApp chat window for instant messaging.'
        });
        onClose();
      }
    } catch (err: any) {
      const chatUrl = WhatsAppService.getWhatsAppChatUrl(phoneNumber, generatedMessage);
      window.open(chatUrl, '_blank');
      onClose();
    } finally {
      setIsSending(false);
    }
  };

  const handleOpenDirect = () => {
    if (!phoneNumber.trim()) {
      addToast({
        type: 'warning',
        title: 'Phone Number Required',
        message: 'Please enter a valid customer phone number.'
      });
      return;
    }
    const chatUrl = WhatsAppService.getWhatsAppChatUrl(phoneNumber, generatedMessage);
    window.open(chatUrl, '_blank');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="bg-emerald-800 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-700/80 rounded-xl border border-emerald-600">
              <MessageSquare className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-white flex items-center gap-2">
                {isBN ? 'হোয়াটসঅ্যাপে ডিজিটাল ইনভয়েস পাঠান' : 'Send Invoice via WhatsApp'}
              </h3>
              <p className="text-[11px] text-emerald-200">
                {isBN ? 'ক্লাউড গেটওয়ে বা সরাসরি মেসেজিং লিংক' : 'WhatsApp Cloud API Gateway & Direct Chat'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-emerald-700 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-600" />
              {isBN ? 'গ্রাহকের হোয়াটসঅ্যাপ নাম্বার *' : 'Customer WhatsApp Number *'}
            </label>
            <input
              type="text"
              placeholder="e.g. 01712345678 or +8801712345678"
              value={phoneNumber}
              onChange={e => setPhoneNumber(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              required
            />
          </div>

          {/* Template Selection */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              {isBN ? 'মেসেজ টেমপ্লেট নির্বাচন করুন:' : 'Message Template:'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTemplateType('invoice')}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                  templateType === 'invoice'
                    ? 'border-emerald-600 bg-emerald-50/70 text-emerald-900 font-bold'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-xs">Invoice Receipt</span>
                  {templateType === 'invoice' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                </div>
                <p className="text-[10px] text-slate-500 font-normal">Complete digital receipt summary</p>
              </button>

              <button
                type="button"
                onClick={() => setTemplateType('reminder')}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                  templateType === 'reminder'
                    ? 'border-emerald-600 bg-emerald-50/70 text-emerald-900 font-bold'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-xs">Payment Reminder</span>
                  {templateType === 'reminder' && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                </div>
                <p className="text-[10px] text-slate-500 font-normal">Gentle reminder for due balance</p>
              </button>
            </div>
          </div>

          {/* Message Preview */}
          <div>
            <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
              <span>{isBN ? 'মেসেজ প্রিভিউ:' : 'Message Preview:'}</span>
              <span className="text-[10px] font-mono text-slate-400">WhatsApp Format</span>
            </label>
            <div className="p-3 bg-emerald-50/40 border border-emerald-200 rounded-xl max-h-48 overflow-y-auto font-mono text-[11px] text-slate-800 whitespace-pre-line leading-relaxed shadow-inner">
              {generatedMessage}
            </div>
          </div>

          {/* Gateway Status Note */}
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              {settings.smsGatewayConfig?.apiKey
                ? 'Cloud API Gateway: Active'
                : 'Direct WhatsApp Click-to-Chat: Enabled'}
            </span>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
              Ready
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 text-slate-700 text-xs rounded-xl hover:bg-slate-100 font-semibold cursor-pointer"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenDirect}
              className="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl flex items-center gap-1.5 transition cursor-pointer"
              title="Open directly in WhatsApp Web or Mobile app"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Direct Chat</span>
            </button>

            <button
              type="button"
              onClick={handleSend}
              disabled={isSending}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-700/20 flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSending ? 'Sending...' : 'Send WhatsApp'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
