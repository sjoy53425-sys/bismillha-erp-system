import React, { useState } from 'react';
import {
  X,
  Wrench,
  User,
  Phone,
  Calendar,
  DollarSign,
  ShieldCheck,
  CheckCircle2,
  Printer,
  MessageSquare,
  ArrowRight,
  Clock
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { ServiceJobTicket, ServiceStage } from '../../types';

interface ServiceTicketDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  ticket: ServiceJobTicket;
}

const STAGES: ServiceStage[] = [
  'Received',
  'Diagnosis',
  'Sent to Technician',
  'Awaiting Parts',
  'Repaired',
  'Ready for Delivery',
  'Delivered'
];

export const ServiceTicketDetailModal: React.FC<ServiceTicketDetailModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  ticket
}) => {
  const [currentStage, setCurrentStage] = useState<ServiceStage>(ticket.stage);
  const [technicianNotes, setTechnicianNotes] = useState<string>(ticket.technicianNotes || '');
  const [assignedTechnician, setAssignedTechnician] = useState<string>(ticket.assignedTechnician || '');

  // Billing state
  const [sparePartsCost, setSparePartsCost] = useState<number>(ticket.sparePartsCost || 0);
  const [laborCharge, setLaborCharge] = useState<number>(ticket.laborCharge || 0);
  const [discount, setDiscount] = useState<number>(ticket.discount || 0);
  const [paidAmount, setPaidAmount] = useState<number>(ticket.paidAmount || 0);

  if (!isOpen) return null;

  const totalCalculated = Math.max(0, sparePartsCost + laborCharge - discount);
  const dueCalculated = Math.max(0, totalCalculated - paidAmount);

  const handleUpdate = () => {
    // 1. Update Stage & Notes
    ERPStore.updateServiceStage(ticket.id, currentStage, technicianNotes, assignedTechnician);

    // 2. Update Costs
    ERPStore.updateServiceCostAndPayment(ticket.id, {
      sparePartsCost,
      laborCharge,
      discount,
      paidAmount
    });

    onSuccess();
    onClose();
  };

  const handleSendStatusUpdate = () => {
    const msg = `Dear ${ticket.customerName}, your service ticket #${ticket.ticketNumber} for ${ticket.modelName} is currently marked as: [${currentStage}]. Total charges: ৳${totalCalculated.toLocaleString()} (Paid: ৳${paidAmount.toLocaleString()}, Due: ৳${dueCalculated.toLocaleString()}). Thank you for trusting Bismillah Electronics.`;
    ERPStore.dispatchSmsOrWhatsApp({
      phone: ticket.customerPhone,
      customerName: ticket.customerName,
      message: msg,
      messageType: 'Service Update',
      channel: 'WhatsApp'
    });
    alert(`Status update sent to ${ticket.customerPhone} via WhatsApp!`);
  };

  const handlePrint = () => {
    window.print();
  };

  const stageIndex = STAGES.indexOf(currentStage);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 print:p-0">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-hidden flex flex-col border border-slate-200 print:shadow-none print:border-none print:max-w-none">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-500/20 text-cyan-400 rounded-xl border border-cyan-500/30">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold">{ticket.ticketNumber}</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-900 text-cyan-300 font-semibold border border-cyan-700">
                  {ticket.stage}
                </span>
              </div>
              <p className="text-xs text-slate-400">Received: {ticket.receivedDate} | Est. Ready: {ticket.estimatedDeliveryDate || 'N/A'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              title="Print Service Slip"
            >
              <Printer className="w-5 h-5" />
            </button>
            <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs text-slate-700">
          {/* Visual Step Progression Bar */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 print:hidden">
            <h4 className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-3">
              Workflow Stage Progression
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {STAGES.map((st, idx) => {
                const isPassed = idx <= stageIndex;
                const isCurrent = idx === stageIndex;

                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setCurrentStage(st)}
                    className={`p-2 rounded-xl text-left border transition flex flex-col justify-between ${
                      isCurrent
                        ? 'bg-cyan-700 text-white border-cyan-700 shadow-xs'
                        : isPassed
                        ? 'bg-cyan-50 border-cyan-200 text-cyan-900'
                        : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-[9px] font-bold block opacity-70">Step {idx + 1}</span>
                    <span className="text-[11px] font-semibold leading-tight mt-1">{st}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Customer & Item Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
              <h4 className="font-bold text-slate-900 flex items-center gap-1.5 uppercase text-[11px]">
                <User className="w-4 h-4 text-blue-600" /> Customer Information
              </h4>
              <div className="space-y-1">
                <p><strong>Name:</strong> {ticket.customerName}</p>
                <p><strong>Phone:</strong> {ticket.customerPhone}</p>
                {ticket.customerAddress && <p><strong>Address:</strong> {ticket.customerAddress}</p>}
                {ticket.purchaseInvoiceNo && <p><strong>Sale Invoice Ref:</strong> {ticket.purchaseInvoiceNo}</p>}
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
              <h4 className="font-bold text-slate-900 flex items-center gap-1.5 uppercase text-[11px]">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> Item & Warranty
              </h4>
              <div className="space-y-1">
                <p><strong>Model:</strong> {ticket.modelName} ({ticket.brand || 'Standard'})</p>
                <p><strong>Serial / IMEI:</strong> <span className="font-mono">{ticket.serialOrImei || 'N/A'}</span></p>
                <p><strong>Warranty Status:</strong> <span className={`font-bold ${ticket.warrantyStatus === 'Valid' ? 'text-emerald-700' : 'text-slate-600'}`}>{ticket.warrantyStatus}</span></p>
                {ticket.accessoriesReceived && <p><strong>Accessories:</strong> {ticket.accessoriesReceived}</p>}
              </div>
            </div>
          </div>

          {/* Issue & Tech Notes */}
          <div className="space-y-3">
            <div className="bg-amber-50/60 p-3.5 rounded-xl border border-amber-200">
              <span className="font-bold text-amber-900 block mb-1">Reported Customer Complaint:</span>
              <p className="text-amber-950">{ticket.reportedIssue}</p>
            </div>

            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                Technician Diagnostic & Repair Notes:
              </label>
              <textarea
                value={technicianNotes}
                onChange={e => setTechnicianNotes(e.target.value)}
                rows={3}
                placeholder="Log diagnostic results, replaced component details, test results..."
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>

          {/* Billing & Payment Adjustment */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <h4 className="font-bold text-slate-900 uppercase text-[11px] flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-600" /> Service Billing & Spare Parts Charges
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-slate-600 mb-1">Spare Parts (৳)</label>
                <input
                  type="number"
                  value={sparePartsCost}
                  onChange={e => setSparePartsCost(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-600 mb-1">Labor Charge (৳)</label>
                <input
                  type="number"
                  value={laborCharge}
                  onChange={e => setLaborCharge(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-600 mb-1">Discount (৳)</label>
                <input
                  type="number"
                  value={discount}
                  onChange={e => setDiscount(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-600 mb-1">Amount Paid (৳)</label>
                <input
                  type="number"
                  value={paidAmount}
                  onChange={e => setPaidAmount(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-emerald-700"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
              <div>
                <span className="text-slate-500">Total Net Cost: </span>
                <strong className="text-slate-900 text-sm">৳{totalCalculated.toLocaleString()}</strong>
              </div>
              <div>
                <span className="text-slate-500">Remaining Balance: </span>
                <strong className={`text-sm ${dueCalculated > 0 ? 'text-amber-600' : 'text-emerald-700'}`}>
                  ৳{dueCalculated.toLocaleString()}
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 print:hidden">
          <button
            type="button"
            onClick={handleSendStatusUpdate}
            className="w-full sm:w-auto px-4 py-2 border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5"
          >
            <MessageSquare className="w-4 h-4 text-emerald-600" /> Send WhatsApp Update to Customer
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleUpdate}
              className="px-5 py-2 bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> Save Ticket Updates
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
