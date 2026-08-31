import React, { useState, useEffect } from 'react';
import { X, Calculator, Calendar, User, Phone, MapPin, ShieldCheck, DollarSign, FileText, CheckCircle2, Percent } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { Customer, Product, InstallmentFrequency, InstallmentSchedule } from '../../types';

interface CreateInstallmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateInstallmentModal: React.FC<CreateInstallmentModalProps> = ({
  isOpen,
  onClose,
  onSuccess
}) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  // Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [customerAddress, setCustomerAddress] = useState<string>('');

  const [guarantorName, setGuarantorName] = useState<string>('');
  const [guarantorPhone, setGuarantorPhone] = useState<string>('');
  const [guarantorNid, setGuarantorNid] = useState<string>('');
  const [guarantorAddress, setGuarantorAddress] = useState<string>('');

  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [productDetails, setProductDetails] = useState<string>('');
  const [totalProductPrice, setTotalProductPrice] = useState<number>(0);
  const [downPayment, setDownPayment] = useState<number>(0);
  const [interestRatePercent, setInterestRatePercent] = useState<number>(0);
  const [installmentCount, setInstallmentCount] = useState<number>(6);
  const [frequency, setFrequency] = useState<InstallmentFrequency>('Monthly');
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState<string>('');

  // Generated Plan State
  const [calculatedPlan, setCalculatedPlan] = useState<{
    principalBalance: number;
    totalInterest: number;
    totalPayable: number;
    monthlyInstallment: number;
    schedules: InstallmentSchedule[];
    maturityDate: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      const custs = ERPStore.getCustomers();
      const prods = ERPStore.getProducts();
      setCustomers(custs);
      setProducts(prods);

      if (custs.length > 0) {
        handleSelectCustomer(custs[0].id, custs);
      }
      if (prods.length > 0) {
        handleSelectProduct(prods[0].id, prods);
      }
    }
  }, [isOpen]);

  const handleSelectCustomer = async (id: string, list = customers) => {
    setSelectedCustomerId(id);
    const c = list.find(item => item.id === id);
    if (c) {
      setCustomerName(c.name);
      setCustomerPhone(c.phone);
      setCustomerAddress(c.address || '');
      if (c.guarantor1) {
        setGuarantorName(c.guarantor1.name || '');
        setGuarantorPhone(c.guarantor1.phone || '');
        setGuarantorNid(c.guarantor1.nid || '');
        setGuarantorAddress(c.guarantor1.address || '');
      }
    }
  };

  const handleSelectProduct = async (id: string, list = products) => {
    setSelectedProductId(id);
    const p = list.find(item => item.id === id);
    if (p) {
      setProductDetails(`${p.name} (${p.brandId || 'Standard'}) - SKU: ${p.sku}`);
      setTotalProductPrice(p.sellingPrice);
      // Auto recommend 20% down payment
      setDownPayment(Math.round(p.sellingPrice * 0.2));
    }
  };

  // Re-calculate schedule whenever parameters change
  useEffect(() => {
    if (totalProductPrice > 0 && installmentCount > 0) {
      const plan = ERPStore.calculateInstallmentPlan({
        totalProductPrice,
        downPayment,
        interestRatePercent,
        installmentCount,
        frequency,
        startDate
      });
      setCalculatedPlan(plan);
    }
  }, [totalProductPrice, downPayment, interestRatePercent, installmentCount, frequency, startDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!calculatedPlan) return;

    ERPStore.createInstallmentSale({
      agreementNo: '',
      customerId: selectedCustomerId,
      customerName,
      customerPhone,
      customerAddress,
      guarantorName,
      guarantorPhone,
      guarantorNid,
      guarantorAddress,
      productId: selectedProductId,
      productDetails,
      totalProductPrice,
      downPayment,
      principalBalance: calculatedPlan.principalBalance,
      interestRatePercent,
      totalInterest: calculatedPlan.totalInterest,
      totalPayable: calculatedPlan.totalPayable,
      installmentCount,
      frequency,
      startDate,
      maturityDate: calculatedPlan.maturityDate,
      status: 'Active',
      schedules: calculatedPlan.schedules,
      totalPaid: 0,
      remainingDue: calculatedPlan.totalPayable,
      notes
    });

    onSuccess();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col border border-slate-200">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-700 to-indigo-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">New Hire Purchase / EMI Agreement</h2>
              <p className="text-xs text-blue-100">Set up customized installment payment plans with auto-schedules</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-blue-200 hover:text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1 text-sm text-slate-800">
          {/* Customer & Guarantor Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            {/* Customer info */}
            <div className="space-y-3">
              <h3 className="font-semibold text-slate-900 flex items-center gap-2 text-xs uppercase tracking-wider">
                <User className="w-4 h-4 text-blue-600" /> Customer Details
              </h3>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Select Customer</label>
                <select
                  value={selectedCustomerId}
                  onChange={e => handleSelectCustomer(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Phone</label>
                  <input
                    type="text"
                    value={customerPhone}
                    onChange={e => setCustomerPhone(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Address</label>
                  <input
                    type="text"
                    value={customerAddress}
                    onChange={e => setCustomerAddress(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Guarantor info */}
            <div className="space-y-3 border-l md:pl-4 border-slate-200">
              <h3 className="font-semibold text-slate-900 flex items-center gap-2 text-xs uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> Guarantor / Security
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Guarantor Name</label>
                  <input
                    type="text"
                    value={guarantorName}
                    onChange={e => setGuarantorName(e.target.value)}
                    placeholder="e.g. Kamal Hossain"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Guarantor Phone</label>
                  <input
                    type="text"
                    value={guarantorPhone}
                    onChange={e => setGuarantorPhone(e.target.value)}
                    placeholder="+880 1712..."
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Guarantor NID</label>
                  <input
                    type="text"
                    value={guarantorNid}
                    onChange={e => setGuarantorNid(e.target.value)}
                    placeholder="NID number"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Guarantor Address</label>
                  <input
                    type="text"
                    value={guarantorAddress}
                    onChange={e => setGuarantorAddress(e.target.value)}
                    placeholder="Area / City"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Product & Financial Calculation */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2 text-xs uppercase tracking-wider">
              <DollarSign className="w-4 h-4 text-indigo-600" /> Plan Parameters & Calculations
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">Select Item / Model</label>
                <select
                  value={selectedProductId}
                  onChange={e => handleSelectProduct(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (৳{p.sellingPrice.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-600 mb-1">Product Price (৳)</label>
                <input
                  type="number"
                  value={totalProductPrice}
                  onChange={e => setTotalProductPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-600 mb-1">Down Payment (৳)</label>
                <input
                  type="number"
                  value={downPayment}
                  onChange={e => setDownPayment(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-emerald-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">Interest / Markup %</label>
                <input
                  type="number"
                  value={interestRatePercent}
                  onChange={e => setInterestRatePercent(Number(e.target.value))}
                  placeholder="0 for 0% EMI"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-600 mb-1">Tenure (Installments)</label>
                <select
                  value={installmentCount}
                  onChange={e => setInstallmentCount(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium"
                >
                  <option value={3}>3 Months / Installments</option>
                  <option value={6}>6 Months / Installments</option>
                  <option value={9}>9 Months / Installments</option>
                  <option value={12}>12 Months / 1 Year</option>
                  <option value={18}>18 Months / 1.5 Years</option>
                  <option value={24}>24 Months / 2 Years</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-600 mb-1">Frequency</label>
                <select
                  value={frequency}
                  onChange={e => setFrequency(e.target.value as InstallmentFrequency)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Bi-Weekly">Bi-Weekly</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-600 mb-1">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>
          </div>

          {/* Real-time Summary Card & Schedule Preview */}
          {calculatedPlan && (
            <div className="bg-slate-900 text-white p-4 rounded-xl space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Principal Balance</span>
                  <span className="text-base font-bold text-slate-200">
                    ৳{calculatedPlan.principalBalance.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Total Interest</span>
                  <span className="text-base font-bold text-amber-400">
                    ৳{calculatedPlan.totalInterest.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Total Payable EMI</span>
                  <span className="text-base font-bold text-white">
                    ৳{calculatedPlan.totalPayable.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-emerald-400 block uppercase">Monthly Installment</span>
                  <span className="text-lg font-extrabold text-emerald-400">
                    ৳{calculatedPlan.monthlyInstallment.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Installment Table Preview */}
              <div>
                <span className="text-xs font-semibold text-slate-300 block mb-2">
                  Generated Installment Schedule ({calculatedPlan.schedules.length} Payments):
                </span>
                <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                  {calculatedPlan.schedules.map(sc => (
                    <div
                      key={sc.installmentNo}
                      className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-800 text-xs"
                    >
                      <span className="font-mono text-slate-400">Installment #{sc.installmentNo}</span>
                      <span className="text-slate-300">Due: {sc.dueDate}</span>
                      <span className="font-semibold text-emerald-300">৳{sc.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            Create Hire Purchase Agreement
          </button>
        </div>
      </div>
    </div>
  );
};
