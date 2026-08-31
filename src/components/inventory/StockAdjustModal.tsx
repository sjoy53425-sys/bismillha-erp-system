import React, { useState, useEffect } from 'react';
import { X, SlidersHorizontal, Plus, Minus, Check, Layers, History, ArrowRight } from 'lucide-react';
import { Product } from '../../types';
import { ERPStore } from '../../db/dataStore';

interface StockAdjustModalProps {
  isOpen: boolean;
  product: Product | null;
  onClose: () => void;
  onStockAdjusted: () => void;
}

export const StockAdjustModal: React.FC<StockAdjustModalProps> = ({
  isOpen,
  product,
  onClose,
  onStockAdjusted
}) => {
  const [mode, setMode] = useState<'ADD' | 'SUBTRACT' | 'SET'>('ADD');
  const [deltaQty, setDeltaQty] = useState<number>(1);
  const [exactQty, setExactQty] = useState<number>(0);
  const [reason, setReason] = useState<string>('Physical Stock Audit Count');
  const [customReason, setCustomReason] = useState<string>('');

  useEffect(() => {
    if (product) {
      setExactQty(product.stockQuantity);
      setDeltaQty(1);
      setMode('ADD');
      setReason('Physical Stock Audit Count');
      setCustomReason('');
    }
  }, [product]);

  if (!isOpen || !product) return null;

  const currentStock = product.stockQuantity;

  let calculatedNewStock = currentStock;
  if (mode === 'ADD') {
    calculatedNewStock = currentStock + (Number(deltaQty) || 0);
  } else if (mode === 'SUBTRACT') {
    calculatedNewStock = Math.max(0, currentStock - (Number(deltaQty) || 0));
  } else if (mode === 'SET') {
    calculatedNewStock = Math.max(0, Number(exactQty) || 0);
  }

  const finalReason = reason === 'Other (Specify)' ? (customReason.trim() || 'Manual stock override') : reason;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    ERPStore.updateProductStock(product.id, calculatedNewStock, finalReason);
    onStockAdjusted();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-500/20 text-blue-400 rounded-xl border border-blue-400/20">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">Adjust Stock & Inventory</h3>
              <p className="text-[11px] text-slate-400">{product.name} ({product.sku})</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {/* Visual Stock Comparison Banner */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between">
            <div className="text-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Current Stock</span>
              <span className="text-xl font-extrabold text-slate-700">{currentStock}</span>
              <span className="text-[10px] text-slate-400 block">{product.unit || 'units'}</span>
            </div>

            <ArrowRight className="w-5 h-5 text-slate-400" />

            <div className="text-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">New Stock</span>
              <span className={`text-xl font-extrabold ${calculatedNewStock > currentStock ? 'text-emerald-600' : calculatedNewStock < currentStock ? 'text-rose-600' : 'text-slate-800'}`}>
                {calculatedNewStock}
              </span>
              <span className="text-[10px] text-slate-400 block">{product.unit || 'units'}</span>
            </div>

            <div className="text-center pl-2 border-l border-slate-200">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Change</span>
              <span className={`text-sm font-bold ${calculatedNewStock - currentStock > 0 ? 'text-emerald-600' : calculatedNewStock - currentStock < 0 ? 'text-rose-600' : 'text-slate-600'}`}>
                {calculatedNewStock - currentStock > 0 ? `+${calculatedNewStock - currentStock}` : `${calculatedNewStock - currentStock}`}
              </span>
            </div>
          </div>

          {/* Adjustment Mode Selector */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">Adjustment Mode</label>
            <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
              {[
                { key: 'ADD', label: '+ Add Stock', color: 'text-emerald-700' },
                { key: 'SUBTRACT', label: '- Deduct Stock', color: 'text-rose-700' },
                { key: 'SET', label: '= Set Exact', color: 'text-blue-700' }
              ].map(opt => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setMode(opt.key as any)}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    mode === opt.key ? 'bg-white shadow-xs text-slate-900' : `${opt.color} hover:text-slate-900`
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity Input */}
          {mode !== 'SET' ? (
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {mode === 'ADD' ? 'Quantity to Add' : 'Quantity to Deduct'}
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDeltaQty(Math.max(1, deltaQty - 1))}
                  className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min="1"
                  value={deltaQty}
                  onChange={e => setDeltaQty(Math.max(1, parseInt(e.target.value) || 1))}
                  className="flex-1 px-3 py-2 text-center text-base font-extrabold border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={() => setDeltaQty(deltaQty + 1)}
                  className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div>
              <label className="block font-bold text-slate-700 mb-1">Set Exact Total Stock Count</label>
              <input
                type="number"
                min="0"
                value={exactQty}
                onChange={e => setExactQty(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full px-3 py-2 text-center text-base font-extrabold border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          )}

          {/* Reason */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Reason / Note</label>
            <select
              value={reason}
              onChange={e => setReason(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white mb-2"
            >
              <option value="Physical Stock Audit Count">Physical Stock Audit Count</option>
              <option value="Direct Supplier Replenishment">Direct Supplier Replenishment</option>
              <option value="Damaged / Broken / Defective">Damaged / Broken / Defective</option>
              <option value="Customer Return (Unbilled)">Customer Return (Unbilled)</option>
              <option value="Internal Showroom Display / Sample">Internal Showroom Display / Sample</option>
              <option value="Inventory Discrepancy Correction">Inventory Discrepancy Correction</option>
              <option value="Other (Specify)">Other (Specify)</option>
            </select>

            {reason === 'Other (Specify)' && (
              <input
                type="text"
                value={customReason}
                onChange={e => setCustomReason(e.target.value)}
                placeholder="Enter adjustment reason..."
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                required
              />
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-md shadow-blue-600/30 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Apply Adjustment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
