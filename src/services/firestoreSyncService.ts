import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  getDocFromServer,
  writeBatch
} from 'firebase/firestore';
import { db } from '../db/firebase';
import { ERPStore } from '../db/dataStore';
import {
  Product,
  SaleInvoice,
  Customer,
  Supplier,
  Expense,
  Account,
  InstallmentSale,
  ServiceJobTicket,
  Category,
  User,
  ImeiRecord,
  CompanySettings
} from '../types';

export interface FirestoreSyncStatus {
  isConnected: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  syncedCollections: string[];
  error: string | null;
  activeTerminalId: string;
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
        console.info('[Firestore] Browser is offline. Operating in local storage mode.');
      } else {
        try {
          await getDocFromServer(doc(db, '_connection_test_', 'ping'));
          this.status.isConnected = true;
        } catch (testErr: any) {
          if (testErr?.message && (testErr.message.includes('offline') || testErr.message.includes('unavailable'))) {
            console.info('[Firestore] Offline mode detected, working from local store.');
            this.status.isConnected = false;
          } else {
            this.status.isConnected = true;
          }
        }
      }

      // Check if remote has products or if we should seed remote with initial store data
      if (this.status.isConnected) {
        await this.bootstrapData();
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
        console.log('[Firestore] Remote database is fresh. Initializing cloud collections from local store...');
        await this.pushInitialDataToFirestore();
      } else {
        console.log(`[Firestore] Found ${prodSnap.size} products on cloud. Synchronizing state...`);
      }
    } catch (e) {
      console.warn('[Firestore] Bootstrap notice:', e);
    }
  }

  public async pushInitialDataToFirestore(): Promise<void> {
    try {
      const batch = writeBatch(db);
      const database = ERPStore.getDB();

      // Seed products
      database.products.slice(0, 20).forEach(p => {
        batch.set(doc(db, 'products', p.id), p);
      });

      // Seed categories
      database.categories.forEach(c => {
        batch.set(doc(db, 'categories', c.id), c);
      });

      // Seed customers
      database.customers.slice(0, 15).forEach(c => {
        batch.set(doc(db, 'customers', c.id), c);
      });

      // Seed invoices
      database.saleInvoices.slice(0, 15).forEach(inv => {
        batch.set(doc(db, 'invoices', inv.id), inv);
      });

      // Seed settings
      if (database.settings) {
        batch.set(doc(db, 'settings', 'company_profile'), database.settings);
      }

      await batch.commit();
      console.log('[Firestore] Initial database seed successfully committed to cloud.');
    } catch (err) {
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
      err => console.warn('[Firestore] Products stream warning:', err)
    );
    this.unsubscribeCallbacks.push(unsubProducts);

    // 2. Sales Invoices listener (multi-cashier sales sync)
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
      err => console.warn('[Firestore] Invoices stream warning:', err)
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
      err => console.warn('[Firestore] Customers stream warning:', err)
    );
    this.unsubscribeCallbacks.push(unsubCustomers);

    // 4. Installments / EMI sales listener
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
      err => console.warn('[Firestore] Installments stream warning:', err)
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
      err => console.warn('[Firestore] Service tickets stream warning:', err)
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
      err => console.warn('[Firestore] Expenses stream warning:', err)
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
      err => console.warn('[Firestore] Suppliers stream warning:', err)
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
      err => console.warn('[Firestore] Accounts stream warning:', err)
    );
    this.unsubscribeCallbacks.push(unsubAccounts);

    // 9. Categories listener
    const unsubCategories = onSnapshot(
      collection(db, 'categories'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('categories')) return;
        const remoteCategories: any[] = [];
        snapshot.forEach(docSnap => {
          remoteCategories.push({ ...(docSnap.data() as any), id: docSnap.id });
        });
        if (remoteCategories.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteCategories(remoteCategories);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('categories');
        }
      },
      err => console.warn('[Firestore] Categories stream warning:', err)
    );
    this.unsubscribeCallbacks.push(unsubCategories);

    // 10. Brands listener
    const unsubBrands = onSnapshot(
      collection(db, 'brands'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('brands')) return;
        const remoteBrands: any[] = [];
        snapshot.forEach(docSnap => {
          remoteBrands.push({ ...(docSnap.data() as any), id: docSnap.id });
        });
        if (remoteBrands.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemoteBrands(remoteBrands);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('brands');
        }
      },
      err => console.warn('[Firestore] Brands stream warning:', err)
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
      err => console.warn('[Firestore] IMEI records stream warning:', err)
    );
    this.unsubscribeCallbacks.push(unsubImei);

    // 12. Purchase Invoices listener
    const unsubPurchases = onSnapshot(
      collection(db, 'purchaseInvoices'),
      snapshot => {
        if (snapshot.empty && !this.status.syncedCollections.includes('purchaseInvoices')) return;
        const remotePurchases: any[] = [];
        snapshot.forEach(docSnap => {
          remotePurchases.push({ ...(docSnap.data() as any), id: docSnap.id });
        });
        if (remotePurchases.length > 0) {
          this.isApplyingRemoteUpdate = true;
          ERPStore.syncRemotePurchaseInvoices(remotePurchases);
          this.isApplyingRemoteUpdate = false;
          this.markCollectionSynced('purchaseInvoices');
        }
      },
      err => console.warn('[Firestore] Purchase invoices stream warning:', err)
    );
    this.unsubscribeCallbacks.push(unsubPurchases);

    // 13. Settings listener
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
      err => console.warn('[Firestore] Settings stream warning:', err)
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
   * Save or update an entity to Firestore when an action happens locally
   */
  public async syncEntity(collectionPath: string, id: string, data: any): Promise<void> {
    if (this.isApplyingRemoteUpdate) return; // Prevent loop back
    try {
      await setDoc(doc(db, collectionPath, id), { ...data, updatedAt: new Date().toISOString() }, { merge: true });
      this.status.lastSyncedAt = new Date().toISOString();
      this.notifyStatus();
    } catch (err: any) {
      console.warn(`[Firestore] Failed to sync ${collectionPath}/${id}:`, err?.message);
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
      console.warn(`[Firestore] Failed to delete ${collectionPath}/${id}:`, err?.message);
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
        'purchaseInvoices'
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
      console.error('[Firestore] Hard reset error:', err);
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
        'purchaseInvoices'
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
      console.error('[Firestore] Backup to JSON error:', err);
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
        { collectionName: 'purchaseInvoices', items: dbData.purchaseInvoices || [] }
      ];

      const counts: any = { ...importRes.counts };

      for (const col of collectionsMap) {
        if (col.items.length === 0) continue;
        let batch = writeBatch(db);
        let count = 0;
        for (const item of col.items) {
          if (!item.id) continue;
          batch.set(doc(db, col.collectionName, item.id), item);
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
          await setDoc(doc(db, 'settings', 'company_profile'), dbData.settings);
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
      console.error('[Firestore] Restore from JSON error:', err);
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
