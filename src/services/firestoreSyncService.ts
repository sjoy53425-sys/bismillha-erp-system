import {
  collection,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  getDocFromServer,
  writeBatch,
  runTransaction
} from 'firebase/firestore';
import { db, auth } from '../db/firebase';
import { ERPStore } from '../db/dataStore';
import {
  Product,
  SaleInvoice,
  Customer,
  Supplier,
  Expense,
  Account,
  Transaction,
  InstallmentSale,
  ServiceJobTicket,
  Category,
  Brand,
  User,
  RoleDefinition,
  ImeiRecord,
  CompanySettings,
  PurchaseInvoice,
  CustomerPaymentRecord,
  SupplierPaymentRecord,
  Warehouse,
  StockTransfer,
  SalesReturn,
  SmsLog,
  UserAccessLog,
  AccessRequest
} from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('[Firestore Error]', JSON.stringify(errInfo));
  return errInfo;
}

export interface FirestoreSyncStatus {
  isConnected: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  syncedCollections: string[];
  error: string | null;
  activeTerminalId: string;
}

function cleanUndefined(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }
  if (typeof obj === 'string') {
    // Prevent uncompressed massive base64 image data from exceeding Firestore's 1MB limit per document
    if (obj.startsWith('data:image/') && obj.length > 200000) {
      console.warn('[Firestore] Sanitizing oversized base64 string to keep document size under 1MB limit');
      return '';
    }
    return obj;
  }
  if (typeof obj !== 'object') {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map(cleanUndefined);
  }
  const cleaned: Record<string, any> = {};
  for (const key of Object.keys(obj)) {
    if (obj[key] !== undefined) {
      cleaned[key] = cleanUndefined(obj[key]);
    }
  }
  return cleaned;
}

class FirestoreSyncManager {
  private isInitialized = false;
  private isApplyingRemoteUpdate = false;
  private status: FirestoreSyncStatus = {
    isConnected: false,
    isSyncing: false,
    lastSyncedAt: null,
    syncedCollections: [],
    error: null,
    activeTerminalId: `terminal-${Math.random().toString(36).substring(2, 7)}`
  };

  private listeners: Array<(status: FirestoreSyncStatus) => void> = [];
  private unsubscribeCallbacks: Array<() => void> = [];

  public getStatus(): FirestoreSyncStatus {
    return { ...this.status };
  }

