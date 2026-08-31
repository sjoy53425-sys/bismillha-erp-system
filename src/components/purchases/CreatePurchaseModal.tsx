import React, { useState } from 'react';
import { X, Plus, Trash2, Receipt, Smartphone } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { PaymentMethod } from '../../types';

interface CreatePurchaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPurchaseCreated: () => void;
}

export const CreatePurchaseModal: React.FC<CreatePurchaseModalProps> = ({
  isOpen,
  onClose,
  onPurchaseCreated
}) => {
  const suppliers = ERPStore.getSuppliers();
  const products = ERPStore.getProducts();
  const settings = ERPStore.getSettings();

  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const [warehouse, setWarehouse] = useState('Main Store');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [discount, setDiscount] = useState<number>(0);
  const [tax, setTax] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [notes, setNotes] = useState('');

  const [items, setItems] = useState<
    {
      productId: string;
      quantity: number;
      unitCost: number;
      discount: number;
      tax: number;
      imeis: { imei1: string; imei2?: string; serialNumber?: string }[];
    }[]
  >([
    {
      productId: products[0]?.id || '',
      quantity: 1,
      unitCost: products[0]?.purchasePrice || 0,
      discount: 0,
      tax: 0,
      imeis: [{ imei1: '354' + Math.floor(100000000000 + Math.random() * 900000000000) }]
    }
  ]);

  if (!isOpen) return null;

  const handleAddItem = async () => {
    const defaultProd = products[0];
    setItems(prev => [
      ...prev,
      {
        productId: defaultProd?.id || '',
        quantity: 1,
        unitCost: defaultProd?.purchasePrice || 0,
        discount: 0,
        tax: 0,
        imeis: defaultProd?.hasImei
          ? [{ imei1: '354' + Math.floor(100000000000 + Math.random() * 900000000000) }]
          : []
      }
    ]);
  };

  const handleRemoveItem = async (index: number) => {
    setItems(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleProductChange = async (index: number, productId: string) => {
    const prod = products.find(p => p.id === productId);
    setItems(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        productId,
        unitCost: prod?.purchasePrice || 0,
        imeis: prod?.hasImei
          ? Array.from({ length: updated[index].quantity }).map(() => ({
              imei1: '354' + Math.floor(100000000000 + Math.random() * 900000000000)
            }))
          : []
      };
      return updated;
    });
  };

  const handleQuantityChange = async (index: number, quantity: number) => {
    const prod = products.find(p => p.id === items[index].productId);
    setItems(prev => {
      const updated = [...prev];
      const newQty = Math.max(1, quantity);
      updated[index].quantity = newQty;
      if (prod?.hasImei) {
        updated[index].imeis = Array.from({ length: newQty }).map((_, imIdx) => {
          return (
            updated[index].imeis[imIdx] || {
              imei1: '354' + Math.floor(100000000000 + Math.random() * 900000000000)
            }
          );
        });
      }
      return updated;
    });
  };

  const handleImeiValueChange = (
    itemIdx: number,
    imeiIdx: number,
    field: 'imei1' | 'imei2' | 'serialNumber',
    val: string
  ) => {
    setItems(prev => {
      const updated = [...prev];
      if (!updated[itemIdx].imeis[imeiIdx]) {
        updated[itemIdx].imeis[imeiIdx] = { imei1: '' };
      }
      updated[itemIdx].imeis[imeiIdx][field] = val;
      return updated;
    });
  };

  const itemsSubtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unitCost - item.discount + item.tax,
    0
  );
  const grandTotal = Math.max(0, itemsSubtotal - discount + tax);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId) {
      alert('Please select a supplier vendor.');
      return;
    }

    ERPStore.createPurchase({
      supplierId,
      warehouse,
      items,
      discount,
      tax,
      paidAmount,
      paymentMethod,
      notes
    });

    onPurchaseCreated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-slate-800 text-white flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg flex items-center gap-2">
              <Receipt className="w-5 h-5 text-emerald-400" />
              Create Purchase Invoice / Supplier Bill
            </h3>
            <p className="text-xs text-slate-300">
              Increase stock & auto-create unique mobile phone IMEIs
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-700 text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto text-xs">
          {/* Header Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Supplier / Vendor *</label>
              <select
                value={supplierId}
                onChange={e => setSupplierId(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium"
                required
              >
                <option value="">Select Vendor</option>
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.company || 'Distributor'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Warehouse</label>
              <input
                type="text"
                value={warehouse}
                onChange={e => setWarehouse(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium"
              >
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="bKash">bKash</option>
                <option value="Credit">Supplier Payable (Credit)</option>
              </select>
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold uppercase tracking-wider text-slate-700">
                Purchased Items & Batch IMEI Entry
              </h4>
              <button
                type="button"
                onClick={handleAddItem}
                className="px-3 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg font-semibold flex items-center gap-1 border border-emerald-200"
              >
                <Plus className="w-3.5 h-3.5" /> Add Purchase Line
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-2.5">Product</th>
                    <th className="p-2.5 w-20">Qty</th>
                    <th className="p-2.5 w-28">Unit Cost ({settings.currencySymbol})</th>
                    <th className="p-2.5 w-28 text-right">Total</th>
                    <th className="p-2.5 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {items.map((item, idx) => {
                    const prod = products.find(p => p.id === item.productId);
                    const lineTotal =
                      item.quantity * item.unitCost - item.discount + item.tax;

                    return (
                      <React.Fragment key={idx}>
                        <tr className="hover:bg-slate-50">
                          <td className="p-2.5">
                            <select
                              value={item.productId}
                              onChange={e => handleProductChange(idx, e.target.value)}
                              className="w-full p-1.5 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 font-medium"
                            >
                              {products.map(p => (
                                <option key={p.id} value={p.id}>
                                  {p.name} ({p.hasImei ? 'IMEI Tracked' : 'General'})
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="p-2.5">
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={e =>
                                handleQuantityChange(idx, parseInt(e.target.value) || 1)
                              }
                              className="w-full p-1.5 border border-slate-300 rounded text-center font-bold"
                            />
                          </td>

                          <td className="p-2.5">
                            <input
                              type="number"
                              value={item.unitCost}
                              onChange={e => {
                                const c = parseFloat(e.target.value) || 0;
                                setItems(prev => {
                                  const u = [...prev];
                                  u[idx].unitCost = c;
                                  return u;
                                });
                              }}
                              className="w-full p-1.5 border border-slate-300 rounded font-bold"
                            />
                          </td>

                          <td className="p-2.5 text-right font-extrabold text-blue-900">
                            {lineTotal.toLocaleString()}
                          </td>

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

                        {/* Batch IMEI Entry Rows if Product Has IMEI */}
                        {prod?.hasImei && (
                          <tr className="bg-amber-50/40">
                            <td colSpan={5} className="p-3 border-t border-amber-200">
                              <span className="font-bold text-amber-900 flex items-center gap-1.5 mb-2">
                                <Smartphone className="w-4 h-4 text-amber-600" />
                                Enter {item.quantity} Unique IMEI Number(s) for {prod.name}:
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {Array.from({ length: item.quantity }).map((_, imIdx) => (
                                  <div key={imIdx} className="flex gap-2">
                                    <input
                                      type="text"
                                      placeholder={`IMEI 1 (Unit #${imIdx + 1}) *`}
                                      value={item.imeis[imIdx]?.imei1 || ''}
                                      onChange={e =>
                                        handleImeiValueChange(idx, imIdx, 'imei1', e.target.value)
                                      }
                                      className="flex-1 p-1.5 border border-amber-300 bg-white rounded font-mono font-bold text-amber-900"
                                      required
                                    />
                                    <input
                                      type="text"
                                      placeholder="IMEI 2 (Opt)"
                                      value={item.imeis[imIdx]?.imei2 || ''}
                                      onChange={e =>
                                        handleImeiValueChange(idx, imIdx, 'imei2', e.target.value)
                                      }
                                      className="w-28 p-1.5 border border-amber-300 bg-white rounded font-mono"
                                    />
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bill Notes / Instructions</label>
              <textarea
                rows={2}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between font-semibold text-slate-600">
                <span>Subtotal:</span>
                <span>{settings.currencySymbol} {itemsSubtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-blue-900 border-t border-slate-300 pt-2">
                <span>Grand Total:</span>
                <span>{settings.currencySymbol} {grandTotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center pt-1">
                <span className="font-semibold text-emerald-700">Paid to Vendor ({settings.currencySymbol}):</span>
                <input
                  type="number"
                  value={paidAmount}
                  onChange={e => setPaidAmount(parseFloat(e.target.value) || 0)}
                  className="w-28 p-1 border border-emerald-400 bg-emerald-50 rounded text-right font-extrabold text-emerald-800"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg font-bold shadow-md shadow-emerald-500/20"
            >
              Save Purchase Bill & Increase Stock
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
