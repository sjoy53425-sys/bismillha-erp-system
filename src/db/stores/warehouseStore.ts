import { Warehouse, StockTransfer, StockTransferStatus } from '../../types';
import { ERPDatabase } from '../../types';

export class WarehouseStore {
  public static getWarehouses(db: ERPDatabase): Warehouse[] {
    return db.warehouses || [];
  }

  public static addWarehouse(db: ERPDatabase, wh: Omit<Warehouse, 'id'>): Warehouse {
    if (!db.warehouses) db.warehouses = [];
    const newWh: Warehouse = {
      ...wh,
      id: 'wh-' + Date.now()
    };
    db.warehouses.push(newWh);
    return newWh;
  }

  public static updateWarehouse(db: ERPDatabase, id: string, updates: Partial<Warehouse>): Warehouse | null {
    const index = (db.warehouses || []).findIndex(w => w.id === id);
    if (index === -1) return null;
    db.warehouses[index] = { ...db.warehouses[index], ...updates };
    return db.warehouses[index];
  }

  // ================= STOCK TRANSFERS =================
  public static getStockTransfers(db: ERPDatabase): StockTransfer[] {
    return db.stockTransfers || [];
  }

  public static createStockTransfer(db: ERPDatabase, transfer: Omit<StockTransfer, 'id' | 'createdAt'>): StockTransfer {
    if (!db.stockTransfers) db.stockTransfers = [];

    const count = db.stockTransfers.length + 1;
    const transferNo = transfer.transferNo || `TR-2026-${String(count).padStart(4, '0')}`;

    const newTransfer: StockTransfer = {
      ...transfer,
      id: 'tr-' + Date.now(),
      transferNo,
      createdAt: new Date().toISOString()
    };

    db.stockTransfers.unshift(newTransfer);
    return newTransfer;
  }

  public static updateTransferStatus(
    db: ERPDatabase,
    transferId: string,
    status: StockTransferStatus,
    receivedBy?: string
  ): StockTransfer | null {
    const transfer = (db.stockTransfers || []).find(t => t.id === transferId);
    if (!transfer) return null;

    transfer.status = status;
    if (receivedBy) transfer.receivedBy = receivedBy;

    // If marked received, adjust stock locations if necessary
    if (status === 'Received') {
      transfer.items.forEach(item => {
        const product = db.products.find(p => p.id === item.productId);
        if (product) {
          // Adjust stock quantity if warehouse specific
        }
      });
    }

    return transfer;
  }
}
