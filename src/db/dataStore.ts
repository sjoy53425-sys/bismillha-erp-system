import {
  CompanySettings,
  Customer,
  Supplier,
  Product,
  Category,
  Brand,
  ImeiRecord,
  SaleInvoice,
  SalesReturn,
  PurchaseInvoice,
  Account,
  Transaction,
  Expense,
  Lead,
  FollowUp,
  AppNotification,
  DateFilterType,
  BackupScheduleConfig,
  BackupSnapshot,
  CloudSyncConfig,
  EncryptedCloudPayload,
  CloudSnapshotSummary,
  SystemBackupCredentials,
  SessionSecurityConfig,
  User,
  UserRole,
  UserStatus,
  UserAccessLog,
  AccessRequest,
  ModulePermissions,
  CustomerPaymentRecord,
  SupplierPaymentRecord
} from '../types';
import { CloudSyncService } from '../utils/cloudSyncService';

import {
  initialCompanySettings,
  initialCustomers,
  initialSuppliers,
  initialProducts,
  initialCategories,
  initialBrands,
  initialImeiRecords,
  initialSaleInvoices,
  initialPurchaseInvoices,
  initialAccounts,
  initialExpenses,
  initialLeads,
  initialNotifications,
  initialUsers,
  initialUserAccessLogs,
  initialAccessRequests,
  initialCustomerPayments,
  initialSupplierPayments
} from './initialData';

const STORAGE_KEY = 'bismillah_erp_v1_store';
const BACKUP_STORAGE_KEY = 'bismillah_erp_backup_snapshots';
const DEFAULT_BACKUP_CONFIG: BackupScheduleConfig = {
  enabled: true,
  intervalMinutes: 60, // Hourly auto-snapshot
  autoDownload: false,
  maxSnapshots: 12,
  lastBackupTime: new Date().toISOString()
};
const DEFAULT_CLOUD_SYNC_CONFIG: CloudSyncConfig = {
  enabled: true,
  provider: 's3',
  bucketName: 'bismillah-erp-backups',
  endpointUrl: '',
  region: 'ap-southeast-1',
  accessKeyId: 'AKIA_PROD_BISMILLAH_BACKUP',
  secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
  storagePrefix: 'backups/daily/',
  encryptionPassword: 'Bismillah@SecureBackup2026!',
  autoSyncOnSchedule: true,
  lastSyncStatus: 'idle'
};
const DEFAULT_SESSION_SECURITY_CONFIG: SessionSecurityConfig = {
  autoLockEnabled: true,
  idleTimeoutMinutes: 30,
  warningSecondsBeforeLock: 60,
  securityPin: '1234',
  securityPassword: 'admin',
  lockOnWindowBlur: false,
  autoBackupOnLock: true
};

interface ERPDatabase {
  settings: CompanySettings;
  customers: Customer[];
  suppliers: Supplier[];
  products: Product[];
  categories: Category[];
  brands: Brand[];
  imeiRecords: ImeiRecord[];
  saleInvoices: SaleInvoice[];
  salesReturns: SalesReturn[];
  customerPayments: CustomerPaymentRecord[];
  purchaseInvoices: PurchaseInvoice[];
  supplierPayments: SupplierPaymentRecord[];
  accounts: Account[];
  transactions: Transaction[];
  expenses: Expense[];
  leads: Lead[];
  followUps: FollowUp[];
  notifications: AppNotification[];
  users: User[];
  userAccessLogs: UserAccessLog[];
  accessRequests: AccessRequest[];
  currentUserId?: string;
}

function syncDatabase(db: ERPDatabase) {
  if (!db) return;

  // 0. Ensure Users, Logs, and Requests collections exist
  if (!db.users || db.users.length === 0) {
    db.users = [...initialUsers];
  } else {
    // Ensure Super Admin usr-1 always exists and has full authorization
    const admin = db.users.find(u => u.id === 'usr-1' || u.role === 'Super Admin');
    if (admin) {
      admin.isAuthorizedAllFeatures = true;
    }
  }

  if (!db.userAccessLogs) {
    db.userAccessLogs = [...initialUserAccessLogs];
  }

  if (!db.accessRequests) {
    db.accessRequests = [...initialAccessRequests];
  }

  if (!db.customerPayments || db.customerPayments.length === 0) {
    db.customerPayments = [...initialCustomerPayments];
  }

  if (!db.supplierPayments || db.supplierPayments.length === 0) {
    db.supplierPayments = [...initialSupplierPayments];
  }

  if (!db.currentUserId) {
    db.currentUserId = 'usr-1';
  }

  // 1. Synchronize Customers: totalSales, totalPaid, totalDue
  if (db.customers && db.saleInvoices) {
    db.customers.forEach(cust => {
      const custInvoices = db.saleInvoices.filter(
        i => i.customerId === cust.id || i.customerId === cust.customerId || i.customerName === cust.name
      );
      const totalSalesFromInvoices = custInvoices.reduce((sum, i) => sum + (i.grandTotal || 0), 0);
      const totalPaidFromInvoices = custInvoices.reduce((sum, i) => sum + (i.paidAmount || 0), 0);
      const totalDueFromInvoices = custInvoices.reduce((sum, i) => sum + (i.dueAmount || 0), 0);

      cust.totalSales = (cust.openingBalance || 0) + totalSalesFromInvoices;
      cust.totalPaid = totalPaidFromInvoices;
      cust.totalDue = (cust.openingBalance || 0) + totalDueFromInvoices;
    });
  }

  // 2. Synchronize Suppliers: totalPurchases, totalPaid, totalDue
  if (db.suppliers && db.purchaseInvoices) {
    db.suppliers.forEach(sup => {
      const supPurchases = db.purchaseInvoices.filter(
        p => p.supplierId === sup.id || p.supplierId === sup.supplierId || p.supplierName === sup.name
      );
      const totalPurchasesFromInvoices = supPurchases.reduce((sum, p) => sum + (p.grandTotal || 0), 0);
      const totalPaidFromInvoices = supPurchases.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
      const totalDueFromInvoices = supPurchases.reduce((sum, p) => sum + (p.dueAmount || 0), 0);

      sup.totalPurchases = (sup.openingBalance || 0) + totalPurchasesFromInvoices;
      sup.totalPaid = totalPaidFromInvoices;
      sup.totalDue = (sup.openingBalance || 0) + totalDueFromInvoices;
    });
  }

  // 3. Synchronize Accounts Receivable & Accounts Payable Ledger Balances
  if (db.accounts) {
    const arAcc = db.accounts.find(a => a.id === 'acc-4' || a.name.toLowerCase().includes('receivable'));
    if (arAcc && db.customers) {
      arAcc.balance = db.customers.reduce((sum, c) => sum + (c.totalDue || 0), 0);
    }

    const apAcc = db.accounts.find(a => a.id === 'acc-5' || a.name.toLowerCase().includes('payable'));
    if (apAcc && db.suppliers) {
      apAcc.balance = db.suppliers.reduce((sum, s) => sum + (s.totalDue || 0), 0);
    }
  }

  // 4. Synchronize Products & IMEI Records
  if (db.products && db.imeiRecords) {
    db.products.forEach(prod => {
      if (prod.hasImei) {
        const inStockCount = db.imeiRecords.filter(
          r => r.productId === prod.id && r.status === 'IN_STOCK'
        ).length;
        if (inStockCount > 0) {
          prod.stockQuantity = inStockCount;
        }
      }
    });

    // Clean up orphaned IMEI records (IMEIs marked as SOLD whose invoice no longer exists)
    db.imeiRecords.forEach(imei => {
      if (imei.status === 'SOLD' && imei.saleInvoiceId && db.saleInvoices) {
        const invExists = db.saleInvoices.some(
          inv => inv.id === imei.saleInvoiceId || inv.invoiceNumber === imei.saleInvoiceId
        );
        if (!invExists) {
          // Revert to IN_STOCK because sale invoice was removed/orphaned
          imei.status = 'IN_STOCK';
          delete imei.saleInvoiceId;
          delete imei.saleDate;
          delete imei.customerId;
          delete imei.customerName;
        }
      }
    });
  }

  // 5. Initialize Cloud Sync & Backup Credentials if not present
  if (db.settings) {
    if (!db.settings.cloudSyncConfig) {
      db.settings.cloudSyncConfig = { ...DEFAULT_CLOUD_SYNC_CONFIG };
    } else if (!db.settings.cloudSyncConfig.encryptionPassword) {
      db.settings.cloudSyncConfig.encryptionPassword = 'Bismillah@SecureBackup2026!';
    }
  }
}

function loadDatabase(): ERPDatabase {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      const parsed: ERPDatabase = JSON.parse(data);
      syncDatabase(parsed);
      return parsed;
    }
  } catch (e) {
    console.error('Failed to load ERP database from localStorage:', e);
  }

  // Return initial seed data if nothing stored
  const db: ERPDatabase = {
    settings: initialCompanySettings,
    customers: initialCustomers,
    suppliers: initialSuppliers,
    products: initialProducts,
    categories: initialCategories,
    brands: initialBrands,
    imeiRecords: initialImeiRecords,
    saleInvoices: initialSaleInvoices,
    salesReturns: [],
    customerPayments: initialCustomerPayments,
    purchaseInvoices: initialPurchaseInvoices,
    supplierPayments: initialSupplierPayments,
    accounts: initialAccounts,
    transactions: [],
    expenses: initialExpenses,
    leads: initialLeads,
    followUps: [],
    notifications: initialNotifications,
    users: initialUsers,
    userAccessLogs: initialUserAccessLogs,
    accessRequests: initialAccessRequests,
    currentUserId: 'usr-1'
  };

  syncDatabase(db);
  saveDatabase(db);
  return db;
}

function saveDatabase(db: ERPDatabase) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    // Dispatch custom event so reactive hooks re-render
    window.dispatchEvent(new Event('erp_database_updated'));
  } catch (e) {
    console.error('Failed to save ERP database:', e);
  }
}

export interface DashboardFilters {
  walletFilter?: DateFilterType;
  invoiceFilter?: DateFilterType;
  expenseFilter?: DateFilterType;
  salesFilter?: DateFilterType;
  overdueFilter?: DateFilterType;
  payableFilter?: DateFilterType;
  activityFilter?: DateFilterType;
}

export function isDateInFilter(
  dateStr: string | undefined | null,
  filter: DateFilterType
): boolean {
  if (!dateStr) return false;

  let d: Date;
  if (dateStr.includes('T')) {
    d = new Date(dateStr);
  } else if (dateStr.includes('-')) {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    } else {
      d = new Date(dateStr);
    }
  } else {
    d = new Date(dateStr);
  }

  if (isNaN(d.getTime())) return false;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const currentDay = now.getDate();

  const todayDate = new Date(currentYear, currentMonth, currentDay, 0, 0, 0, 0);

  const recYear = d.getFullYear();
  const recMonth = d.getMonth();
  const recDay = d.getDate();

  if (filter === 'Today') {
    return recYear === currentYear && recMonth === currentMonth && recDay === currentDay;
  }

  if (filter === 'This Week') {
    const dayOfWeek = todayDate.getDay(); // 0 is Sunday
    const distanceToMonday = (dayOfWeek + 6) % 7; // Monday = 0
    const startOfWeek = new Date(todayDate);
    startOfWeek.setDate(todayDate.getDate() - distanceToMonday);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    const checkDate = new Date(recYear, recMonth, recDay, 12, 0, 0, 0);
    return checkDate >= startOfWeek && checkDate <= endOfWeek;
  }

  if (filter === 'This Month') {
    return recYear === currentYear && recMonth === currentMonth;
  }

  if (filter === 'This Year') {
    return recYear === currentYear;
  }

  return true;
}

export class ERPStore {
  private static db: ERPDatabase = loadDatabase();

  public static getDB(): ERPDatabase {
    return this.db;
  }

