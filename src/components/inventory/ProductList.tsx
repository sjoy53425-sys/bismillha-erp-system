import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Plus,
  Search,
  Box,
  AlertTriangle,
  Smartphone,
  Trash2,
  Download,
  Printer,
  CheckSquare,
  X,
  Filter,
  SlidersHorizontal,
  RotateCcw,
  Check,
  Package,
  Layers,
  DollarSign,
  Edit3,
  History,
  TrendingUp
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { Product } from '../../types';
import { printTableReport } from '../../utils/printUtility';
import { EditProductModal } from './EditProductModal';
import { StockAdjustModal } from './StockAdjustModal';
import { StockAdjustmentLogsModal } from './StockAdjustmentLogsModal';

interface ProductListProps {
  onOpenCreateProduct: () => void;
  filterLowStockOnly?: boolean;
}

interface ProductRowProps {
  product: Product;
  isSelected: boolean;
  currencySymbol: string;
  onSelect: (id: string) => void;
  onAdjust: (product: Product) => void;
  onEdit: (product: Product) => void;
  onDelete: (id: string) => void;
}

const ProductRow = React.memo<ProductRowProps>(({
  product: p,
  isSelected,
  currencySymbol,
  onSelect,
  onAdjust,
  onEdit,
  onDelete
}) => {
  const isOutOfStock = p.stockQuantity === 0;
  const isLowStock = !isOutOfStock && p.stockQuantity <= (p.minStockAlert ?? 5);

  return (
    <tr className="hover:bg-slate-50/80 transition-colors">
      <td className="py-3 px-4">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onSelect(p.id)}
          className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
        />
      </td>
      <td className="py-3 px-4 font-mono font-bold text-slate-500">{p.sku}</td>
      <td className="py-3 px-4">
        <span className="font-bold text-slate-900 block">{p.name}</span>
      </td>
      <td className="py-3 px-4 text-slate-600">
        <span className="font-semibold text-slate-800">{p.categoryName}</span>
        <span className="text-[10px] text-slate-400 block">{p.brandName}</span>
      </td>
      <td className="py-3 px-4 text-right font-bold text-slate-700">
        {currencySymbol}{p.purchasePrice.toLocaleString()}
      </td>
      <td className="py-3 px-4 text-right font-extrabold text-blue-900">
        {currencySymbol}{p.sellingPrice.toLocaleString()}
      </td>
      <td className="py-3 px-4 text-center">
        <span
          className={`inline-block px-2.5 py-0.5 rounded-full font-extrabold text-[10px] ${
            isOutOfStock
              ? 'bg-red-100 text-red-800'
              : isLowStock
              ? 'bg-amber-100 text-amber-800'
              : 'bg-emerald-100 text-emerald-800'
          }`}
        >
          {p.stockQuantity} Units
        </span>
      </td>
      <td className="py-3 px-4 text-center">
        {p.hasImei ? (
          <span className="inline-flex items-center gap-1 text-amber-700 font-bold text-[10px] bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
            <Smartphone className="w-3 h-3" /> Yes
          </span>
        ) : (
          <span className="text-slate-400 text-[10px]">No</span>
        )}
      </td>
      <td className="py-3 px-4 text-right">
        <div className="flex items-center justify-end gap-1">
          <button
            onClick={() => onAdjust(p)}
            className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
            title="Adjust Stock Quantity (+/-)"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onEdit(p)}
            className="p-1.5 text-slate-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors cursor-pointer"
            title="Edit Product & Prices"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(p.id)}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
            title="Delete Product"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
});
ProductRow.displayName = 'ProductRow';

