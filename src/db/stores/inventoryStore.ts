import { Product, Category, Brand, ImeiRecord, ImeiStatus } from '../../types';
import { ERPDatabase } from '../../types';

export class InventoryStore {
  // ================= PRODUCTS =================
  public static getProducts(db: ERPDatabase): Product[] {
    return db.products || [];
  }

  public static getProductById(db: ERPDatabase, id: string): Product | undefined {
    return db.products.find(p => p.id === id);
  }

  public static getProductByImeiOrBarcode(db: ERPDatabase, code: string): { product?: Product; imeiRecord?: ImeiRecord } {
    const cleanCode = code.trim().toLowerCase();
    
    // Check IMEI records
    const imei = db.imeiRecords.find(
      i => (i.imei1 && i.imei1.toLowerCase() === cleanCode) || 
           (i.imei2 && i.imei2.toLowerCase() === cleanCode) || 
           (i.serialNumber && i.serialNumber.toLowerCase() === cleanCode)
    );
    if (imei) {
      const product = db.products.find(p => p.id === imei.productId);
      return { product, imeiRecord: imei };
    }

    // Check SKU / Name
    const product = db.products.find(
      p => p.sku.toLowerCase() === cleanCode || p.name.toLowerCase().includes(cleanCode)
    );

    return { product };
  }

  public static addProduct(db: ERPDatabase, product: Omit<Product, 'id' | 'createdAt'>): Product {
    const newProduct: Product = {
      ...product,
      id: 'prod-' + Date.now(),
      createdAt: new Date().toISOString().split('T')[0]
    };
    db.products.unshift(newProduct);
    return newProduct;
  }

  public static updateProduct(db: ERPDatabase, id: string, updates: Partial<Product>): Product | null {
    const index = db.products.findIndex(p => p.id === id);
    if (index === -1) return null;
    db.products[index] = { ...db.products[index], ...updates };
    return db.products[index];
  }

  public static deleteProduct(db: ERPDatabase, id: string): boolean {
    const index = db.products.findIndex(p => p.id === id);
    if (index === -1) return false;
    db.products.splice(index, 1);
    // Cleanup associated imeis
    db.imeiRecords = db.imeiRecords.filter(r => r.productId !== id);
    return true;
  }

  // ================= CATEGORIES & BRANDS =================
  public static getCategories(db: ERPDatabase): Category[] {
    return db.categories || [];
  }

  public static addCategory(db: ERPDatabase, category: Omit<Category, 'id'>): Category {
    const newCat: Category = {
      ...category,
      id: 'cat-' + Date.now()
    };
    db.categories.push(newCat);
    return newCat;
  }

  public static updateCategory(db: ERPDatabase, id: string, updates: Partial<Category>): Category | null {
    const index = db.categories.findIndex(c => c.id === id);
    if (index === -1) return null;
    db.categories[index] = { ...db.categories[index], ...updates };
    return db.categories[index];
  }

  public static deleteCategory(db: ERPDatabase, id: string): boolean {
    const index = db.categories.findIndex(c => c.id === id);
    if (index === -1) return false;
    db.categories.splice(index, 1);
    return true;
  }

  public static getBrands(db: ERPDatabase): Brand[] {
    return db.brands || [];
  }

  public static addBrand(db: ERPDatabase, brand: Omit<Brand, 'id'>): Brand {
    const newBrand: Brand = {
      ...brand,
      id: 'brand-' + Date.now()
    };
    db.brands.push(newBrand);
    return newBrand;
  }

  // ================= IMEI RECORDS =================
  public static getImeiRecords(db: ERPDatabase): ImeiRecord[] {
    return db.imeiRecords || [];
  }

  public static addImeiRecord(db: ERPDatabase, imei: Omit<ImeiRecord, 'id'>): ImeiRecord {
    const newImei: ImeiRecord = {
      ...imei,
      id: 'imei-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4)
    };
    db.imeiRecords.unshift(newImei);
    return newImei;
  }

  public static updateImeiStatus(db: ERPDatabase, imei1: string, status: ImeiStatus, invoiceId?: string, customerName?: string): boolean {
    const record = db.imeiRecords.find(r => r.imei1 === imei1);
    if (!record) return false;
    record.status = status;
    if (invoiceId) record.saleInvoiceId = invoiceId;
    if (customerName) record.customerName = customerName;
    if (status === 'SOLD') record.saleDate = new Date().toISOString().split('T')[0];
    return true;
  }

  // ================= ANALYTICS =================
  public static getInventoryAnalytics(db: ERPDatabase) {
    let totalStockValue = 0;
    let totalItems = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    (db.products || []).forEach(p => {
      totalStockValue += (p.stockQuantity || 0) * (p.purchasePrice || 0);
      totalItems += (p.stockQuantity || 0);
      if (p.stockQuantity <= 0) {
        outOfStockCount++;
      } else if (p.stockQuantity <= (p.minStockAlert || 5)) {
        lowStockCount++;
      }
    });

    return {
      totalStockValue,
      totalItems,
      lowStockCount,
      outOfStockCount,
      totalCategories: db.categories?.length || 0,
      totalBrands: db.brands?.length || 0,
      inStockImeis: db.imeiRecords?.filter(i => i.status === 'IN_STOCK').length || 0
    };
  }
}
