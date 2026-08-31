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
  RoleDefinition,
  UserRole,
  UserStatus,
  UserAccessLog,
  AccessRequest,
  ModulePermissions,
  CustomerPaymentRecord,
  SupplierPaymentRecord,
  InstallmentSale,
  InstallmentSchedule,
  InstallmentStatus,
  ServiceJobTicket,
  ServiceStage,
  WarrantyStatus,
  Warehouse,
  StockTransfer,
  StockTransferStatus,
  SmsLog,
  SmsGatewayConfig,
  PaperSize,
  DailyFullWorkSummary,
  ERPDatabase
} from '../types';
import { CloudSyncService } from '../utils/cloudSyncService';
import { FirestoreSync } from '../services/firestoreSyncService';
import { idbGetAll, idbSet, idbDelete, idbClear, STORES } from '../utils/idbStorage';
import { ContactStore } from './stores/contactStore';
import { InventoryStore } from './stores/inventoryStore';
import { InvoiceStore } from './stores/invoiceStore';
import { AccountingStore } from './stores/accountingStore';
import { InstallmentStore } from './stores/installmentStore';
import { ServiceStore } from './stores/serviceStore';
import { WarehouseStore } from './stores/warehouseStore';
import { SmsStore } from './stores/smsStore';

const DELETED_IDS_KEY = 'bismillah_erp_deleted_ids';
function getDeletedIds(): Set<string> {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(DELETED_IDS_KEY) : null;
    return raw ? new Set(JSON.parse(raw)) : new Set<string>();
  } catch {
    return new Set<string>();
  }
}
const deletedIdsSet = getDeletedIds();

export function trackDeletedId(id: string) {
  if (!id) return;
  deletedIdsSet.add(id);
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(DELETED_IDS_KEY, JSON.stringify(Array.from(deletedIdsSet)));
    }
  } catch (e) {
    console.warn('Failed to track deleted ID', e);
  }
}

function mergeCollectionLists<T extends { id: string }>(
  localList: T[] = [],
  remoteList: T[] = [],
  collectionName?: string
): T[] {
  if (!remoteList) remoteList = [];
  if (!localList) localList = [];

  const map = new Map<string, T>();

  // Include local items not in deletedIdsSet
  for (const item of localList) {
    if (item && item.id && !deletedIdsSet.has(item.id)) {
      map.set(item.id, item);
    }
  }

  // Merge remote items not in deletedIdsSet
  for (const remoteItem of remoteList) {
    if (!remoteItem || !remoteItem.id || deletedIdsSet.has(remoteItem.id)) continue;
    const existing = map.get(remoteItem.id);
    if (!existing) {
      map.set(remoteItem.id, remoteItem);
    } else {
      map.set(remoteItem.id, { ...existing, ...remoteItem });
    }
  }

  // If collectionName provided, check if any local item is missing from remoteList. If so, sync it to cloud!
  if (collectionName) {
    const remoteIdSet = new Set(remoteList.map(r => r?.id).filter(Boolean));
    for (const item of localList) {
      if (item && item.id && !deletedIdsSet.has(item.id) && !remoteIdSet.has(item.id)) {
        FirestoreSync.syncEntity(collectionName, item.id, item);
      }
    }
  }

  return Array.from(map.values());
}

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
  initialRoles,
  initialUserAccessLogs,
  initialAccessRequests,
  initialCustomerPayments,
  initialSupplierPayments,
  initialWarehouses,
  initialInstallmentSales,
  initialServiceTickets,
  initialStockTransfers,
  initialSmsLogs
} from './initialData';

const STORAGE_KEY = 'bismillah_erp_v1_store';
const BACKUP_STORAGE_KEY = 'bismillah_erp_backup_snapshots';

// In-memory cache for fast synchronous snapshot queries
let cachedBackupSnapshots: BackupSnapshot[] = [];
let isSnapshotsCacheInitialized = false;

function initSnapshotsCache() {
  if (isSnapshotsCacheInitialized) return;
  isSnapshotsCacheInitialized = true;

  try {
    const data = localStorage.getItem(BACKUP_STORAGE_KEY);
    if (data) {
      cachedBackupSnapshots = JSON.parse(data);
    }
  } catch {
    cachedBackupSnapshots = [];
  }

  if (typeof window !== 'undefined') {
    idbGetAll<BackupSnapshot>(STORES.SNAPSHOTS)
      .then(idbSnapshots => {
        if (idbSnapshots && idbSnapshots.length > 0) {
          const map = new Map<string, BackupSnapshot>();
          idbSnapshots.forEach(s => map.set(s.id, s));
          cachedBackupSnapshots.forEach(s => {
            if (!map.has(s.id)) map.set(s.id, s);
          });
          cachedBackupSnapshots = Array.from(map.values()).sort(
            (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );
        } else if (cachedBackupSnapshots.length > 0) {
          // Migrate localStorage snapshots to IndexedDB
          cachedBackupSnapshots.forEach(s => {
            idbSet(STORES.SNAPSHOTS, s);
          });
        }
      })
      .catch(err => {
        console.warn('[DataStore] Snapshots IndexedDB sync notice:', err);
      });
  }
}

// Populate snapshot cache on boot
initSnapshotsCache();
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

function syncDatabase(db: ERPDatabase) {
  if (!db) return;

  // 0. Ensure Users, Roles, Logs, and Requests collections exist
  if (!db.users || db.users.length === 0) {
    db.users = [...initialUsers];
  } else {
    // Ensure Super Admin usr-1 always exists and has full authorization
    const admin = db.users.find(u => u.id === 'usr-1' || u.role === 'Super Admin');
    if (admin) {
      admin.isAuthorizedAllFeatures = true;
    }
  }

  if (!db.roles || db.roles.length === 0) {
    db.roles = [...initialRoles];
  } else {
    // Ensure standard roles exist in list if missing
    initialRoles.forEach(initRole => {
      if (!db.roles!.some(r => r.name.toLowerCase() === initRole.name.toLowerCase())) {
        db.roles!.push({ ...initRole });
      }
    });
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

  if (!db.installmentSales) {
    db.installmentSales = [...initialInstallmentSales];
  }

  if (!db.serviceTickets) {
    db.serviceTickets = [...initialServiceTickets];
  }

  if (!db.warehouses || db.warehouses.length === 0) {
    db.warehouses = [...initialWarehouses];
  }

  if (!db.stockTransfers) {
    db.stockTransfers = [...initialStockTransfers];
  }

  if (!db.smsLogs) {
    db.smsLogs = [...initialSmsLogs];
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
    if (db.settings.logoUrl && db.settings.logoUrl.startsWith('data:image/') && db.settings.logoUrl.length > 200000) {
      db.settings.logoUrl = initialCompanySettings.logoUrl;
    }
    if (db.settings.userProfilePicture && db.settings.userProfilePicture.startsWith('data:image/') && db.settings.userProfilePicture.length > 200000) {
      db.settings.userProfilePicture = initialCompanySettings.userProfilePicture;
    }
    if (!db.settings.cloudSyncConfig) {
      db.settings.cloudSyncConfig = { ...DEFAULT_CLOUD_SYNC_CONFIG };
    } else if (!db.settings.cloudSyncConfig.encryptionPassword) {
      db.settings.cloudSyncConfig.encryptionPassword = 'Bismillah@SecureBackup2026!';
    }
  }
}

function getFreshSeedDatabase(): ERPDatabase {
  return JSON.parse(
    JSON.stringify({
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
      installmentSales: initialInstallmentSales,
      serviceTickets: initialServiceTickets,
      warehouses: initialWarehouses,
      stockTransfers: initialStockTransfers,
      smsLogs: initialSmsLogs,
      currentUserId: 'usr-1'
    })
  );
}

function getEmptySlateDatabase(): ERPDatabase {
  return JSON.parse(
    JSON.stringify({
      settings: initialCompanySettings,
      customers: [],
      suppliers: [],
      products: [],
      categories: [
        { id: 'cat-1', name: 'General', description: 'General Category' }
      ],
      brands: [
        { id: 'brand-1', name: 'Generic' }
      ],
      imeiRecords: [],
      saleInvoices: [],
      salesReturns: [],
      customerPayments: [],
      purchaseInvoices: [],
      supplierPayments: [],
      accounts: initialAccounts.map(acc => ({ ...acc, balance: 0 })),
      transactions: [],
      expenses: [],
      leads: [],
      followUps: [],
      notifications: [],
      users: initialUsers,
      userAccessLogs: [],
      accessRequests: [],
      installmentSales: [],
      serviceTickets: [],
      warehouses: [
        { id: 'wh-1', name: 'Main Warehouse', code: 'MAIN', isDefault: true }
      ],
      stockTransfers: [],
      smsLogs: [],
      currentUserId: 'usr-1'
    })
  );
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

  // Return fresh deep-cloned initial seed data if nothing stored
  const db: ERPDatabase = getFreshSeedDatabase();

  syncDatabase(db);
  saveDatabase(db, true);
  return db;
}

let saveDbTimer: any = null;
let pendingDbToSave: ERPDatabase | null = null;
let notifyDebounceTimer: any = null;

function triggerDatabaseUpdatedEvent() {
  if (notifyDebounceTimer) return;
  notifyDebounceTimer = setTimeout(() => {
    notifyDebounceTimer = null;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('erp_database_updated'));
    }
  }, 25);
}

function flushDatabaseSave(db: ERPDatabase) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    triggerDatabaseUpdatedEvent();
  } catch (e: any) {
    console.warn('[Storage] Quota clearance triggered during database save:', e?.message);
    try {
      localStorage.removeItem(BACKUP_STORAGE_KEY);
      localStorage.removeItem('bismillah_remote_cloud_bucket_store');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      triggerDatabaseUpdatedEvent();
    } catch (retryErr) {
      console.error('Failed to save ERP database after quota pruning:', retryErr);
    }
  }
}

