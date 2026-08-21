import React, { useState } from 'react';
import { X, Package } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';

interface CreateProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProductCreated: () => void;
}

export const CreateProductModal: React.FC<CreateProductModalProps> = ({
  isOpen,
  onClose,
  onProductCreated
}) => {
  const settings = ERPStore.getSettings();
  const categoriesList = ERPStore.getCategories();

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('Electronics');
  const [brand, setBrand] = useState('Apple');
  const [purchasePrice, setPurchasePrice] = useState<number>(0);
  const [sellingPrice, setSellingPrice] = useState<number>(0);
  const [stockQuantity, setStockQuantity] = useState<number>(0);
  const [lowStockAlert, setLowStockAlert] = useState<number>(2);
  const [hasImei, setHasImei] = useState(true);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Product name is required.');
      return;
    }

    const matchedCat = categoriesList.find(c => c.name === category);

    ERPStore.addProduct({
      name,
      sku: sku || `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      categoryId: matchedCat?.id || 'cat-1',
      categoryName: category,
      brandId: 'brand-1',
      brandName: brand,
      unit: 'Pcs',
      purchasePrice,
      sellingPrice,
      stockQuantity,
      minStockAlert: lowStockAlert,
      hasImei
    });

    onProductCreated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-slate-800 text-white flex items-center justify-between">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Package className="w-5 h-5 text-orange-400" />
            Add New Product
          </h3>
          <button onClick={onClose} className="p-1 text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Product Title *</label>
            <input
              type="text"
              placeholder="e.g. iPhone 16 Pro Max 256GB"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg font-medium focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg font-medium"
              >
                {categoriesList.map(cat => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Brand</label>
              <input
                type="text"
                placeholder="e.g. Apple / Samsung"
                value={brand}
                onChange={e => setBrand(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Cost Price ({settings.currencySymbol})</label>
              <input
                type="number"
                value={purchasePrice}
                onChange={e => setPurchasePrice(parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-slate-300 rounded-lg font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Selling Price ({settings.currencySymbol}) *</label>
              <input
                type="number"
                value={sellingPrice}
                onChange={e => setSellingPrice(parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-slate-300 rounded-lg font-bold text-blue-900"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Initial Stock Qty</label>
              <input
                type="number"
                value={stockQuantity}
                onChange={e => setStockQuantity(parseInt(e.target.value) || 0)}
                className="w-full p-2 border border-slate-300 rounded-lg font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Low Stock Threshold</label>
              <input
                type="number"
                value={lowStockAlert}
                onChange={e => setLowStockAlert(parseInt(e.target.value) || 0)}
                className="w-full p-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-between">
            <div>
              <span className="font-bold text-amber-900 block">IMEI / Serial Number Tracking</span>
              <span className="text-[10px] text-amber-700">Does this product require unique mobile phone IMEIs?</span>
            </div>
            <input
              type="checkbox"
              checked={hasImei}
              onChange={e => setHasImei(e.target.checked)}
              className="w-4 h-4 text-amber-600 rounded cursor-pointer"
            />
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
              className="px-5 py-2 bg-orange-600 text-white hover:bg-orange-700 rounded-lg font-bold shadow-md shadow-orange-500/20"
            >
              Save Product
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
