import React, { useState, useEffect } from 'react';
import { X, ArrowLeftRight, Building2, Package, CheckCircle2, AlertCircle } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { Warehouse, Product, StockTransferItem } from '../../types';

interface CreateStockTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateStockTransferModal: React.FC<CreateStockTransferModalProps> = ({
  isOpen,
  onClose,
  onSuccess
}) => {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [fromWarehouseId, setFromWarehouseId] = useState<string>('');
  const [toWarehouseId, setToWarehouseId] = useState<string>('');
  const [transferDate, setTransferDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [vehicleOrDriverInfo, setVehicleOrDriverInfo] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Items in transfer
  const [transferItems, setTransferItems] = useState<StockTransferItem[]>([]);

  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [selectedQuantity, setSelectedQuantity] = useState<number>(1);

  useEffect(() => {
    if (isOpen) {
      const whList = ERPStore.getWarehouses();
      const prList = ERPStore.getProducts();
      setWarehouses(whList);
      setProducts(prList);

      if (whList.length >= 2) {
        setFromWarehouseId(whList[0].id);
        setToWarehouseId(whList[1].id);
      } else if (whList.length === 1) {
        setFromWarehouseId(whList[0].id);
      }

      if (prList.length > 0) {
        setSelectedProductId(prList[0].id);
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAddItem = () => {
    const p = products.find(prod => prod.id === selectedProductId);
    if (!p) return;

    // Check if already in list
    const existingIndex = transferItems.findIndex(i => i.productId === p.id);
    if (existingIndex > -1) {
      const updated = [...transferItems];
      updated[existingIndex].quantity += selectedQuantity;
      setTransferItems(updated);
    } else {
      setTransferItems([
        ...transferItems,
        {
          productId: p.id,
          productName: p.name,
          sku: p.sku || '',
          unitPrice: p.purchasePrice || p.sellingPrice || 0,
          quantity: selectedQuantity
        }
      ]);
    }
    setSelectedQuantity(1);
  };

  const handleRemoveItem = (index: number) => {
    setTransferItems(transferItems.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromWarehouseId === toWarehouseId) {
      alert('Source and destination warehouse cannot be the same!');
      return;
    }
    if (transferItems.length === 0) {
      alert('Please add at least one item to transfer.');
      return;
    }

    const fromWh = warehouses.find(w => w.id === fromWarehouseId);
    const toWh = warehouses.find(w => w.id === toWarehouseId);

    ERPStore.createStockTransfer({
      transferNo: '',
      fromWarehouseId,
      fromWarehouseName: fromWh ? fromWh.name : 'Main Store',
      toWarehouseId,
      toWarehouseName: toWh ? toWh.name : 'Central Warehouse',
      date: transferDate,
      status: 'In-Transit',
      items: transferItems,
      totalQuantity: transferItems.reduce((sum, item) => sum + item.quantity, 0),
      notes: notes || vehicleOrDriverInfo,
      requestedBy: 'Shoyaiv Ahmed'
    });

    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col border border-slate-200">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/30">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">New Warehouse Stock Transfer</h2>
              <p className="text-xs text-slate-400">Move inventory between showrooms, godowns, and branches</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs text-slate-700 overflow-y-auto max-h-[80vh]">
          {/* Warehouses Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <label className="block font-semibold mb-1 text-slate-800">From (Source Godown / Store)</label>
              <select
                value={fromWarehouseId}
                onChange={e => setFromWarehouseId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                required
              >
                {warehouses.map(w => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1 text-slate-800">To (Destination Godown / Store)</label>
              <select
                value={toWarehouseId}
                onChange={e => setToWarehouseId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                required
              >
                {warehouses.map(w => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Transfer Date</label>
              <input
                type="date"
                value={transferDate}
                onChange={e => setTransferDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Driver / Transport Details</label>
              <input
                type="text"
                placeholder="e.g. Pickup Van #Dhaka-Metro-112, Driver Karim"
                value={vehicleOrDriverInfo}
                onChange={e => setVehicleOrDriverInfo(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>
          </div>

          {/* Add Product Items */}
          <div className="border border-slate-200 rounded-xl p-3.5 space-y-3">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5 uppercase text-[11px]">
              <Package className="w-4 h-4 text-indigo-600" /> Select Items to Transfer
            </h4>

            <div className="flex gap-2">
              <select
                value={selectedProductId}
                onChange={e => setSelectedProductId(e.target.value)}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs"
              >
                {products.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Stock: {p.stockQuantity} {p.unit})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={selectedQuantity}
                onChange={e => setSelectedQuantity(Number(e.target.value))}
                className="w-20 px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold text-center"
              />
              <button
                type="button"
                onClick={handleAddItem}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold text-xs shrink-0"
              >
                Add Item
              </button>
            </div>

            {/* List of items selected */}
            <div className="space-y-1.5 pt-2">
              {transferItems.length === 0 ? (
                <p className="text-slate-400 text-center py-3 text-xs">No items added to this transfer yet.</p>
              ) : (
                transferItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3 py-2 bg-slate-50 rounded-lg border border-slate-200"
                  >
                    <span className="font-medium text-slate-800">{item.productName}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-indigo-700">{item.quantity} Qty</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="text-rose-600 hover:text-rose-800 font-bold text-sm"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Transfer Remarks / Notes</label>
            <input
              type="text"
              placeholder="e.g. Urgent stock replenishment for weekend demand"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-xl hover:bg-slate-100 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-sm flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> Issue Transfer Challan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