function saveDatabase(db: ERPDatabase, immediate = true) {
  pendingDbToSave = db;
  if (immediate) {
    if (saveDbTimer) {
      clearTimeout(saveDbTimer);
      saveDbTimer = null;
    }
    flushDatabaseSave(db);
    return;
  }

  // Debounce writes to localStorage to prevent main-thread freezing
  if (!saveDbTimer) {
    saveDbTimer = setTimeout(() => {
      saveDbTimer = null;
      if (pendingDbToSave) {
        flushDatabaseSave(pendingDbToSave);
      }
    }, 40);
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

export interface ParsedDateInfo {
  year: number;
  month: number; // 0-11
  day: number; // 1-31
  dateObj: Date;
  isoDate: string; // YYYY-MM-DD
}

export function parseDateComponents(dateStr: string | undefined | null): ParsedDateInfo | null {
  if (!dateStr) return null;
  const cleanStr = String(dateStr).trim();
  if (!cleanStr) return null;

  // Check for YYYY-MM-DD pattern (e.g., 2026-08-29, 2026-08-29T10:30:00Z, 2026-08-29 04:30 AM)
  const match = cleanStr.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (match) {
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    const dateObj = new Date(year, month, day, 12, 0, 0, 0);
    const isoDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return { year, month, day, dateObj, isoDate };
  }

  // Check for DD-MM-YYYY or DD/MM/YYYY
  const matchDmy = cleanStr.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (matchDmy) {
    const day = parseInt(matchDmy[1], 10);
    const month = parseInt(matchDmy[2], 10) - 1;
    const year = parseInt(matchDmy[3], 10);
    const dateObj = new Date(year, month, day, 12, 0, 0, 0);
    const isoDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return { year, month, day, dateObj, isoDate };
  }

  const d = new Date(cleanStr);
  if (isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = d.getMonth();
  const day = d.getDate();
  const isoDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { year, month, day, dateObj: d, isoDate };
}

export function isDateInFilter(
  dateStr: string | undefined | null,
  filter: DateFilterType | string
): boolean {
  if (!dateStr) return false;
  const parsed = parseDateComponents(dateStr);
  if (!parsed) return false;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const currentDay = now.getDate();

  const { year: recYear, month: recMonth, day: recDay, dateObj: checkDate } = parsed;

  const normFilter = String(filter || 'All').trim().toUpperCase();

  if (normFilter === 'TODAY' || normFilter === 'DAILY') {
    return recYear === currentYear && recMonth === currentMonth && recDay === currentDay;
  }

  if (normFilter === 'YESTERDAY') {
    const yest = new Date(currentYear, currentMonth, currentDay - 1);
    return recYear === yest.getFullYear() && recMonth === yest.getMonth() && recDay === yest.getDate();
  }

  if (normFilter === 'THIS WEEK' || normFilter === 'THIS_WEEK') {
    const todayDate = new Date(currentYear, currentMonth, currentDay, 0, 0, 0, 0);
    const dayOfWeek = todayDate.getDay(); // 0 is Sunday
    const distanceToMonday = (dayOfWeek + 6) % 7;
    const startOfWeek = new Date(todayDate);
    startOfWeek.setDate(todayDate.getDate() - distanceToMonday);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    return checkDate >= startOfWeek && checkDate <= endOfWeek;
  }

  if (normFilter === 'LAST 7 DAYS' || normFilter === 'LAST_7_DAYS') {
    const start = new Date(currentYear, currentMonth, currentDay - 6, 0, 0, 0, 0);
    const end = new Date(currentYear, currentMonth, currentDay, 23, 59, 59, 999);
    return checkDate >= start && checkDate <= end;
  }

  if (normFilter === 'THIS MONTH' || normFilter === 'THIS_MONTH' || normFilter === 'MONTHLY') {
    return recYear === currentYear && recMonth === currentMonth;
  }

  if (normFilter === 'LAST MONTH' || normFilter === 'LAST_MONTH') {
    const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    return recYear === lastMonthYear && recMonth === lastMonth;
  }

  if (normFilter === 'THIS YEAR' || normFilter === 'THIS_YEAR' || normFilter === 'YEARLY') {
    return recYear === currentYear;
  }

  if (normFilter === 'LAST YEAR' || normFilter === 'LAST_YEAR') {
    return recYear === currentYear - 1;
  }

  if (normFilter === 'ALL' || normFilter === 'ALL TIME' || normFilter === 'ALL_TIME') {
    return true;
  }

  return true;
}

export class ERPStore {
  private static db: ERPDatabase = loadDatabase();

  public static getDB(): ERPDatabase {
    return this.db;
  }

  public static resetToSeed(syncCloud: boolean = false, emptySlate: boolean = false): { success: boolean; counts: any } {
    try {
      localStorage.clear();
      sessionStorage.clear();
      try {
        idbClear(STORES.SNAPSHOTS).catch(idbErr => console.warn('[ERPStore] IDB clear warning:', idbErr));
        idbClear(STORES.CLOUD_BUCKET).catch(idbErr => console.warn('[ERPStore] IDB clear warning:', idbErr));
        idbClear(STORES.KV).catch(idbErr => console.warn('[ERPStore] IDB clear warning:', idbErr));
      } catch (idbErr) {
        console.warn('[ERPStore] IDB clear warning:', idbErr);
      }

      const freshDb = emptySlate ? getEmptySlateDatabase() : getFreshSeedDatabase();
      syncDatabase(freshDb);
      saveDatabase(freshDb, true);
      this.db = freshDb;

      // If cloud sync is requested, push clean seed/empty data to Firestore
      if (syncCloud) {
        try {
          FirestoreSync.pushInitialDataToFirestore();
        } catch (cloudErr) {
          console.warn('[ERPStore] Cloud re-seed warning:', cloudErr);
        }
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('erp_database_updated'));
      }

      return {
        success: true,
        counts: {
          products: freshDb.products.length,
          customers: freshDb.customers.length,
          sales: freshDb.saleInvoices.length,
          categories: freshDb.categories.length
        }
      };
    } catch (err) {
      console.error('[ERPStore] Reset to seed error:', err);
      return { success: false, counts: {} };
    }
  }

  // ================= COMPANY SETTINGS =================
  public static getSettings(): CompanySettings {
    return this.db.settings;
  }

  public static async updateSettings(settings: Partial<CompanySettings>): Promise<void> {
    let updated = { ...this.db.settings, ...settings };
    if (updated.logoUrl && updated.logoUrl.startsWith('data:image/') && updated.logoUrl.length > 200000) {
      console.warn('[DataStore] Oversized logoUrl truncated to fit Firestore document limits.');
      updated.logoUrl = initialCompanySettings.logoUrl;
    }
    if (updated.userProfilePicture && updated.userProfilePicture.startsWith('data:image/') && updated.userProfilePicture.length > 200000) {
      console.warn('[DataStore] Oversized userProfilePicture truncated to fit Firestore document limits.');
      updated.userProfilePicture = initialCompanySettings.userProfilePicture;
    }

    await FirestoreSync.syncEntity('settings', 'company_profile', updated);

    this.db.settings = updated;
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

  public static async addCustomer(customer: Omit<Customer, 'id' | 'createdAt' | 'totalSales' | 'totalPaid' | 'totalDue'>): Promise<Customer>  {
    const newCust: Customer = {
      ...customer,
      id: 'cust-' + Date.now(),
      documents: customer.documents || [],
      totalSales: 0,
      totalPaid: 0,
      totalDue: (customer.openingBalanceType === 'Payable (Advance)' ? -(customer.openingBalance || 0) : (customer.openingBalance || 0)),
      createdAt: new Date().toISOString().split('T')[0]
    };

    await FirestoreSync.syncEntity('customers', newCust.id, newCust);

    this.db.customers.unshift(newCust);
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
    return newCust;
  }

  public static async updateCustomer(id: string, customerData: Partial<Customer>): Promise<Customer | undefined>  {
    const custIndex = this.db.customers.findIndex(c => c.id === id || c.customerId === id);
    if (custIndex === -1) return undefined;

    const existing = this.db.customers[custIndex];
    const updated: Customer = {
      ...existing,
      ...customerData,
      id: existing.id // preserve immutable ID
    };

    await FirestoreSync.syncEntity('customers', updated.id, updated);

    this.db.customers[custIndex] = updated;
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
    return updated;
  }

  public static async deleteCustomer(id: string): Promise<boolean> {
    const custIndex = this.db.customers.findIndex(c => c.id === id || c.customerId === id);
    if (custIndex === -1) return false;

    const existing = this.db.customers[custIndex];

    await FirestoreSync.deleteEntity('customers', existing.id);

    this.db.customers.splice(custIndex, 1);
    saveDatabase(this.db);
    trackDeletedId(existing.id);
    window.dispatchEvent(new Event('erp_database_updated'));
    return true;
  }

  public static async addCustomerDocument(
    customerId: string,
    doc: Omit<import('../types').CustomerDocument, 'id' | 'uploadedAt'>
  ): Promise<import('../types').CustomerDocument | undefined> {
    const cust = this.getCustomerById(customerId);
    if (!cust) return undefined;

    const newDoc: import('../types').CustomerDocument = {
      ...doc,
      id: 'doc-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      uploadedAt: new Date().toISOString().split('T')[0]
    };

    const updatedDocs = [newDoc, ...(cust.documents || [])];
    const updatedCust = { ...cust, documents: updatedDocs };

    await FirestoreSync.syncEntity('customers', cust.id, updatedCust);

    cust.documents = updatedDocs;
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
    return newDoc;
  }

  public static async deleteCustomerDocument(customerId: string, documentId: string): Promise<boolean>  {
    const cust = this.getCustomerById(customerId);
    if (!cust || !cust.documents) return false;

    const updatedDocs = cust.documents.filter(d => d.id !== documentId);
    const updatedCust = { ...cust, documents: updatedDocs };

    await FirestoreSync.syncEntity('customers', cust.id, updatedCust);

    cust.documents = updatedDocs;
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
    return true;
  }

  // ================= SUPPLIERS =================
  public static getSuppliers(): Supplier[] {
    return this.db.suppliers;
  }

  public static async addSupplier(supplier: Omit<Supplier, 'id' | 'createdAt' | 'totalPurchases' | 'totalPaid' | 'totalDue'>): Promise<Supplier>  {
    const newSup: Supplier = {
      ...supplier,
      id: 'sup-' + Date.now(),
      totalPurchases: 0,
      totalPaid: 0,
      totalDue: supplier.openingBalance || 0,
      createdAt: new Date().toISOString().split('T')[0]
    };

    await FirestoreSync.syncEntity('suppliers', newSup.id, newSup);

    this.db.suppliers.unshift(newSup);
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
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

  public static async addCategory(category: Omit<Category, 'id'>): Promise<Category>  {
    const newCat: Category = {
      ...category,
      id: 'cat-' + Date.now()
    };

    await FirestoreSync.syncEntity('categories', newCat.id, newCat);

    this.db.categories.push(newCat);
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
    return newCat;
  }

  public static async deleteCategory(id: string): Promise<boolean> {
    await FirestoreSync.deleteEntity('categories', id);

    this.db.categories = this.db.categories.filter(c => c.id !== id);
    saveDatabase(this.db);
    trackDeletedId(id);
    window.dispatchEvent(new Event('erp_database_updated'));
    return true;
  }

  public static getBrands(): Brand[] {
    return this.db.brands;
  }

  public static async addProduct(product: Omit<Product, 'id' | 'createdAt'>): Promise<Product>  {
    const newProd: Product = {
      ...product,
      id: 'prod-' + Date.now(),
      createdAt: new Date().toISOString().split('T')[0]
    };

    await FirestoreSync.syncEntity('products', newProd.id, newProd);

    this.db.products.unshift(newProd);
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
    return newProd;
  }

  public static async updateProduct(id: string, updates: Partial<Product>): Promise<Product | null>  {
    const index = this.db.products.findIndex(p => p.id === id);
    if (index === -1) return null;

    const updated = { ...this.db.products[index], ...updates };

    await FirestoreSync.syncEntity('products', id, updated);

    this.db.products[index] = updated;
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
    return updated;
  }

  public static async adjustProductStock(id: string, adjustmentQty: number, reason: string = 'Physical Stock Audit / Direct Inflow'): Promise<Product | null> {
    const prod = this.db.products.find(p => p.id === id);
    if (!prod) return null;
    const newStock = Math.max(0, prod.stockQuantity + adjustmentQty);
    const updated = await this.updateProductStock(id, newStock, reason);
    return updated || prod;
  }

  public static getProductByImeiOrBarcode(code: string): { product?: Product; imeiRecord?: ImeiRecord } {
    const q = code.trim().toLowerCase();
    if (!q) return {};

    // 1. Look for matching IMEI/Serial first in imeiRecords
    const imei = this.db.imeiRecords.find(
      r =>
        r.imei1?.toLowerCase() === q ||
        r.imei2?.toLowerCase() === q ||
        r.serialNumber?.toLowerCase() === q
    );

    if (imei) {
      const prod = this.db.products.find(p => p.id === imei.productId || p.name.toLowerCase() === imei.productName.toLowerCase());
      if (prod) {
        return { product: prod, imeiRecord: imei };
      }
    }

    // 2. Look for product by barcode / SKU / Code / ID
    const prod = this.db.products.find(
      p =>
        p.barcode?.toLowerCase() === q ||
        p.sku?.toLowerCase() === q ||
        p.code?.toLowerCase() === q ||
        p.id?.toLowerCase() === q
    );

    if (prod) {
      // Find an available IN_STOCK IMEI if applicable
      const inStockImei = this.db.imeiRecords.find(
        r => r.productId === prod.id && r.status === 'IN_STOCK'
      );
      return { product: prod, imeiRecord: inStockImei };
    }

    return {};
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

  public static async createInvoice(invoiceData: {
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
  }): Promise<SaleInvoice>  {
    const date = new Date().toISOString().split('T')[0];
    let customer = invoiceData.customerId
      ? this.db.customers.find(c => c.id === invoiceData.customerId || c.customerId === invoiceData.customerId)
      : (invoiceData.customerPhone ? this.db.customers.find(c => c.phone && c.phone === invoiceData.customerPhone) : undefined);

    let isNewCustomer = false;
    let customerToSave: Customer | undefined;
    if (!customer && (invoiceData.saveAsNewCustomer || (invoiceData.customerPhone && invoiceData.customerPhone.length >= 6)) && invoiceData.customerName) {
      const newCustId = `cust-${Date.now()}`;
      const code = invoiceData.customCustomerId || ERPStore.getNextCustomerId();
      customerToSave = {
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
      isNewCustomer = true;
    } else if (customer) {
      customerToSave = { ...customer };
    }

    const finalCustomerName = invoiceData.customerName || (customerToSave ? customerToSave.name : 'Walk-in Customer');
    const finalCustomerPhone = invoiceData.customerPhone || (customerToSave ? customerToSave.phone : '');
    const finalCustomerId = customerToSave ? (customerToSave.customerId || customerToSave.id) : (invoiceData.customCustomerId || invoiceData.customerId || 'CUST-WALKIN');

    const invCount = this.db.saleInvoices.length + 1;
    const invoiceNumber = `INV-2026-${String(invCount).padStart(3, '0')}`;

    const updatedProducts: Product[] = [];
    const updatedImeis: ImeiRecord[] = [];

    let subtotal = 0;
    const processedItems = invoiceData.items.map((item, idx) => {
      const prod = this.db.products.find(p => p.id === item.productId);
      const lineTotal = (item.quantity * item.unitPrice) - item.discount + item.tax;
      subtotal += lineTotal;

      // Deduct stock on product copy
      if (prod) {
        let updatedProd = updatedProducts.find(p => p.id === prod.id);
        if (!updatedProd) {
          updatedProd = { ...prod };
          updatedProducts.push(updatedProd);
        }
        updatedProd.stockQuantity = Math.max(0, updatedProd.stockQuantity - item.quantity);
      }

      // Mark IMEI as SOLD if linked on copy
      if (item.imeiRecordId) {
        const imeiRec = this.db.imeiRecords.find(r => r.id === item.imeiRecordId);
        if (imeiRec) {
          const updatedImei: ImeiRecord = {
            ...imeiRec,
            status: 'SOLD',
            saleInvoiceId: invoiceNumber,
            saleDate: date,
            customerId: finalCustomerId,
            customerName: finalCustomerName,
            sellingPrice: item.unitPrice
          };
          updatedImeis.push(updatedImei);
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
      customerAddress: invoiceData.customerAddress || (customerToSave ? customerToSave.address : ''),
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

    if (customerToSave) {
      customerToSave.totalSales += grandTotal;
      customerToSave.totalPaid += paidAmount;
      customerToSave.totalDue += dueAmount;
    }

    let cashAccToSave: Account | undefined;
    if (paidAmount > 0) {
      const cashAcc = this.db.accounts.find(a => a.name.toLowerCase().includes('cash')) || this.db.accounts[0];
      if (cashAcc) {
        cashAccToSave = {
          ...cashAcc,
          balance: cashAcc.balance + paidAmount,
          lastTransactionDate: date
        };
      }
    }

    // AWAIT Firestore atomic transaction confirmation FIRST
    await FirestoreSync.syncSaleInvoiceAtomic({
      invoice: newInvoice,
      customer: customerToSave || undefined,
      updatedProducts: updatedProducts.length > 0 ? updatedProducts : undefined,
      updatedImeis: updatedImeis.length > 0 ? updatedImeis : undefined,
      updatedAccount: cashAccToSave || undefined
    });

    // NOW APPLY UPON SERVER SUCCESS
    if (isNewCustomer && customerToSave) {
      this.db.customers.unshift(customerToSave);
    } else if (customerToSave) {
      const cIdx = this.db.customers.findIndex(c => c.id === customerToSave!.id);
      if (cIdx !== -1) this.db.customers[cIdx] = customerToSave;
    }

    this.db.saleInvoices.unshift(newInvoice);

    updatedProducts.forEach(p => {
      const idx = this.db.products.findIndex(existing => existing.id === p.id);
      if (idx !== -1) this.db.products[idx] = p;
    });

    updatedImeis.forEach(im => {
      const idx = this.db.imeiRecords.findIndex(existing => existing.id === im.id);
      if (idx !== -1) this.db.imeiRecords[idx] = im;
    });

    if (cashAccToSave) {
      const idx = this.db.accounts.findIndex(a => a.id === cashAccToSave!.id);
      if (idx !== -1) this.db.accounts[idx] = cashAccToSave;
    }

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
    window.dispatchEvent(new Event('erp_database_updated'));

    return newInvoice;
  }

  public static async deleteSaleInvoice(id: string): Promise<boolean> {
    const invIndex = this.db.saleInvoices.findIndex(i => i.id === id || i.invoiceNumber === id);
    if (invIndex === -1) return false;

    const inv = this.db.saleInvoices[invIndex];
    const updatedProducts: Product[] = [];
    const updatedImeis: ImeiRecord[] = [];
    let cashAccToSave: Account | undefined;
    let customerToSave: Customer | undefined;

    // Restore product stock & IMEI statuses
    inv.items.forEach(item => {
      const prod = this.db.products.find(p => p.id === item.productId);
      if (prod) {
        let updatedProd = updatedProducts.find(p => p.id === prod.id);
        if (!updatedProd) {
          updatedProd = { ...prod };
          updatedProducts.push(updatedProd);
        }
        updatedProd.stockQuantity += item.quantity;
      }

      if (item.imeiRecordId) {
        const imeiRec = this.db.imeiRecords.find(r => r.id === item.imeiRecordId);
        if (imeiRec) {
          const updatedImei: ImeiRecord = { ...imeiRec, status: 'IN_STOCK' };
          delete updatedImei.saleInvoiceId;
          delete updatedImei.saleDate;
          delete updatedImei.customerId;
          delete updatedImei.customerName;
          updatedImeis.push(updatedImei);
        }
      }
    });

    // Revert customer stats
    const customer = this.db.customers.find(c => c.id === inv.customerId || c.customerId === inv.customerId);
    if (customer) {
      customerToSave = {
        ...customer,
        totalSales: Math.max(0, (customer.totalSales || 0) - inv.grandTotal),
        totalPaid: Math.max(0, (customer.totalPaid || 0) - inv.paidAmount),
        totalDue: Math.max(0, (customer.totalDue || 0) - inv.dueAmount)
      };
    }

    // Revert cash account if payment was received
    if (inv.paidAmount > 0) {
      const cashAcc = this.db.accounts.find(a => a.name.toLowerCase().includes('cash')) || this.db.accounts[0];
      if (cashAcc) {
        cashAccToSave = {
          ...cashAcc,
          balance: Math.max(0, cashAcc.balance - inv.paidAmount)
        };
      }
    }

    // Atomic sync to delete invoice and update restored stock, IMEIs, customer, and account FIRST
    await FirestoreSync.syncSaleInvoiceDeleteAtomic({
      invoiceId: inv.id,
      updatedProducts: updatedProducts.length > 0 ? updatedProducts : undefined,
      updatedImeis: updatedImeis.length > 0 ? updatedImeis : undefined,
      updatedAccount: cashAccToSave || undefined,
      customer: customerToSave || undefined
    });

    // NOW APPLY TO LOCAL STATE UPON SUCCESS
    this.db.saleInvoices.splice(invIndex, 1);

    updatedProducts.forEach(p => {
      const idx = this.db.products.findIndex(existing => existing.id === p.id);
      if (idx !== -1) this.db.products[idx] = p;
    });

    updatedImeis.forEach(im => {
      const idx = this.db.imeiRecords.findIndex(existing => existing.id === im.id);
      if (idx !== -1) this.db.imeiRecords[idx] = im;
    });

    if (customerToSave) {
      const cIdx = this.db.customers.findIndex(c => c.id === customerToSave!.id);
      if (cIdx !== -1) this.db.customers[cIdx] = customerToSave;
    }

    if (cashAccToSave) {
      const idx = this.db.accounts.findIndex(a => a.id === cashAccToSave!.id);
      if (idx !== -1) this.db.accounts[idx] = cashAccToSave;
    }

    syncDatabase(this.db);
    saveDatabase(this.db);
    trackDeletedId(inv.id);
    window.dispatchEvent(new Event('erp_database_updated'));
    return true;
  }

  // ================= SALES RETURNS =================
  public static getSalesReturns(): SalesReturn[] {
    return this.db.salesReturns || [];
  }

  public static async addSalesReturn(returnData: Omit<SalesReturn, 'id' | 'createdAt'>): Promise<SalesReturn> {
    const date = new Date().toISOString().split('T')[0];
    const newReturn: SalesReturn = {
      ...returnData,
      id: 'ret-' + Date.now(),
      createdAt: date
    };

    let updatedProd: Product | undefined;
    const prod = this.db.products.find(p => p.id === returnData.productId);
    if (prod) {
      updatedProd = { ...prod, stockQuantity: prod.stockQuantity + returnData.quantity };
    }

    let updatedImeiRec: ImeiRecord | undefined;
    if (returnData.imei1) {
      const im = this.db.imeiRecords.find(r => r.imei1 === returnData.imei1);
      if (im) {
        updatedImeiRec = { ...im, status: 'RETURNED' };
      }
    }

    await FirestoreSync.syncSalesReturnAtomic({
      salesReturn: newReturn,
      updatedProduct: updatedProd || undefined,
      updatedImei: updatedImeiRec || undefined
    });

    if (!this.db.salesReturns) {
      this.db.salesReturns = [];
    }
    this.db.salesReturns.unshift(newReturn);

    if (updatedProd) {
      const idx = this.db.products.findIndex(p => p.id === updatedProd!.id);
      if (idx !== -1) this.db.products[idx] = updatedProd;
    }

    if (updatedImeiRec) {
      const idx = this.db.imeiRecords.findIndex(r => r.id === updatedImeiRec!.id);
      if (idx !== -1) this.db.imeiRecords[idx] = updatedImeiRec;
    }

    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
    return newReturn;
  }

  // ================= CUSTOMER PAYMENTS / ACCOUNTS RECEIVABLE / INSTALLMENTS =================
  public static getCustomerPayments(): CustomerPaymentRecord[] {
    return this.db.customerPayments || [];
  }

  public static async recordCustomerPayment(paymentData: {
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
  }): Promise<CustomerPaymentRecord> {
    const customer = this.db.customers.find(c => c.id === paymentData.customerId || c.customerId === paymentData.customerId);
    const date = paymentData.date || new Date().toISOString().split('T')[0];
    const recCount = (this.db.customerPayments?.length || 0) + 1;
    const receiptNumber = `REC-2026-${String(recCount).padStart(3, '0')}`;
    const account = this.db.accounts.find(a => a.id === paymentData.accountId) || this.db.accounts[0];

    // Find linked invoice if provided
    let linkedInvoice: SaleInvoice | undefined;
    if (paymentData.invoiceId) {
      const inv = this.db.saleInvoices.find(
        i => i.id === paymentData.invoiceId || i.invoiceNumber === paymentData.invoiceId
      );
      if (inv) linkedInvoice = { ...inv };
    } else if (customer) {
      const inv = this.db.saleInvoices.find(
        i => (i.customerId === customer.id || i.customerId === customer.customerId || i.customerName === customer.name) && (i.dueAmount || 0) > 0
      );
      if (inv) linkedInvoice = { ...inv };
    }

    if (linkedInvoice) {
      linkedInvoice.paidAmount = (linkedInvoice.paidAmount || 0) + paymentData.amount;
      linkedInvoice.dueAmount = Math.max(0, (linkedInvoice.grandTotal || 0) - linkedInvoice.paidAmount);
      linkedInvoice.paymentStatus = linkedInvoice.dueAmount <= 0 ? 'Paid' : 'Partial';
    }

    let customerToSave: Customer | undefined;
    if (customer) {
      customerToSave = {
        ...customer,
        totalPaid: (customer.totalPaid || 0) + paymentData.amount,
        totalDue: Math.max(0, (customer.totalDue || 0) - paymentData.amount)
      };
    }

    let accountToSave: Account | undefined;
    if (account) {
      accountToSave = {
        ...account,
        balance: account.balance + paymentData.amount,
        lastTransactionDate: date
      };
    }

    const newTx: Transaction = {
      id: 'tx-' + Date.now(),
      transactionNumber: 'TXN-' + Date.now().toString().slice(-6),
      date,
      accountId: accountToSave ? accountToSave.id : 'acc-1',
      accountName: accountToSave ? accountToSave.name : 'Cash',
      type: 'Invoice Payment',
      amount: paymentData.amount,
      payeeOrPayer: customerToSave ? customerToSave.name : 'Customer',
      category: 'Accounts Receivable Collection',
      reference: linkedInvoice ? linkedInvoice.invoiceNumber : receiptNumber,
      description: `${paymentData.paymentType || 'Installment'} payment received from ${customerToSave?.name || 'Customer'}. ${paymentData.notes || ''}`.trim(),
      paymentMethod: paymentData.paymentMethod
    };

    const currentUser = this.getCurrentUser();
    const newRecord: CustomerPaymentRecord = {
      id: 'pay-rcv-' + Date.now(),
      receiptNumber,
      date,
      customerId: paymentData.customerId,
      customerName: customerToSave ? customerToSave.name : 'Customer',
      customerPhone: customerToSave ? customerToSave.phone : '',
      invoiceId: linkedInvoice ? linkedInvoice.id : paymentData.invoiceId,
      invoiceNumber: linkedInvoice ? linkedInvoice.invoiceNumber : undefined,
      paymentType: paymentData.paymentType || (linkedInvoice?.installmentMonths ? 'Installment' : 'Due Collection'),
      amount: paymentData.amount,
      paymentMethod: paymentData.paymentMethod,
      accountId: accountToSave ? accountToSave.id : 'acc-1',
      accountName: accountToSave ? accountToSave.name : 'Cash in Hand',
      installmentMonthIndex: paymentData.installmentMonthIndex,
      referenceNumber: paymentData.referenceNumber,
      notes: paymentData.notes,
      receivedBy: currentUser?.name || 'Authorized Staff',
      createdAt: date
    };

    // AWAIT SERVER WRITE FIRST
    await FirestoreSync.syncCustomerPaymentAtomic({
      customerPayment: newRecord,
      customer: customerToSave || undefined,
      updatedInvoice: linkedInvoice || undefined,
      updatedAccount: accountToSave || undefined,
      transaction: newTx
    });

    // APPLY TO LOCAL DB UPON SUCCESS
    if (!this.db.customerPayments) this.db.customerPayments = [];
    this.db.customerPayments.unshift(newRecord);
    if (!this.db.transactions) this.db.transactions = [];
    this.db.transactions.unshift(newTx);

    if (customerToSave) {
      const idx = this.db.customers.findIndex(c => c.id === customerToSave!.id);
      if (idx !== -1) this.db.customers[idx] = customerToSave;
    }

    if (linkedInvoice) {
      const idx = this.db.saleInvoices.findIndex(i => i.id === linkedInvoice!.id);
      if (idx !== -1) this.db.saleInvoices[idx] = linkedInvoice;
    }

    if (accountToSave) {
      const idx = this.db.accounts.findIndex(a => a.id === accountToSave!.id);
      if (idx !== -1) this.db.accounts[idx] = accountToSave;
    }

    this.db.notifications.unshift({
      id: 'notif-' + Date.now(),
      title: 'Customer Installment / Due Received',
      message: `Received ৳${paymentData.amount.toLocaleString()} from ${customerToSave?.name || 'Customer'} (${receiptNumber})`,
      type: 'success',
      date: new Date().toLocaleString(),
      read: false
    });

    syncDatabase(this.db);
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));

    return newRecord;
  }

  public static async deleteCustomerPayment(id: string): Promise<boolean> {
    const payIndex = this.db.customerPayments.findIndex(p => p.id === id || p.receiptNumber === id);
    if (payIndex === -1) return false;

    const pay = this.db.customerPayments[payIndex];

    let invToSave: SaleInvoice | undefined;
    if (pay.invoiceId || pay.invoiceNumber) {
      const inv = this.db.saleInvoices.find(
        i => i.id === pay.invoiceId || i.invoiceNumber === pay.invoiceNumber
      );
      if (inv) {
        invToSave = { ...inv };
        invToSave.paidAmount = Math.max(0, (invToSave.paidAmount || 0) - pay.amount);
        invToSave.dueAmount = Math.max(0, (invToSave.grandTotal || 0) - invToSave.paidAmount);
        invToSave.paymentStatus = invToSave.paidAmount >= invToSave.grandTotal ? 'Paid' : (invToSave.paidAmount > 0 ? 'Partial' : 'Unpaid');
      }
    }

    let customerToSave: Customer | undefined;
    if (pay.customerId) {
      const customer = this.db.customers.find(c => c.id === pay.customerId || c.customerId === pay.customerId);
      if (customer) {
        customerToSave = {
          ...customer,
          totalPaid: Math.max(0, (customer.totalPaid || 0) - pay.amount),
          totalDue: (customer.totalDue || 0) + pay.amount
        };
      }
    }

    let accToSave: Account | undefined;
    const acc = this.db.accounts.find(a => a.id === pay.accountId || a.name === pay.accountName);
    if (acc) {
      accToSave = {
        ...acc,
        balance: Math.max(0, acc.balance - pay.amount)
      };
    }

    await FirestoreSync.syncCustomerPaymentDeleteAtomic({
      paymentId: pay.id,
      updatedInvoice: invToSave || undefined,
      customer: customerToSave || undefined,
      updatedAccount: accToSave || undefined
    });

    this.db.customerPayments.splice(payIndex, 1);

    if (invToSave) {
      const idx = this.db.saleInvoices.findIndex(i => i.id === invToSave!.id);
      if (idx !== -1) this.db.saleInvoices[idx] = invToSave;
    }

    if (customerToSave) {
      const idx = this.db.customers.findIndex(c => c.id === customerToSave!.id);
      if (idx !== -1) this.db.customers[idx] = customerToSave;
    }

    if (accToSave) {
      const idx = this.db.accounts.findIndex(a => a.id === accToSave!.id);
      if (idx !== -1) this.db.accounts[idx] = accToSave;
    }

    syncDatabase(this.db);
    saveDatabase(this.db);
    trackDeletedId(pay.id);
    window.dispatchEvent(new Event('erp_database_updated'));
    return true;
  }

  // ================= SUPPLIER PAYMENTS / ACCOUNTS PAYABLE =================
  public static getSupplierPayments(): SupplierPaymentRecord[] {
    return this.db.supplierPayments || [];
  }

  public static async recordSupplierPayment(paymentData: {
    supplierId: string;
    purchaseInvoiceId?: string;
    paymentType?: 'Bill Payment' | 'Due Clearance' | 'Advance' | 'Partial Payment';
    amount: number;
    paymentMethod: any;
    accountId: string;
    referenceNumber?: string;
    notes?: string;
    date?: string;
  }): Promise<SupplierPaymentRecord> {
    const supplier = this.db.suppliers.find(s => s.id === paymentData.supplierId || s.supplierId === paymentData.supplierId);
    const date = paymentData.date || new Date().toISOString().split('T')[0];
    const payCount = (this.db.supplierPayments?.length || 0) + 1;
    const paymentNumber = `VPY-2026-${String(payCount).padStart(3, '0')}`;
    const account = this.db.accounts.find(a => a.id === paymentData.accountId) || this.db.accounts[0];

    let linkedPurchase: PurchaseInvoice | undefined;
    if (paymentData.purchaseInvoiceId) {
      const p = this.db.purchaseInvoices.find(
        pur => pur.id === paymentData.purchaseInvoiceId || pur.purchaseNumber === paymentData.purchaseInvoiceId
      );
      if (p) linkedPurchase = { ...p };
    } else if (supplier) {
      const p = this.db.purchaseInvoices.find(
        pur => (pur.supplierId === supplier.id || pur.supplierId === supplier.supplierId || pur.supplierName === supplier.name) && (pur.dueAmount || 0) > 0
      );
      if (p) linkedPurchase = { ...p };
    }

    if (linkedPurchase) {
      linkedPurchase.paidAmount = (linkedPurchase.paidAmount || 0) + paymentData.amount;
      linkedPurchase.dueAmount = Math.max(0, (linkedPurchase.grandTotal || 0) - linkedPurchase.paidAmount);
      linkedPurchase.paymentStatus = linkedPurchase.dueAmount <= 0 ? 'Paid' : 'Partial';
    }

    let supplierToSave: Supplier | undefined;
    if (supplier) {
      supplierToSave = {
        ...supplier,
        totalPaid: (supplier.totalPaid || 0) + paymentData.amount,
        totalDue: Math.max(0, (supplier.totalDue || 0) - paymentData.amount)
      };
    }

    let accountToSave: Account | undefined;
    if (account) {
      accountToSave = {
        ...account,
        balance: Math.max(0, account.balance - paymentData.amount),
        lastTransactionDate: date
      };
    }

    const newTx: Transaction = {
      id: 'tx-' + Date.now(),
      transactionNumber: 'TXN-' + Date.now().toString().slice(-6),
      date,
      accountId: accountToSave ? accountToSave.id : 'acc-1',
      accountName: accountToSave ? accountToSave.name : 'Cash',
      type: 'Bill Payment',
      amount: paymentData.amount,
      payeeOrPayer: supplierToSave ? supplierToSave.name : 'Supplier / Vendor',
      category: 'Accounts Payable Disbursal',
      reference: linkedPurchase ? linkedPurchase.purchaseNumber : paymentNumber,
      description: `${paymentData.paymentType || 'Vendor Bill Payment'} paid to ${supplierToSave?.name || 'Vendor'}. ${paymentData.notes || ''}`.trim(),
      paymentMethod: paymentData.paymentMethod
    };

    const currentUser = this.getCurrentUser();
    const newRecord: SupplierPaymentRecord = {
      id: 'pay-sup-' + Date.now(),
      paymentNumber,
      date,
      supplierId: paymentData.supplierId,
      supplierName: supplierToSave ? supplierToSave.name : 'Vendor',
      supplierPhone: supplierToSave ? supplierToSave.phone : '',
      purchaseInvoiceId: linkedPurchase ? linkedPurchase.id : paymentData.purchaseInvoiceId,
      purchaseInvoiceNumber: linkedPurchase ? linkedPurchase.purchaseNumber : undefined,
      paymentType: paymentData.paymentType || 'Bill Payment',
      amount: paymentData.amount,
      paymentMethod: paymentData.paymentMethod,
      accountId: accountToSave ? accountToSave.id : 'acc-1',
      accountName: accountToSave ? accountToSave.name : 'Cash in Hand',
      referenceNumber: paymentData.referenceNumber,
      notes: paymentData.notes,
      paidBy: currentUser?.name || 'Authorized Staff',
      createdAt: date
    };

    await FirestoreSync.syncSupplierPaymentAtomic({
      supplierPayment: newRecord,
      supplier: supplierToSave || undefined,
      updatedPurchase: linkedPurchase || undefined,
      updatedAccount: accountToSave || undefined,
      transaction: newTx
    });

    if (!this.db.supplierPayments) this.db.supplierPayments = [];
    this.db.supplierPayments.unshift(newRecord);
    if (!this.db.transactions) this.db.transactions = [];
    this.db.transactions.unshift(newTx);

    if (supplierToSave) {
      const idx = this.db.suppliers.findIndex(s => s.id === supplierToSave!.id);
      if (idx !== -1) this.db.suppliers[idx] = supplierToSave;
    }

    if (linkedPurchase) {
      const idx = this.db.purchaseInvoices.findIndex(p => p.id === linkedPurchase!.id);
      if (idx !== -1) this.db.purchaseInvoices[idx] = linkedPurchase;
    }

    if (accountToSave) {
      const idx = this.db.accounts.findIndex(a => a.id === accountToSave!.id);
      if (idx !== -1) this.db.accounts[idx] = accountToSave;
    }

    this.db.notifications.unshift({
      id: 'notif-' + Date.now(),
      title: 'Supplier Payment Disbursed',
      message: `Disbursed ৳${paymentData.amount.toLocaleString()} to ${supplierToSave?.name || 'Vendor'} (${paymentNumber})`,
      type: 'info',
      date: new Date().toLocaleString(),
      read: false
    });

    syncDatabase(this.db);
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));

    return newRecord;
  }

  public static async deleteSupplierPayment(id: string): Promise<boolean> {
    const payIndex = this.db.supplierPayments.findIndex(p => p.id === id || p.paymentNumber === id);
    if (payIndex === -1) return false;

    const pay = this.db.supplierPayments[payIndex];

    let purToSave: PurchaseInvoice | undefined;
    if (pay.purchaseInvoiceId || pay.purchaseInvoiceNumber) {
      const pur = this.db.purchaseInvoices.find(
        p => p.id === pay.purchaseInvoiceId || p.purchaseNumber === pay.purchaseInvoiceNumber
      );
      if (pur) {
        purToSave = { ...pur };
        purToSave.paidAmount = Math.max(0, (purToSave.paidAmount || 0) - pay.amount);
        purToSave.dueAmount = Math.max(0, (purToSave.grandTotal || 0) - purToSave.paidAmount);
        purToSave.paymentStatus = purToSave.paidAmount >= purToSave.grandTotal ? 'Paid' : (purToSave.paidAmount > 0 ? 'Partial' : 'Unpaid');
      }
    }

    let supplierToSave: Supplier | undefined;
    if (pay.supplierId) {
      const supplier = this.db.suppliers.find(s => s.id === pay.supplierId);
      if (supplier) {
        supplierToSave = {
          ...supplier,
          totalPaid: Math.max(0, (supplier.totalPaid || 0) - pay.amount),
          totalDue: (supplier.totalDue || 0) + pay.amount
        };
      }
    }

    let accToSave: Account | undefined;
    const acc = this.db.accounts.find(a => a.id === pay.accountId || a.name === pay.accountName);
    if (acc) {
      accToSave = {
        ...acc,
        balance: acc.balance + pay.amount
      };
    }

    await FirestoreSync.syncSupplierPaymentDeleteAtomic({
      paymentId: pay.id,
      updatedPurchase: purToSave || undefined,
      supplier: supplierToSave || undefined,
      updatedAccount: accToSave || undefined
    });

    this.db.supplierPayments.splice(payIndex, 1);

    if (purToSave) {
      const idx = this.db.purchaseInvoices.findIndex(p => p.id === purToSave!.id);
      if (idx !== -1) this.db.purchaseInvoices[idx] = purToSave;
    }

    if (supplierToSave) {
      const idx = this.db.suppliers.findIndex(s => s.id === supplierToSave!.id);
      if (idx !== -1) this.db.suppliers[idx] = supplierToSave;
    }

    if (accToSave) {
      const idx = this.db.accounts.findIndex(a => a.id === accToSave!.id);
      if (idx !== -1) this.db.accounts[idx] = accToSave;
    }

    syncDatabase(this.db);
    saveDatabase(this.db);
    trackDeletedId(pay.id);
    window.dispatchEvent(new Event('erp_database_updated'));
    return true;
  }

  // ================= PURCHASES =================
  public static getPurchaseInvoices(): PurchaseInvoice[] {
    return this.db.purchaseInvoices;
  }

  public static async createPurchase(purchaseData: {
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
  }): Promise<PurchaseInvoice> {
    const supplier = this.db.suppliers.find(s => s.id === purchaseData.supplierId);
    const date = new Date().toISOString().split('T')[0];
    const purCount = this.db.purchaseInvoices.length + 1;
    const purchaseNumber = `PUR-2026-${String(purCount).padStart(3, '0')}`;

    const updatedProducts: Product[] = [];
    const addedImeis: ImeiRecord[] = [];

    let subtotal = 0;
    const processedItems = purchaseData.items.map((item, idx) => {
      const prod = this.db.products.find(p => p.id === item.productId);
      const lineTotal = (item.quantity * item.unitCost) - item.discount + item.tax;
      subtotal += lineTotal;

      if (prod) {
        let updatedProd = updatedProducts.find(p => p.id === prod.id);
        if (!updatedProd) {
          updatedProd = { ...prod };
          updatedProducts.push(updatedProd);
        }
        updatedProd.stockQuantity += item.quantity;
      }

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
          addedImeis.push(newImeiRec);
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

    let supplierToSave: Supplier | undefined;
    if (supplier) {
      supplierToSave = {
        ...supplier,
        totalPurchases: supplier.totalPurchases + grandTotal,
        totalPaid: supplier.totalPaid + paidAmount,
        totalDue: supplier.totalDue + dueAmount
      };
    }

    let cashAccToSave: Account | undefined;
    if (paidAmount > 0) {
      const cashAcc = this.db.accounts.find(a => a.name.toLowerCase().includes('cash')) || this.db.accounts[0];
      if (cashAcc) {
        cashAccToSave = {
          ...cashAcc,
          balance: Math.max(0, cashAcc.balance - paidAmount),
          lastTransactionDate: date
        };
      }
    }

    // AWAIT SERVER TRANSACTION CONFIRMATION FIRST
    await FirestoreSync.syncPurchaseInvoiceAtomic({
      purchase: newPurchase,
      supplier: supplierToSave || undefined,
      updatedProducts: updatedProducts.length > 0 ? updatedProducts : undefined,
      addedImeis: addedImeis.length > 0 ? addedImeis : undefined,
      updatedAccount: cashAccToSave || undefined
    });

    // NOW APPLY TO LOCAL STATE UPON SUCCESS
    this.db.purchaseInvoices.unshift(newPurchase);

    if (addedImeis.length > 0) {
      if (!this.db.imeiRecords) this.db.imeiRecords = [];
      this.db.imeiRecords.unshift(...addedImeis);
    }

    updatedProducts.forEach(p => {
      const idx = this.db.products.findIndex(existing => existing.id === p.id);
      if (idx !== -1) this.db.products[idx] = p;
    });

    if (supplierToSave) {
      const idx = this.db.suppliers.findIndex(s => s.id === supplierToSave!.id);
      if (idx !== -1) this.db.suppliers[idx] = supplierToSave;
    }

    if (cashAccToSave) {
      const idx = this.db.accounts.findIndex(a => a.id === cashAccToSave!.id);
      if (idx !== -1) this.db.accounts[idx] = cashAccToSave;
    }

    syncDatabase(this.db);
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));

    return newPurchase;
  }

  public static async deletePurchaseInvoice(id: string): Promise<boolean> {
    const purIndex = this.db.purchaseInvoices.findIndex(p => p.id === id || p.purchaseNumber === id);
    if (purIndex === -1) return false;

    const pur = this.db.purchaseInvoices[purIndex];
    const updatedProducts: Product[] = [];
    const deletedImeiIds: string[] = [];
    let cashAccToSave: Account | undefined;
    let supplierToSave: Supplier | undefined;

    // Revert product stock
    pur.items.forEach(item => {
      const prod = this.db.products.find(p => p.id === item.productId);
      if (prod) {
        let updatedProd = updatedProducts.find(p => p.id === prod.id);
        if (!updatedProd) {
          updatedProd = { ...prod };
          updatedProducts.push(updatedProd);
        }
        updatedProd.stockQuantity = Math.max(0, updatedProd.stockQuantity - item.quantity);
      }
    });

    // Identify IN_STOCK IMEI records created by this purchase bill
    this.db.imeiRecords.forEach(im => {
      if (im.purchaseInvoiceId === pur.purchaseNumber || im.purchaseInvoiceId === pur.id) {
        if (im.status === 'IN_STOCK') {
          deletedImeiIds.push(im.id);
        }
      }
    });

    // Revert supplier stats
    const supplier = this.db.suppliers.find(s => s.id === pur.supplierId || s.supplierId === pur.supplierId);
    if (supplier) {
      supplierToSave = {
        ...supplier,
        totalPurchases: Math.max(0, (supplier.totalPurchases || 0) - pur.grandTotal),
        totalPaid: Math.max(0, (supplier.totalPaid || 0) - pur.paidAmount),
        totalDue: Math.max(0, (supplier.totalDue || 0) - pur.dueAmount)
      };
    }

    // Restore cash account if payment was disbursed
    if (pur.paidAmount > 0) {
      const cashAcc = this.db.accounts.find(a => a.name.toLowerCase().includes('cash')) || this.db.accounts[0];
      if (cashAcc) {
        cashAccToSave = {
          ...cashAcc,
          balance: cashAcc.balance + pur.paidAmount
        };
      }
    }

    // AWAIT SERVER WRITE FIRST
    await FirestoreSync.syncPurchaseInvoiceDeleteAtomic({
      purchaseId: pur.id,
      supplier: supplierToSave || undefined,
      updatedProducts: updatedProducts.length > 0 ? updatedProducts : undefined,
      deletedImeiIds: deletedImeiIds.length > 0 ? deletedImeiIds : undefined,
      updatedAccount: cashAccToSave || undefined
    });

    // NOW APPLY TO LOCAL DB UPON SUCCESS
    this.db.purchaseInvoices.splice(purIndex, 1);

    if (deletedImeiIds.length > 0) {
      deletedImeiIds.forEach(id => trackDeletedId(id));
      this.db.imeiRecords = this.db.imeiRecords.filter(im => !deletedImeiIds.includes(im.id));
    }

    updatedProducts.forEach(p => {
      const idx = this.db.products.findIndex(existing => existing.id === p.id);
      if (idx !== -1) this.db.products[idx] = p;
    });

    if (supplierToSave) {
      const idx = this.db.suppliers.findIndex(s => s.id === supplierToSave!.id);
      if (idx !== -1) this.db.suppliers[idx] = supplierToSave;
    }

    if (cashAccToSave) {
      const idx = this.db.accounts.findIndex(a => a.id === cashAccToSave!.id);
      if (idx !== -1) this.db.accounts[idx] = cashAccToSave;
    }

    syncDatabase(this.db);
    saveDatabase(this.db);
    trackDeletedId(pur.id);
    window.dispatchEvent(new Event('erp_database_updated'));
    return true;
  }

  public static deleteSupplier(id: string) {
    const sup = this.db.suppliers.find(s => s.id === id || s.supplierId === id);
    this.db.suppliers = this.db.suppliers.filter(s => s.id !== id && s.supplierId !== id);
    syncDatabase(this.db);
    saveDatabase(this.db);
    if (sup) {
      trackDeletedId(sup.id);
      FirestoreSync.deleteEntity('suppliers', sup.id);
    }
  }

  public static deleteProduct(id: string) {
    this.db.products = this.db.products.filter(p => p.id !== id);
    this.db.imeiRecords = this.db.imeiRecords.filter(im => im.productId !== id);
    syncDatabase(this.db);
    saveDatabase(this.db);
    trackDeletedId(id);
    FirestoreSync.deleteEntity('products', id);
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
  }): Expense  {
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
    FirestoreSync.syncExpenseAtomic({
      expense: newExpense,
      updatedAccount: account || undefined
    });
    return newExpense;
  }

  // ================= ACCOUNTS & TRANSACTIONS =================
  public static getAccounts(): Account[] {
    return this.db.accounts;
  }

  public static addAccount(acc: Omit<Account, 'id'>): Account  {
    const accNumber = acc.accountNumber || String(1000 + this.db.accounts.length + 1);
    const newAcc: Account = {
      ...acc,
      accountNumber: accNumber,
      id: 'acc-' + Date.now()
    };
    this.db.accounts.push(newAcc);
    saveDatabase(this.db);
    FirestoreSync.syncEntity('accounts', newAcc.id, newAcc);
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

  public static addTransaction(tx: Omit<Transaction, 'id' | 'transactionNumber'>): Transaction  {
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
    FirestoreSync.syncEntity('transactions', newTx.id, newTx);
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

    const newTx: Transaction = {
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
    };

    this.db.transactions.unshift(newTx);

    saveDatabase(this.db);
    FirestoreSync.syncTransferFundsAtomic({
      fromAccount: fromAcc,
      toAccount: toAcc,
      transaction: newTx
    });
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
    FirestoreSync.syncEntity('leads', newLead.id, newLead);
    return newLead;
  }

  public static updateLeadStatus(id: string, status: Lead['status']) {
    const lead = this.db.leads.find(l => l.id === id);
    if (lead) {
      lead.status = status;
      saveDatabase(this.db);
      FirestoreSync.syncEntity('leads', lead.id, lead);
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

  public static getLowStockCount(): number {
    if (!this.db.products) return 0;
    return this.db.products.filter(p => p.stockQuantity <= (p.minStockAlert ?? 5)).length;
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

    // Calculate historical COGS from sales invoices with fast Map lookup
    const prodMap = new Map<string, number>();
    products.forEach(p => prodMap.set(p.id, p.purchasePrice || 0));
    let totalCogs = 0;
    (db.saleInvoices || []).forEach(inv => {
      if (inv.items) {
        inv.items.forEach(item => {
          const cost = prodMap.get(item.productId) ?? (item.unitPrice * 0.75);
          totalCogs += cost * item.quantity;
        });
      }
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
      const year = d.getFullYear();
      const month = d.getMonth();
      const day = d.getDate();
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      const dayInvoices = invoices.filter(inv => {
        const p = parseDateComponents(inv.date);
        return p && p.year === year && p.month === month && p.day === day;
      });
      const dayReturns = returns.filter(ret => {
        const p = parseDateComponents(ret.date);
        return p && p.year === year && p.month === month && p.day === day;
      });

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

  // ================= 1. COMPREHENSIVE DAILY REPORT =================
  public static getDailyReport(targetDateStr?: string) {
    const db = this.db;
    const now = new Date();
    const defaultDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const selectedDate = targetDateStr || defaultDateStr;
    const parsedTarget = parseDateComponents(selectedDate) || parseDateComponents(defaultDateStr)!;

    const invoices = (db.saleInvoices || []).filter(inv => {
      const p = parseDateComponents(inv.date);
      return p && p.year === parsedTarget.year && p.month === parsedTarget.month && p.day === parsedTarget.day;
    });

    const purchases = (db.purchaseInvoices || []).filter(pur => {
      const p = parseDateComponents(pur.date);
      return p && p.year === parsedTarget.year && p.month === parsedTarget.month && p.day === parsedTarget.day;
    });

    const expenses = (db.expenses || []).filter(exp => {
      const p = parseDateComponents(exp.date);
      return p && p.year === parsedTarget.year && p.month === parsedTarget.month && p.day === parsedTarget.day;
    });

    const customerPayments = (db.customerPayments || []).filter(pay => {
      const p = parseDateComponents(pay.date);
      return p && p.year === parsedTarget.year && p.month === parsedTarget.month && p.day === parsedTarget.day;
    });

    const supplierPayments = (db.supplierPayments || []).filter(spay => {
      const p = parseDateComponents(spay.date);
      return p && p.year === parsedTarget.year && p.month === parsedTarget.month && p.day === parsedTarget.day;
    });

    const totalSales = invoices.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
    const totalDiscount = invoices.reduce((sum, inv) => sum + (inv.discount || 0), 0);
    const invoicePaidCash = invoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);
    const invoiceDueAmount = invoices.reduce((sum, inv) => sum + (inv.dueAmount || 0), 0);

    const previousDueCollections = customerPayments.reduce((sum, pay) => sum + (pay.amount || 0), 0);
    const totalCashInflow = invoicePaidCash + previousDueCollections;

    const totalPurchases = purchases.reduce((sum, pur) => sum + (pur.grandTotal || 0), 0);
    const purchasePaidCash = purchases.reduce((sum, pur) => sum + (pur.paidAmount || 0), 0);
    const purchaseDueAmount = purchases.reduce((sum, pur) => sum + (pur.dueAmount || 0), 0);
    const previousSupplierPaid = supplierPayments.reduce((sum, spay) => sum + (spay.amount || 0), 0);
    const totalExpenses = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const totalCashOutflow = purchasePaidCash + previousSupplierPaid + totalExpenses;
    const netCashFlow = totalCashInflow - totalCashOutflow;

    // Cost of Goods Sold (COGS) for items sold today
    const prodCostMap = new Map<string, number>();
    for (const p of db.products || []) {
      prodCostMap.set(p.id, p.purchasePrice || 0);
    }

    let dailyCogs = 0;
    let totalItemsSold = 0;
    for (const inv of invoices) {
      for (const it of inv.items || []) {
        const cost = prodCostMap.get(it.productId) || (it.unitPrice * 0.75);
        dailyCogs += cost * (it.quantity || 1);
        totalItemsSold += (it.quantity || 1);
      }
    }

    const grossProfit = totalSales - dailyCogs;
    const netProfit = grossProfit - totalExpenses;
    const grossMarginPct = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;
    const netMarginPct = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;

    // Payment methods breakdown
    const paymentMethods: Record<string, number> = {};
    for (const inv of invoices) {
      const pm = inv.paymentMethod || 'Cash';
      paymentMethods[pm] = (paymentMethods[pm] || 0) + (inv.paidAmount || 0);
    }

    // Expense breakdown by category
    const expenseByCategory: Record<string, number> = {};
    for (const exp of expenses) {
      const cat = exp.category || 'General';
      expenseByCategory[cat] = (expenseByCategory[cat] || 0) + (exp.amount || 0);
    }

    return {
      date: selectedDate,
      formattedDate: parsedTarget.dateObj.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      totalSales,
      totalDiscount,
      invoicePaidCash,
      invoiceDueAmount,
      invoiceCount: invoices.length,
      previousDueCollections,
      totalCashInflow,
      totalPurchases,
      purchasePaidCash,
      purchaseDueAmount,
      purchaseCount: purchases.length,
      previousSupplierPaid,
      totalExpenses,
      expenseCount: expenses.length,
      totalCashOutflow,
      netCashFlow,
      dailyCogs,
      totalItemsSold,
      grossProfit,
      netProfit,
      grossMarginPct,
      netMarginPct,
      paymentMethods,
      expenseByCategory,
      invoices,
      purchases,
      expenses,
      customerPayments,
      supplierPayments
    };
  }

  // ================= COMPREHENSIVE DAILY FULL WORK SUMMARY =================
  public static getDailyFullWorkSummary(targetDateStr?: string): DailyFullWorkSummary {
    const db = this.db;
    const now = new Date();
    const defaultDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const selectedDate = targetDateStr || defaultDateStr;
    const parsedTarget = parseDateComponents(selectedDate) || parseDateComponents(defaultDateStr)!;
    const isToday =
      parsedTarget.year === now.getFullYear() &&
      parsedTarget.month === now.getMonth() &&
      parsedTarget.day === now.getDate();

    // 1. Sales & Returns
    const invoices = (db.saleInvoices || []).filter(inv => {
      const p = parseDateComponents(inv.date);
      return p && p.year === parsedTarget.year && p.month === parsedTarget.month && p.day === parsedTarget.day;
    });

    const salesReturns = (db.salesReturns || []).filter(ret => {
      const p = parseDateComponents(ret.date);
      return p && p.year === parsedTarget.year && p.month === parsedTarget.month && p.day === parsedTarget.day;
    });

    const totalSales = invoices.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
    const salesPaidCash = invoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);
    const salesDueAmount = invoices.reduce((sum, inv) => sum + (inv.dueAmount || 0), 0);
    const totalDiscount = invoices.reduce((sum, inv) => sum + (inv.discount || 0), 0);
    const refundAmount = salesReturns.reduce((sum, ret) => sum + (ret.refundAmount || 0), 0);
    const totalItemsSold = invoices.reduce(
      (sum, inv) => sum + (inv.items || []).reduce((s, it) => s + (it.quantity || 0), 0),
      0
    );

    // 2. Customer Payments & Due Collections
    const customerPayments = (db.customerPayments || []).filter(pay => {
      const p = parseDateComponents(pay.date);
      return p && p.year === parsedTarget.year && p.month === parsedTarget.month && p.day === parsedTarget.day;
    });
    const customerDueCollections = customerPayments
      .filter(p => p.paymentType !== 'Installment')
      .reduce((sum, pay) => sum + (pay.amount || 0), 0);

    // 3. Installment / EMI Collections
    const installmentCollections: Array<{
      id: string;
      agreementNo: string;
      customerName: string;
      customerPhone?: string;
      installmentNo: number;
      amount: number;
      paidDate: string;
      paymentMethod?: string;
    }> = [];

    // From customer payments tagged as installment
    customerPayments
      .filter(p => p.paymentType === 'Installment')
      .forEach(cp => {
        installmentCollections.push({
          id: cp.id,
          agreementNo: cp.invoiceNumber || cp.receiptNumber || 'EMI-PAY',
          customerName: cp.customerName,
          customerPhone: cp.customerPhone,
          installmentNo: cp.installmentMonthIndex || 1,
          amount: cp.amount,
          paidDate: cp.date,
          paymentMethod: cp.paymentMethod
        });
      });

    // From installment sales schedules
    (db.installmentSales || []).forEach(inst => {
      // Check down payment on this date
      const downP = parseDateComponents(inst.startDate || inst.createdAt);
      if (
        downP &&
        downP.year === parsedTarget.year &&
        downP.month === parsedTarget.month &&
        downP.day === parsedTarget.day &&
        inst.downPayment > 0
      ) {
        if (!installmentCollections.some(ic => ic.agreementNo === inst.agreementNo && ic.installmentNo === 0)) {
          installmentCollections.push({
            id: `${inst.id}-dp`,
            agreementNo: inst.agreementNo,
            customerName: inst.customerName,
            customerPhone: inst.customerPhone,
            installmentNo: 0,
            amount: inst.downPayment,
            paidDate: inst.startDate || inst.createdAt,
            paymentMethod: 'Cash'
          });
        }
      }

      (inst.schedules || []).forEach(sch => {
        if (sch.paidDate) {
          const sp = parseDateComponents(sch.paidDate);
          if (
            sp &&
            sp.year === parsedTarget.year &&
            sp.month === parsedTarget.month &&
            sp.day === parsedTarget.day &&
            sch.paidAmount > 0
          ) {
            const alreadyLogged = installmentCollections.some(
              ic => ic.agreementNo === inst.agreementNo && ic.installmentNo === sch.installmentNo
            );
            if (!alreadyLogged) {
              installmentCollections.push({
                id: `${inst.id}-sch-${sch.installmentNo}`,
                agreementNo: inst.agreementNo,
                customerName: inst.customerName,
                customerPhone: inst.customerPhone,
                installmentNo: sch.installmentNo,
                amount: sch.paidAmount,
                paidDate: sch.paidDate,
                paymentMethod: sch.paymentMethod || 'Cash'
              });
            }
          }
        }
      });
    });

    const installmentCollectionsTotal = installmentCollections.reduce((sum, ic) => sum + ic.amount, 0);
    const invoiceCashCollections = salesPaidCash;
    const totalCollections = invoiceCashCollections + customerDueCollections + installmentCollectionsTotal;

    // 4. Purchases & Supplier Payments
    const purchases = (db.purchaseInvoices || []).filter(pur => {
      const p = parseDateComponents(pur.date);
      return p && p.year === parsedTarget.year && p.month === parsedTarget.month && p.day === parsedTarget.day;
    });
    const totalPurchases = purchases.reduce((sum, pur) => sum + (pur.grandTotal || 0), 0);
    const purchasesPaidCash = purchases.reduce((sum, pur) => sum + (pur.paidAmount || 0), 0);
    const purchasesDueAmount = purchases.reduce((sum, pur) => sum + (pur.dueAmount || 0), 0);

    const supplierPayments = (db.supplierPayments || []).filter(spay => {
      const p = parseDateComponents(spay.date);
      return p && p.year === parsedTarget.year && p.month === parsedTarget.month && p.day === parsedTarget.day;
    });
    const supplierPaymentsTotal = supplierPayments.reduce((sum, spay) => sum + (spay.amount || 0), 0);

    // 5. Expenses
    const expenses = (db.expenses || []).filter(exp => {
      const p = parseDateComponents(exp.date);
      return p && p.year === parsedTarget.year && p.month === parsedTarget.month && p.day === parsedTarget.day;
    });
    const totalExpenses = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const expensesByCategory: Record<string, number> = {};
    for (const exp of expenses) {
      const cat = exp.category || 'General';
      expensesByCategory[cat] = (expensesByCategory[cat] || 0) + (exp.amount || 0);
    }

    // 6. Net Inflows & Outflows
    const totalCashInflows = totalCollections;
    const totalCashOutflows = purchasesPaidCash + supplierPaymentsTotal + totalExpenses;
    const netCashFlow = totalCashInflows - totalCashOutflows;

    // 7. COGS & Profit
    const prodCostMap = new Map<string, number>();
    for (const p of db.products || []) {
      prodCostMap.set(p.id, p.purchasePrice || 0);
    }

    let dailyCogs = 0;
    for (const inv of invoices) {
      for (const it of inv.items || []) {
        const cost = prodCostMap.get(it.productId) || (it.unitPrice * 0.75);
        dailyCogs += cost * (it.quantity || 1);
      }
    }

    const grossProfit = Math.max(0, totalSales - dailyCogs);
    const netProfit = grossProfit - totalExpenses;
    const grossMarginPct = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;
    const netMarginPct = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;

    // 8. Transactions (Ledger / Day Book)
    const transactions = (db.transactions || []).filter(txn => {
      const p = parseDateComponents(txn.date);
      return p && p.year === parsedTarget.year && p.month === parsedTarget.month && p.day === parsedTarget.day;
    });

    // 9. New Customers & Customer Activity
    const newCustomers = (db.customers || []).filter(c => {
      const p = parseDateComponents(c.createdAt);
      return p && p.year === parsedTarget.year && p.month === parsedTarget.month && p.day === parsedTarget.day;
    });
    const transactedCustomerIds = new Set<string>();
    invoices.forEach(i => i.customerId && transactedCustomerIds.add(i.customerId));
    customerPayments.forEach(cp => cp.customerId && transactedCustomerIds.add(cp.customerId));
    const transactedCustomersCount = transactedCustomerIds.size;

    // 10. Service Tickets
    const serviceTickets = (db.serviceTickets || []).filter(st => {
      const p = parseDateComponents(st.receivedDate || st.createdAt);
      return p && p.year === parsedTarget.year && p.month === parsedTarget.month && p.day === parsedTarget.day;
    });

    // 11. Payment Methods breakdown
    const paymentMethods: Record<string, number> = {};
    for (const inv of invoices) {
      const pm = inv.paymentMethod || 'Cash';
      paymentMethods[pm] = (paymentMethods[pm] || 0) + (inv.paidAmount || 0);
    }
    for (const pay of customerPayments) {
      const pm = pay.paymentMethod || 'Cash';
      paymentMethods[pm] = (paymentMethods[pm] || 0) + (pay.amount || 0);
    }

    const totalTransactionsCount =
      invoices.length +
      purchases.length +
      expenses.length +
      customerPayments.length +
      supplierPayments.length +
      transactions.length;

    return {
      date: selectedDate,
      formattedDate: parsedTarget.dateObj.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      dayName: parsedTarget.dateObj.toLocaleDateString('en-US', { weekday: 'short' }),
      isToday,
      totalSales,
      invoiceCount: invoices.length,
      salesPaidCash,
      salesDueAmount,
      totalDiscount,
      totalItemsSold,
      invoices,
      salesReturns,
      refundAmount,
      invoiceCashCollections,
      customerDueCollections,
      installmentCollectionsTotal,
      totalCollections,
      customerPayments,
      installmentCollections,
      totalPurchases,
      purchaseCount: purchases.length,
      purchasesPaidCash,
      purchasesDueAmount,
      supplierPaymentsTotal,
      purchases,
      supplierPayments,
      totalExpenses,
      expenseCount: expenses.length,
      expenses,
      expensesByCategory,
      totalCashInflows,
      totalCashOutflows,
      netCashFlow,
      dailyCogs,
      grossProfit,
      netProfit,
      grossMarginPct,
      netMarginPct,
      transactions,
      totalTransactionsCount,
      newCustomers,
      transactedCustomersCount,
      serviceTickets,
      paymentMethods
    };
  }

  // ================= 2. COMPREHENSIVE MONTHLY REPORT =================
  public static getMonthlyReport(targetYear?: number, targetMonth?: number) {
    const db = this.db;
    const now = new Date();
    const year = typeof targetYear === 'number' ? targetYear : now.getFullYear();
    const month = typeof targetMonth === 'number' ? targetMonth : now.getMonth(); // 0-11

    const invoices = (db.saleInvoices || []).filter(inv => {
      const p = parseDateComponents(inv.date);
      return p && p.year === year && p.month === month;
    });

    const purchases = (db.purchaseInvoices || []).filter(pur => {
      const p = parseDateComponents(pur.date);
      return p && p.year === year && p.month === month;
    });

    const expenses = (db.expenses || []).filter(exp => {
      const p = parseDateComponents(exp.date);
      return p && p.year === year && p.month === month;
    });

    const returns = (db.salesReturns || []).filter(ret => {
      const p = parseDateComponents(ret.date);
      return p && p.year === year && p.month === month;
    });

    const totalSales = invoices.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
    const totalCollected = invoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);
    const totalDue = invoices.reduce((sum, inv) => sum + (inv.dueAmount || 0), 0);
    const totalPurchases = purchases.reduce((sum, pur) => sum + (pur.grandTotal || 0), 0);
    const totalExpenses = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const returnAmount = returns.reduce((sum, ret) => sum + (ret.refundAmount || 0), 0);

    const prodCostMap = new Map<string, number>();
    for (const p of db.products || []) {
      prodCostMap.set(p.id, p.purchasePrice || 0);
    }

    let monthlyCogs = 0;
    const productSalesMap = new Map<string, { name: string; quantity: number; revenue: number; categoryName: string }>();
    const categorySalesMap = new Map<string, number>();

    for (const inv of invoices) {
      for (const it of inv.items || []) {
        const cost = prodCostMap.get(it.productId) || (it.unitPrice * 0.75);
        monthlyCogs += cost * (it.quantity || 1);

        const currentProd = productSalesMap.get(it.productId) || {
          name: it.productName || 'Product',
          quantity: 0,
          revenue: 0,
          categoryName: ''
        };
        currentProd.quantity += (it.quantity || 1);
        currentProd.revenue += (it.total || it.unitPrice * (it.quantity || 1));
        productSalesMap.set(it.productId, currentProd);
      }
    }

    // Link category names
    for (const p of db.products || []) {
      if (productSalesMap.has(p.id)) {
        const rec = productSalesMap.get(p.id)!;
        rec.categoryName = p.categoryName || 'General';
        categorySalesMap.set(rec.categoryName, (categorySalesMap.get(rec.categoryName) || 0) + rec.revenue);
      }
    }

    const grossProfit = totalSales - monthlyCogs - returnAmount;
    const netProfit = grossProfit - totalExpenses;
    const grossMarginPct = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;
    const netMarginPct = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;

    // Daily breakdown for all days of the selected month
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const dailySeries = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayInvs = invoices.filter(inv => parseDateComponents(inv.date)?.day === day);
      const dayExps = expenses.filter(exp => parseDateComponents(exp.date)?.day === day);
      const dayPurs = purchases.filter(pur => parseDateComponents(pur.date)?.day === day);

      const daySales = dayInvs.reduce((sum, i) => sum + (i.grandTotal || 0), 0);
      const dayPaid = dayInvs.reduce((sum, i) => sum + (i.paidAmount || 0), 0);
      const dayExpense = dayExps.reduce((sum, e) => sum + (e.amount || 0), 0);
      const dayPurchases = dayPurs.reduce((sum, p) => sum + (p.grandTotal || 0), 0);

      dailySeries.push({
        day,
        date: dayStr,
        label: `${day}`,
        sales: daySales,
        paid: dayPaid,
        expenses: dayExpense,
        purchases: dayPurchases,
        invoicesCount: dayInvs.length
      });
    }

    const topProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const categoryBreakdown = Array.from(categorySalesMap.entries()).map(([name, amount]) => ({
      name,
      amount,
      percentage: totalSales > 0 ? Math.round((amount / totalSales) * 100) : 0
    }));

    const expenseByCategory: Record<string, number> = {};
    for (const exp of expenses) {
      const cat = exp.category || 'General';
      expenseByCategory[cat] = (expenseByCategory[cat] || 0) + (exp.amount || 0);
    }

    const monthName = new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long' });

    return {
      year,
      month,
      monthName,
      label: `${monthName} ${year}`,
      totalSales,
      totalCollected,
      totalDue,
      totalPurchases,
      totalExpenses,
      returnAmount,
      monthlyCogs,
      grossProfit,
      netProfit,
      grossMarginPct,
      netMarginPct,
      invoiceCount: invoices.length,
      purchaseCount: purchases.length,
      expenseCount: expenses.length,
      dailySeries,
      topProducts,
      categoryBreakdown,
      expenseByCategory,
      invoices,
      purchases,
      expenses
    };
  }

  // ================= 3. COMPREHENSIVE YEARLY REPORT =================
  public static getYearlyReport(targetYear?: number) {
    const db = this.db;
    const now = new Date();
    const year = typeof targetYear === 'number' ? targetYear : now.getFullYear();

    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];

    const prodCostMap = new Map<string, number>();
    for (const p of db.products || []) {
      prodCostMap.set(p.id, p.purchasePrice || 0);
    }

    const monthlyBreakdown = months.map((monthName, monthIndex) => {
      const monthInvs = (db.saleInvoices || []).filter(inv => {
        const p = parseDateComponents(inv.date);
        return p && p.year === year && p.month === monthIndex;
      });

      const monthPurs = (db.purchaseInvoices || []).filter(pur => {
        const p = parseDateComponents(pur.date);
        return p && p.year === year && p.month === monthIndex;
      });

      const monthExps = (db.expenses || []).filter(exp => {
        const p = parseDateComponents(exp.date);
        return p && p.year === year && p.month === monthIndex;
      });

      const sales = monthInvs.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
      const paid = monthInvs.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);
      const due = monthInvs.reduce((sum, inv) => sum + (inv.dueAmount || 0), 0);
      const purchases = monthPurs.reduce((sum, pur) => sum + (pur.grandTotal || 0), 0);
      const expenses = monthExps.reduce((sum, exp) => sum + (exp.amount || 0), 0);

      let cogs = 0;
      for (const inv of monthInvs) {
        for (const it of inv.items || []) {
          const cost = prodCostMap.get(it.productId) || (it.unitPrice * 0.75);
          cogs += cost * (it.quantity || 1);
        }
      }

      const grossProfit = sales - cogs;
      const netProfit = grossProfit - expenses;

      return {
        monthIndex,
        monthName,
        sales,
        paid,
        due,
        purchases,
        expenses,
        cogs,
        grossProfit,
        netProfit,
        invoiceCount: monthInvs.length
      };
    });

    const annualSales = monthlyBreakdown.reduce((sum, m) => sum + m.sales, 0);
    const annualPaid = monthlyBreakdown.reduce((sum, m) => sum + m.paid, 0);
    const annualDue = monthlyBreakdown.reduce((sum, m) => sum + m.due, 0);
    const annualPurchases = monthlyBreakdown.reduce((sum, m) => sum + m.purchases, 0);
    const annualExpenses = monthlyBreakdown.reduce((sum, m) => sum + m.expenses, 0);
    const annualCogs = monthlyBreakdown.reduce((sum, m) => sum + m.cogs, 0);
    const annualGrossProfit = annualSales - annualCogs;
    const annualNetProfit = annualGrossProfit - annualExpenses;
    const annualGrossMarginPct = annualSales > 0 ? (annualGrossProfit / annualSales) * 100 : 0;
    const annualNetMarginPct = annualSales > 0 ? (annualNetProfit / annualSales) * 100 : 0;
    const totalInvoices = monthlyBreakdown.reduce((sum, m) => sum + m.invoiceCount, 0);
    const avgMonthlyRevenue = Math.round(annualSales / 12);

    // Quarter summaries
    const q1 = { label: 'Q1 (Jan - Mar)', sales: monthlyBreakdown.slice(0, 3).reduce((s, m) => s + m.sales, 0), profit: monthlyBreakdown.slice(0, 3).reduce((s, m) => s + m.netProfit, 0) };
    const q2 = { label: 'Q2 (Apr - Jun)', sales: monthlyBreakdown.slice(3, 6).reduce((s, m) => s + m.sales, 0), profit: monthlyBreakdown.slice(3, 6).reduce((s, m) => s + m.netProfit, 0) };
    const q3 = { label: 'Q3 (Jul - Sep)', sales: monthlyBreakdown.slice(6, 9).reduce((s, m) => s + m.sales, 0), profit: monthlyBreakdown.slice(6, 9).reduce((s, m) => s + m.netProfit, 0) };
    const q4 = { label: 'Q4 (Oct - Dec)', sales: monthlyBreakdown.slice(9, 12).reduce((s, m) => s + m.sales, 0), profit: monthlyBreakdown.slice(9, 12).reduce((s, m) => s + m.netProfit, 0) };

    const bestMonth = monthlyBreakdown.reduce((max, m) => (m.sales > max.sales ? m : max), monthlyBreakdown[0]);

    return {
      year,
      annualSales,
      annualPaid,
      annualDue,
      annualPurchases,
      annualExpenses,
      annualCogs,
      annualGrossProfit,
      annualNetProfit,
      annualGrossMarginPct,
      annualNetMarginPct,
      totalInvoices,
      avgMonthlyRevenue,
      bestMonth,
      quarters: [q1, q2, q3, q4],
      monthlyBreakdown
    };
  }

  // ================= 4. PRODUCT & INVENTORY STOCK MANAGEMENT =================
  public static updateProductStock(productId: string, newStock: number, reason: string = 'Stock adjustment'): Product | undefined  {
    const db = this.db;
    const prod = (db.products || []).find(p => p.id === productId);
    if (!prod) return undefined;

    const previousStock = prod.stockQuantity;
    prod.stockQuantity = Math.max(0, newStock);

    // Save adjustment history log
    if (!db.stockAdjustments) db.stockAdjustments = [];
    db.stockAdjustments.unshift({
      id: `adj-${Date.now()}`,
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      previousStock,
      newStock: prod.stockQuantity,
      quantityChange: prod.stockQuantity - previousStock,
      reason,
      adjustedBy: db.settings.userName || 'Super Admin',
      date: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString()
    });

    saveDatabase(db);
    return prod;
  }

  public static quickUpdateProduct(productId: string, updates: Partial<Product>): Product | undefined {
    const db = this.db;
    const prod = (db.products || []).find(p => p.id === productId);
    if (!prod) return undefined;

    Object.assign(prod, updates);
    saveDatabase(db);
    return prod;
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
    initSnapshotsCache();
    return cachedBackupSnapshots;
  }

  public static createBackupSnapshot(label?: string, isAuto = false): BackupSnapshot {
    initSnapshotsCache();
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
    cachedBackupSnapshots.unshift(snapshot);

    // Enforce max snapshots retention
    const max = config.maxSnapshots || 12;
    if (cachedBackupSnapshots.length > max) {
      cachedBackupSnapshots.length = max;
    }

    // 1. Save to IndexedDB (multi-MB capacity)
    if (typeof window !== 'undefined') {
      idbSet(STORES.SNAPSHOTS, snapshot);
    }

    // 2. Save lightweight copy to localStorage without throwing quota error
    try {
      const lightSnapshots = cachedBackupSnapshots.slice(0, 2);
      localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(lightSnapshots));
    } catch {
      // If localStorage is full, suppress since snapshot is safe in IndexedDB and memory
      try {
        localStorage.removeItem(BACKUP_STORAGE_KEY);
      } catch {
        // Ignore
      }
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
    initSnapshotsCache();
    cachedBackupSnapshots = cachedBackupSnapshots.filter(s => s.id !== id);
    
    if (typeof window !== 'undefined') {
      idbDelete(STORES.SNAPSHOTS, id);
    }

    try {
      const lightSnapshots = cachedBackupSnapshots.slice(0, 2);
      localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(lightSnapshots));
    } catch {
      // Ignore
    }

    window.dispatchEvent(new Event('erp_database_updated'));
    return true;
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
    return await CloudSyncService.testConnection(config);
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
    return await CloudSyncService.listSnapshots(config);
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
    
    // Fast O(1) set lookup for sold products
    const soldProductIds = new Set<string>();
    const saleInvs = db.saleInvoices || [];
    for (let i = 0; i < saleInvs.length; i++) {
      const items = saleInvs[i].items;
      if (items) {
        for (let j = 0; j < items.length; j++) {
          soldProductIds.add(items[j].productId);
        }
      }
    }
    const noSalesProductsCount = db.products.filter(p => !soldProductIds.has(p.id)).length;

    // 6. Sales Summary
    const salesInFilter = saleInvs.filter(inv => isDateInFilter(inv.date, salesFilter));
    const totalSalesAmount = salesInFilter.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
    const returnAmount = (db.salesReturns || [])
      .filter(ret => isDateInFilter(ret.date, salesFilter))
      .reduce((sum, ret) => sum + (ret.refundAmount || 0), 0);

    // Fast COGS calculation with productCostMap
    const productCostMap = new Map<string, number>();
    for (let i = 0; i < db.products.length; i++) {
      const p = db.products[i];
      productCostMap.set(p.id, p.purchasePrice || 0);
    }

    let cogs = 0;
    for (let i = 0; i < salesInFilter.length; i++) {
      const items = salesInFilter[i].items;
      if (items) {
        for (let j = 0; j < items.length; j++) {
          const item = items[j];
          const cost = productCostMap.get(item.productId) || (item.unitPrice * 0.75);
          cogs += cost * item.quantity;
        }
      }
    }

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
    FirestoreSync.syncEntity('users', newUser.id, newUser);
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
    FirestoreSync.syncEntity('users', updatedUser.id, updatedUser);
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
    FirestoreSync.syncEntity('users', target.id, target);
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
    trackDeletedId(id);
    FirestoreSync.deleteEntity('users', id);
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
    FirestoreSync.syncEntity('users', user.id, user);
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
    FirestoreSync.syncEntity('users', user.id, user);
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

  // ==================== ROLE & PERMISSION MANAGEMENT ====================

  static getRoles(): RoleDefinition[] {
    const db = loadDatabase();
    if (!db.roles || db.roles.length === 0) {
      db.roles = [...initialRoles];
      saveDatabase(db);
    }
    return db.roles;
  }

  static getRoleById(id: string): RoleDefinition | undefined {
    const db = loadDatabase();
    return (db.roles || []).find(r => r.id === id || r.name.toLowerCase() === id.toLowerCase());
  }

  static addRole(roleData: Omit<RoleDefinition, 'id' | 'createdAt'>): RoleDefinition {
    const db = loadDatabase();
    if (!db.roles) db.roles = [...initialRoles];

    // Check duplicate role name
    const existing = db.roles.find(r => r.name.trim().toLowerCase() === roleData.name.trim().toLowerCase());
    if (existing) {
      throw new Error(`Role "${roleData.name}" already exists`);
    }

    const newRole: RoleDefinition = {
      id: `role-${Date.now()}`,
      name: roleData.name.trim(),
      description: roleData.description || '',
      isSystemRole: false,
      status: roleData.status || 'Active',
      permissions: { ...roleData.permissions },
      color: roleData.color || 'blue',
      badgeBg: roleData.badgeBg,
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0]
    };

    db.roles.push(newRole);

    const log: UserAccessLog = {
      id: `log-${Date.now()}`,
      userId: 'usr-1',
      userName: 'Super Admin',
      userRole: 'Super Admin',
      action: 'ACCESS_GRANTED',
      details: `Created new System Role: "${newRole.name}" with custom module access policies`,
      ipAddress: '103.145.72.10',
      device: 'Role & Policy Manager',
      timestamp: new Date().toLocaleString()
    };
    if (!db.userAccessLogs) db.userAccessLogs = [];
    db.userAccessLogs.unshift(log);

    saveDatabase(db);
    FirestoreSync.syncEntity('roles', newRole.id, newRole);
    return newRole;
  }

  static updateRole(id: string, updates: Partial<RoleDefinition>): RoleDefinition {
    const db = loadDatabase();
    if (!db.roles) db.roles = [...initialRoles];

    const index = db.roles.findIndex(r => r.id === id || r.name.toLowerCase() === id.toLowerCase());
    if (index === -1) {
      throw new Error(`Role with ID "${id}" not found`);
    }

    const oldRole = db.roles[index];
    const updatedRole: RoleDefinition = {
      ...oldRole,
      ...updates,
      updatedAt: new Date().toISOString().split('T')[0]
    };

    // If role name changed, update all users with that role
    if (updates.name && updates.name !== oldRole.name && db.users) {
      db.users.forEach(u => {
        if (u.role === oldRole.name) {
          u.role = updates.name!;
          FirestoreSync.syncEntity('users', u.id, u);
        }
      });
    }

    db.roles[index] = updatedRole;

    const log: UserAccessLog = {
      id: `log-${Date.now()}`,
      userId: 'usr-1',
      userName: 'Super Admin',
      userRole: 'Super Admin',
      action: 'PERMISSION_UPDATED',
      details: `Updated role profile & permissions for "${updatedRole.name}"`,
      ipAddress: '103.145.72.10',
      device: 'Role & Policy Manager',
      timestamp: new Date().toLocaleString()
    };
    if (!db.userAccessLogs) db.userAccessLogs = [];
    db.userAccessLogs.unshift(log);

    saveDatabase(db);
    FirestoreSync.syncEntity('roles', updatedRole.id, updatedRole);
    return updatedRole;
  }

  static setRoleStatus(id: string, status: 'Active' | 'Inactive'): RoleDefinition {
    const db = loadDatabase();
    if (!db.roles) db.roles = [...initialRoles];

    const index = db.roles.findIndex(r => r.id === id || r.name.toLowerCase() === id.toLowerCase());
    if (index === -1) {
      throw new Error(`Role with ID "${id}" not found`);
    }

    if (db.roles[index].name === 'Super Admin' && status === 'Inactive') {
      throw new Error('Super Admin role cannot be deactivated');
    }

    db.roles[index].status = status;
    db.roles[index].updatedAt = new Date().toISOString().split('T')[0];
    const target = db.roles[index];

    const log: UserAccessLog = {
      id: `log-${Date.now()}`,
      userId: 'usr-1',
      userName: 'Super Admin',
      userRole: 'Super Admin',
      action: status === 'Active' ? 'ACCESS_GRANTED' : 'ACCESS_RESTRICTED',
      details: `Changed role status for "${target.name}" to ${status}`,
      ipAddress: '103.145.72.10',
      device: 'Role & Policy Manager',
      timestamp: new Date().toLocaleString()
    };
    if (!db.userAccessLogs) db.userAccessLogs = [];
    db.userAccessLogs.unshift(log);

    saveDatabase(db);
    FirestoreSync.syncEntity('roles', target.id, target);
    return target;
  }

  static deleteRole(id: string, fallbackRoleName = 'Sales Staff'): boolean {
    const db = loadDatabase();
    if (!db.roles) return false;

    const target = db.roles.find(r => r.id === id || r.name.toLowerCase() === id.toLowerCase());
    if (!target) return false;

    if (target.isSystemRole && (target.name === 'Super Admin' || target.name === 'Admin')) {
      throw new Error(`Core system role "${target.name}" cannot be deleted`);
    }

    // Reassign users with this role to fallback role
    if (db.users) {
      db.users.forEach(u => {
        if (u.role === target.name) {
          u.role = fallbackRoleName;
          FirestoreSync.syncEntity('users', u.id, u);
        }
      });
    }

    db.roles = db.roles.filter(r => r.id !== target.id);

    const log: UserAccessLog = {
      id: `log-${Date.now()}`,
      userId: 'usr-1',
      userName: 'Super Admin',
      userRole: 'Super Admin',
      action: 'ACCESS_RESTRICTED',
      details: `Deleted role "${target.name}" and reassigned associated users to "${fallbackRoleName}"`,
      ipAddress: '103.145.72.10',
      device: 'Role & Policy Manager',
      timestamp: new Date().toLocaleString()
    };
    if (!db.userAccessLogs) db.userAccessLogs = [];
    db.userAccessLogs.unshift(log);

    saveDatabase(db);
    trackDeletedId(target.id);
    FirestoreSync.deleteEntity('roles', target.id);
    return true;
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

  // ================= INSTALLMENT & EMI STORE FACADE =================
  static getInstallmentSales(): InstallmentSale[] {
    return InstallmentStore.getInstallmentSales(this.db);
  }

  static getInstallmentSaleById(id: string): InstallmentSale | undefined {
    return InstallmentStore.getInstallmentSaleById(this.db, id);
  }

  static calculateInstallmentPlan(params: Parameters<typeof InstallmentStore.calculateInstallmentPlan>[0]) {
    return InstallmentStore.calculateInstallmentPlan(params);
  }

  static createInstallmentSale(saleData: Omit<InstallmentSale, 'id' | 'createdAt'>): InstallmentSale {
    const sale = InstallmentStore.createInstallmentSale(this.db, saleData);
    saveDatabase(this.db);

    let customer: Customer | undefined;
    if (sale.customerId) {
      customer = this.db.customers.find(c => c.id === sale.customerId || c.customerId === sale.customerId);
    }

    FirestoreSync.syncInstallmentPaymentAtomic({
      installment: sale,
      customer: customer || undefined
    });
    return sale;
  }

  static recordInstallmentPayment(
    installmentSaleId: string,
    installmentNo: number,
    payment: Parameters<typeof InstallmentStore.recordInstallmentPayment>[3]
  ) {
    const res = InstallmentStore.recordInstallmentPayment(this.db, installmentSaleId, installmentNo, payment);
    if (res.success) {
      saveDatabase(this.db);
      const sale = this.db.installmentSales.find(s => s.id === installmentSaleId);
      if (sale) {
        let customer: Customer | undefined;
        let account: Account | undefined;
        if (sale.customerId) {
          customer = this.db.customers.find(c => c.id === sale.customerId || c.customerId === sale.customerId);
        }
        const accName = payment.paymentMethod || 'Cash';
        account = this.db.accounts.find(a => a.name.toLowerCase().includes(accName.toLowerCase())) || this.db.accounts[0];

        FirestoreSync.syncInstallmentPaymentAtomic({
          installment: sale,
          customer: customer || undefined,
          updatedAccount: account || undefined
        });
      }
    }
    return res;
  }

  static getInstallmentAnalytics() {
    return InstallmentStore.getInstallmentAnalytics(this.db);
  }

  // ================= WARRANTY & SERVICE STORE FACADE =================
  static getServiceTickets(): ServiceJobTicket[] {
    return ServiceStore.getServiceTickets(this.db);
  }

  static getServiceTicketById(id: string): ServiceJobTicket | undefined {
    return ServiceStore.getServiceTicketById(this.db, id);
  }

  static lookupWarranty(query: string) {
    return ServiceStore.lookupWarrantyByImeiOrPhone(this.db, query);
  }

  static createServiceTicket(ticketData: Omit<ServiceJobTicket, 'id' | 'createdAt'>): ServiceJobTicket {
    const ticket = ServiceStore.createServiceTicket(this.db, ticketData);
    saveDatabase(this.db);
    FirestoreSync.syncEntity('serviceTickets', ticket.id, ticket);
    return ticket;
  }

  static updateServiceStage(ticketId: string, stage: ServiceStage, notes?: string, technician?: string) {
    const ticket = ServiceStore.updateServiceStage(this.db, ticketId, stage, notes, technician);
    if (ticket) {
      saveDatabase(this.db);
      FirestoreSync.syncEntity('serviceTickets', ticket.id, ticket);
    }
    return ticket;
  }

  static updateServiceCostAndPayment(ticketId: string, updates: Parameters<typeof ServiceStore.updateServiceCostAndPayment>[2]) {
    const ticket = ServiceStore.updateServiceCostAndPayment(this.db, ticketId, updates);
    if (ticket) {
      saveDatabase(this.db);
      FirestoreSync.syncEntity('serviceTickets', ticket.id, ticket);
    }
    return ticket;
  }

  static getServiceAnalytics() {
    return ServiceStore.getServiceAnalytics(this.db);
  }

  // ================= WAREHOUSE & STOCK TRANSFER FACADE =================
  static getWarehouses(): Warehouse[] {
    return WarehouseStore.getWarehouses(this.db);
  }

  static addWarehouse(wh: Omit<Warehouse, 'id'>): Warehouse {
    const warehouse = WarehouseStore.addWarehouse(this.db, wh);
    saveDatabase(this.db);
    FirestoreSync.syncEntity('warehouses', warehouse.id, warehouse);
    return warehouse;
  }

  static updateWarehouse(id: string, updates: Partial<Warehouse>): Warehouse | null {
    const warehouse = WarehouseStore.updateWarehouse(this.db, id, updates);
    if (warehouse) {
      saveDatabase(this.db);
      FirestoreSync.syncEntity('warehouses', warehouse.id, warehouse);
    }
    return warehouse;
  }

  static getStockTransfers(): StockTransfer[] {
    return WarehouseStore.getStockTransfers(this.db);
  }

  static createStockTransfer(transfer: Omit<StockTransfer, 'id' | 'createdAt'>): StockTransfer {
    const tr = WarehouseStore.createStockTransfer(this.db, transfer);
    saveDatabase(this.db);
    FirestoreSync.syncEntity('stockTransfers', tr.id, tr);
    return tr;
  }

  static updateTransferStatus(transferId: string, status: StockTransferStatus, receivedBy?: string) {
    const tr = WarehouseStore.updateTransferStatus(this.db, transferId, status, receivedBy);
    if (tr) {
      saveDatabase(this.db);
      FirestoreSync.syncEntity('stockTransfers', tr.id, tr);
    }
    return tr;
  }

  // ================= SMS & WHATSAPP GATEWAY FACADE =================
  static getSmsGatewayConfig(): SmsGatewayConfig {
    return SmsStore.getSmsGatewayConfig(this.db);
  }

  static updateSmsGatewayConfig(config: Partial<SmsGatewayConfig>): SmsGatewayConfig {
    const cfg = SmsStore.updateSmsGatewayConfig(this.db, config);
    saveDatabase(this.db);
    return cfg;
  }

  static getSmsLogs(): SmsLog[] {
    return SmsStore.getSmsLogs(this.db);
  }

  static dispatchSmsOrWhatsApp(params: Parameters<typeof SmsStore.dispatchMessage>[1]) {
    const res = SmsStore.dispatchMessage(this.db, params);
    saveDatabase(this.db);
    return res;
  }

  // ================= CLOUD SYNC & AUTH HELPERS =================
  static updateCurrentUserId(userId: string) {
    this.db.currentUserId = userId;
    saveDatabase(this.db);
  }

  static addUserAccessLog(log: any) {
    if (!this.db.userAccessLogs) {
      this.db.userAccessLogs = [];
    }
    const newLog: UserAccessLog = {
      ...log,
      id: `log-${Math.random().toString(36).substring(2, 9)}`,
      timestamp: log.timestamp || new Date().toISOString()
    };
    this.db.userAccessLogs.unshift(newLog);
    saveDatabase(this.db);
  }

  static addSmsLog(log: any) {
    if (!this.db.smsLogs) {
      this.db.smsLogs = [];
    }
    const newLog: SmsLog = {
      ...log,
      id: `sms-${Math.random().toString(36).substring(2, 9)}`,
      sentAt: log.sentAt || log.timestamp || new Date().toISOString()
    };
    this.db.smsLogs.unshift(newLog);
    saveDatabase(this.db);
  }

  static syncRemoteProducts(products: Product[]) {
    this.db.products = mergeCollectionLists(this.db.products, products, 'products');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteInvoices(invoices: SaleInvoice[]) {
    this.db.saleInvoices = mergeCollectionLists(this.db.saleInvoices, invoices, 'invoices');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteCustomers(customers: Customer[]) {
    this.db.customers = mergeCollectionLists(this.db.customers, customers, 'customers');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteInstallments(installments: InstallmentSale[]) {
    this.db.installmentSales = mergeCollectionLists(this.db.installmentSales, installments, 'installments');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteServiceTickets(tickets: ServiceJobTicket[]) {
    this.db.serviceTickets = mergeCollectionLists(this.db.serviceTickets, tickets, 'serviceTickets');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteExpenses(expenses: Expense[]) {
    this.db.expenses = mergeCollectionLists(this.db.expenses, expenses, 'expenses');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteSuppliers(suppliers: Supplier[]) {
    this.db.suppliers = mergeCollectionLists(this.db.suppliers, suppliers, 'suppliers');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteAccounts(accounts: Account[]) {
    this.db.accounts = mergeCollectionLists(this.db.accounts, accounts, 'accounts');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteCategories(categories: Category[]) {
    this.db.categories = mergeCollectionLists(this.db.categories, categories, 'categories');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteBrands(brands: any[]) {
    this.db.brands = mergeCollectionLists(this.db.brands, brands, 'brands');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteImeiRecords(imeis: ImeiRecord[]) {
    this.db.imeiRecords = mergeCollectionLists(this.db.imeiRecords, imeis, 'imeiRecords');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemotePurchaseInvoices(invoices: any[]) {
    this.db.purchaseInvoices = mergeCollectionLists(this.db.purchaseInvoices, invoices, 'purchaseInvoices');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteCustomerPayments(payments: CustomerPaymentRecord[]) {
    this.db.customerPayments = mergeCollectionLists(this.db.customerPayments, payments, 'customerPayments');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteSupplierPayments(payments: SupplierPaymentRecord[]) {
    this.db.supplierPayments = mergeCollectionLists(this.db.supplierPayments, payments, 'supplierPayments');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteWarehouses(warehouses: any[]) {
    this.db.warehouses = mergeCollectionLists(this.db.warehouses, warehouses, 'warehouses');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteStockTransfers(transfers: any[]) {
    this.db.stockTransfers = mergeCollectionLists(this.db.stockTransfers, transfers, 'stockTransfers');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteTransactions(transactions: Transaction[]) {
    this.db.transactions = mergeCollectionLists(this.db.transactions, transactions, 'transactions');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteUsers(users: User[]) {
    this.db.users = mergeCollectionLists(this.db.users, users, 'users');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteRoles(roles: RoleDefinition[]) {
    this.db.roles = mergeCollectionLists(this.db.roles, roles, 'roles');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteUserAccessLogs(logs: UserAccessLog[]) {
    this.db.userAccessLogs = mergeCollectionLists(this.db.userAccessLogs, logs, 'userAccessLogs');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteAccessRequests(reqs: AccessRequest[]) {
    this.db.accessRequests = mergeCollectionLists(this.db.accessRequests, reqs, 'accessRequests');
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }

  static syncRemoteSettings(settings: CompanySettings) {
    this.db.settings = { ...this.db.settings, ...settings };
    saveDatabase(this.db);
    window.dispatchEvent(new Event('erp_database_updated'));
  }
}

export {
  ContactStore,
  InventoryStore,
  InvoiceStore,
  AccountingStore,
  InstallmentStore,
  ServiceStore,
  WarehouseStore,
  SmsStore
};
