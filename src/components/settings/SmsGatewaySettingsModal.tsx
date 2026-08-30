import React, { useState, useEffect } from 'react';
import {
  X,
  MessageSquare,
  Send,
  CheckCircle2,
  AlertCircle,
  Key,
  Globe,
  Sliders,
  History,
  Smartphone
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { SmsGatewayConfig, SmsGatewayProvider, SmsLog } from '../../types';

interface SmsGatewaySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SmsGatewaySettingsModal: React.FC<SmsGatewaySettingsModalProps> = ({
  isOpen,
  onClose
}) => {
  const [config, setConfig] = useState<SmsGatewayConfig>({
    enabled: true,
    provider: 'ssl_wireless',
    senderId: 'BISMILLAH',
    apiKey: '',
    apiSecret: '',
    endpointUrl: 'https://smsplus.sslwireless.com/api/v3/send-sms',
    autoSendInvoice: true,
    autoSendPaymentReceipt: true,
    autoSendInstallmentReminder: true,
    autoSendServiceUpdate: true,
    invoiceSmsTemplate: 'Dear {customerName}, your invoice #{invoiceNo} of total ৳{total} is confirmed. Paid: ৳{paid}, Due: ৳{due}. Thank you for choosing Bismillah Electronics!',
    paymentSmsTemplate: 'Dear {customerName}, payment received ৳{paid} for invoice #{invoiceNo}. Remaining balance: ৳{due}. Bismillah Electronics.',
    installmentSmsTemplate: 'Dear {customerName}, your EMI installment #{installmentNo} of ৳{amount} is due on {dueDate}. Please pay timely. Bismillah Electronics.',
    serviceSmsTemplate: 'Dear {customerName}, your repair service job #{ticketNo} for {modelName} is ready for collection. Total charge: ৳{totalCost}. Bismillah Electronics.'
  });

  const [logs, setLogs] = useState<SmsLog[]>([]);
  const [activeTab, setActiveTab] = useState<'CONFIG' | 'TEMPLATES' | 'LOGS' | 'TEST'>('CONFIG');

  // Test SMS State
  const [testPhone, setTestPhone] = useState<string>('+880 1711-223344');
  const [testMsg, setTestMsg] = useState<string>(
    'Thank you for your purchase from Bismillah Electronics! Invoice #INV-2026-TEST paid ৳5,000.'
  );
  const [testStatus, setTestStatus] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      const cfg = ERPStore.getSmsGatewayConfig();
      if (cfg) {
        setConfig({
          ...cfg,
          enabled: cfg.enabled ?? true,
          provider: cfg.provider || 'ssl_wireless'
        });
      }
      setLogs(ERPStore.getSmsLogs() || []);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    ERPStore.updateSmsGatewayConfig(config);
    alert('SMS & WhatsApp Gateway settings saved successfully!');
    onClose();
  };

  const handleSendTest = () => {
    if (!testPhone) return;
    setTestStatus('Sending...');

    ERPStore.dispatchSmsOrWhatsApp({
      phone: testPhone,
      customerName: 'Valued Customer',
      message: testMsg,
      messageType: 'Custom',
      channel: 'WhatsApp'
    });

    setTestStatus('Message dispatched successfully via Gateway!');
    setLogs(ERPStore.getSmsLogs() || []);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col border border-slate-200">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-700 to-teal-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">SMS & WhatsApp Gateway Integration</h2>
              <p className="text-xs text-emerald-100">
                Automated customer receipts, EMI due reminders & repair notices
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 px-6 bg-slate-50 gap-2">
          {(['CONFIG', 'TEMPLATES', 'TEST', 'LOGS'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-2.5 px-3 text-xs font-semibold border-b-2 transition cursor-pointer ${
                activeTab === tab
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab === 'CONFIG' && 'Gateway API Setup'}
              {tab === 'TEMPLATES' && 'Message Templates'}
              {tab === 'TEST' && 'Test Dispatch'}
              {tab === 'LOGS' && `Outbox Logs (${logs.length})`}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto flex-1 text-xs text-slate-700 space-y-4">
          {activeTab === 'CONFIG' && (
            <form onSubmit={handleSaveConfig} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">SMS Gateway Provider</label>
                  <select
                    value={config.provider}
                    onChange={e => setConfig({ ...config, provider: e.target.value as SmsGatewayProvider })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                  >
                    <option value="ssl_wireless">SSL Wireless (Bangladesh)</option>
                    <option value="click_to_chat">WhatsApp Click-to-Chat (Free)</option>
                    <option value="twilio">Twilio Global</option>
                    <option value="infobip">Infobip Gateway</option>
                    <option value="whatsapp_cloud_api">WhatsApp Cloud API Official</option>
                    <option value="custom_webhook">Custom Webhook / HTTP API</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Sender ID / Masking Name</label>
                  <input
                    type="text"
                    value={config.senderId || ''}
                    onChange={e => setConfig({ ...config, senderId: e.target.value })}
                    placeholder="e.g. BISMILLAH or Approved Masking"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">API Key / Token</label>
                <input
                  type="password"
                  value={config.apiKey || ''}
                  onChange={e => setConfig({ ...config, apiKey: e.target.value })}
                  placeholder="Enter secret API token from your SMS provider"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Gateway Endpoint URL</label>
                <input
                  type="text"
                  value={config.endpointUrl || ''}
                  onChange={e => setConfig({ ...config, endpointUrl: e.target.value })}
                  placeholder="https://smsplus.sslwireless.com/api/v3/send-sms"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                />
              </div>

              {/* Automated Triggers */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2.5">
                <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                  Automated Event Triggers
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.autoSendInvoice}
                      onChange={e => setConfig({ ...config, autoSendInvoice: e.target.checked })}
                      className="w-4 h-4 text-emerald-600 rounded"
                    />
                    <span>On New Sale Invoice Creation</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.autoSendPaymentReceipt}
                      onChange={e => setConfig({ ...config, autoSendPaymentReceipt: e.target.checked })}
                      className="w-4 h-4 text-emerald-600 rounded"
                    />
                    <span>On Payment / Due Collection</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.autoSendServiceUpdate}
                      onChange={e => setConfig({ ...config, autoSendServiceUpdate: e.target.checked })}
                      className="w-4 h-4 text-emerald-600 rounded"
                    />
                    <span>When Repair Item is Ready for Pickup</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.autoSendInstallmentReminder}
                      onChange={e => setConfig({ ...config, autoSendInstallmentReminder: e.target.checked })}
                      className="w-4 h-4 text-emerald-600 rounded"
                    />
                    <span>On EMI Installment Due Date</span>
                  </label>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-slate-300 rounded-xl hover:bg-slate-100 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" /> Save Gateway Settings
                </button>
              </div>
            </form>
          )}

          {activeTab === 'TEMPLATES' && (
            <div className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Sale Invoice SMS Template</label>
                <textarea
                  value={config.invoiceSmsTemplate || ''}
                  onChange={e =>
                    setConfig({
                      ...config,
                      invoiceSmsTemplate: e.target.value
                    })
                  }
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
                <span className="text-[10px] text-slate-400">
                  Variables: {'{customerName}'}, {'{invoiceNo}'}, {'{total}'}, {'{paid}'}, {'{due}'}
                </span>
              </div>

              <div>
                <label className="block font-semibold mb-1">Payment Receipt Template</label>
                <textarea
                  value={config.paymentSmsTemplate || ''}
                  onChange={e =>
                    setConfig({
                      ...config,
                      paymentSmsTemplate: e.target.value
                    })
                  }
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
                <span className="text-[10px] text-slate-400">
                  Variables: {'{customerName}'}, {'{invoiceNo}'}, {'{paid}'}, {'{due}'}
                </span>
              </div>

              <div>
                <label className="block font-semibold mb-1">Installment / EMI Reminder Template</label>
                <textarea
                  value={config.installmentSmsTemplate || ''}
                  onChange={e =>
                    setConfig({
                      ...config,
                      installmentSmsTemplate: e.target.value
                    })
                  }
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
                <span className="text-[10px] text-slate-400">
                  Variables: {'{customerName}'}, {'{installmentNo}'}, {'{amount}'}, {'{dueDate}'}
                </span>
              </div>

              <div>
                <label className="block font-semibold mb-1">Service & Repair Ready Notice</label>
                <textarea
                  value={config.serviceSmsTemplate || ''}
                  onChange={e =>
                    setConfig({
                      ...config,
                      serviceSmsTemplate: e.target.value
                    })
                  }
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
                <span className="text-[10px] text-slate-400">
                  Variables: {'{customerName}'}, {'{ticketNo}'}, {'{modelName}'}, {'{totalCost}'}
                </span>
              </div>
            </div>
          )}

          {activeTab === 'TEST' && (
            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <h4 className="font-bold text-slate-900 text-xs uppercase">Send Instant Test Notification</h4>
              <div>
                <label className="block font-semibold mb-1">Recipient Phone Number</label>
                <input
                  type="text"
                  value={testPhone}
                  onChange={e => setTestPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Message Text</label>
                <textarea
                  value={testMsg}
                  onChange={e => setTestMsg(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-semibold text-emerald-700">{testStatus}</span>
                <button
                  type="button"
                  onClick={handleSendTest}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-semibold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Send className="w-4 h-4" /> Send Test Notification
                </button>
              </div>
            </div>
          )}

          {activeTab === 'LOGS' && (
            <div className="space-y-2">
              <div className="max-h-80 overflow-y-auto space-y-2">
                {logs.length === 0 ? (
                  <p className="text-center py-6 text-slate-400">No outbound notifications logged yet.</p>
                ) : (
                  logs.map(log => (
                    <div
                      key={log.id}
                      className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-slate-900">
                          {log.recipientName} ({log.recipientPhone})
                        </span>
                        <span className="text-[10px] text-slate-400">{log.sentAt}</span>
                      </div>
                      <p className="text-slate-600">{log.content}</p>
                      <div className="flex justify-between items-center pt-1 text-[10px]">
                        <span className="font-semibold text-indigo-600">{log.channel} • {log.messageType}</span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                          {log.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
