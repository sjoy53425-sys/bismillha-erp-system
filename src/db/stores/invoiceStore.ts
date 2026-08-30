import { SaleInvoice, PurchaseInvoice, SalesReturn } from '../../types';
import { ERPDatabase } from '../../types';
import { InventoryStore } from './inventoryStore';

export class InvoiceStore {
  // ================= SALES INVOICES =================
  public static getSaleInvoices(db: ERPDatabase): SaleInvoice[] {
    return db.saleInvoices || [];
  }

  public static getSaleInvoiceById(db: ERPDatabase, id: string): SaleInvoice | undefined {
    return db.saleInvoices.find(inv => inv.id === id);
  }

  public static createSaleInvoice(db: ERPDatabase, invoice: Omit<SaleInvoice, 'id' | 'createdAt'>): SaleInvoice {
    const prefix = db.settings?.invoicePrefix || 'INV-2026-';
    const invoiceNumber = invoice.invoiceNumber || `${prefix}${String((db.saleInvoices?.length || 0) + 1).padStart(3, '0')}`;

    const newInvoice: SaleInvoice = {
      ...invoice,
      id: 'inv-' + Date.now(),
      invoiceNumber,
      createdAt: new Date().toISOString()
    };

    db.saleInvoices.unshift(newInvoice);

    // 1. Deduct Product Stock & Update IMEIs
    newInvoice.items.forEach(item => {
      const product = db.products.find(p => p.id === item.productId);
      if (product) {
        product.stockQuantity = Math.max(0, (product.stockQuantity || 0) - item.quantity);
        if (item.imei1) {
          InventoryStore.updateImeiStatus(db, item.imei1, 'SOLD', newInvoice.id, newInvoice.customerName);
        }
      }
    });

    // 2. Update Customer Balance
    const customer = db.customers.find(c => c.id === newInvoice.customerId);
    if (customer) {
      customer.totalSales = (customer.totalSales || 0) + (newInvoice.grandTotal || 0);
      customer.totalPaid = (customer.totalPaid || 0) + (newInvoice.paidAmount || 0);
      if (newInvoice.dueAmount > 0) {
        customer.totalDue = (customer.totalDue || 0) + newInvoice.dueAmount;
      }
    }

    return newInvoice;
  }

  public static updateSaleInvoice(db: ERPDatabase, id: string, updates: Partial<SaleInvoice>): SaleInvoice | null {
    const index = db.saleInvoices.findIndex(inv => inv.id === id);
    if (index === -1) return null;
    db.saleInvoices[index] = { ...db.saleInvoices[index], ...updates };
    return db.saleInvoices[index];
  }

  public static deleteSaleInvoice(db: ERPDatabase, id: string): boolean {
    const index = db.saleInvoices.findIndex(inv => inv.id === id);
    if (index === -1) return false;
    db.saleInvoices.splice(index, 1);
    return true;
  }

  // ================= SALES RETURNS =================
  public static getSalesReturns(db: ERPDatabase): SalesReturn[] {
    return db.salesReturns || [];
  }

  public static addSalesReturn(db: ERPDatabase, returnData: Omit<SalesReturn, 'id' | 'createdAt'>): SalesReturn {
    const newReturn: SalesReturn = {
      ...returnData,
      id: 'ret-' + Date.now(),
      returnNumber: returnData.returnNumber || `RET-2026-${String((db.salesReturns?.length || 0) + 1).padStart(3, '0')}`,
      createdAt: new Date().toISOString()
    };
    db.salesReturns.unshift(newReturn);

    // Restock returned item
    const product = db.products.find(p => p.id === newReturn.productId);
    if (product) {
      product.stockQuantity = (product.stockQuantity || 0) + (newReturn.quantity || 1);
      if (newReturn.imei1) {
        InventoryStore.updateImeiStatus(db, newReturn.imei1, 'RETURNED');
      }
    }

    return newReturn;
  }

  // ================= PURCHASE INVOICES =================
  public static getPurchaseInvoices(db: ERPDatabase): PurchaseInvoice[] {
    return db.purchaseInvoices || [];
  }

  public static getPurchaseInvoiceById(db: ERPDatabase, id: string): PurchaseInvoice | undefined {
    return db.purchaseInvoices.find(p => p.id === id);
  }

  public static createPurchaseInvoice(db: ERPDatabase, invoice: Omit<PurchaseInvoice, 'id' | 'createdAt'>): PurchaseInvoice {
    const prefix = db.settings?.purchasePrefix || 'PUR-2026-';
    const purchaseNumber = invoice.purchaseNumber || `${prefix}${String((db.purchaseInvoices?.length || 0) + 1).padStart(3, '0')}`;

    const newInvoice: PurchaseInvoice = {
      ...invoice,
      id: 'pur-' + Date.now(),
      purchaseNumber,
      createdAt: new Date().toISOString()
    };

    db.purchaseInvoices.unshift(newInvoice);

    // 1. Add Stock & register IMEIs
    newInvoice.items.forEach(item => {
      const product = db.products.find(p => p.id === item.productId);
      if (product) {
        product.stockQuantity = (product.stockQuantity || 0) + item.quantity;
        if (item.imeis && item.imeis.length > 0) {
          item.imeis.forEach(im => {
            InventoryStore.addImeiRecord(db, {
              productId: product.id,
              productName: product.name,
              brandName: product.brandName,
              imei1: im.imei1,
              imei2: im.imei2,
              serialNumber: im.serialNumber,
              purchasePrice: item.unitCost,
              status: 'IN_STOCK',
              supplierId: newInvoice.supplierId,
              supplierName: newInvoice.supplierName,
              purchaseInvoiceId: newInvoice.id,
              purchaseDate: newInvoice.date
            });
          });
        }
      }
    });

    // 2. Update Supplier Balance
    const supplier = db.suppliers.find(s => s.id === newInvoice.supplierId);
    if (supplier) {
      supplier.totalPurchases = (supplier.totalPurchases || 0) + (newInvoice.grandTotal || 0);
      supplier.totalPaid = (supplier.totalPaid || 0) + (newInvoice.paidAmount || 0);
      if (newInvoice.dueAmount > 0) {
        supplier.totalDue = (supplier.totalDue || 0) + newInvoice.dueAmount;
      }
    }

    return newInvoice;
  }
}
