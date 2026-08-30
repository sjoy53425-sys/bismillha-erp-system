import React, { useState, useEffect } from 'react';
import { X, Wrench, Search, ShieldCheck, AlertCircle, CheckCircle2, User, Phone, Tag } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { ServiceStage, ServicePriority, WarrantyStatus } from '../../types';

interface CreateServiceTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateServiceTicketModal: React.FC<CreateServiceTicketModalProps> = ({
  isOpen,
  onClose,
  onSuccess
}) => {
  const [customerSearch, setCustomerSearch] = useState<string>('');
  const [customerId, setCustomerId] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [customerAddress, setCustomerAddress] = useState<string>('');

  const [itemType, setItemType] = useState<'Electronics' | 'Furniture' | 'Other'>('Electronics');
  const [brand, setBrand] = useState<string>('');
  const [modelName, setModelName] = useState<string>('');
  const [serialOrImei, setSerialOrImei] = useState<string>('');
  const [reportedIssue, setReportedIssue] = useState<string>('');
  const [accessoriesReceived, setAccessoriesReceived] = useState<string>('');
  const [assignedTechnician, setAssignedTechnician] = useState<string>('Engr. Tanvir Ahmed');
  const [priority, setPriority] = useState<ServicePriority>('Normal');
  const [estimatedDeliveryDays, setEstimatedDeliveryDays] = useState<number>(3);

  // Warranty lookup results
  const [warrantyStatus, setWarrantyStatus] = useState<WarrantyStatus>('Valid');
  const [warrantyExpireDate, setWarrantyExpireDate] = useState<string>('');
  const [purchaseInvoiceNo, setPurchaseInvoiceNo] = useState<string>('');

  const handleLookupWarranty = () => {
    if (!serialOrImei.trim() && !customerPhone.trim()) return;
    const lookup = ERPStore.lookupWarranty(serialOrImei || customerPhone);
    setWarrantyStatus(lookup.warrantyStatus);
    if (lookup.warrantyExpiresDate) setWarrantyExpireDate(lookup.warrantyExpiresDate);
    if (lookup.invoiceNo) setPurchaseInvoiceNo(lookup.invoiceNo);
    if (lookup.customerName && !customerName) setCustomerName(lookup.customerName);
    if (lookup.customerPhone && !customerPhone) setCustomerPhone(lookup.customerPhone);
    if (lookup.productName && !modelName) setModelName(lookup.productName);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const estDate = new Date();
    estDate.setDate(estDate.getDate() + estimatedDeliveryDays);

    ERPStore.createServiceTicket({
      ticketNumber: '',
      customerId: customerId || 'cust-walkin',
      customerName: customerName || 'Walk-in Customer',
      customerPhone,
      customerAddress,
      itemType,
      brand,
      modelName,
      serialOrImei,
      purchaseInvoiceNo,
      warrantyStatus,
      warrantyExpireDate,
      reportedIssue,
      accessoriesReceived,
      assignedTechnician,
      receivedDate: new Date().toISOString().split('T')[0],
      estimatedDeliveryDate: estDate.toISOString().split('T')[0],
      stage: 'Received',
      priority,
      sparePartsCost: 0,
      laborCharge: 300,
      discount: 0,
      totalCost: 300,
      paidAmount: 0,
      dueAmount: 300,
      paymentStatus: 'Unpaid'
    });

    onSuccess();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col border border-slate-200">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-cyan-700 to-blue-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">New Service & Repair Job Ticket</h2>
              <p className="text-xs text-cyan-100">Log customer warranty claims, diagnostic tickets, and repair jobs</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-cyan-200 hover:text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs text-slate-700 flex-1">
          {/* Warranty Lookup Bar */}
          <div className="bg-cyan-50/70 p-3.5 rounded-xl border border-cyan-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-cyan-700 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Scan / Type IMEI or Phone to auto-check warranty..."
                value={serialOrImei}
                onChange={e => setSerialOrImei(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-white border border-cyan-300 rounded-lg text-xs font-mono"
              />
            </div>
            <button
              type="button"
              onClick={handleLookupWarranty}
              className="px-4 py-1.5 bg-cyan-700 hover:bg-cyan-800 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
            >
              <ShieldCheck className="w-4 h-4" /> Check Warranty
            </button>
          </div>

          {/* Warranty Badge Result */}
          {warrantyStatus && (
            <div className="flex items-center gap-3 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-slate-500 font-medium">Warranty Status:</span>
              <span
                className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                  warrantyStatus === 'Valid'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-rose-100 text-rose-800 border border-rose-300'
                }`}
              >
                {warrantyStatus}
              </span>
              {warrantyExpireDate && (
                <span className="text-slate-500 text-[11px]">Expires: {warrantyExpireDate}</span>
              )}
            </div>
          )}

          {/* Customer info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">Customer Name</label>
              <input
                type="text"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                required
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Customer Phone</label>
              <input
                type="text"
                value={customerPhone}
                onChange={e => setCustomerPhone(e.target.value)}
                placeholder="+880 1..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                required
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Customer Address</label>
              <input
                type="text"
                value={customerAddress}
                onChange={e => setCustomerAddress(e.target.value)}
                placeholder="Area / Location"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>
          </div>

          {/* Item details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">Category</label>
              <select
                value={itemType}
                onChange={e => setItemType(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              >
                <option value="Electronics">Electronics & Appliances</option>
                <option value="Furniture">Furniture & Woodwork</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Brand / Maker</label>
              <input
                type="text"
                value={brand}
                onChange={e => setBrand(e.target.value)}
                placeholder="e.g. Samsung, Sony, Hatil"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Model / Product Name</label>
              <input
                type="text"
                value={modelName}
                onChange={e => setModelName(e.target.value)}
                placeholder="e.g. 55 Inch OLED TV"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                required
              />
            </div>
          </div>

          {/* Problem description */}
          <div>
            <label className="block font-semibold mb-1">Reported Issue / Fault Description</label>
            <textarea
              value={reportedIssue}
              onChange={e => setReportedIssue(e.target.value)}
              rows={2}
              placeholder="Describe symptoms, broken parts, flickering, power loss, etc."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              required
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">Accessories Received with Item</label>
            <input
              type="text"
              value={accessoriesReceived}
              onChange={e => setAccessoriesReceived(e.target.value)}
              placeholder="e.g. Power Cable, Remote, Box, Cushions"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
            />
          </div>

          {/* Technician & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">Assigned Technician</label>
              <select
                value={assignedTechnician}
                onChange={e => setAssignedTechnician(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              >
                <option value="Engr. Tanvir Ahmed">Engr. Tanvir Ahmed (Senior Electronics)</option>
                <option value="Master Carpenter Jamal">Master Carpenter Jamal (Furniture Specialist)</option>
                <option value="Rakib Hasan">Rakib Hasan (Junior Tech)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">Priority</label>
              <select
                value={priority}
                onChange={e => setPriority(e.target.value as ServicePriority)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              >
                <option value="Normal">Normal (3-5 days)</option>
                <option value="High">High (1-2 days)</option>
                <option value="Urgent">Urgent / Express (Same day)</option>
                <option value="Low">Low Priority</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">Estimated Days</label>
              <input
                type="number"
                value={estimatedDeliveryDays}
                onChange={e => setEstimatedDeliveryDays(Number(e.target.value))}
                min={1}
                max={30}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 rounded-xl hover:bg-slate-100 font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-6 py-2 bg-cyan-700 hover:bg-cyan-800 text-white font-semibold rounded-xl shadow-sm flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" /> Create Ticket & Issue Slip
          </button>
        </div>
      </div>
    </div>
  );
};
