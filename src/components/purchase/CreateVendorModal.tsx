import React, { useState } from 'react';
import { X, Building } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';

interface CreateVendorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVendorCreated: () => void;
}

export const CreateVendorModal: React.FC<CreateVendorModalProps> = ({
  isOpen,
  onClose,
  onVendorCreated
}) => {
  const settings = ERPStore.getSettings();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [address, setAddress] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      alert('Vendor Name and Phone are required.');
      return;
    }

    ERPStore.addSupplier({
      supplierId: `SUP-${Math.floor(1000 + Math.random() * 9000)}`,
      name,
      phone,
      email: '',
      company: company || 'Electronics Importer',
      address,
      openingBalance: 0
    });

    onVendorCreated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-slate-800 text-white flex items-center justify-between">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Building className="w-5 h-5 text-amber-400" />
            Create Vendor / Supplier
          </h3>
          <button onClick={onClose} className="p-1 text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Contact Person Name *</label>
            <input
              type="text"
              placeholder="e.g. Mahfuzur Rahman"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg font-medium"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="text"
                placeholder="+880 1819-000000"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg font-medium"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Company / Brand</label>
              <input
                type="text"
                placeholder="Apple BD Imports"
                value={company}
                onChange={e => setCompany(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Address / Warehouse Location</label>
            <input
              type="text"
              placeholder="Motijheel Commercial Area, Dhaka"
              value={address}
              onChange={e => setAddress(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg"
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
              className="px-5 py-2 bg-amber-600 text-white hover:bg-amber-700 rounded-lg font-bold shadow-md shadow-amber-500/20"
            >
              Save Vendor
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