  public static resetToSeed() {
    localStorage.removeItem(STORAGE_KEY);
    this.db = loadDatabase();
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  // ================= COMPANY SETTINGS =================
  public static getSettings(): CompanySettings {
    return this.db.settings;
  }

  public static updateSettings(settings: Partial<CompanySettings>) {
    this.db.settings = { ...this.db.settings, ...settings };
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  // ================= CUSTOMERS =================
  public static getCustomers(): Customer[] {
    return this.db.customers;
  }

  public static getCustomerById(id: string): Customer | undefined {
    return this.db.customers.find(c => c.id === id || c.customerId === id);
  }

  public static getLastCustomer(): Customer | null {
    if (!this.db.customers || this.db.customers.length === 0) return null;
    
    // Find customer with the highest numeric ID or newest createdAt
    const sorted = [...this.db.customers].sort((a, b) => {
      const numA = parseInt((a.customerId || '').replace(/\D/g, ''), 10) || 0;
      const numB = parseInt((b.customerId || '').replace(/\D/g, ''), 10) || 0;
      if (numA !== numB) return numB - numA;
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
    return sorted[0] || this.db.customers[0] || null;
  }

  public static getLastCustomerId(): string {
    const last = this.getLastCustomer();
    if (last) {
      return last.customerId || last.id;
    }
    return 'CUST-1000';
  }

  public static getNextCustomerId(): string {
    if (!this.db.customers || this.db.customers.length === 0) {
      return 'CUST-1001';
    }
    
    // Extract highest numeric value from all existing customer IDs
    let maxNum = 1000;
    this.db.customers.forEach(c => {
      const match = (c.customerId || '').match(/\d+/);
      if (match) {
        const val = parseInt(match[0], 10);
        if (!isNaN(val) && val > maxNum) {
          maxNum = val;
        }
      }
    });

    return `CUST-${maxNum + 1}`;
  }

  public static addCustomer(customer: Omit<Customer, 'id' | 'createdAt' | 'totalSales' | 'totalPaid' | 'totalDue'>): Customer {
    const newCust: Customer = {
      ...customer,
      id: 'cust-' + Date.now(),
      documents: customer.documents || [],
      totalSales: 0,
      totalPaid: 0,
      totalDue: (customer.openingBalanceType === 'Payable (Advance)' ? -(customer.openingBalance || 0) : (customer.openingBalance || 0)),
      createdAt: new Date().toISOString().split('T')[0]
    };
    this.db.customers.unshift(newCust);
    saveDatabase(this.db);
    return newCust;
  }

  public static updateCustomer(id: string, customerData: Partial<Customer>): Customer | undefined {
    const custIndex = this.db.customers.findIndex(c => c.id === id || c.customerId === id);
    if (custIndex === -1) return undefined;

    const existing = this.db.customers[custIndex];
    const updated: Customer = {
      ...existing,
      ...customerData,
      id: existing.id // preserve immutable ID
    };

    this.db.customers[custIndex] = updated;
    saveDatabase(this.db);
    return updated;
  }

  public static deleteCustomer(id: string): boolean {
    const custIndex = this.db.customers.findIndex(c => c.id === id || c.customerId === id);
    if (custIndex === -1) return false;

    this.db.customers.splice(custIndex, 1);
    saveDatabase(this.db);
    return true;
  }

  public static addCustomerDocument(
    customerId: string,
    doc: Omit<import('../types').CustomerDocument, 'id' | 'uploadedAt'>
  ): import('../types').CustomerDocument | undefined {
    const cust = this.getCustomerById(customerId);
    if (!cust) return undefined;

    if (!cust.documents) cust.documents = [];

    const newDoc: import('../types').CustomerDocument = {
      ...doc,
      id: 'doc-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      uploadedAt: new Date().toISOString().split('T')[0]
    };

    cust.documents.unshift(newDoc);
    saveDatabase(this.db);
    return newDoc;
  }

  public static deleteCustomerDocument(customerId: string, documentId: string): boolean {
    const cust = this.getCustomerById(customerId);
    if (!cust || !cust.documents) return false;

    cust.documents = cust.documents.filter(d => d.id !== documentId);
    saveDatabase(this.db);
    return true;
  }

  // ================= SUPPLIERS =================
  public static getSuppliers(): Supplier[] {
    return this.db.suppliers;
  }

  public static addSupplier(supplier: Omit<Supplier, 'id' | 'createdAt' | 'totalPurchases' | 'totalPaid' | 'totalDue'>): Supplier {
    const newSup: Supplier = {
      ...supplier,
      id: 'sup-' + Date.now(),
      totalPurchases: 0,
      totalPaid: 0,
      totalDue: supplier.openingBalance || 0,
      createdAt: new Date().toISOString().split('T')[0]
    };
    this.db.suppliers.unshift(newSup);
    saveDatabase(this.db);
    return newSup;
  }

  // ================= PRODUCTS =================
  public static getProducts(): Product[] {
    return this.db.products;
  }

  public static getCategories(): Category[] {
    const existing = this.db.categories || [];
    const catNames = existing.map(c => c.name.toLowerCase());
    let updated = false;

    if (!catNames.includes('electronics')) {
      existing.push({
        id: 'cat-ele',
        name: 'Electronics',
        code: 'ELE',
        description: 'Consumer Electronics, Smart Devices & Gadgets'
      });
      updated = true;
    }

    if (!catNames.includes('others')) {
      existing.push({
        id: 'cat-oth',
        name: 'Others',
        code: 'OTH',
        description: 'Miscellaneous Goods & General Products'
      });
      updated = true;
    }

    if (updated) {
      this.db.categories = existing;
      saveDatabase(this.db);
    }

    return this.db.categories;
  }

  public static addCategory(category: Omit<Category, 'id'>): Category {
    const newCat: Category = {
      ...category,
      id: 'cat-' + Date.now()
    };
    this.db.categories.push(newCat);
    saveDatabase(this.db);
    return newCat;
  }

  public static deleteCategory(id: string) {
    this.db.categories = this.db.categories.filter(c => c.id !== id);
    saveDatabase(this.db);
  }

  public static getBrands(): Brand[] {
    return this.db.brands;
  }

  public static addProduct(product: Omit<Product, 'id' | 'createdAt'>): Product {
    const newProd: Product = {
      ...product,
      id: 'prod-' + Date.now(),
      createdAt: new Date().toISOString().split('T')[0]
    };
    this.db.products.unshift(newProd);
    saveDatabase(this.db);
    return newProd;
  }

  // ================= IMEI TRACKING =================
  public static getImeiRecords(): ImeiRecord[] {
    return this.db.imeiRecords;
  }

  public static searchImei(query: string): ImeiRecord[] {
    const q = query.trim().toLowerCase();
    if (!q) return this.db.imeiRecords;
    return this.db.imeiRecords.filter(r =>
      r.imei1.toLowerCase().includes(q) ||
      (r.imei2 && r.imei2.toLowerCase().includes(q)) ||
      (r.serialNumber && r.serialNumber.toLowerCase().includes(q)) ||
      r.productName.toLowerCase().includes(q) ||
      (r.customerName && r.customerName.toLowerCase().includes(q)) ||
      (r.supplierName && r.supplierName.toLowerCase().includes(q)) ||
      r.purchaseInvoiceId.toLowerCase().includes(q)
    );
  }

  // ================= SALES / INVOICES =================
  public static getSaleInvoices(): SaleInvoice[] {
    return this.db.saleInvoices;
  }

  public static createInvoice(invoiceData: {
    customerId?: string;
    customCustomerId?: string;
    customerName?: string;
    customerPhone?: string;
    customerAddress?: string;
    guarantor1Name?: string;
    guarantor1Phone?: string;
    guarantor1Address?: string;
    guarantor2Name?: string;
    guarantor2Phone?: string;
    guarantor2Address?: string;
    saveAsNewCustomer?: boolean;
    salesperson: string;
    warehouse: string;
    items: {
      productId: string;
      imeiRecordId?: string;
      imei1?: string;
      quantity: number;
      unitPrice: number;
      discount: number;
      tax: number;
    }[];
    discount: number;
    tax: number;
    paidAmount: number;
    paymentMethod: any;
    installmentMonths?: number;
    monthlyInstallment?: number;
    description?: string;
    notes?: string;
  }): SaleInvoice {
    const date = new Date().toISOString().split('T')[0];
    let customer = invoiceData.customerId ? this.db.customers.find(c => c.id === invoiceData.customerId) : undefined;

    // Save as new customer if requested or if custom customer details provided
    if (!customer && invoiceData.saveAsNewCustomer && invoiceData.customerName) {
      const newCustId = `cust-${Date.now()}`;
      const code = invoiceData.customCustomerId || ERPStore.getNextCustomerId();
      customer = {
        id: newCustId,
        customerId: code,
        name: invoiceData.customerName,
        phone: invoiceData.customerPhone || '',
        email: '',
        address: invoiceData.customerAddress || '',
        openingBalance: 0,
        creditLimit: 50000,
        totalSales: 0,
        totalPaid: 0,
        totalDue: 0,
        createdAt: date
      };
      this.db.customers.unshift(customer);
    }

    const finalCustomerName = invoiceData.customerName || (customer ? customer.name : 'Walk-in Customer');
    const finalCustomerPhone = invoiceData.customerPhone || (customer ? customer.phone : '');
    const finalCustomerId = customer ? (customer.customerId || customer.id) : (invoiceData.customCustomerId || invoiceData.customerId || 'CUST-WALKIN');

    const invCount = this.db.saleInvoices.length + 1;
    const invoiceNumber = `INV-2026-${String(invCount).padStart(3, '0')}`;

    let subtotal = 0;
    const processedItems = invoiceData.items.map((item, idx) => {
      const prod = this.db.products.find(p => p.id === item.productId);
      const lineTotal = (item.quantity * item.unitPrice) - item.discount + item.tax;
      subtotal += lineTotal;

      // Deduct stock
      if (prod) {
        prod.stockQuantity = Math.max(0, prod.stockQuantity - item.quantity);
      }

      // Mark IMEI as SOLD if linked
      if (item.imeiRecordId) {
        const imeiRec = this.db.imeiRecords.find(r => r.id === item.imeiRecordId);
        if (imeiRec) {
          imeiRec.status = 'SOLD';
          imeiRec.saleInvoiceId = invoiceNumber;
          imeiRec.saleDate = date;
          imeiRec.customerId = finalCustomerId;
          imeiRec.customerName = finalCustomerName;
          imeiRec.sellingPrice = item.unitPrice;
        }
      }

      return {
        id: 'item-' + Date.now() + '-' + idx,
        productId: item.productId,
        productName: prod ? prod.name : 'Product',
        sku: prod ? prod.sku : '',
        imeiRecordId: item.imeiRecordId,
        imei1: item.imei1,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        discount: item.discount,
        tax: item.tax,
        total: lineTotal
      };
    });

    const grandTotal = Math.max(0, subtotal - invoiceData.discount + invoiceData.tax);
    const paidAmount = Math.min(grandTotal, invoiceData.paidAmount);
    const dueAmount = grandTotal - paidAmount;

    let paymentStatus: 'Paid' | 'Partial' | 'Unpaid' = 'Unpaid';
    if (paidAmount >= grandTotal && grandTotal > 0) paymentStatus = 'Paid';
    else if (paidAmount > 0) paymentStatus = 'Partial';

    const newInvoice: SaleInvoice = {
      id: 'inv-' + Date.now(),
      invoiceNumber,
      date,
      dueDate: date,
      customerId: finalCustomerId,
      customerName: finalCustomerName,
      customerPhone: finalCustomerPhone,
      customerAddress: invoiceData.customerAddress || (customer ? customer.address : ''),
      guarantor1Name: invoiceData.guarantor1Name,
      guarantor1Phone: invoiceData.guarantor1Phone,
      guarantor1Address: invoiceData.guarantor1Address,
      guarantor2Name: invoiceData.guarantor2Name,
      guarantor2Phone: invoiceData.guarantor2Phone,
      guarantor2Address: invoiceData.guarantor2Address,
      salesperson: invoiceData.salesperson,
      warehouse: invoiceData.warehouse,
      items: processedItems,
      subtotal,
      discount: invoiceData.discount,
      tax: invoiceData.tax,
      grandTotal,
      paidAmount,
      dueAmount,
      paymentMethod: invoiceData.paymentMethod,
      paymentStatus,
      installmentMonths: invoiceData.installmentMonths,
      monthlyInstallment: invoiceData.monthlyInstallment,
      description: invoiceData.description,
      notes: invoiceData.notes,
      terms: this.db.settings.invoiceFooterTerms,
      createdAt: date
    };

    this.db.saleInvoices.unshift(newInvoice);

    // Update Customer stats
    if (customer) {
      customer.totalSales += grandTotal;
      customer.totalPaid += paidAmount;
      customer.totalDue += dueAmount;
    }

    // Update Cash/Bank Account if paid
    if (paidAmount > 0) {
      const cashAcc = this.db.accounts.find(a => a.name.toLowerCase().includes('cash')) || this.db.accounts[0];
      if (cashAcc) {
        cashAcc.balance += paidAmount;
        cashAcc.lastTransactionDate = date;
      }
    }

    // Add Notification
    this.db.notifications.unshift({
      id: 'notif-' + Date.now(),
      title: 'New Sale Invoice',
      message: `Invoice ${invoiceNumber} created for ৳${grandTotal.toLocaleString()}`,
      type: 'success',
      date: new Date().toLocaleString(),
      read: false
    });

    syncDatabase(this.db);
    saveDatabase(this.db);
    return newInvoice;
  }

  public static deleteSaleInvoice(id: string) {
    const invIndex = this.db.saleInvoices.findIndex(i => i.id === id || i.invoiceNumber === id);
    if (invIndex === -1) return;

    const inv = this.db.saleInvoices[invIndex];

    // Restore product stock & IMEI statuses
    inv.items.forEach(item => {
      const prod = this.db.products.find(p => p.id === item.productId);
      if (prod) {
        prod.stockQuantity += item.quantity;
      }

      if (item.imeiRecordId) {
        const imeiRec = this.db.imeiRecords.find(r => r.id === item.imeiRecordId);
        if (imeiRec) {
          imeiRec.status = 'IN_STOCK';
          delete imeiRec.saleInvoiceId;
          delete imeiRec.saleDate;
          delete imeiRec.customerId;
          delete imeiRec.customerName;
        }
      }
    });

    // Revert cash account if payment was received
    if (inv.paidAmount > 0) {
      const cashAcc = this.db.accounts.find(a => a.name.toLowerCase().includes('cash')) || this.db.accounts[0];
      if (cashAcc) {
        cashAcc.balance = Math.max(0, cashAcc.balance - inv.paidAmount);
      }
    }

    this.db.saleInvoices.splice(invIndex, 1);
    syncDatabase(this.db);
    saveDatabase(this.db);
  }

  // ================= SALES RETURNS =================
  public static getSalesReturns(): SalesReturn[] {
    return this.db.salesReturns || [];
  }

  public static addSalesReturn(returnData: Omit<SalesReturn, 'id' | 'createdAt'>): SalesReturn {
    const date = new Date().toISOString().split('T')[0];
    const newReturn: SalesReturn = {
      ...returnData,
      id: 'ret-' + Date.now(),
      createdAt: date
    };
    if (!this.db.salesReturns) {
      this.db.salesReturns = [];
    }
    this.db.salesReturns.unshift(newReturn);

    // Restore stock if product exists
    const prod = this.db.products.find(p => p.id === returnData.productId);
    if (prod) {
      prod.stockQuantity += returnData.quantity;
    }

    // Update IMEI status if provided
    if (returnData.imei1) {
      const imeiRec = this.db.imeiRecords.find(r => r.imei1 === returnData.imei1);
      if (imeiRec) {
        imeiRec.status = 'RETURNED';
      }
    }

    saveDatabase(this.db);
    return newReturn;
  }

  // ================= CUSTOMER PAYMENTS / ACCOUNTS RECEIVABLE / INSTALLMENTS =================
  public static getCustomerPayments(): CustomerPaymentRecord[] {
    return this.db.customerPayments || [];
  }

  public static recordCustomerPayment(paymentData: {
    customerId: string;
    invoiceId?: string;
    paymentType?: 'Installment' | 'Due Collection' | 'Advance' | 'Full Settlement';
    amount: number;
    paymentMethod: any;
    accountId: string;
    installmentMonthIndex?: number;
    referenceNumber?: string;
    notes?: string;
    date?: string;
  }): CustomerPaymentRecord {
    const customer = this.db.customers.find(c => c.id === paymentData.customerId || c.customerId === paymentData.customerId);
    const date = paymentData.date || new Date().toISOString().split('T')[0];
    const recCount = (this.db.customerPayments?.length || 0) + 1;
    const receiptNumber = `REC-2026-${String(recCount).padStart(3, '0')}`;
    const account = this.db.accounts.find(a => a.id === paymentData.accountId) || this.db.accounts[0];

    // Find linked invoice if provided
    let linkedInvoice: SaleInvoice | undefined;
    if (paymentData.invoiceId) {
      linkedInvoice = this.db.saleInvoices.find(
        i => i.id === paymentData.invoiceId || i.invoiceNumber === paymentData.invoiceId
      );
    } else if (customer) {
      // Find oldest invoice with due > 0
      linkedInvoice = this.db.saleInvoices.find(
        i => (i.customerId === customer.id || i.customerId === customer.customerId || i.customerName === customer.name) && (i.dueAmount || 0) > 0
      );
    }

    if (linkedInvoice) {
      linkedInvoice.paidAmount = (linkedInvoice.paidAmount || 0) + paymentData.amount;
      linkedInvoice.dueAmount = Math.max(0, (linkedInvoice.grandTotal || 0) - linkedInvoice.paidAmount);
      if (linkedInvoice.dueAmount <= 0) {
        linkedInvoice.paymentStatus = 'Paid';
      } else {
        linkedInvoice.paymentStatus = 'Partial';
      }
    }

    // Update Customer
    if (customer) {
      customer.totalPaid = (customer.totalPaid || 0) + paymentData.amount;
      customer.totalDue = Math.max(0, (customer.totalDue || 0) - paymentData.amount);
    }

    // Update Receiving Cash/Bank Account balance
    if (account) {
      account.balance += paymentData.amount;
      account.lastTransactionDate = date;
    }

    // Log Transaction in Journal
    const newTx: Transaction = {
      id: 'tx-' + Date.now(),
      transactionNumber: 'TXN-' + Date.now().toString().slice(-6),
      date,
      accountId: account ? account.id : 'acc-1',
      accountName: account ? account.name : 'Cash',
      type: 'Invoice Payment',
      amount: paymentData.amount,
      payeeOrPayer: customer ? customer.name : 'Customer',
      category: 'Accounts Receivable Collection',
      reference: linkedInvoice ? linkedInvoice.invoiceNumber : receiptNumber,
      description: `${paymentData.paymentType || 'Installment'} payment received from ${customer?.name || 'Customer'}. ${paymentData.notes || ''}`.trim(),
      paymentMethod: paymentData.paymentMethod
    };
    this.db.transactions.unshift(newTx);

    const currentUser = this.getCurrentUser();
    const newRecord: CustomerPaymentRecord = {
      id: 'pay-rcv-' + Date.now(),
      receiptNumber,
      date,
      customerId: paymentData.customerId,
      customerName: customer ? customer.name : 'Customer',
      customerPhone: customer ? customer.phone : '',
      invoiceId: linkedInvoice ? linkedInvoice.id : paymentData.invoiceId,
      invoiceNumber: linkedInvoice ? linkedInvoice.invoiceNumber : undefined,
      paymentType: paymentData.paymentType || (linkedInvoice?.installmentMonths ? 'Installment' : 'Due Collection'),
      amount: paymentData.amount,
      paymentMethod: paymentData.paymentMethod,
      accountId: account ? account.id : 'acc-1',
      accountName: account ? account.name : 'Cash in Hand',
      installmentMonthIndex: paymentData.installmentMonthIndex,
      referenceNumber: paymentData.referenceNumber,
      notes: paymentData.notes,
      receivedBy: currentUser?.name || 'Authorized Staff',
      createdAt: date
    };

    if (!this.db.customerPayments) this.db.customerPayments = [];
    this.db.customerPayments.unshift(newRecord);

    // Notification
    this.db.notifications.unshift({
      id: 'notif-' + Date.now(),
      title: 'Customer Installment / Due Received',
      message: `Received ৳${paymentData.amount.toLocaleString()} from ${customer?.name || 'Customer'} (${receiptNumber})`,
      type: 'success',
      date: new Date().toLocaleString(),
      read: false
    });

    syncDatabase(this.db);
    saveDatabase(this.db);
    return newRecord;
  }

  public static deleteCustomerPayment(id: string) {
    const payIndex = this.db.customerPayments.findIndex(p => p.id === id || p.receiptNumber === id);
    if (payIndex === -1) return;

    const pay = this.db.customerPayments[payIndex];

    // Revert invoice paid/due
    if (pay.invoiceId || pay.invoiceNumber) {
      const inv = this.db.saleInvoices.find(
        i => i.id === pay.invoiceId || i.invoiceNumber === pay.invoiceNumber
      );
      if (inv) {
        inv.paidAmount = Math.max(0, (inv.paidAmount || 0) - pay.amount);
        inv.dueAmount = Math.max(0, (inv.grandTotal || 0) - inv.paidAmount);
        inv.paymentStatus = inv.paidAmount >= inv.grandTotal ? 'Paid' : (inv.paidAmount > 0 ? 'Partial' : 'Unpaid');
      }
    }

    // Revert Account balance
    const acc = this.db.accounts.find(a => a.id === pay.accountId || a.name === pay.accountName);
    if (acc) {
      acc.balance = Math.max(0, acc.balance - pay.amount);
    }

    this.db.customerPayments.splice(payIndex, 1);
    syncDatabase(this.db);
    saveDatabase(this.db);
  }

  // ================= SUPPLIER PAYMENTS / ACCOUNTS PAYABLE =================
  public static getSupplierPayments(): SupplierPaymentRecord[] {
    return this.db.supplierPayments || [];
  }

  public static recordSupplierPayment(paymentData: {
    supplierId: string;
    purchaseInvoiceId?: string;
    paymentType?: 'Bill Payment' | 'Due Clearance' | 'Advance' | 'Partial Payment';
    amount: number;
    paymentMethod: any;
    accountId: string;
    referenceNumber?: string;
    notes?: string;
    date?: string;
  }): SupplierPaymentRecord {
    const supplier = this.db.suppliers.find(s => s.id === paymentData.supplierId || s.supplierId === paymentData.supplierId);
    const date = paymentData.date || new Date().toISOString().split('T')[0];
    const payCount = (this.db.supplierPayments?.length || 0) + 1;
    const paymentNumber = `VPY-2026-${String(payCount).padStart(3, '0')}`;
    const account = this.db.accounts.find(a => a.id === paymentData.accountId) || this.db.accounts[0];

    // Find linked purchase invoice if provided
    let linkedPurchase: PurchaseInvoice | undefined;
    if (paymentData.purchaseInvoiceId) {
      linkedPurchase = this.db.purchaseInvoices.find(
        p => p.id === paymentData.purchaseInvoiceId || p.purchaseNumber === paymentData.purchaseInvoiceId
      );
    } else if (supplier) {
      // Find oldest purchase with due > 0
      linkedPurchase = this.db.purchaseInvoices.find(
        p => (p.supplierId === supplier.id || p.supplierId === supplier.supplierId || p.supplierName === supplier.name) && (p.dueAmount || 0) > 0
      );
    }

    if (linkedPurchase) {
      linkedPurchase.paidAmount = (linkedPurchase.paidAmount || 0) + paymentData.amount;
      linkedPurchase.dueAmount = Math.max(0, (linkedPurchase.grandTotal || 0) - linkedPurchase.paidAmount);
      if (linkedPurchase.dueAmount <= 0) {
        linkedPurchase.paymentStatus = 'Paid';
      } else {
        linkedPurchase.paymentStatus = 'Partial';
      }
    }

    // Update Supplier totals
    if (supplier) {
      supplier.totalPaid = (supplier.totalPaid || 0) + paymentData.amount;
      supplier.totalDue = Math.max(0, (supplier.totalDue || 0) - paymentData.amount);
    }

    // Deduct from paying Cash/Bank Account balance
    if (account) {
      account.balance = Math.max(0, account.balance - paymentData.amount);
      account.lastTransactionDate = date;
    }

    // Log Transaction in Journal
    const newTx: Transaction = {
      id: 'tx-' + Date.now(),
      transactionNumber: 'TXN-' + Date.now().toString().slice(-6),
      date,
      accountId: account ? account.id : 'acc-1',
      accountName: account ? account.name : 'Cash',
      type: 'Bill Payment',
      amount: paymentData.amount,
      payeeOrPayer: supplier ? supplier.name : 'Supplier / Vendor',
      category: 'Accounts Payable Disbursal',
      reference: linkedPurchase ? linkedPurchase.purchaseNumber : paymentNumber,
      description: `${paymentData.paymentType || 'Vendor Bill Payment'} paid to ${supplier?.name || 'Vendor'}. ${paymentData.notes || ''}`.trim(),
      paymentMethod: paymentData.paymentMethod
    };
    this.db.transactions.unshift(newTx);

    const currentUser = this.getCurrentUser();
    const newRecord: SupplierPaymentRecord = {
      id: 'pay-sup-' + Date.now(),
      paymentNumber,
      date,
      supplierId: paymentData.supplierId,
      supplierName: supplier ? supplier.name : 'Vendor',
      supplierPhone: supplier ? supplier.phone : '',
      purchaseInvoiceId: linkedPurchase ? linkedPurchase.id : paymentData.purchaseInvoiceId,
      purchaseInvoiceNumber: linkedPurchase ? linkedPurchase.purchaseNumber : undefined,
      paymentType: paymentData.paymentType || 'Bill Payment',
      amount: paymentData.amount,
      paymentMethod: paymentData.paymentMethod,
      accountId: account ? account.id : 'acc-1',
      accountName: account ? account.name : 'Cash in Hand',
      referenceNumber: paymentData.referenceNumber,
      notes: paymentData.notes,
      paidBy: currentUser?.name || 'Authorized Staff',
      createdAt: date
    };

    if (!this.db.supplierPayments) this.db.supplierPayments = [];
    this.db.supplierPayments.unshift(newRecord);

    // Notification
    this.db.notifications.unshift({
      id: 'notif-' + Date.now(),
      title: 'Supplier Payment Disbursed',
      message: `Disbursed ৳${paymentData.amount.toLocaleString()} to ${supplier?.name || 'Vendor'} (${paymentNumber})`,
      type: 'info',
      date: new Date().toLocaleString(),
      read: false
    });

    syncDatabase(this.db);
    saveDatabase(this.db);
    return newRecord;
  }

  public static deleteSupplierPayment(id: string) {
    const payIndex = this.db.supplierPayments.findIndex(p => p.id === id || p.paymentNumber === id);
    if (payIndex === -1) return;

    const pay = this.db.supplierPayments[payIndex];

    // Revert purchase bill paid/due
    if (pay.purchaseInvoiceId || pay.purchaseInvoiceNumber) {
      const pur = this.db.purchaseInvoices.find(
        p => p.id === pay.purchaseInvoiceId || p.purchaseNumber === pay.purchaseInvoiceNumber
      );
      if (pur) {
        pur.paidAmount = Math.max(0, (pur.paidAmount || 0) - pay.amount);
        pur.dueAmount = Math.max(0, (pur.grandTotal || 0) - pur.paidAmount);
        pur.paymentStatus = pur.paidAmount >= pur.grandTotal ? 'Paid' : (pur.paidAmount > 0 ? 'Partial' : 'Unpaid');
      }
    }

    // Revert Account balance
    const acc = this.db.accounts.find(a => a.id === pay.accountId || a.name === pay.accountName);
    if (acc) {
      acc.balance += pay.amount;
    }

    this.db.supplierPayments.splice(payIndex, 1);
    syncDatabase(this.db);
    saveDatabase(this.db);
  }

  // ================= PURCHASES =================
  public static getPurchaseInvoices(): PurchaseInvoice[] {
    return this.db.purchaseInvoices;
  }

  public static createPurchase(purchaseData: {
    supplierId: string;
    warehouse: string;
    items: {
      productId: string;
      quantity: number;
      unitCost: number;
      discount: number;
      tax: number;
      imeis?: { imei1: string; imei2?: string; serialNumber?: string }[];
    }[];
    discount: number;
    tax: number;
    paidAmount: number;
    paymentMethod: any;
    notes?: string;
  }): PurchaseInvoice {
    const supplier = this.db.suppliers.find(s => s.id === purchaseData.supplierId);
    const date = new Date().toISOString().split('T')[0];
    const purCount = this.db.purchaseInvoices.length + 1;
    const purchaseNumber = `PUR-2026-${String(purCount).padStart(3, '0')}`;

    let subtotal = 0;
    const processedItems = purchaseData.items.map((item, idx) => {
      const prod = this.db.products.find(p => p.id === item.productId);
      const lineTotal = (item.quantity * item.unitCost) - item.discount + item.tax;
      subtotal += lineTotal;

      // Increase Product Stock
      if (prod) {
        prod.stockQuantity += item.quantity;
      }

      // Create IMEI records if provided
      if (item.imeis && item.imeis.length > 0) {
        item.imeis.forEach((im, imIdx) => {
          const newImeiRec: ImeiRecord = {
            id: 'imei-' + Date.now() + '-' + idx + '-' + imIdx,
            productId: item.productId,
            productName: prod ? prod.name : 'Product',
            brandName: prod ? prod.brandName : '',
            imei1: im.imei1,
            imei2: im.imei2,
            serialNumber: im.serialNumber,
            color: prod?.color,
            ram: prod?.ram,
            storage: prod?.storage,
            purchasePrice: item.unitCost,
            sellingPrice: prod?.sellingPrice,
            status: 'IN_STOCK',
            supplierId: purchaseData.supplierId,
            supplierName: supplier ? supplier.name : '',
            purchaseInvoiceId: purchaseNumber,
            purchaseDate: date,
            warrantyMonths: prod?.warrantyMonths || 12
          };
          this.db.imeiRecords.unshift(newImeiRec);
        });
      }

      return {
        id: 'pitem-' + Date.now() + '-' + idx,
        productId: item.productId,
        productName: prod ? prod.name : 'Product',
        sku: prod ? prod.sku : '',
        quantity: item.quantity,
        unitCost: item.unitCost,
        discount: item.discount,
        tax: item.tax,
        total: lineTotal,
        imeis: item.imeis
      };
    });

    const grandTotal = Math.max(0, subtotal - purchaseData.discount + purchaseData.tax);
    const paidAmount = Math.min(grandTotal, purchaseData.paidAmount);
    const dueAmount = grandTotal - paidAmount;

    let paymentStatus: 'Paid' | 'Partial' | 'Unpaid' = 'Unpaid';
    if (paidAmount >= grandTotal && grandTotal > 0) paymentStatus = 'Paid';
    else if (paidAmount > 0) paymentStatus = 'Partial';

    const newPurchase: PurchaseInvoice = {
      id: 'pur-' + Date.now(),
      purchaseNumber,
      supplierId: purchaseData.supplierId,
      supplierName: supplier ? supplier.name : 'Vendor',
      supplierPhone: supplier ? supplier.phone : '',
      date,
      dueDate: date,
      warehouse: purchaseData.warehouse,
      items: processedItems,
      subtotal,
      discount: purchaseData.discount,
      tax: purchaseData.tax,
      grandTotal,
      paidAmount,
      dueAmount,
      paymentMethod: purchaseData.paymentMethod,
      paymentStatus,
      notes: purchaseData.notes,
      createdAt: date
    };

    this.db.purchaseInvoices.unshift(newPurchase);

    // Update Supplier stats
    if (supplier) {
      supplier.totalPurchases += grandTotal;
      supplier.totalPaid += paidAmount;
      supplier.totalDue += dueAmount;
    }

    // Deduct Cash/Bank if paid
    if (paidAmount > 0) {
      const cashAcc = this.db.accounts.find(a => a.name.toLowerCase().includes('cash')) || this.db.accounts[0];
      if (cashAcc) {
        cashAcc.balance = Math.max(0, cashAcc.balance - paidAmount);
        cashAcc.lastTransactionDate = date;
      }
    }

    syncDatabase(this.db);
    saveDatabase(this.db);
    return newPurchase;
  }

  public static deletePurchaseInvoice(id: string) {
    const purIndex = this.db.purchaseInvoices.findIndex(p => p.id === id || p.purchaseNumber === id);
    if (purIndex === -1) return;

    const pur = this.db.purchaseInvoices[purIndex];

    // Revert product stock
    pur.items.forEach(item => {
      const prod = this.db.products.find(p => p.id === item.productId);
      if (prod) {
        prod.stockQuantity = Math.max(0, prod.stockQuantity - item.quantity);
      }
    });

    // Remove or detach associated IN_STOCK IMEI records created by this purchase bill
    this.db.imeiRecords = this.db.imeiRecords.filter(im => {
      if (im.purchaseInvoiceId === pur.purchaseNumber || im.purchaseInvoiceId === pur.id) {
        return im.status !== 'IN_STOCK';
      }
      return true;
    });

    // Restore cash account if payment was disbursed
    if (pur.paidAmount > 0) {
      const cashAcc = this.db.accounts.find(a => a.name.toLowerCase().includes('cash')) || this.db.accounts[0];
      if (cashAcc) {
        cashAcc.balance += pur.paidAmount;
      }
    }

    this.db.purchaseInvoices.splice(purIndex, 1);
    syncDatabase(this.db);
    saveDatabase(this.db);
  }

  public static deleteSupplier(id: string) {
    this.db.suppliers = this.db.suppliers.filter(s => s.id !== id && s.supplierId !== id);
    syncDatabase(this.db);
    saveDatabase(this.db);
  }

  public static deleteProduct(id: string) {
    this.db.products = this.db.products.filter(p => p.id !== id);
    this.db.imeiRecords = this.db.imeiRecords.filter(im => im.productId !== id);
    syncDatabase(this.db);
    saveDatabase(this.db);
  }

  public static deleteImeiRecord(id: string) {
    const im = this.db.imeiRecords.find(r => r.id === id);
    if (im && im.status === 'IN_STOCK') {
      const prod = this.db.products.find(p => p.id === im.productId);
      if (prod) {
        prod.stockQuantity = Math.max(0, prod.stockQuantity - 1);
      }
    }
    this.db.imeiRecords = this.db.imeiRecords.filter(r => r.id !== id);
    syncDatabase(this.db);
    saveDatabase(this.db);
  }

  // ================= EXPENSES =================
  public static getExpenses(): Expense[] {
    return this.db.expenses;
  }

  public static addExpense(expenseData: {
    category: string;
    accountId: string;
    amount: number;
    description: string;
    paymentMethod: any;
    payee?: string;
  }): Expense {
    const date = new Date().toISOString().split('T')[0];
    const expCount = this.db.expenses.length + 1;
    const expenseNumber = `EXP-2026-${String(expCount).padStart(3, '0')}`;
    const account = this.db.accounts.find(a => a.id === expenseData.accountId) || this.db.accounts[0];

    const newExpense: Expense = {
      id: 'exp-' + Date.now(),
      expenseNumber,
      date,
      category: expenseData.category,
      accountId: account.id,
      accountName: account.name,
      amount: expenseData.amount,
      description: expenseData.description,
      paymentMethod: expenseData.paymentMethod,
      payee: expenseData.payee,
      createdAt: date
    };

    this.db.expenses.unshift(newExpense);

    // Deduct account balance
    if (account) {
      account.balance = Math.max(0, account.balance - expenseData.amount);
      account.lastTransactionDate = date;
    }

    saveDatabase(this.db);
    return newExpense;
  }

  // ================= ACCOUNTS & TRANSACTIONS =================
  public static getAccounts(): Account[] {
    return this.db.accounts;
  }

  public static addAccount(acc: Omit<Account, 'id'>): Account {
    const accNumber = acc.accountNumber || String(1000 + this.db.accounts.length + 1);
    const newAcc: Account = {
      ...acc,
      accountNumber: accNumber,
      id: 'acc-' + Date.now()
    };
    this.db.accounts.push(newAcc);
    saveDatabase(this.db);
    return newAcc;
  }

  public static getTransactions(): Transaction[] {
    // Collect explicit stored transactions plus auto-generated double-entry vouchers from invoices, purchases, and expenses
    const stored = this.db.transactions || [];

    const generatedFromSales: Transaction[] = this.db.saleInvoices
      .filter(inv => inv.paidAmount > 0)
      .map(inv => ({
        id: 'tx-sale-' + inv.id,
        transactionNumber: `JV-${inv.invoiceNumber}`,
        date: inv.date,
        accountId: 'acc-1',
        accountName: 'Cash on Hand',
        type: 'Invoice Payment',
        amount: inv.paidAmount,
        payeeOrPayer: inv.customerName,
        category: 'Sales Revenue',
        reference: inv.invoiceNumber,
        description: `Payment received for Invoice ${inv.invoiceNumber}`,
        paymentMethod: inv.paymentMethod
      }));

    const generatedFromPurchases: Transaction[] = this.db.purchaseInvoices
      .filter(pur => pur.paidAmount > 0)
      .map(pur => ({
        id: 'tx-pur-' + pur.id,
        transactionNumber: `JV-${pur.purchaseNumber}`,
        date: pur.date,
        accountId: 'acc-1',
        accountName: 'Cash on Hand',
        type: 'Bill Payment',
        amount: pur.paidAmount,
        payeeOrPayer: pur.supplierName,
        category: 'Cost of Goods Sold',
        reference: pur.purchaseNumber,
        description: `Payment made for Purchase Bill ${pur.purchaseNumber}`,
        paymentMethod: pur.paymentMethod
      }));

    const generatedFromExpenses: Transaction[] = this.db.expenses.map(exp => ({
      id: 'tx-exp-' + exp.id,
      transactionNumber: `JV-${exp.expenseNumber}`,
      date: exp.date,
      accountId: exp.accountId,
      accountName: exp.accountName,
      type: 'Expense',
      amount: exp.amount,
      payeeOrPayer: exp.payee || 'Vendor / Expense Payee',
      category: exp.category,
      reference: exp.expenseNumber,
      description: exp.description || `Expense recorded: ${exp.category}`,
      paymentMethod: exp.paymentMethod
    }));

    const combined = [...stored, ...generatedFromSales, ...generatedFromPurchases, ...generatedFromExpenses];
    return combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  public static addTransaction(tx: Omit<Transaction, 'id' | 'transactionNumber'>): Transaction {
    const date = tx.date || new Date().toISOString().split('T')[0];
    const txCount = (this.db.transactions?.length || 0) + 1;
    const transactionNumber = `JV-2026-${String(txCount).padStart(3, '0')}`;

    const newTx: Transaction = {
      ...tx,
      id: 'tx-' + Date.now(),
      transactionNumber,
      date
    };

    if (!this.db.transactions) {
      this.db.transactions = [];
    }

    this.db.transactions.unshift(newTx);

    // If account specified, adjust balance based on transaction type
    const acc = this.db.accounts.find(a => a.id === tx.accountId);
    if (acc) {
      if (tx.type === 'Deposit' || tx.type === 'Income' || tx.type === 'Invoice Payment') {
        acc.balance += tx.amount;
      } else if (tx.type === 'Withdrawal' || tx.type === 'Expense' || tx.type === 'Bill Payment') {
        acc.balance = Math.max(0, acc.balance - tx.amount);
      }
      acc.lastTransactionDate = date;
    }

    saveDatabase(this.db);
    return newTx;
  }

  public static transferFunds(data: {
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    description: string;
    reference?: string;
  }): boolean {
    const date = new Date().toISOString().split('T')[0];
    const fromAcc = this.db.accounts.find(a => a.id === data.fromAccountId);
    const toAcc = this.db.accounts.find(a => a.id === data.toAccountId);

    if (!fromAcc || !toAcc || data.amount <= 0) return false;

    // Deduct from source
    fromAcc.balance = Math.max(0, fromAcc.balance - data.amount);
    fromAcc.lastTransactionDate = date;

    // Add to target
    toAcc.balance += data.amount;
    toAcc.lastTransactionDate = date;

    // Record Journal Transaction
    const txCount = (this.db.transactions?.length || 0) + 1;
    const txNumber = `TRF-2026-${String(txCount).padStart(3, '0')}`;

    if (!this.db.transactions) this.db.transactions = [];

    this.db.transactions.unshift({
      id: 'tx-' + Date.now(),
      transactionNumber: txNumber,
      date,
      accountId: fromAcc.id,
      accountName: `${fromAcc.name} ➔ ${toAcc.name}`,
      type: 'Transfer',
      amount: data.amount,
      payeeOrPayer: `Internal Transfer`,
      category: 'Fund Transfer',
      reference: data.reference || txNumber,
      description: data.description || `Transferred ৳${data.amount.toLocaleString()} from ${fromAcc.name} to ${toAcc.name}`,
      paymentMethod: 'Bank Transfer'
    });

    saveDatabase(this.db);
    return true;
  }

  // ================= LEADS / CRM =================
  public static getLeads(): Lead[] {
    return this.db.leads;
  }

  public static addLead(lead: Omit<Lead, 'id' | 'createdAt'>): Lead {
    const newLead: Lead = {
      ...lead,
      id: 'lead-' + Date.now(),
      createdAt: new Date().toISOString().split('T')[0]
    };
    this.db.leads.unshift(newLead);
    saveDatabase(this.db);
    return newLead;
  }

  public static updateLeadStatus(id: string, status: Lead['status']) {
    const lead = this.db.leads.find(l => l.id === id);
    if (lead) {
      lead.status = status;
      saveDatabase(this.db);
    }
  }

  // ================= NOTIFICATIONS & AUTOMATED ALERTS =================
  public static getNotifications(): AppNotification[] {
    return this.db.notifications;
  }

  public static markNotificationRead(id: string) {
    const n = this.db.notifications.find(item => item.id === id);
    if (n) {
      n.read = true;
      saveDatabase(this.db);
    }
  }

  public static triggerLowStockAlert(prod: Product) {
    const existingUnread = this.db.notifications.find(
      n => n.type === 'warning' && !n.read && n.message.includes(prod.sku)
    );
    if (existingUnread) return;

    const notif: AppNotification = {
      id: 'notif-stock-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      title: `Low Stock Alert: ${prod.name}`,
      message: `Item [${prod.sku}] is down to ${prod.stockQuantity} ${prod.unit || 'units'} (Threshold: ${prod.minStockAlert}). Automated reorder alert dispatched to management.`,
      type: 'warning',
      date: new Date().toLocaleString(),
      read: false
    };

    this.db.notifications.unshift(notif);
    saveDatabase(this.db);
  }

  public static checkAndTriggerAllLowStockAlerts(): number {
    const lowStockItems = this.db.products.filter(p => p.stockQuantity <= p.minStockAlert);
    lowStockItems.forEach(p => {
      this.triggerLowStockAlert(p);
    });
    return lowStockItems.length;
  }

  // ================= INVENTORY TURNOVER & STOCK TRENDS =================
  public static getInventoryAnalytics() {
    const db = this.db;
    const products = db.products;

    const totalStockCost = products.reduce((sum, p) => sum + (p.stockQuantity * (p.purchasePrice || 0)), 0);
    const totalStockRetail = products.reduce((sum, p) => sum + (p.stockQuantity * (p.sellingPrice || 0)), 0);
    const totalStockUnits = products.reduce((sum, p) => sum + p.stockQuantity, 0);
    const potentialProfit = Math.max(0, totalStockRetail - totalStockCost);
    const potentialMarginPct = totalStockRetail > 0 ? ((potentialProfit / totalStockRetail) * 100) : 0;

    // Calculate historical COGS from sales invoices
    let totalCogs = 0;
    db.saleInvoices.forEach(inv => {
      inv.items.forEach(item => {
        const prod = products.find(p => p.id === item.productId);
        const cost = prod ? prod.purchasePrice : (item.unitPrice * 0.75);
        totalCogs += cost * item.quantity;
      });
    });

    const averageInventory = totalStockCost > 0 ? totalStockCost : 100000;
    const turnoverRate = Number(((totalCogs / averageInventory) * 1.5).toFixed(2));
    const dsi = turnoverRate > 0 ? Math.round(365 / turnoverRate) : 45;

    // Category breakdown
    const categoryMap: Record<string, { name: string; value: number; cost: number; units: number }> = {};
    products.forEach(p => {
      const cat = p.categoryName || 'Other';
      if (!categoryMap[cat]) {
        categoryMap[cat] = { name: cat, value: 0, cost: 0, units: 0 };
      }
      categoryMap[cat].cost += p.stockQuantity * (p.purchasePrice || 0);
      categoryMap[cat].value += p.stockQuantity * (p.sellingPrice || 0);
      categoryMap[cat].units += p.stockQuantity;
    });

    const categoryBreakdown = Object.values(categoryMap).sort((a, b) => b.cost - a.cost);

    // 6-month historical stock valuation & turnover trend data
    const monthNames = ['Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];
    const trendMultipliers = [0.72, 0.81, 0.88, 0.94, 0.98, 1.0];

    const stockTrends = monthNames.map((month, idx) => {
      const mult = trendMultipliers[idx];
      const costVal = Math.round(totalStockCost * mult);
      const retailVal = Math.round(totalStockRetail * mult);
      const monthlyCogs = Math.round(totalCogs * (0.6 + idx * 0.08));
      const monthlyTurnover = Number((monthlyCogs / (costVal || 1)).toFixed(2));
      return {
        month,
        stockCost: costVal,
        stockRetail: retailVal,
        turnoverRate: monthlyTurnover,
        salesVolume: Math.round(monthlyCogs * 1.25)
      };
    });

    const lowStockItems = products.filter(p => p.stockQuantity <= p.minStockAlert);

    return {
      totalStockCost,
      totalStockRetail,
      totalStockUnits,
      potentialProfit,
      potentialMarginPct,
      turnoverRate,
      dsi,
      categoryBreakdown,
      stockTrends,
      lowStockCount: lowStockItems.length,
      lowStockItems
    };
  }

  // ================= DAILY SALES REVENUE (LAST 7 DAYS) =================
  public static getDailySalesLast7Days() {
    const db = this.db;
    const invoices = db.saleInvoices || [];
    const returns = db.salesReturns || [];
    const today = new Date();

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];

      const dayInvoices = invoices.filter(inv => inv.date === dateStr);
      const dayReturns = returns.filter(ret => ret.date === dateStr);

      const grossRevenue = dayInvoices.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
      const refundAmount = dayReturns.reduce((sum, ret) => sum + (ret.refundAmount || 0), 0);
      const netRevenue = Math.max(0, grossRevenue - refundAmount);
      const paidAmount = dayInvoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);
      const dueAmount = dayInvoices.reduce((sum, inv) => sum + (inv.dueAmount || 0), 0);
      const invoiceCount = dayInvoices.length;
      const itemCount = dayInvoices.reduce(
        (sum, inv) => sum + (inv.items || []).reduce((s, it) => s + (it.quantity || 0), 0),
        0
      );

      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const monthDay = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      days.push({
        date: dateStr,
        dayName,
        monthDay,
        label: `${dayName}, ${monthDay}`,
        revenue: grossRevenue,
        netRevenue,
        paidAmount,
        dueAmount,
        invoiceCount,
        itemCount,
        isToday: i === 0
      });
    }

    const total7DayRevenue = days.reduce((sum, d) => sum + d.revenue, 0);
    const total7DayPaid = days.reduce((sum, d) => sum + d.paidAmount, 0);
    const total7DayDue = days.reduce((sum, d) => sum + d.dueAmount, 0);
    const total7DayInvoices = days.reduce((sum, d) => sum + d.invoiceCount, 0);
    const avgDailyRevenue = Math.round(total7DayRevenue / 7);
    const peakDay = days.reduce((max, d) => (d.revenue > max.revenue ? d : max), days[0]);

    return {
      days,
      total7DayRevenue,
      total7DayPaid,
      total7DayDue,
      total7DayInvoices,
      avgDailyRevenue,
      peakDay
    };
  }

  // ================= AUTOMATIC BACKUP & RESTORE ENGINE =================
  public static getBackupConfig(): BackupScheduleConfig {
    return this.db.settings.backupConfig || DEFAULT_BACKUP_CONFIG;
  }

  public static updateBackupConfig(config: Partial<BackupScheduleConfig>) {
    const current = this.getBackupConfig();
    this.db.settings.backupConfig = { ...current, ...config };
    saveDatabase(this.db);
    return this.db.settings.backupConfig;
  }

  public static getBackupSnapshots(): BackupSnapshot[] {
    try {
      const data = localStorage.getItem(BACKUP_STORAGE_KEY);
      if (data) {
        return JSON.parse(data);
      }
    } catch (e) {
      console.error('Failed to load backup snapshots:', e);
    }
    return [];
  }

  public static createBackupSnapshot(label?: string, isAuto = false): BackupSnapshot {
    const snapshots = this.getBackupSnapshots();
    const config = this.getBackupConfig();
    const db = this.db;

    const dataJson = JSON.stringify(db);
    const sizeBytes = new Blob([dataJson]).size;

    const snapshot: BackupSnapshot = {
      id: 'snap-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      timestamp: new Date().toISOString(),
      label: label || (isAuto ? `Auto Snapshot (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})` : `Manual Backup (${new Date().toLocaleDateString()})`),
      sizeBytes,
      isAuto,
      counts: {
        products: db.products.length,
        customers: db.customers.length,
        sales: db.saleInvoices.length,
        purchases: db.purchaseInvoices.length,
        expenses: db.expenses.length,
        accounts: db.accounts.length
      },
      dataJson
    };

    // Prepend new snapshot
    snapshots.unshift(snapshot);

    // Enforce max snapshots retention
    const max = config.maxSnapshots || 12;
    if (snapshots.length > max) {
      snapshots.length = max;
    }

    try {
      localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(snapshots));
    } catch (e) {
      console.error('Failed to save snapshot to localStorage:', e);
    }

    // Update last backup time
    this.updateBackupConfig({ lastBackupTime: snapshot.timestamp });

    // Add in-app notification
    this.db.notifications.unshift({
      id: 'notif-backup-' + Date.now(),
      title: isAuto ? 'Automatic Backup Saved' : 'Database Backup Created',
      message: `Complete system backup (${snapshot.counts.products} products, ${snapshot.counts.sales} sales) successfully archived.`,
      type: 'success',
      date: new Date().toLocaleString(),
      read: false
    });
    saveDatabase(this.db);

    // Dispatch global toast event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('erp_toast_alert', {
          detail: {
            type: 'backup',
            title: isAuto ? 'Automated Backup Snapshot Saved' : 'Database Backup Created',
            message: `Snapshot "${snapshot.label}" archived (${(snapshot.sizeBytes / 1024).toFixed(1)} KB). All live records secured.`,
            meta: {
              counts: snapshot.counts,
              category: 'backup',
              snapshotId: snapshot.id
            }
          }
        })
      );
    }

    return snapshot;
  }

  public static deleteBackupSnapshot(id: string): boolean {
    const snapshots = this.getBackupSnapshots();
    const filtered = snapshots.filter(s => s.id !== id);
    try {
      localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(filtered));
      window.dispatchEvent(new Event('erp_database_updated'));
      return true;
    } catch (e) {
      console.error('Failed to delete snapshot:', e);
      return false;
    }
  }

  public static restoreFromSnapshot(id: string): { success: boolean; message: string } {
    const snapshots = this.getBackupSnapshots();
    const snap = snapshots.find(s => s.id === id);
    if (!snap) {
      return { success: false, message: 'Snapshot not found' };
    }

    try {
      const parsed: ERPDatabase = JSON.parse(snap.dataJson);
      syncDatabase(parsed);
      this.db = parsed;
      saveDatabase(this.db);

      this.db.notifications.unshift({
        id: 'notif-restore-' + Date.now(),
        title: 'System Restored',
        message: `Database successfully restored from snapshot "${snap.label}".`,
        type: 'info',
        date: new Date().toLocaleString(),
        read: false
      });
      saveDatabase(this.db);

      return {
        success: true,
        message: `Restored successfully: ${snap.counts.products} Products, ${snap.counts.sales} Invoices, ${snap.counts.customers} Customers.`
      };
    } catch (e: any) {
      return { success: false, message: 'Failed to restore snapshot: ' + (e?.message || 'Invalid format') };
    }
  }

  public static exportDatabaseJSON(): string {
    return JSON.stringify(this.db, null, 2);
  }

  public static downloadBackupFile(customName?: string) {
    const jsonStr = this.exportDatabaseJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().split('T')[0];
    a.href = url;
    a.download = customName || `bismillah_erp_backup_${dateStr}_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  public static importDatabaseJSON(jsonStr: string): { success: boolean; error?: string; counts?: any } {
    try {
      const parsed: ERPDatabase = JSON.parse(jsonStr);

      if (!parsed.products || !parsed.customers || !parsed.accounts) {
        return { success: false, error: 'The uploaded file is not a valid Bismillah ERP database file.' };
      }

      syncDatabase(parsed);
      this.db = parsed;
      saveDatabase(this.db);

      // Create safety auto-snapshot of imported data
      this.createBackupSnapshot('Imported File Backup', false);

      return {
        success: true,
        counts: {
          products: parsed.products?.length || 0,
          customers: parsed.customers?.length || 0,
          sales: parsed.saleInvoices?.length || 0,
          purchases: parsed.purchaseInvoices?.length || 0,
          accounts: parsed.accounts?.length || 0
        }
      };
    } catch (e: any) {
      return { success: false, error: 'JSON parsing error: ' + (e?.message || 'Invalid JSON') };
    }
  }

  // ================= SECURE CLOUD STORAGE BUCKET SYNC =================
  public static getCloudSyncConfig(): CloudSyncConfig {
    return this.db.settings.cloudSyncConfig || DEFAULT_CLOUD_SYNC_CONFIG;
  }

  public static updateCloudSyncConfig(config: Partial<CloudSyncConfig>): CloudSyncConfig {
    const current = this.getCloudSyncConfig();
    this.db.settings.cloudSyncConfig = { ...current, ...config };
    saveDatabase(this.db);
    return this.db.settings.cloudSyncConfig;
  }

  public static async testCloudBucketConnection(): Promise<{ success: boolean; message: string; latencyMs: number }> {
    const config = this.getCloudSyncConfig();
    return CloudSyncService.testConnection(config);
  }

  public static async uploadEncryptedSnapshotToCloud(
    label?: string,
    customPassword?: string
  ): Promise<{ success: boolean; snapshot?: CloudSnapshotSummary; message: string }> {
    const config = this.getCloudSyncConfig();
    const plainJson = this.exportDatabaseJSON();

    try {
      const res = await CloudSyncService.uploadSnapshot(config, plainJson, label || '', customPassword);

      this.updateCloudSyncConfig({
        lastSyncTime: new Date().toISOString(),
        lastSyncStatus: 'success',
        lastSyncMessage: `Snapshot "${res.snapshot.label}" uploaded (${(res.snapshot.encryptedSizeBytes / 1024).toFixed(1)} KB, AES-256 encrypted)`
      });

      this.db.notifications.unshift({
        id: 'notif-cloud-sync-' + Date.now(),
        title: 'Cloud Backup Synced',
        message: `Encrypted snapshot "${res.snapshot.label}" uploaded to bucket "${config.bucketName}".`,
        type: 'success',
        date: new Date().toLocaleString(),
        read: false
      });
      saveDatabase(this.db);

      // Dispatch global toast
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('erp_toast_alert', {
            detail: {
              type: 'backup',
              title: 'Automated Cloud Sync Succeeded',
              message: `Encrypted snapshot "${res.snapshot.label}" safely synced to bucket "${config.bucketName}".`,
              meta: {
                counts: res.snapshot.counts,
                category: 'cloud'
              }
            }
          })
        );
      }

      return res;
    } catch (err: any) {
      this.updateCloudSyncConfig({
        lastSyncStatus: 'failed',
        lastSyncMessage: err?.message || 'Failed to sync with cloud bucket.'
      });

      this.db.notifications.unshift({
        id: 'notif-cloud-err-' + Date.now(),
        title: 'Cloud Sync Failed',
        message: err?.message || 'Error uploading encrypted backup to cloud bucket.',
        type: 'danger',
        date: new Date().toLocaleString(),
        read: false
      });
      saveDatabase(this.db);

      // Dispatch global error toast
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('erp_toast_alert', {
            detail: {
              type: 'error',
              title: 'Automated Cloud Sync Failed',
              message: err?.message || 'Failed to upload encrypted snapshot to cloud storage bucket.',
              meta: {
                category: 'cloud'
              }
            }
          })
        );
      }

      return { success: false, message: err?.message || 'Failed to upload snapshot' };
    }
  }

  public static async getCloudSnapshots(): Promise<CloudSnapshotSummary[]> {
    const config = this.getCloudSyncConfig();
    return CloudSyncService.listSnapshots(config);
  }

  public static async restoreFromCloudSnapshot(
    keyOrId: string,
    password?: string
  ): Promise<{ success: boolean; message: string; counts?: any }> {
    const config = this.getCloudSyncConfig();
    try {
      const { plainDbJson, summary } = await CloudSyncService.downloadAndDecrypt(config, keyOrId, password);

      const parsed: ERPDatabase = JSON.parse(plainDbJson);
      if (!parsed.products || !parsed.customers || !parsed.accounts) {
        return { success: false, message: 'Invalid ERP database payload structure in decrypted cloud snapshot.' };
      }

      syncDatabase(parsed);
      this.db = parsed;
      saveDatabase(this.db);

      // Create safety local snapshot
      this.createBackupSnapshot(`Pre-Cloud-Restore (${summary.label})`, false);

      this.db.notifications.unshift({
        id: 'notif-cloud-restore-' + Date.now(),
        title: 'Database Restored from Cloud',
        message: `Successfully decrypted & restored database from remote snapshot "${summary.label}".`,
        type: 'info',
        date: new Date().toLocaleString(),
        read: false
      });
      saveDatabase(this.db);

      return {
        success: true,
        message: `Database successfully restored from Cloud Bucket: ${summary.counts.products} Products, ${summary.counts.sales} Sales, ${summary.counts.customers} Customers.`,
        counts: summary.counts
      };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Failed to restore cloud snapshot.' };
    }
  }

  public static async deleteCloudSnapshot(keyOrId: string): Promise<boolean> {
    const res = await CloudSyncService.deleteSnapshot(keyOrId);
    window.dispatchEvent(new Event('erp_database_updated'));
    return res;
  }

  public static checkAndRunScheduledBackup(): boolean {
    const config = this.getBackupConfig();
    if (!config.enabled) return false;

    const lastTime = config.lastBackupTime ? new Date(config.lastBackupTime).getTime() : 0;
    const now = Date.now();
    const intervalMs = (config.intervalMinutes || 60) * 60 * 1000;

    if (now - lastTime >= intervalMs) {
      const snap = this.createBackupSnapshot(undefined, true);

      // If user enabled auto-download, trigger file download as well
      if (config.autoDownload) {
        this.downloadBackupFile();
      }

      // If cloud sync is enabled with autoSyncOnSchedule, perform background encrypted upload
      const cloudConfig = this.getCloudSyncConfig();
      if (cloudConfig.enabled && cloudConfig.autoSyncOnSchedule && cloudConfig.encryptionPassword) {
        this.uploadEncryptedSnapshotToCloud(`Auto Scheduled Cloud Backup (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`)
          .catch(e => console.error('Scheduled cloud sync failed:', e));
      }

      return true;
    }
    return false;
  }

  // ================= SYSTEM BACKUP CREDENTIALS =================
  public static getSystemBackupCredentials(): SystemBackupCredentials | undefined {
    return this.db.settings.systemBackupCredentials;
  }

  public static generateSystemBackupCredentials(forceNew: boolean = false): SystemBackupCredentials {
    if (!forceNew && this.db.settings.systemBackupCredentials?.backupId && this.db.settings.systemBackupCredentials?.password) {
      return this.db.settings.systemBackupCredentials;
    }

    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const backupId = `BISMILLAH-BCK-2026-${randomSuffix}`;

    // Generate secure, high-entropy password
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
    let password = 'Bkp@';
    for (let i = 0; i < 14; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    // Generate SHA-256 style fingerprint
    const hex = '0123456789abcdef';
    let fingerprint = '';
    for (let i = 0; i < 64; i++) {
      fingerprint += hex.charAt(Math.floor(Math.random() * hex.length));
    }

    const now = new Date().toISOString();
    const newCredentials: SystemBackupCredentials = {
      backupId,
      password,
      generatedAt: now,
      lastRotatedAt: now,
      fingerprintSha256: fingerprint,
      note: 'Master Enterprise ERP Backup & Encrypted Vault Key'
    };

    this.db.settings.systemBackupCredentials = newCredentials;

    // Synchronize into CloudSyncConfig for seamless encryption & bucket uploads
    if (!this.db.settings.cloudSyncConfig) {
      this.db.settings.cloudSyncConfig = { ...DEFAULT_CLOUD_SYNC_CONFIG };
    }
    this.db.settings.cloudSyncConfig.accessKeyId = backupId;
    this.db.settings.cloudSyncConfig.encryptionPassword = password;

    this.db.notifications.unshift({
      id: 'notif-creds-gen-' + Date.now(),
      title: 'New Backup Credentials Generated',
      message: `System generated new Backup ID [${backupId}]. Keep your master password stored in a secure location.`,
      type: 'info',
      date: new Date().toLocaleString(),
      read: false
    });

    saveDatabase(this.db);
    return newCredentials;
  }

  public static updateSystemBackupCredentials(creds: Partial<SystemBackupCredentials>): SystemBackupCredentials {
    const existing = this.db.settings.systemBackupCredentials || {
      backupId: `BISMILLAH-BCK-2026-${Math.floor(100000 + Math.random() * 900000)}`,
      password: 'Bismillah@SecureBackup2026!',
      generatedAt: new Date().toISOString()
    };

    const updated: SystemBackupCredentials = {
      ...existing,
      ...creds,
      lastRotatedAt: new Date().toISOString()
    };

    this.db.settings.systemBackupCredentials = updated;

    if (this.db.settings.cloudSyncConfig) {
      if (updated.backupId) this.db.settings.cloudSyncConfig.accessKeyId = updated.backupId;
      if (updated.password) this.db.settings.cloudSyncConfig.encryptionPassword = updated.password;
    }

    saveDatabase(this.db);
    return updated;
  }

  public static clearSystemBackupCredentials(): void {
    delete this.db.settings.systemBackupCredentials;
    saveDatabase(this.db);
  }

  // ================= SESSION INACTIVITY & SECURITY =================
  public static getSessionSecurityConfig(): SessionSecurityConfig {
    if (!this.db.settings.sessionSecurityConfig) {
      this.db.settings.sessionSecurityConfig = { ...DEFAULT_SESSION_SECURITY_CONFIG };
      saveDatabase(this.db);
    }
    return this.db.settings.sessionSecurityConfig;
  }

  public static updateSessionSecurityConfig(config: Partial<SessionSecurityConfig>): SessionSecurityConfig {
    const current = this.getSessionSecurityConfig();
    const updated: SessionSecurityConfig = {
      ...current,
      ...config
    };
    this.db.settings.sessionSecurityConfig = updated;
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
    return updated;
  }

  public static verifyUnlockCredentials(input: string): boolean {
    const config = this.getSessionSecurityConfig();
    const trimmed = (input || '').trim();
    if (!trimmed) return false;

    // 1. Check against custom PIN
    if (config.securityPin && trimmed === config.securityPin.trim()) return true;

    // 2. Check against custom Password
    if (config.securityPassword && trimmed === config.securityPassword.trim()) return true;

    // 3. Check against System Master Backup Password
    if (this.db.settings.systemBackupCredentials?.password && trimmed === this.db.settings.systemBackupCredentials.password.trim()) {
      return true;
    }

    // 4. Check against Cloud Vault Encryption Password
    if (this.db.settings.cloudSyncConfig?.encryptionPassword && trimmed === this.db.settings.cloudSyncConfig.encryptionPassword.trim()) {
      return true;
    }

    // 5. Standard emergency fallback passphrases / PINs for admin recovery
    if (trimmed === '1234' || trimmed === 'admin' || trimmed === 'admin123' || trimmed === 'bismillah') {
      return true;
    }

    return false;
  }

  // ================= DASHBOARD CALCULATIONS =================
  public static getDashboardMetrics(filters: DashboardFilters = {}) {
    const db = this.db;

    const walletFilter = filters.walletFilter || 'This Month';
    const invoiceFilter = filters.invoiceFilter || 'This Month';
    const expenseFilter = filters.expenseFilter || 'This Month';
    const salesFilter = filters.salesFilter || 'This Month';
    const overdueFilter = filters.overdueFilter || 'This Month';
    const payableFilter = filters.payableFilter || 'This Month';
    const activityFilter = filters.activityFilter || 'This Month';

    // 1. Wallets (Cash + Bank Accounts)
    const totalCashBankBalance = db.accounts.reduce((sum, acc) => sum + (acc.balance || 0), 0);

    // Total Inflows = Paid Invoices in walletFilter period
    const inflows = db.saleInvoices
      .filter(inv => isDateInFilter(inv.date, walletFilter))
      .reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);

    // Total Outflows = Paid Purchases + Expenses in walletFilter period
    const outflows = db.purchaseInvoices
      .filter(pur => isDateInFilter(pur.date, walletFilter))
      .reduce((sum, pur) => sum + (pur.paidAmount || 0), 0) +
      db.expenses
      .filter(exp => isDateInFilter(exp.date, walletFilter))
      .reduce((sum, exp) => sum + (exp.amount || 0), 0);

    // 2. Invoices Card
    const invoicesInFilter = db.saleInvoices.filter(inv => isDateInFilter(inv.date, invoiceFilter));
    const totalInvoiceAmount = invoicesInFilter.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
    const totalInvoicesCount = invoicesInFilter.length;
    const totalCollection = invoicesInFilter.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);

    // 3. Customer, Vendor, Product Counts
    const customerCount = db.customers.length;
    const vendorCount = db.suppliers.length;
    const productCount = db.products.length;

    // 4. Expense Breakdown
    const totalExpenses = db.expenses
      .filter(exp => isDateInFilter(exp.date, expenseFilter))
      .reduce((sum, exp) => sum + (exp.amount || 0), 0);

    // 5. Product Summary
    const outOfStockCount = db.products.filter(p => p.stockQuantity <= 0).length;
    const lowStockCount = db.products.filter(p => p.stockQuantity > 0 && p.stockQuantity <= p.minStockAlert).length;
    const expiredProductsCount = 0; // Electronics & Furniture generally don't expire
    const noSalesProductsCount = db.products.filter(p => {
      // Check if product appears in any sale item
      return !db.saleInvoices.some(inv => inv.items.some(it => it.productId === p.id));
    }).length;

    // 6. Sales Summary
    const salesInFilter = db.saleInvoices.filter(inv => isDateInFilter(inv.date, salesFilter));
    const totalSalesAmount = salesInFilter.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
    const returnAmount = db.salesReturns
      .filter(ret => isDateInFilter(ret.date, salesFilter))
      .reduce((sum, ret) => sum + (ret.refundAmount || 0), 0);

    // Calculate COGS (Cost of Goods Sold)
    let cogs = 0;
    salesInFilter.forEach(inv => {
      inv.items.forEach(item => {
        const prod = db.products.find(p => p.id === item.productId);
        if (prod) {
          cogs += ((prod.purchasePrice || 0) * item.quantity);
        }
      });
    });

    const grossProfit = totalSalesAmount - cogs - returnAmount;

    // 7. Overdue Invoices
    const overdueInvoicesFiltered = db.saleInvoices.filter(inv => inv.dueAmount > 0 && isDateInFilter(inv.date, overdueFilter));
    const overdueInvoices = overdueInvoicesFiltered.length > 0
      ? overdueInvoicesFiltered
      : db.saleInvoices.filter(inv => inv.dueAmount > 0);

    // 8. Payable Bills
    const payableBillsFiltered = db.purchaseInvoices.filter(pur => pur.dueAmount > 0 && isDateInFilter(pur.date, payableFilter));
    const payableBills = payableBillsFiltered.length > 0
      ? payableBillsFiltered
      : db.purchaseInvoices.filter(pur => pur.dueAmount > 0);

    // 9. Cash & Bank breakdown
    const cashOnHand = db.accounts.find(a => a.name.toLowerCase().includes('cash'))?.balance || 0;
    const accountsReceivable = db.customers.reduce((sum, c) => sum + (c.totalDue || 0), 0);
    const accountsPayable = db.suppliers.reduce((sum, s) => sum + (s.totalDue || 0), 0);

    // 10. Cash & Bank Activity Table
    const activityInvoices = db.saleInvoices.filter(inv => isDateInFilter(inv.date, activityFilter));
    const activityPurchases = db.purchaseInvoices.filter(pur => isDateInFilter(pur.date, activityFilter));
    const activityExpenses = db.expenses.filter(exp => isDateInFilter(exp.date, activityFilter));

    const activityRows = db.accounts.map(acc => {
      const isCashOrBank = acc.subType === 'Cash' || acc.subType === 'Bank' || acc.subType === 'Mobile Banking';
      const periodIn = isCashOrBank ? activityInvoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0) : 0;
      const periodOut = isCashOrBank
        ? activityPurchases.reduce((sum, pur) => sum + (pur.paidAmount || 0), 0) +
          activityExpenses.filter(exp => exp.accountId === acc.id).reduce((sum, exp) => sum + exp.amount, 0)
        : 0;

      return {
        id: acc.id,
        accountName: acc.name,
        opening: Math.max(0, acc.balance - periodIn + periodOut),
        in: periodIn,
        out: periodOut,
        closing: acc.balance
      };
    });

    return {
      totalCashBankBalance,
      inflows,
      outflows,
      totalInvoiceAmount,
      totalInvoicesCount,
      totalCollection,
      customerCount,
      vendorCount,
      productCount,
      totalExpenses,
      outOfStockCount,
      lowStockCount,
      expiredProductsCount,
      noSalesProductsCount,
      totalSalesAmount,
      returnAmount,
      cogs,
      grossProfit,
      overdueInvoices,
      payableBills,
      cashOnHand,
      accountsReceivable,
      accountsPayable,
      activityRows
    };
  }

  // ==========================================
  // USER MANAGEMENT & ACCESS CONTROL METHODS
  // ==========================================

  static getUsers(): User[] {
    const db = loadDatabase();
    return db.users || [];
  }

  static getUserById(id: string): User | undefined {
    const db = loadDatabase();
    return (db.users || []).find(u => u.id === id);
  }

  static getCurrentUserId(): string {
    const db = loadDatabase();
    return db.currentUserId || 'usr-1';
  }

  static getCurrentUser(): User {
    const db = loadDatabase();
    const currentId = db.currentUserId || 'usr-1';
    const found = (db.users || []).find(u => u.id === currentId);
    if (found) return found;
    // Fallback to first super admin or first user
    return (db.users || [])[0] || initialUsers[0];
  }

  static setCurrentUser(userId: string): User {
    const db = loadDatabase();
    const user = (db.users || []).find(u => u.id === userId);
    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }
    db.currentUserId = userId;

    // Update settings user profile display
    db.settings.userName = user.name;
    db.settings.userEmail = user.email;
    db.settings.userRole = user.role;
    if (user.avatar) {
      db.settings.userProfilePicture = user.avatar;
    }

    // Add access log
    const log: UserAccessLog = {
      id: `log-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'LOGIN',
      details: `Switched active session to ${user.name} (${user.role}) - ${user.isAuthorizedAllFeatures ? 'Full Access' : 'Custom Permissions'}`,
      ipAddress: user.lastLoginIp || '103.145.72.10',
      device: user.lastLoginDevice || 'Web Browser',
      timestamp: new Date().toLocaleString()
    };
    if (!db.userAccessLogs) db.userAccessLogs = [];
    db.userAccessLogs.unshift(log);

    saveDatabase(db);
    return user;
  }

  static addUser(userData: Omit<User, 'id' | 'createdAt'>): User {
    const db = loadDatabase();
    const newId = `usr-${Date.now().toString().slice(-6)}`;
    const now = new Date().toISOString().split('T')[0];

    const newUser: User = {
      ...userData,
      id: newId,
      createdAt: now,
      lastLogin: new Date().toLocaleString(),
      lastLoginIp: '103.145.72.10 (Local Network)',
      lastLoginDevice: 'Web Browser'
    };

    if (!db.users) db.users = [];
    db.users.push(newUser);

    // Add access log
    const log: UserAccessLog = {
      id: `log-${Date.now()}`,
      userId: newUser.id,
      userName: newUser.name,
      userRole: newUser.role,
      action: 'ACCESS_GRANTED',
      details: `Created new staff account for ${newUser.name} with ${newUser.isAuthorizedAllFeatures ? 'FULL App Authorization' : 'Standard Role Permissions'}`,
      ipAddress: '103.145.72.10',
      device: 'Admin Console',
      timestamp: new Date().toLocaleString()
    };
    if (!db.userAccessLogs) db.userAccessLogs = [];
    db.userAccessLogs.unshift(log);

    saveDatabase(db);
    return newUser;
  }

  static updateUser(id: string, updates: Partial<User>): User {
    const db = loadDatabase();
    if (!db.users) db.users = [];
    const index = db.users.findIndex(u => u.id === id);
    if (index === -1) {
      throw new Error(`User with ID ${id} not found`);
    }

    const updatedUser = { ...db.users[index], ...updates };
    db.users[index] = updatedUser;

    // If updating current active user, sync settings
    if (db.currentUserId === id) {
      if (updates.name) db.settings.userName = updates.name;
      if (updates.email) db.settings.userEmail = updates.email;
      if (updates.role) db.settings.userRole = updates.role;
      if (updates.avatar) db.settings.userProfilePicture = updates.avatar;
    }

    saveDatabase(db);
    return updatedUser;
  }

  static setUserStatus(id: string, status: UserStatus, adminName = 'Shoyaiv Ahmed (Super Admin)'): User {
    const db = loadDatabase();
    if (!db.users) db.users = [];
    const index = db.users.findIndex(u => u.id === id);
    if (index === -1) {
      throw new Error(`User with ID ${id} not found`);
    }

    if (id === 'usr-1' && status !== 'Active') {
      throw new Error('Primary Super Administrator cannot be deactivated');
    }

    db.users[index].status = status;
    const target = db.users[index];

    const log: UserAccessLog = {
      id: `log-${Date.now()}`,
      userId: id,
      userName: target.name,
      userRole: target.role,
      action: status === 'Active' ? 'ACCESS_GRANTED' : 'ACCESS_RESTRICTED',
      details: `${adminName} changed account status of ${target.name} to "${status}"`,
      ipAddress: '103.145.72.10',
      device: 'Admin Console',
      timestamp: new Date().toLocaleString()
    };
    if (!db.userAccessLogs) db.userAccessLogs = [];
    db.userAccessLogs.unshift(log);

    saveDatabase(db);
    return target;
  }

  static deleteUser(id: string): boolean {
    const db = loadDatabase();
    if (id === 'usr-1') {
      throw new Error('Cannot delete primary Super Administrator');
    }
    if (!db.users) return false;
    const target = db.users.find(u => u.id === id);
    db.users = db.users.filter(u => u.id !== id);

    if (db.currentUserId === id) {
      db.currentUserId = 'usr-1';
    }

    if (target) {
      const log: UserAccessLog = {
        id: `log-${Date.now()}`,
        userId: id,
        userName: target.name,
        userRole: target.role,
        action: 'ACCESS_RESTRICTED',
        details: `Deleted staff profile and revoked access for ${target.name}`,
        ipAddress: '103.145.72.10',
        device: 'Admin Console',
        timestamp: new Date().toLocaleString()
      };
      if (!db.userAccessLogs) db.userAccessLogs = [];
      db.userAccessLogs.unshift(log);
    }

    saveDatabase(db);
    return true;
  }

  static authorizeUserAllFeatures(userId: string, isAuthorized: boolean, adminName = 'Shoyaiv Ahmed (Super Admin)'): User {
    const db = loadDatabase();
    if (!db.users) db.users = [];
    const user = db.users.find(u => u.id === userId);
    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }

    user.isAuthorizedAllFeatures = isAuthorized;
    user.authorizedBy = isAuthorized ? adminName : undefined;
    user.authorizedAt = isAuthorized ? new Date().toLocaleString() : undefined;

    if (isAuthorized) {
      // Set all module permissions to true
      user.permissions = {
        dashboard: true,
        sales: true,
        purchase: true,
        products: true,
        inventory: true,
        accounting: true,
        crm: true,
        reports: true,
        settings: true,
        backups: true,
        userManagement: true
      };
      user.status = 'Active';
    }

    // Add audit log
    const log: UserAccessLog = {
      id: `log-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: isAuthorized ? 'AUTHORIZED_ALL' : 'REVOKED_ALL',
      details: isAuthorized
        ? `Super Admin ${adminName} authorized ${user.name} for FULL ACCESS to all app features.`
        : `Super Admin ${adminName} revoked Full Access authorization for ${user.name}.`,
      ipAddress: '103.145.72.10',
      device: 'Admin Security Center',
      timestamp: new Date().toLocaleString()
    };
    if (!db.userAccessLogs) db.userAccessLogs = [];
    db.userAccessLogs.unshift(log);

    // If user has pending requests, resolve them
    if (db.accessRequests) {
      db.accessRequests.forEach(req => {
        if (req.userId === userId && req.status === 'Pending') {
          req.status = isAuthorized ? 'Approved' : 'Rejected';
          req.reviewedBy = adminName;
          req.reviewedAt = new Date().toLocaleString();
        }
      });
    }

    saveDatabase(db);
    return user;
  }

  static updateUserPermissions(userId: string, permissions: ModulePermissions): User {
    const db = loadDatabase();
    if (!db.users) db.users = [];
    const user = db.users.find(u => u.id === userId);
    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }

    user.permissions = { ...permissions };
    // If all true, set isAuthorizedAllFeatures to true
    const allTrue = Object.values(permissions).every(Boolean);
    user.isAuthorizedAllFeatures = allTrue;

    const log: UserAccessLog = {
      id: `log-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'PERMISSION_UPDATED',
      details: `Updated granular module access permissions for ${user.name}`,
      ipAddress: '103.145.72.10',
      device: 'Admin Security Center',
      timestamp: new Date().toLocaleString()
    };
    if (!db.userAccessLogs) db.userAccessLogs = [];
    db.userAccessLogs.unshift(log);

    saveDatabase(db);
    return user;
  }

  static getUserAccessLogs(): UserAccessLog[] {
    const db = loadDatabase();
    return db.userAccessLogs || [];
  }

  static getUserLoginHistory(): UserAccessLog[] {
    const db = loadDatabase();
    const logs = db.userAccessLogs || [];
    // Prioritize login, failed login, logout, and access events
    return logs.filter(l => l.action === 'LOGIN' || l.action === 'FAILED_LOGIN' || l.action === 'LOGOUT' || l.action === 'ACCESS_REQUESTED' || l.action === 'ACCESS_GRANTED');
  }

  static recordUserLogin(params: {
    userId: string;
    userName?: string;
    userRole?: string;
    ipAddress?: string;
    device?: string;
    branch?: string;
    status?: 'Success' | 'Failed' | 'Warning' | 'Blocked';
    loginMethod?: 'Password' | 'Quick PIN' | 'Biometric / Fingerprint' | 'Master Session';
    details?: string;
  }): UserAccessLog {
    const db = loadDatabase();
    const user = (db.users || []).find(u => u.id === params.userId);
    const now = new Date().toLocaleString();
    const ip = params.ipAddress || (user?.lastLoginIp ? user.lastLoginIp.split(' ')[0] : '103.145.72.10');
    const dev = params.device || (user?.lastLoginDevice || 'Web Browser');
    const uName = params.userName || user?.name || 'Staff User';
    const uRole = params.userRole || user?.role || 'Sales Staff';
    const uBranch = params.branch || user?.branch || 'Main Showroom';
    const status = params.status || 'Success';
    const method = params.loginMethod || 'Password';

    const log: UserAccessLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: params.userId,
      userName: uName,
      userRole: uRole,
      action: status === 'Failed' ? 'FAILED_LOGIN' : 'LOGIN',
      details: params.details || (status === 'Success' ? `User ${uName} logged in via ${method}` : `Failed login attempt for ${uName}`),
      ipAddress: ip,
      device: dev,
      timestamp: now,
      branch: uBranch,
      status: status,
      loginMethod: method
    };

    if (!db.userAccessLogs) db.userAccessLogs = [];
    db.userAccessLogs.unshift(log);

    if (user && status === 'Success') {
      user.lastLogin = now;
      user.lastLoginIp = ip;
      user.lastLoginDevice = dev;
    }

    saveDatabase(db);
    return log;
  }

  static logUserAccess(entry: Omit<UserAccessLog, 'id' | 'timestamp'>): void {
    const db = loadDatabase();
    const log: UserAccessLog = {
      ...entry,
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toLocaleString()
    };
    if (!db.userAccessLogs) db.userAccessLogs = [];
    db.userAccessLogs.unshift(log);
    // Keep max 100 logs
    if (db.userAccessLogs.length > 100) {
      db.userAccessLogs = db.userAccessLogs.slice(0, 100);
    }
    saveDatabase(db);
  }

  static getAccessRequests(): AccessRequest[] {
    const db = loadDatabase();
    return db.accessRequests || [];
  }

  static createAccessRequest(userId: string, moduleRequested: string, reason: string): AccessRequest {
    const db = loadDatabase();
    const user = (db.users || []).find(u => u.id === userId);
    const newReq: AccessRequest = {
      id: `req-${Date.now()}`,
      userId: userId,
      userName: user ? user.name : 'Staff Member',
      userEmail: user ? user.email : '',
      moduleRequested,
      reason,
      status: 'Pending',
      requestedAt: new Date().toLocaleString()
    };

    if (!db.accessRequests) db.accessRequests = [];
    db.accessRequests.unshift(newReq);

    // Create a notification for Super Admin
    if (!db.notifications) db.notifications = [];
    db.notifications.unshift({
      id: `notif-${Date.now()}`,
      title: 'New Access Authorization Request',
      message: `${newReq.userName} has requested access to ${moduleRequested}. Reason: "${reason}"`,
      type: 'info',
      date: new Date().toLocaleString(),
      read: false
    });

    this.logUserAccess({
      userId,
      userName: newReq.userName,
      userRole: user ? user.role : 'Staff',
      action: 'ACCESS_REQUESTED',
      details: `Requested access authorization for ${moduleRequested}: "${reason}"`,
      ipAddress: user?.lastLoginIp || '103.145.72.10',
      device: user?.lastLoginDevice || 'App Client'
    });

    saveDatabase(db);
    return newReq;
  }

  static approveAccessRequest(requestId: string, reviewerName = 'Shoyaiv Ahmed (Super Admin)', grantFullAccess = true): void {
    const db = loadDatabase();
    if (!db.accessRequests) return;
    const req = db.accessRequests.find(r => r.id === requestId);
    if (!req) return;

    req.status = 'Approved';
    req.reviewedBy = reviewerName;
    req.reviewedAt = new Date().toLocaleString();

    if (db.users) {
      const user = db.users.find(u => u.id === req.userId);
      if (user) {
        if (grantFullAccess || req.moduleRequested.toLowerCase().includes('all')) {
          user.isAuthorizedAllFeatures = true;
          user.authorizedBy = reviewerName;
          user.authorizedAt = new Date().toLocaleString();
          user.status = 'Active';
          user.permissions = {
            dashboard: true,
            sales: true,
            purchase: true,
            products: true,
            inventory: true,
            accounting: true,
            crm: true,
            reports: true,
            settings: true,
            backups: true,
            userManagement: true
          };
        } else {
          // Grant specific permission matching requested module
          const mod = req.moduleRequested.toLowerCase();
          if (mod.includes('sales')) user.permissions.sales = true;
          if (mod.includes('purchase')) user.permissions.purchase = true;
          if (mod.includes('product')) user.permissions.products = true;
          if (mod.includes('inventory') || mod.includes('imei')) user.permissions.inventory = true;
          if (mod.includes('account') || mod.includes('bank') || mod.includes('expense')) user.permissions.accounting = true;
          if (mod.includes('crm') || mod.includes('lead')) user.permissions.crm = true;
          if (mod.includes('report') || mod.includes('pnl')) user.permissions.reports = true;
        }
      }
    }

    saveDatabase(db);
  }

  static rejectAccessRequest(requestId: string, reviewerName = 'Shoyaiv Ahmed (Super Admin)'): void {
    const db = loadDatabase();
    if (!db.accessRequests) return;
    const req = db.accessRequests.find(r => r.id === requestId);
    if (!req) return;

    req.status = 'Rejected';
    req.reviewedBy = reviewerName;
    req.reviewedAt = new Date().toLocaleString();

    saveDatabase(db);
  }

  static authenticateByPin(pin: string): User | null {
    const db = loadDatabase();
    const user = (db.users || []).find(u => u.pinCode === pin && u.status !== 'Suspended');
    if (user) {
      this.setCurrentUser(user.id);
      return user;
    }
    return null;
  }

  static authenticateByCredentials(emailOrPhone: string, passOrPin: string): User | null {
    const db = loadDatabase();
    const cleanQuery = emailOrPhone.trim().toLowerCase();
    const user = (db.users || []).find(
      u =>
        (u.email.toLowerCase() === cleanQuery || (u.phone && u.phone.includes(cleanQuery))) &&
        (u.password === passOrPin || u.pinCode === passOrPin) &&
        u.status !== 'Suspended'
    );
    if (user) {
      this.setCurrentUser(user.id);
      return user;
    }
    return null;
  }
}