  public subscribeStatus(callback: (status: FirestoreSyncStatus) => void): () => void {
    this.listeners.push(callback);
    callback(this.getStatus());
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  private notifyTimer: any = null;

  private notifyStatus() {
    if (this.notifyTimer) return;
    this.notifyTimer = setTimeout(() => {
      this.notifyTimer = null;
      const s = this.getStatus();
      this.listeners.forEach(cb => {
        try {
          cb(s);
        } catch (e) {
          // ignore
        }
      });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('firestore_sync_status_changed', { detail: s }));
      }
    }, 50);
  }

  public async initialize(): Promise<void> {
    if (this.isInitialized) return;
    this.isInitialized = true;
    this.status.isSyncing = true;
    this.notifyStatus();

    try {
      // Test server connectivity if online
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        this.status.isConnected = false;
        console.info('[Firestore] Browser is offline. Operating in local storage cache mode.');
      } else {
        try {
          await getDocFromServer(doc(db, '_connection_test_', 'ping'));
          this.status.isConnected = true;
        } catch (testErr: any) {
          if (testErr?.message && (testErr.message.includes('offline') || testErr.message.includes('unavailable'))) {
            console.info('[Firestore] Offline mode detected, working from local cache.');
            this.status.isConnected = false;
          } else {
            this.status.isConnected = true;
          }
        }
      }

      // Check if remote has data or if we should seed remote with initial store data
      if (this.status.isConnected) {
        await this.bootstrapData();
        await this.pullAllCollectionsFromCloud();
        // Setup Realtime multi-terminal snapshot listeners
        this.attachCollectionListeners();
      }

      this.status.isSyncing = false;
      this.status.lastSyncedAt = new Date().toISOString();
      this.status.error = null;
      this.notifyStatus();
      console.log('[Firestore] Multi-terminal synchronization active on database:', db.app.name);
    } catch (err: any) {
      console.error('[Firestore] Initialization error:', err);
      this.status.isSyncing = false;
      this.status.error = err?.message || 'Firestore connection issue';
      this.notifyStatus();
    }
  }

  private async bootstrapData(): Promise<void> {
    try {
      const prodSnap = await getDocs(collection(db, 'products'));
      if (prodSnap.empty) {
        console.log('[Firestore] Remote database is fresh. Initializing complete cloud collections from local store...');
        await this.pushInitialDataToFirestore();
      } else {
        console.log(`[Firestore] Found ${prodSnap.size} products on cloud. Synchronizing state...`);
      }
    } catch (e) {
      console.warn('[Firestore] Bootstrap notice:', e);
    }
  }

  private async pullAllCollectionsFromCloud(): Promise<void> {
    try {
      const collectionsMap = [
        { name: 'products', sync: (items: any[]) => ERPStore.syncRemoteProducts(items) },
        { name: 'categories', sync: (items: any[]) => ERPStore.syncRemoteCategories(items) },
        { name: 'brands', sync: (items: any[]) => ERPStore.syncRemoteBrands(items) },
        { name: 'customers', sync: (items: any[]) => ERPStore.syncRemoteCustomers(items) },
        { name: 'suppliers', sync: (items: any[]) => ERPStore.syncRemoteSuppliers(items) },
        { name: 'invoices', sync: (items: any[]) => ERPStore.syncRemoteInvoices(items) },
        { name: 'purchaseInvoices', sync: (items: any[]) => ERPStore.syncRemotePurchaseInvoices(items) },
        { name: 'installments', sync: (items: any[]) => ERPStore.syncRemoteInstallments(items) },
        { name: 'serviceTickets', sync: (items: any[]) => ERPStore.syncRemoteServiceTickets(items) },
        { name: 'expenses', sync: (items: any[]) => ERPStore.syncRemoteExpenses(items) },
        { name: 'accounts', sync: (items: any[]) => ERPStore.syncRemoteAccounts(items) },
        { name: 'transactions', sync: (items: any[]) => ERPStore.syncRemoteTransactions(items) },
        { name: 'customerPayments', sync: (items: any[]) => ERPStore.syncRemoteCustomerPayments(items) },
        { name: 'supplierPayments', sync: (items: any[]) => ERPStore.syncRemoteSupplierPayments(items) },
        { name: 'imeiRecords', sync: (items: any[]) => ERPStore.syncRemoteImeiRecords(items) },
        { name: 'warehouses', sync: (items: any[]) => ERPStore.syncRemoteWarehouses(items) },
        { name: 'stockTransfers', sync: (items: any[]) => ERPStore.syncRemoteStockTransfers(items) },
        { name: 'users', sync: (items: any[]) => ERPStore.syncRemoteUsers(items) },
        { name: 'roles', sync: (items: any[]) => ERPStore.syncRemoteRoles(items) },
        { name: 'userAccessLogs', sync: (items: any[]) => ERPStore.syncRemoteUserAccessLogs(items) },
        { name: 'accessRequests', sync: (items: any[]) => ERPStore.syncRemoteAccessRequests(items) }
      ];

      for (const col of collectionsMap) {
        try {
          const snap = await getDocs(collection(db, col.name));
          if (!snap.empty) {
            const items: any[] = [];
            snap.forEach(docSnap => {
              items.push({ ...docSnap.data(), id: docSnap.id });
            });
            col.sync(items);
            this.markCollectionSynced(col.name);
          }
        } catch (colErr) {
          console.warn(`[Firestore] Notice pulling collection ${col.name}:`, colErr);
        }
      }

      try {
        const settingsDocSnap = await getDocs(collection(db, 'settings'));
        settingsDocSnap.forEach(d => {
          if (d.id === 'company_profile' && d.exists()) {
            const settingsData = d.data() as CompanySettings;
            if (settingsData) {
              ERPStore.syncRemoteSettings(settingsData);
              this.markCollectionSynced('settings');
            }
          }
        });
      } catch (sErr) {
        console.warn('[Firestore] Notice pulling settings:', sErr);
      }

      console.log('[Firestore] Successfully pulled authoritative state from cloud source of truth.');
    } catch (err) {
      console.error('[Firestore] Error pulling collections from cloud:', err);
    }
  }

  /**
   * Pushes all initial database records to Firestore in structured chunks of <= 400 operations.
   */
  public async pushInitialDataToFirestore(): Promise<void> {
    try {
      const database = ERPStore.getDB();
      const collectionsMap: Array<{ collectionName: string; items: any[] }> = [
        { collectionName: 'products', items: database.products || [] },
        { collectionName: 'categories', items: database.categories || [] },
        { collectionName: 'brands', items: database.brands || [] },
        { collectionName: 'customers', items: database.customers || [] },
        { collectionName: 'suppliers', items: database.suppliers || [] },
        { collectionName: 'invoices', items: database.saleInvoices || [] },
        { collectionName: 'purchaseInvoices', items: database.purchaseInvoices || [] },
        { collectionName: 'installments', items: database.installmentSales || [] },
        { collectionName: 'serviceTickets', items: database.serviceTickets || [] },
        { collectionName: 'expenses', items: database.expenses || [] },
        { collectionName: 'accounts', items: database.accounts || [] },
        { collectionName: 'transactions', items: database.transactions || [] },
        { collectionName: 'customerPayments', items: database.customerPayments || [] },
        { collectionName: 'supplierPayments', items: database.supplierPayments || [] },
        { collectionName: 'imeiRecords', items: database.imeiRecords || [] },
        { collectionName: 'warehouses', items: database.warehouses || [] },
        { collectionName: 'stockTransfers', items: database.stockTransfers || [] },
        { collectionName: 'users', items: database.users || [] },
        { collectionName: 'roles', items: database.roles || [] }
      ];

      for (const col of collectionsMap) {
        if (col.items.length === 0) continue;
        let batch = writeBatch(db);
        let count = 0;
        for (const item of col.items) {
          if (!item.id) continue;
          batch.set(doc(db, col.collectionName, item.id), cleanUndefined(item));
          count++;
          if (count >= 400) {
            await batch.commit();
            batch = writeBatch(db);
            count = 0;
          }
        }
        if (count > 0) {
          await batch.commit();
        }
      }

      // Push settings document
      if (database.settings) {
        await setDoc(doc(db, 'settings', 'company_profile'), cleanUndefined(database.settings), { merge: true });
      }

      console.log('[Firestore] Complete database records successfully committed to cloud.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch/bootstrap');
      console.warn('[Firestore] Batch commit error (non-fatal):', err);
    }
  }

  private attachCollectionListeners(): void {
    // 1. Products listener
    const unsubProducts = onSnapshot(
      collection(db, 'products'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('products')) return;
        const remoteProducts: Product[] = [];
        snapshot.forEach(docSnap => {
          remoteProducts.push({ ...(docSnap.data() as Product), id: docSnap.id });
        });

        if (remoteProducts.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteProducts(remoteProducts);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('products');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'products')
    );
    this.unsubscribeCallbacks.push(unsubProducts);

    // 2. Sales Invoices listener
    const unsubInvoices = onSnapshot(
      collection(db, 'invoices'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('invoices')) return;
        const remoteInvoices: SaleInvoice[] = [];
        snapshot.forEach(docSnap => {
          remoteInvoices.push({ ...(docSnap.data() as SaleInvoice), id: docSnap.id });
        });

        if (remoteInvoices.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteInvoices(remoteInvoices);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('invoices');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'invoices')
    );
    this.unsubscribeCallbacks.push(unsubInvoices);

    // 3. Customers listener
    const unsubCustomers = onSnapshot(
      collection(db, 'customers'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('customers')) return;
        const remoteCustomers: Customer[] = [];
        snapshot.forEach(docSnap => {
          remoteCustomers.push({ ...(docSnap.data() as Customer), id: docSnap.id });
        });

        if (remoteCustomers.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteCustomers(remoteCustomers);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('customers');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'customers')
    );
    this.unsubscribeCallbacks.push(unsubCustomers);

    // 4. Installments listener
    const unsubInstallments = onSnapshot(
      collection(db, 'installments'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('installments')) return;
        const remoteInstallments: InstallmentSale[] = [];
        snapshot.forEach(docSnap => {
          remoteInstallments.push({ ...(docSnap.data() as InstallmentSale), id: docSnap.id });
        });

        if (remoteInstallments.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteInstallments(remoteInstallments);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('installments');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'installments')
    );
    this.unsubscribeCallbacks.push(unsubInstallments);

    // 5. Service tickets listener
    const unsubService = onSnapshot(
      collection(db, 'serviceTickets'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('serviceTickets')) return;
        const remoteTickets: ServiceJobTicket[] = [];
        snapshot.forEach(docSnap => {
          remoteTickets.push({ ...(docSnap.data() as ServiceJobTicket), id: docSnap.id });
        });

        if (remoteTickets.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteServiceTickets(remoteTickets);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('serviceTickets');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'serviceTickets')
    );
    this.unsubscribeCallbacks.push(unsubService);

    // 6. Expenses listener
    const unsubExpenses = onSnapshot(
      collection(db, 'expenses'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('expenses')) return;
        const remoteExpenses: Expense[] = [];
        snapshot.forEach(docSnap => {
          remoteExpenses.push({ ...(docSnap.data() as Expense), id: docSnap.id });
        });

        if (remoteExpenses.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteExpenses(remoteExpenses);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('expenses');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'expenses')
    );
    this.unsubscribeCallbacks.push(unsubExpenses);

    // 7. Suppliers listener
    const unsubSuppliers = onSnapshot(
      collection(db, 'suppliers'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('suppliers')) return;
        const remoteSuppliers: Supplier[] = [];
        snapshot.forEach(docSnap => {
          remoteSuppliers.push({ ...(docSnap.data() as Supplier), id: docSnap.id });
        });
        if (remoteSuppliers.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteSuppliers(remoteSuppliers);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('suppliers');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'suppliers')
    );
    this.unsubscribeCallbacks.push(unsubSuppliers);

    // 8. Accounts listener
    const unsubAccounts = onSnapshot(
      collection(db, 'accounts'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('accounts')) return;
        const remoteAccounts: Account[] = [];
        snapshot.forEach(docSnap => {
          remoteAccounts.push({ ...(docSnap.data() as Account), id: docSnap.id });
        });
        if (remoteAccounts.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteAccounts(remoteAccounts);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('accounts');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'accounts')
    );
    this.unsubscribeCallbacks.push(unsubAccounts);

    // 9. Categories listener
    const unsubCategories = onSnapshot(
      collection(db, 'categories'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('categories')) return;
        const remoteCategories: Category[] = [];
        snapshot.forEach(docSnap => {
          remoteCategories.push({ ...(docSnap.data() as Category), id: docSnap.id });
        });
        if (remoteCategories.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteCategories(remoteCategories);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('categories');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'categories')
    );
    this.unsubscribeCallbacks.push(unsubCategories);

    // 10. Brands listener
    const unsubBrands = onSnapshot(
      collection(db, 'brands'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('brands')) return;
        const remoteBrands: Brand[] = [];
        snapshot.forEach(docSnap => {
          remoteBrands.push({ ...(docSnap.data() as Brand), id: docSnap.id });
        });
        if (remoteBrands.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteBrands(remoteBrands);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('brands');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'brands')
    );
    this.unsubscribeCallbacks.push(unsubBrands);

    // 11. IMEI Records listener
    const unsubImei = onSnapshot(
      collection(db, 'imeiRecords'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('imeiRecords')) return;
        const remoteImei: ImeiRecord[] = [];
        snapshot.forEach(docSnap => {
          remoteImei.push({ ...(docSnap.data() as ImeiRecord), id: docSnap.id });
        });
        if (remoteImei.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteImeiRecords(remoteImei);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('imeiRecords');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'imeiRecords')
    );
    this.unsubscribeCallbacks.push(unsubImei);

    // 12. Purchase Invoices listener
    const unsubPurchases = onSnapshot(
      collection(db, 'purchaseInvoices'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('purchaseInvoices')) return;
        const remotePurchases: PurchaseInvoice[] = [];
        snapshot.forEach(docSnap => {
          remotePurchases.push({ ...(docSnap.data() as PurchaseInvoice), id: docSnap.id });
        });
        if (remotePurchases.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemotePurchaseInvoices(remotePurchases);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('purchaseInvoices');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'purchaseInvoices')
    );
    this.unsubscribeCallbacks.push(unsubPurchases);

    // 13. Customer Payments listener
    const unsubCustomerPayments = onSnapshot(
      collection(db, 'customerPayments'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('customerPayments')) return;
        const remotePayments: CustomerPaymentRecord[] = [];
        snapshot.forEach(docSnap => {
          remotePayments.push({ ...(docSnap.data() as CustomerPaymentRecord), id: docSnap.id });
        });
        if (remotePayments.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteCustomerPayments(remotePayments);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('customerPayments');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'customerPayments')
    );
    this.unsubscribeCallbacks.push(unsubCustomerPayments);

    // 14. Supplier Payments listener
    const unsubSupplierPayments = onSnapshot(
      collection(db, 'supplierPayments'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('supplierPayments')) return;
        const remotePayments: SupplierPaymentRecord[] = [];
        snapshot.forEach(docSnap => {
          remotePayments.push({ ...(docSnap.data() as SupplierPaymentRecord), id: docSnap.id });
        });
        if (remotePayments.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteSupplierPayments(remotePayments);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('supplierPayments');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'supplierPayments')
    );
    this.unsubscribeCallbacks.push(unsubSupplierPayments);

    // 15. Warehouses listener
    const unsubWarehouses = onSnapshot(
      collection(db, 'warehouses'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('warehouses')) return;
        const remoteWarehouses: Warehouse[] = [];
        snapshot.forEach(docSnap => {
          remoteWarehouses.push({ ...(docSnap.data() as Warehouse), id: docSnap.id });
        });
        if (remoteWarehouses.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteWarehouses(remoteWarehouses);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('warehouses');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'warehouses')
    );
    this.unsubscribeCallbacks.push(unsubWarehouses);

    // 16. Stock Transfers listener
    const unsubTransfers = onSnapshot(
      collection(db, 'stockTransfers'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('stockTransfers')) return;
        const remoteTransfers: StockTransfer[] = [];
        snapshot.forEach(docSnap => {
          remoteTransfers.push({ ...(docSnap.data() as StockTransfer), id: docSnap.id });
        });
        if (remoteTransfers.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteStockTransfers(remoteTransfers);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('stockTransfers');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'stockTransfers')
    );
    this.unsubscribeCallbacks.push(unsubTransfers);

    // 17. Users listener
    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('users')) return;
        const remoteUsers: User[] = [];
        snapshot.forEach(docSnap => {
          remoteUsers.push({ ...(docSnap.data() as User), id: docSnap.id });
        });
        if (remoteUsers.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteUsers(remoteUsers);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('users');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'users')
    );
    this.unsubscribeCallbacks.push(unsubUsers);

    // 18. Roles listener
    const unsubRoles = onSnapshot(
      collection(db, 'roles'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('roles')) return;
        const remoteRoles: RoleDefinition[] = [];
        snapshot.forEach(docSnap => {
          remoteRoles.push({ ...(docSnap.data() as RoleDefinition), id: docSnap.id });
        });
        if (remoteRoles.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteRoles(remoteRoles);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('roles');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'roles')
    );
    this.unsubscribeCallbacks.push(unsubRoles);

    // 19. User Access Logs listener
    const unsubLogs = onSnapshot(
      collection(db, 'userAccessLogs'),
      snapshot => {
        if (snapshot.empty) return;
        const remoteLogs: UserAccessLog[] = [];
        snapshot.forEach(docSnap => {
          remoteLogs.push({ ...(docSnap.data() as UserAccessLog), id: docSnap.id });
        });
        if (remoteLogs.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteUserAccessLogs(remoteLogs);
          this.isApplyingRemoteUpdate = false;
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'userAccessLogs')
    );
    this.unsubscribeCallbacks.push(unsubLogs);

    // 20. Access Requests listener
    const unsubReqs = onSnapshot(
      collection(db, 'accessRequests'),
      snapshot => {
        if (snapshot.empty) return;
        const remoteReqs: AccessRequest[] = [];
        snapshot.forEach(docSnap => {
          remoteReqs.push({ ...(docSnap.data() as AccessRequest), id: docSnap.id });
        });
        if (remoteReqs.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteAccessRequests(remoteReqs);
          this.isApplyingRemoteUpdate = false;
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'accessRequests')
    );
    this.unsubscribeCallbacks.push(unsubReqs);

    // 21. Transactions listener
    const unsubTransactions = onSnapshot(
      collection(db, 'transactions'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('transactions')) return;
        const remoteTxns: Transaction[] = [];
        snapshot.forEach(docSnap => {
          remoteTxns.push({ ...(docSnap.data() as Transaction), id: docSnap.id });
        });
        if (remoteTxns.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteTransactions(remoteTxns);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('transactions');
        }
      },
      err => handleFirestoreError(err, OperationType.LIST, 'transactions')
    );
    this.unsubscribeCallbacks.push(unsubTransactions);

    // 22. Settings listener
    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'company_profile'),
      docSnap => {
        if (docSnap.exists()) {
          const remoteSettings = docSnap.data() as CompanySettings;
          if (remoteSettings) {
            this.isApplyingRemoteUpdate = true;
            ERPStore.syncRemoteSettings(remoteSettings);
            this.isApplyingRemoteUpdate = false;
            this.markCollectionSynced('settings');
          }
        }
      },
      err => handleFirestoreError(err, OperationType.GET, 'settings/company_profile')
    );
    this.unsubscribeCallbacks.push(unsubSettings);
  }

  private markCollectionSynced(collectionName: string) {
    if (!this.status.syncedCollections.includes(collectionName)) {
      this.status.syncedCollections.push(collectionName);
    }
    this.status.lastSyncedAt = new Date().toISOString();
    this.status.isConnected = true;
    this.notifyStatus();
  }

  /**
   * Save or update an entity to Firestore when an action happens
   */
  public async syncEntity(collectionPath: string, id: string, data: any): Promise<void> {
    if (this.isApplyingRemoteUpdate) return;
    try {
      const docRef = doc(db, collectionPath, id);
      const remoteSnap = await getDoc(docRef);
      const localUpdatedAt = data.updatedAt ? new Date(data.updatedAt).getTime() : Date.now();
      if (remoteSnap.exists()) {
        const remoteData = remoteSnap.data();
        const remoteUpdatedAt = remoteData?.updatedAt ? new Date(remoteData.updatedAt).getTime() : 0;
        if (remoteUpdatedAt > localUpdatedAt) {
          console.warn(`[Firestore] Stale write prevented for ${collectionPath}/${id}: remote updatedAt (${remoteData.updatedAt}) is newer than local (${data.updatedAt})`);
          return;
        }
      }

      const cleaned = cleanUndefined({ ...data, updatedAt: new Date().toISOString() });
      await setDoc(docRef, cleaned, { merge: true });
      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `${collectionPath}/${id}`);
    }
  }

  /**
   * Delete an entity from Firestore
   */
  public async deleteEntity(collectionPath: string, id: string): Promise<void> {
    if (this.isApplyingRemoteUpdate) return;
    try {
      await deleteDoc(doc(db, collectionPath, id));
      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `${collectionPath}/${id}`);
    }
  }

  /**
   * Performs an atomic multi-document transaction for a sales invoice & related entities
   */
  public async syncSaleInvoiceAtomic(params: {
    invoice: SaleInvoice;
    customer?: Customer;
    updatedProducts?: Product[];
    updatedImeis?: ImeiRecord[];
    updatedAccount?: Account;
    customerPayment?: CustomerPaymentRecord;
    transaction?: Transaction;
    installmentSale?: InstallmentSale;
  }): Promise<void> {
    if (this.isApplyingRemoteUpdate) return;
    try {
      await runTransaction(db, async (tx) => {
        // 1. Invoice document
        tx.set(doc(db, 'invoices', params.invoice.id), cleanUndefined(params.invoice));

        // 2. Customer record
        if (params.customer) {
          tx.set(doc(db, 'customers', params.customer.id), cleanUndefined(params.customer), { merge: true });
        }

        // 3. Updated product stocks
        if (params.updatedProducts) {
          for (const p of params.updatedProducts) {
            tx.set(doc(db, 'products', p.id), cleanUndefined(p), { merge: true });
          }
        }

        // 4. Updated IMEIs (status changed to SOLD)
        if (params.updatedImeis) {
          for (const imei of params.updatedImeis) {
            tx.set(doc(db, 'imeiRecords', imei.id), cleanUndefined(imei), { merge: true });
          }
        }

        // 5. Receiving Cash/Bank Account
        if (params.updatedAccount) {
          tx.set(doc(db, 'accounts', params.updatedAccount.id), cleanUndefined(params.updatedAccount), { merge: true });
        }

        // 6. Payment Record
        if (params.customerPayment) {
          tx.set(doc(db, 'customerPayments', params.customerPayment.id), cleanUndefined(params.customerPayment));
        }

        // 7. Journal Transaction
        if (params.transaction) {
          tx.set(doc(db, 'transactions', params.transaction.id), cleanUndefined(params.transaction));
        }

        // 8. Installment Sale Contract if linked
        if (params.installmentSale) {
          tx.set(doc(db, 'installments', params.installmentSale.id), cleanUndefined(params.installmentSale));
        }
      });

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `invoices/${params.invoice.id}`);
    }
  }

  /**
   * Performs an atomic multi-document transaction to revert & delete a sale invoice
   */
  public async syncSaleInvoiceDeleteAtomic(params: {
    invoiceId: string;
    updatedProducts?: Product[];
    updatedImeis?: ImeiRecord[];
    updatedAccount?: Account;
    customer?: Customer;
  }): Promise<void> {
    if (this.isApplyingRemoteUpdate) return;
    try {
      await runTransaction(db, async (tx) => {
        tx.delete(doc(db, 'invoices', params.invoiceId));

        if (params.updatedProducts) {
          for (const p of params.updatedProducts) {
            tx.set(doc(db, 'products', p.id), cleanUndefined(p), { merge: true });
          }
        }
        if (params.updatedImeis) {
          for (const imei of params.updatedImeis) {
            tx.set(doc(db, 'imeiRecords', imei.id), cleanUndefined(imei), { merge: true });
          }
        }
        if (params.updatedAccount) {
          tx.set(doc(db, 'accounts', params.updatedAccount.id), cleanUndefined(params.updatedAccount), { merge: true });
        }
        if (params.customer) {
          tx.set(doc(db, 'customers', params.customer.id), cleanUndefined(params.customer), { merge: true });
        }
      });

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `invoices/${params.invoiceId}`);
    }
  }

  /**
   * Performs an atomic multi-document transaction for installment contracts & payments
   */
  public async syncInstallmentPaymentAtomic(params: {
    installment: InstallmentSale;
    customer?: Customer;
    updatedAccount?: Account;
    customerPayment?: CustomerPaymentRecord;
    transaction?: Transaction;
  }): Promise<void> {
    if (this.isApplyingRemoteUpdate) return;
    try {
      await runTransaction(db, async (tx) => {
        tx.set(doc(db, 'installments', params.installment.id), cleanUndefined(params.installment), { merge: true });

        if (params.customer) {
          tx.set(doc(db, 'customers', params.customer.id), cleanUndefined(params.customer), { merge: true });
        }
        if (params.updatedAccount) {
          tx.set(doc(db, 'accounts', params.updatedAccount.id), cleanUndefined(params.updatedAccount), { merge: true });
        }
        if (params.customerPayment) {
          tx.set(doc(db, 'customerPayments', params.customerPayment.id), cleanUndefined(params.customerPayment));
        }
        if (params.transaction) {
          tx.set(doc(db, 'transactions', params.transaction.id), cleanUndefined(params.transaction));
        }
      });

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `installments/${params.installment.id}`);
    }
  }

  /**
   * Performs an atomic transaction for customer payments
   */
  public async syncCustomerPaymentAtomic(params: {
    customerPayment: CustomerPaymentRecord;
    customer?: Customer;
    updatedInvoice?: SaleInvoice;
    updatedAccount?: Account;
    transaction?: Transaction;
  }): Promise<void> {
    if (this.isApplyingRemoteUpdate) return;
    try {
      await runTransaction(db, async (tx) => {
        tx.set(doc(db, 'customerPayments', params.customerPayment.id), cleanUndefined(params.customerPayment));

        if (params.customer) {
          tx.set(doc(db, 'customers', params.customer.id), cleanUndefined(params.customer), { merge: true });
        }
        if (params.updatedInvoice) {
          tx.set(doc(db, 'invoices', params.updatedInvoice.id), cleanUndefined(params.updatedInvoice), { merge: true });
        }
        if (params.updatedAccount) {
          tx.set(doc(db, 'accounts', params.updatedAccount.id), cleanUndefined(params.updatedAccount), { merge: true });
        }
        if (params.transaction) {
          tx.set(doc(db, 'transactions', params.transaction.id), cleanUndefined(params.transaction));
        }
      });

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `customerPayments/${params.customerPayment.id}`);
    }
  }

  /**
   * Performs an atomic transaction to delete customer payment and revert linked entities
   */
  public async syncCustomerPaymentDeleteAtomic(params: {
    paymentId: string;
    updatedInvoice?: SaleInvoice;
    customer?: Customer;
    updatedAccount?: Account;
  }): Promise<void> {
    if (this.isApplyingRemoteUpdate) return;
    try {
      await runTransaction(db, async (tx) => {
        tx.delete(doc(db, 'customerPayments', params.paymentId));

        if (params.updatedInvoice) {
          tx.set(doc(db, 'invoices', params.updatedInvoice.id), cleanUndefined(params.updatedInvoice), { merge: true });
        }
        if (params.customer) {
          tx.set(doc(db, 'customers', params.customer.id), cleanUndefined(params.customer), { merge: true });
        }
        if (params.updatedAccount) {
          tx.set(doc(db, 'accounts', params.updatedAccount.id), cleanUndefined(params.updatedAccount), { merge: true });
        }
      });

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `customerPayments/${params.paymentId}`);
    }
  }

  /**
   * Performs an atomic transaction for purchase invoices
   */
  public async syncPurchaseInvoiceAtomic(params: {
    purchase: PurchaseInvoice;
    supplier?: Supplier;
    updatedProducts?: Product[];
    addedImeis?: ImeiRecord[];
    updatedAccount?: Account;
    supplierPayment?: SupplierPaymentRecord;
    transaction?: Transaction;
  }): Promise<void> {
    if (this.isApplyingRemoteUpdate) return;
    try {
      await runTransaction(db, async (tx) => {
        tx.set(doc(db, 'purchaseInvoices', params.purchase.id), cleanUndefined(params.purchase));

        if (params.supplier) {
          tx.set(doc(db, 'suppliers', params.supplier.id), cleanUndefined(params.supplier), { merge: true });
        }
        if (params.updatedProducts) {
          for (const p of params.updatedProducts) {
            tx.set(doc(db, 'products', p.id), cleanUndefined(p), { merge: true });
          }
        }
        if (params.addedImeis) {
          for (const imei of params.addedImeis) {
            tx.set(doc(db, 'imeiRecords', imei.id), cleanUndefined(imei));
          }
        }
        if (params.updatedAccount) {
          tx.set(doc(db, 'accounts', params.updatedAccount.id), cleanUndefined(params.updatedAccount), { merge: true });
        }
        if (params.supplierPayment) {
          tx.set(doc(db, 'supplierPayments', params.supplierPayment.id), cleanUndefined(params.supplierPayment));
        }
        if (params.transaction) {
          tx.set(doc(db, 'transactions', params.transaction.id), cleanUndefined(params.transaction));
        }
      });

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `purchaseInvoices/${params.purchase.id}`);
    }
  }

  /**
   * Performs an atomic transaction to delete purchase invoice and revert linked entities
   */
  public async syncPurchaseInvoiceDeleteAtomic(params: {
    purchaseId: string;
    supplier?: Supplier;
    updatedProducts?: Product[];
    deletedImeiIds?: string[];
    updatedAccount?: Account;
  }): Promise<void> {
    if (this.isApplyingRemoteUpdate) return;
    try {
      await runTransaction(db, async (tx) => {
        tx.delete(doc(db, 'purchaseInvoices', params.purchaseId));

        if (params.supplier) {
          tx.set(doc(db, 'suppliers', params.supplier.id), cleanUndefined(params.supplier), { merge: true });
        }
        if (params.updatedProducts) {
          for (const p of params.updatedProducts) {
            tx.set(doc(db, 'products', p.id), cleanUndefined(p), { merge: true });
          }
        }
        if (params.deletedImeiIds) {
          for (const imeiId of params.deletedImeiIds) {
            tx.delete(doc(db, 'imeiRecords', imeiId));
          }
        }
        if (params.updatedAccount) {
          tx.set(doc(db, 'accounts', params.updatedAccount.id), cleanUndefined(params.updatedAccount), { merge: true });
        }
      });

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `purchaseInvoices/${params.purchaseId}`);
    }
  }

  /**
   * Performs an atomic transaction for supplier payments
   */
  public async syncSupplierPaymentAtomic(params: {
    supplierPayment: SupplierPaymentRecord;
    supplier?: Supplier;
    updatedPurchase?: PurchaseInvoice;
    updatedAccount?: Account;
    transaction?: Transaction;
  }): Promise<void> {
    if (this.isApplyingRemoteUpdate) return;
    try {
      await runTransaction(db, async (tx) => {
        tx.set(doc(db, 'supplierPayments', params.supplierPayment.id), cleanUndefined(params.supplierPayment));

        if (params.supplier) {
          tx.set(doc(db, 'suppliers', params.supplier.id), cleanUndefined(params.supplier), { merge: true });
        }
        if (params.updatedPurchase) {
          tx.set(doc(db, 'purchaseInvoices', params.updatedPurchase.id), cleanUndefined(params.updatedPurchase), { merge: true });
        }
        if (params.updatedAccount) {
          tx.set(doc(db, 'accounts', params.updatedAccount.id), cleanUndefined(params.updatedAccount), { merge: true });
        }
        if (params.transaction) {
          tx.set(doc(db, 'transactions', params.transaction.id), cleanUndefined(params.transaction));
        }
      });

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `supplierPayments/${params.supplierPayment.id}`);
    }
  }

  /**
   * Performs an atomic transaction to delete supplier payment and revert linked entities
   */
  public async syncSupplierPaymentDeleteAtomic(params: {
    paymentId: string;
    updatedPurchase?: PurchaseInvoice;
    supplier?: Supplier;
    updatedAccount?: Account;
  }): Promise<void> {
    if (this.isApplyingRemoteUpdate) return;
    try {
      await runTransaction(db, async (tx) => {
        tx.delete(doc(db, 'supplierPayments', params.paymentId));

        if (params.updatedPurchase) {
          tx.set(doc(db, 'purchaseInvoices', params.updatedPurchase.id), cleanUndefined(params.updatedPurchase), { merge: true });
        }
        if (params.supplier) {
          tx.set(doc(db, 'suppliers', params.supplier.id), cleanUndefined(params.supplier), { merge: true });
        }
        if (params.updatedAccount) {
          tx.set(doc(db, 'accounts', params.updatedAccount.id), cleanUndefined(params.updatedAccount), { merge: true });
        }
      });

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `supplierPayments/${params.paymentId}`);
    }
  }

  /**
   * Performs an atomic transaction for expense creation and account deduction
   */
  public async syncExpenseAtomic(params: {
    expense: Expense;
    updatedAccount?: Account;
  }): Promise<void> {
    if (this.isApplyingRemoteUpdate) return;
    try {
      await runTransaction(db, async (tx) => {
        tx.set(doc(db, 'expenses', params.expense.id), cleanUndefined(params.expense));

        if (params.updatedAccount) {
          tx.set(doc(db, 'accounts', params.updatedAccount.id), cleanUndefined(params.updatedAccount), { merge: true });
        }
      });

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `expenses/${params.expense.id}`);
    }
  }

  /**
   * Performs an atomic transaction for fund transfers between accounts
   */
  public async syncTransferFundsAtomic(params: {
    fromAccount: Account;
    toAccount: Account;
    transaction: Transaction;
  }): Promise<void> {
    if (this.isApplyingRemoteUpdate) return;
    try {
      await runTransaction(db, async (tx) => {
        tx.set(doc(db, 'accounts', params.fromAccount.id), cleanUndefined(params.fromAccount), { merge: true });
        tx.set(doc(db, 'accounts', params.toAccount.id), cleanUndefined(params.toAccount), { merge: true });
        tx.set(doc(db, 'transactions', params.transaction.id), cleanUndefined(params.transaction));
      });

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `transactions/${params.transaction.id}`);
    }
  }

  /**
   * Performs an atomic transaction for sales returns
   */
  public async syncSalesReturnAtomic(params: {
    salesReturn: SalesReturn;
    updatedProduct?: Product;
    updatedImei?: ImeiRecord;
  }): Promise<void> {
    if (this.isApplyingRemoteUpdate) return;
    try {
      await runTransaction(db, async (tx) => {
        tx.set(doc(db, 'salesReturns', params.salesReturn.id), cleanUndefined(params.salesReturn));

        if (params.updatedProduct) {
          tx.set(doc(db, 'products', params.updatedProduct.id), cleanUndefined(params.updatedProduct), { merge: true });
        }
        if (params.updatedImei) {
          tx.set(doc(db, 'imeiRecords', params.updatedImei.id), cleanUndefined(params.updatedImei), { merge: true });
        }
      });

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `salesReturns/${params.salesReturn.id}`);
    }
  }

  /**
   * Hard reset: Wipe all collections in Firestore and local database for a fresh start
   */
  public async hardResetFirestore(): Promise<{ success: boolean; message: string }> {
    try {
      const collectionsToWipe = [
        'products',
        'invoices',
        'customers',
        'installments',
        'serviceTickets',
        'expenses',
        'suppliers',
        'accounts',
        'categories',
        'brands',
        'imeiRecords',
        'purchaseInvoices',
        'customerPayments',
        'supplierPayments',
        'warehouses',
        'stockTransfers',
        'users',
        'roles',
        'transactions',
        'userAccessLogs',
        'accessRequests',
        'smsLogs'
      ];

      for (const colName of collectionsToWipe) {
        try {
          const snap = await getDocs(collection(db, colName));
          if (!snap.empty) {
            let batch = writeBatch(db);
            let count = 0;
            for (const docSnap of snap.docs) {
              batch.delete(docSnap.ref);
              count++;
              if (count >= 400) {
                await batch.commit();
                batch = writeBatch(db);
                count = 0;
              }
            }
            if (count > 0) {
              await batch.commit();
            }
          }
        } catch (colErr) {
          console.warn(`[Firestore] Error wiping collection ${colName}:`, colErr);
        }
      }

      try {
        await deleteDoc(doc(db, 'settings', 'company_profile'));
      } catch (e) {
        // ignore
      }

      ERPStore.resetToSeed(false, true);

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();

      return { success: true, message: 'All Firestore collections and local database successfully wiped for a hard reset.' };
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, 'all_collections');
      return { success: false, message: err?.message || 'Hard reset failed' };
    }
  }

  /**
   * Fetch all live data from Firestore collections, save as local backup snapshot in browser storage, and trigger JSON file download.
   */
  public async backupFirestoreToJSON(customLabel?: string): Promise<{ success: boolean; message: string; counts?: any }> {
    try {
      const collections = [
        'products',
        'invoices',
        'customers',
        'installments',
        'serviceTickets',
        'expenses',
        'suppliers',
        'accounts',
        'categories',
        'brands',
        'imeiRecords',
        'purchaseInvoices',
        'customerPayments',
        'supplierPayments',
        'warehouses',
        'stockTransfers',
        'users',
        'roles',
        'transactions'
      ];

      const backupData: any = {
        settings: ERPStore.getDB().settings,
        customers: [],
        suppliers: [],
        products: [],
        categories: [],
        brands: [],
        imeiRecords: [],
        saleInvoices: [],
        salesReturns: [],
        customerPayments: [],
        purchaseInvoices: [],
        supplierPayments: [],
        accounts: ERPStore.getDB().accounts,
        transactions: [],
        expenses: [],
        leads: [],
        followUps: [],
        notifications: [],
        users: ERPStore.getDB().users,
        userAccessLogs: [],
        accessRequests: [],
        installmentSales: [],
        serviceTickets: [],
        warehouses: ERPStore.getDB().warehouses,
        stockTransfers: [],
        smsLogs: [],
        currentUserId: ERPStore.getDB().currentUserId
      };

      const counts: any = {};

      for (const col of collections) {
        try {
          const snap = await getDocs(collection(db, col));
          const items: any[] = [];
          snap.forEach(docSnap => {
            items.push({ ...docSnap.data(), id: docSnap.id });
          });
          counts[col] = items.length;

          if (col === 'products') backupData.products = items;
          else if (col === 'invoices') backupData.saleInvoices = items;
          else if (col === 'customers') backupData.customers = items;
          else if (col === 'installments') backupData.installmentSales = items;
          else if (col === 'serviceTickets') backupData.serviceTickets = items;
          else if (col === 'expenses') backupData.expenses = items;
          else if (col === 'suppliers') backupData.suppliers = items;
          else if (col === 'accounts') backupData.accounts = items;
          else if (col === 'categories') backupData.categories = items;
          else if (col === 'brands') backupData.brands = items;
          else if (col === 'imeiRecords') backupData.imeiRecords = items;
          else if (col === 'purchaseInvoices') backupData.purchaseInvoices = items;
          else if (col === 'customerPayments') backupData.customerPayments = items;
          else if (col === 'supplierPayments') backupData.supplierPayments = items;
          else if (col === 'warehouses') backupData.warehouses = items;
          else if (col === 'stockTransfers') backupData.stockTransfers = items;
          else if (col === 'users') backupData.users = items;
          else if (col === 'roles') backupData.roles = items;
          else if (col === 'transactions') backupData.transactions = items;
        } catch (cErr) {
          console.warn(`[Firestore] Error fetching collection ${col} for backup:`, cErr);
        }
      }

      try {
        const settingsDoc = await getDocs(collection(db, 'settings'));
        settingsDoc.forEach(d => {
          if (d.id === 'company_profile' && d.exists()) {
            backupData.settings = d.data();
          }
        });
      } catch (sErr) {
        // ignore
      }

      const snapshotLabel = customLabel || `Live Firestore Backup (${new Date().toLocaleDateString()})`;
      const jsonString = JSON.stringify(backupData, null, 2);

      // Save as local backup snapshot in browser storage via ERPStore
      ERPStore.createBackupSnapshot(snapshotLabel, false);

      // Trigger download of JSON file to browser
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().split('T')[0];
      a.href = url;
      a.download = `firestore_live_backup_${dateStr}_${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();

      return {
        success: true,
        message: 'Firestore live data successfully backed up to JSON file and browser storage snapshot.',
        counts
      };
    } catch (err: any) {
      handleFirestoreError(err, OperationType.GET, 'backup');
      return { success: false, message: err?.message || 'Firestore backup failed' };
    }
  }

  /**
   * Restore Firestore collections and local database from a JSON backup payload string.
   */
  public async restoreFirestoreFromJSON(jsonString: string): Promise<{ success: boolean; message: string; counts?: any }> {
    try {
      // 1. Import into local ERPStore first
      const importRes = ERPStore.importDatabaseJSON(jsonString);
      if (!importRes.success) {
        return { success: false, message: importRes.error || 'Failed to parse/import JSON into database.' };
      }

      // 2. Push all imported entities to Firestore collections
      const dbData = ERPStore.getDB();
      const collectionsMap: Array<{ collectionName: string; items: any[] }> = [
        { collectionName: 'products', items: dbData.products || [] },
        { collectionName: 'invoices', items: dbData.saleInvoices || [] },
        { collectionName: 'customers', items: dbData.customers || [] },
        { collectionName: 'installments', items: dbData.installmentSales || [] },
        { collectionName: 'serviceTickets', items: dbData.serviceTickets || [] },
        { collectionName: 'expenses', items: dbData.expenses || [] },
        { collectionName: 'suppliers', items: dbData.suppliers || [] },
        { collectionName: 'accounts', items: dbData.accounts || [] },
        { collectionName: 'categories', items: dbData.categories || [] },
        { collectionName: 'brands', items: dbData.brands || [] },
        { collectionName: 'imeiRecords', items: dbData.imeiRecords || [] },
        { collectionName: 'purchaseInvoices', items: dbData.purchaseInvoices || [] },
        { collectionName: 'customerPayments', items: dbData.customerPayments || [] },
        { collectionName: 'supplierPayments', items: dbData.supplierPayments || [] },
        { collectionName: 'warehouses', items: dbData.warehouses || [] },
        { collectionName: 'stockTransfers', items: dbData.stockTransfers || [] },
        { collectionName: 'users', items: dbData.users || [] },
        { collectionName: 'roles', items: dbData.roles || [] },
        { collectionName: 'transactions', items: dbData.transactions || [] }
      ];

      const counts: any = { ...importRes.counts };

      for (const col of collectionsMap) {
        if (col.items.length === 0) continue;
        let batch = writeBatch(db);
        let count = 0;
        for (const item of col.items) {
          if (!item.id) continue;
          batch.set(doc(db, col.collectionName, item.id), cleanUndefined(item));
          count++;
          if (count >= 400) {
            await batch.commit();
            batch = writeBatch(db);
            count = 0;
          }
        }
        if (count > 0) {
          await batch.commit();
        }
      }

      if (dbData.settings) {
        try {
          await setDoc(doc(db, 'settings', 'company_profile'), cleanUndefined(dbData.settings));
        } catch (sErr) {
          console.warn('[Firestore] Error saving settings on restore:', sErr);
        }
      }

      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();

      return {
        success: true,
        message: 'Successfully restored database collection structure to Firestore and local storage.',
        counts
      };
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, 'restore');
      return { success: false, message: err?.message || 'Firestore restore failed' };
    }
  }

  public destroy(): void {
    this.unsubscribeCallbacks.forEach(unsub => unsub());
    this.unsubscribeCallbacks = [];
    this.isInitialized = false;
  }
}

export const FirestoreSync = new FirestoreSyncManager();