export const ProductList: React.FC<ProductListProps> = ({
  onOpenCreateProduct,
  filterLowStockOnly = false
}) => {
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    const handleUpdate = () => setDataVersion(v => v + 1);
    window.addEventListener('erp_database_updated', handleUpdate);
    return () => window.removeEventListener('erp_database_updated', handleUpdate);
  }, []);

  const products = useMemo(() => ERPStore.getProducts(), [dataVersion]);
  const settings = useMemo(() => ERPStore.getSettings(), [dataVersion]);
  const categories = useMemo(() => ERPStore.getCategories(), [dataVersion]);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('ALL');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [imeiFilter, setImeiFilter] = useState<'ALL' | 'IMEI_ONLY' | 'NO_IMEI'>('ALL');
  const [isFilterSidebarOpen, setIsFilterSidebarOpen] = useState(true);

  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  // Modals state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);

  const allCategoryNames = useMemo(() => {
    return Array.from(
      new Set([
        ...categories.map(c => c.name),
        ...products.map(p => p.categoryName).filter(Boolean) as string[]
      ])
    );
  }, [categories, products]);

  const activeFiltersCount =
    (categoryFilter !== 'ALL' ? 1 : 0) +
    (stockFilter !== 'ALL' ? 1 : 0) +
    (minPrice !== '' ? 1 : 0) +
    (maxPrice !== '' ? 1 : 0) +
    (imeiFilter !== 'ALL' ? 1 : 0);

  const resetFilters = () => {
    setCategoryFilter('ALL');
    setStockFilter('ALL');
    setMinPrice('');
    setMaxPrice('');
    setImeiFilter('ALL');
    setSearch('');
  };

  const filtered = useMemo(() => {
    return products.filter(p => {
      const matchesSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase()) ||
        (p.brandName && p.brandName.toLowerCase().includes(search.toLowerCase()));

      const matchesCategory = categoryFilter === 'ALL' || p.categoryName === categoryFilter;

      const threshold = p.minStockAlert ?? 5;
      const matchesLowStockParam = !filterLowStockOnly || p.stockQuantity <= threshold;

      let matchesStock = true;
      if (stockFilter === 'IN_STOCK') {
        matchesStock = p.stockQuantity > threshold;
      } else if (stockFilter === 'LOW_STOCK') {
        matchesStock = p.stockQuantity > 0 && p.stockQuantity <= threshold;
      } else if (stockFilter === 'OUT_OF_STOCK') {
        matchesStock = p.stockQuantity === 0;
      }

      const price = p.sellingPrice;
      const matchesMinPrice = minPrice === '' || price >= Number(minPrice);
      const matchesMaxPrice = maxPrice === '' || price <= Number(maxPrice);

      let matchesImei = true;
      if (imeiFilter === 'IMEI_ONLY') matchesImei = p.hasImei === true;
      if (imeiFilter === 'NO_IMEI') matchesImei = !p.hasImei;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesLowStockParam &&
        matchesStock &&
        matchesMinPrice &&
        matchesMaxPrice &&
        matchesImei
      );
    });
  }, [products, search, categoryFilter, filterLowStockOnly, stockFilter, minPrice, maxPrice, imeiFilter]);

  const toggleSelectAll = useCallback(() => {
    setSelectedProducts(prev => {
      if (prev.length === filtered.length && filtered.length > 0) {
        return [];
      } else {
        return filtered.map(p => p.id);
      }
    });
  }, [filtered]);

  const toggleSelectProduct = useCallback((id: string) => {
    setSelectedProducts(prev => {
      if (prev.includes(id)) {
        return prev.filter(i => i !== id);
      } else {
        return [...prev, id];
      }
    });
  }, []);

  const handleAdjustClick = useCallback((p: Product) => {
    setAdjustingProduct(p);
    setIsAdjustModalOpen(true);
  }, []);

  const handleEditClick = useCallback((p: Product) => {
    setEditingProduct(p);
    setIsEditModalOpen(true);
  }, []);

  const handleDeleteClick = useCallback((id: string) => {
    const p = products.find(prod => prod.id === id);
    const pName = p ? p.name : id;
    if (confirm(`Are you sure you want to delete product "${pName}"?`)) {
      ERPStore.deleteProduct(id);
      setRefreshKey(prev => prev + 1);
    }
  }, [products]);

  const handleBulkDelete = () => {
    if (selectedProducts.length === 0) return;
    if (confirm(`Are you sure you want to delete ${selectedProducts.length} selected product(s)?`)) {
      selectedProducts.forEach(id => {
        ERPStore.deleteProduct(id);
      });
      setSelectedProducts([]);
      setRefreshKey(prev => prev + 1);
    }
  };

  const handleBulkExportCSV = () => {
    const selectedData = filtered.filter(p => selectedProducts.includes(p.id));
    if (selectedData.length === 0) return;

    const headers = ['SKU', 'Product Name', 'Category', 'Brand', 'Cost Price', 'Sell Price', 'Stock Quantity', 'IMEI Tracked'];
    const rows = selectedData.map(p => [
      p.sku,
      p.name,
      p.categoryName || '',
      p.brandName || '',
      p.purchasePrice,
      p.sellingPrice,
      p.stockQuantity,
      p.hasImei ? 'Yes' : 'No'
    ]);

    const csvContent = [
      headers.map(h => `"${h.replace(/"/g, '""')}"`).join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `products_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBulkPrint = () => {
    const selectedData = filtered.filter(p => selectedProducts.includes(p.id));
    if (selectedData.length === 0) return;

    printTableReport({
      title: 'Selected Inventory Items Catalog',
      subtitle: `Displaying ${selectedData.length} Selected Products`,
      companySettings: settings,
      metaInfo: [
        { label: 'Category Filter', value: categoryFilter },
        { label: 'Selected Count', value: `${selectedData.length} items` },
        { label: 'Printed Date', value: new Date().toLocaleDateString() }
      ],
      summaryCards: [
        { label: 'Total Products', value: `${selectedData.length}` },
        { label: 'Total Units in Stock', value: `${selectedData.reduce((s, p) => s + p.stockQuantity, 0)} Units` },
        { label: 'Total Stock Valuation', value: `${settings.currencySymbol} ${selectedData.reduce((s, p) => s + p.stockQuantity * p.purchasePrice, 0).toLocaleString()}` }
      ],
      headers: ['SKU / Code', 'Product Name', 'Category', 'Brand', 'Cost Price', 'Selling Price', 'Available Stock', 'IMEI Tracked'],
      alignments: ['left', 'left', 'left', 'left', 'right', 'right', 'center', 'center'],
      rows: selectedData.map(p => [
        p.sku,
        p.name,
        p.categoryName || 'General',
        p.brandName || '-',
        `${settings.currencySymbol} ${p.purchasePrice.toLocaleString()}`,
        `${settings.currencySymbol} ${p.sellingPrice.toLocaleString()}`,
        `${p.stockQuantity}`,
        p.hasImei ? 'Yes (IMEI)' : 'Standard'
      ]),
      orientation: 'landscape'
    });
  };

  const handlePrintCatalog = () => {
    const targetData = filtered;
    if (targetData.length === 0) return;

    printTableReport({
      title: filterLowStockOnly ? 'Low Stock & Critical Reorder Report' : 'Product Inventory & Stock Valuation Report',
      subtitle: `Displaying ${targetData.length} Catalog Products (${categoryFilter} Category)`,
      companySettings: settings,
      metaInfo: [
        { label: 'Category', value: categoryFilter },
        { label: 'Stock Filter', value: stockFilter },
        { label: 'Total SKUs', value: `${targetData.length}` }
      ],
      summaryCards: [
        { label: 'Total Catalog SKUs', value: `${targetData.length}` },
        { label: 'Total Stock Units', value: `${targetData.reduce((s, p) => s + p.stockQuantity, 0)} Units` },
        { label: 'Inventory Cost Value', value: `${settings.currencySymbol} ${targetData.reduce((s, p) => s + p.stockQuantity * p.purchasePrice, 0).toLocaleString()}` }
      ],
      headers: ['SKU / Code', 'Product Name', 'Category', 'Brand', 'Cost Price', 'Selling Price', 'Stock Level', 'Reorder Alert', 'IMEI Tracked'],
      alignments: ['left', 'left', 'left', 'left', 'right', 'right', 'center', 'center', 'center'],
      rows: targetData.map(p => [
        p.sku,
        p.name,
        p.categoryName || 'General',
        p.brandName || '-',
        `${settings.currencySymbol} ${p.purchasePrice.toLocaleString()}`,
        `${settings.currencySymbol} ${p.sellingPrice.toLocaleString()}`,
        `${p.stockQuantity}`,
        `${p.minStockAlert || 5}`,
        p.hasImei ? 'Yes' : 'No'
      ]),
      orientation: 'landscape'
    });
  };

  return (
    <div key={refreshKey} className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <Box className="w-6 h-6 text-orange-600" />
            {filterLowStockOnly ? 'Low Stock & Out of Stock Alerts' : 'Product & Stock Catalog'}
          </h2>
          <p className="text-xs text-slate-500">
            {filterLowStockOnly
              ? 'Items requiring urgent replenishment or purchase orders'
              : 'Manage mobile phones, electronics, furniture items & IMEI tags'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsLogsModalOpen(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-indigo-700 transition-colors shadow-2xs cursor-pointer"
            title="Stock Adjustment Logs & Audit Trail"
          >
            <History className="w-4 h-4 text-indigo-600" />
            <span className="hidden sm:inline">Stock Logs</span>
          </button>

          <button
            onClick={handlePrintCatalog}
            className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors shadow-2xs cursor-pointer"
            title="Print Stock Catalog"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Print Catalog</span>
          </button>

          <button
            onClick={() => setIsFilterSidebarOpen(!isFilterSidebarOpen)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer ${
              isFilterSidebarOpen || activeFiltersCount > 0
                ? 'bg-indigo-50 border-indigo-300 text-indigo-700 shadow-xs'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
            <span>Filters</span>
            {activeFiltersCount > 0 && (
              <span className="w-5 h-5 bg-indigo-600 text-white rounded-full text-[10px] font-extrabold flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </button>

          <button
            onClick={onOpenCreateProduct}
            className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-orange-500/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add New Product
          </button>
        </div>
      </div>

      {/* Main Content Layout with Sidebar */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* Dynamic Filter Sidebar */}
        {isFilterSidebarOpen && (
          <div className="w-full lg:w-72 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 space-y-5 shrink-0 animate-in fade-in slide-in-from-left-2 duration-200">
            {/* Sidebar Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-xs">
                <Filter className="w-4 h-4 text-orange-600" />
                <span>Filter Products</span>
              </div>

              {activeFiltersCount > 0 && (
                <button
                  onClick={resetFilters}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset All
                </button>
              )}
            </div>

            {/* Filter 1: Category Filter */}
            <div className="space-y-2">
              <label className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-slate-400" />
                Category
              </label>
              <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                <button
                  onClick={() => setCategoryFilter('ALL')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                    categoryFilter === 'ALL'
                      ? 'bg-orange-50 text-orange-700 font-extrabold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>All Categories</span>
                  <span className="text-[10px] text-slate-400 font-mono">({products.length})</span>
                </button>

                {allCategoryNames.map(cat => {
                  const count = products.filter(p => p.categoryName === cat).length;
                  return (
                    <button
                      key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-orange-50 text-orange-700 font-bold'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{cat}</span>
                      <span className="text-[10px] text-slate-400 font-mono">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filter 2: Price Range */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                Price Range ({settings.currencySymbol})
              </label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block mb-1">Min Price</span>
                  <input
                    type="number"
                    placeholder="0"
                    value={minPrice}
                    onChange={e => setMinPrice(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-orange-500 font-semibold"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block mb-1">Max Price</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxPrice}
                    onChange={e => setMaxPrice(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-orange-500 font-semibold"
                  />
                </div>
              </div>
            </div>

            {/* Filter 3: Stock Availability Level */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-slate-400" />
                Stock Availability
              </label>
              <div className="grid grid-cols-1 gap-1">
                {[
                  { key: 'ALL', label: 'All Stock Levels', color: 'text-slate-700' },
                  { key: 'IN_STOCK', label: 'In Stock (Optimal)', color: 'text-emerald-700' },
                  { key: 'LOW_STOCK', label: 'Low Stock Alert', color: 'text-amber-700' },
                  { key: 'OUT_OF_STOCK', label: 'Out of Stock (0)', color: 'text-rose-700' }
                ].map(opt => (
                  <button
                    key={opt.key}
                    onClick={() => setStockFilter(opt.key as any)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                      stockFilter === opt.key
                        ? 'bg-slate-900 text-white shadow-xs'
                        : `${opt.color} hover:bg-slate-50`
                    }`}
                  >
                    <span>{opt.label}</span>
                    {stockFilter === opt.key && <Check className="w-3.5 h-3.5 text-orange-400" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter 4: Serialized / IMEI Tracked */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-slate-400" />
                IMEI Serialization
              </label>
              <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200">
                {[
                  { key: 'ALL', label: 'All' },
                  { key: 'IMEI_ONLY', label: 'IMEI Only' },
                  { key: 'NO_IMEI', label: 'Standard' }
                ].map(opt => (
                  <button
                    key={opt.key}
                    onClick={() => setImeiFilter(opt.key as any)}
                    className={`flex-1 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                      imeiFilter === opt.key
                        ? 'bg-white text-orange-600 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Right Product Table & Search Area */}
        <div className="flex-1 space-y-4 w-full min-w-0">
          {/* Search & Counter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search SKU, item name, brand..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-orange-500 font-semibold"
              />
            </div>

            <div className="flex items-center gap-3 text-xs font-bold text-slate-500">
              <span>Showing <strong className="text-slate-900">{filtered.length}</strong> of {products.length} items</span>
              {activeFiltersCount > 0 && (
                <button
                  onClick={resetFilters}
                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-extrabold transition-colors cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* Bulk Actions Bar */}
          {selectedProducts.length > 0 && (
            <div className="bg-slate-900 text-white p-3.5 rounded-2xl shadow-lg flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center gap-2 font-bold text-xs">
                <CheckSquare className="w-4 h-4 text-orange-400" />
                <span>{selectedProducts.length} product(s) selected</span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={handleBulkExportCSV}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-blue-400" /> Export CSV
                </button>
                <button
                  onClick={handleBulkPrint}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-400" /> Print Selected
                </button>
                <button
                  onClick={handleBulkDelete}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Selected
                </button>
                <button
                  onClick={() => setSelectedProducts([])}
                  className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                  title="Deselect All"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Table Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <th className="py-3 px-4 w-10">
                      <input
                        type="checkbox"
                        checked={
                          filtered.length > 0 &&
                          selectedProducts.length === filtered.length
                        }
                        onChange={toggleSelectAll}
                        className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">Product Name</th>
                    <th className="py-3 px-4">Category / Brand</th>
                    <th className="py-3 px-4 text-right">Cost Price ({settings.currencySymbol})</th>
                    <th className="py-3 px-4 text-right">Sell Price ({settings.currencySymbol})</th>
                    <th className="py-3 px-4 text-center">Stock Level</th>
                    <th className="py-3 px-4 text-center">IMEI Tracked</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400 font-medium">
                        No products match the selected filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filtered.map(p => (
                      <ProductRow
                        key={p.id}
                        product={p}
                        isSelected={selectedProducts.includes(p.id)}
                        currencySymbol={settings.currencySymbol}
                        onSelect={toggleSelectProduct}
                        onAdjust={handleAdjustClick}
                        onEdit={handleEditClick}
                        onDelete={handleDeleteClick}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Product Modal */}
      <EditProductModal
        isOpen={isEditModalOpen}
        product={editingProduct}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingProduct(null);
        }}
        onProductUpdated={() => setRefreshKey(prev => prev + 1)}
      />

      {/* Stock Adjust Modal */}
      <StockAdjustModal
        isOpen={isAdjustModalOpen}
        product={adjustingProduct}
        onClose={() => {
          setIsAdjustModalOpen(false);
          setAdjustingProduct(null);
        }}
        onStockAdjusted={() => setRefreshKey(prev => prev + 1)}
      />

      {/* Stock Adjustment Logs Modal */}
      <StockAdjustmentLogsModal
        isOpen={isLogsModalOpen}
        onClose={() => setIsLogsModalOpen(false)}
      />
    </div>
  );
};

