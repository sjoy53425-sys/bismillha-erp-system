/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { SearchModal } from './components/layout/SearchModal';
import { CreateInvoiceModal } from './components/sales/CreateInvoiceModal';
import { InvoiceDetailPrintModal } from './components/sales/InvoiceDetailPrintModal';
import { CreateCustomerModal } from './components/sales/CreateCustomerModal';
import { CreateProductModal } from './components/inventory/CreateProductModal';
import { CreatePurchaseModal } from './components/purchases/CreatePurchaseModal';
import { CreateVendorModal } from './components/purchases/CreateVendorModal';
import { AddExpenseModal } from './components/accounting/AddExpenseModal';
import { CreateAccountModal } from './components/accounting/CreateAccountModal';
import { SmsGatewaySettingsModal } from './components/settings/SmsGatewaySettingsModal';
import { LanguageProvider } from './context/LanguageContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SessionSecurityProvider } from './context/SessionSecurityContext';
import { InactivityWarningModal } from './components/layout/InactivityWarningModal';
import { LockScreenModal } from './components/layout/LockScreenModal';
import { LoginInterface } from './components/auth/LoginInterface';
import { LoginCredentialsModal } from './components/auth/LoginCredentialsModal';
import { ERPStore } from './db/dataStore';
import { FirestoreSync } from './services/firestoreSyncService';

// Lazy-loaded views for optimal chunking, code-splitting & performance
const DashboardView = lazy(() =>
  import('./components/dashboard/DashboardView').then(m => ({ default: m.DashboardView }))
);
const InvoiceList = lazy(() =>
  import('./components/sales/InvoiceList').then(m => ({ default: m.InvoiceList }))
);
const CustomerList = lazy(() =>
  import('./components/sales/CustomerList').then(m => ({ default: m.CustomerList }))
);
const CustomerReceivablesView = lazy(() =>
  import('./components/sales/CustomerReceivablesView').then(m => ({ default: m.CustomerReceivablesView }))
);
const ProductList = lazy(() =>
  import('./components/inventory/ProductList').then(m => ({ default: m.ProductList }))
);
const LowStockAlertCenter = lazy(() =>
  import('./components/inventory/LowStockAlertCenter').then(m => ({ default: m.LowStockAlertCenter }))
);
const CategoryListView = lazy(() =>
  import('./components/inventory/CategoryListView').then(m => ({ default: m.CategoryListView }))
);
const ImeiTrackingView = lazy(() =>
  import('./components/inventory/ImeiTrackingView').then(m => ({ default: m.ImeiTrackingView }))
);
const PurchaseList = lazy(() =>
  import('./components/purchases/PurchaseList').then(m => ({ default: m.PurchaseList }))
);
const SupplierPayablesView = lazy(() =>
  import('./components/purchases/SupplierPayablesView').then(m => ({ default: m.SupplierPayablesView }))
);
const AccountingView = lazy(() =>
  import('./components/accounting/AccountingView').then(m => ({ default: m.AccountingView }))
);
const CrmView = lazy(() =>
  import('./components/crm/CrmView').then(m => ({ default: m.CrmView }))
);
const ReportsView = lazy(() =>
  import('./components/reports/ReportsView').then(m => ({ default: m.ReportsView }))
);
const CompanySettingsView = lazy(() =>
  import('./components/settings/CompanySettingsView').then(m => ({ default: m.CompanySettingsView }))
);
const UserManagementView = lazy(() =>
  import('./components/settings/UserManagementView').then(m => ({ default: m.UserManagementView }))
);
const BackupRestoreView = lazy(() =>
  import('./components/settings/BackupRestoreView').then(m => ({ default: m.BackupRestoreView }))
);
const InstallmentSalesView = lazy(() =>
  import('./components/installments/InstallmentSalesView').then(m => ({ default: m.InstallmentSalesView }))
);
const ServiceWarrantyView = lazy(() =>
  import('./components/service/ServiceWarrantyView').then(m => ({ default: m.ServiceWarrantyView }))
);
const WarehouseTransferView = lazy(() =>
  import('./components/warehouse/WarehouseTransferView').then(m => ({ default: m.WarehouseTransferView }))
);

const ViewLoadingFallback: React.FC = () => (
  <div className="flex flex-col items-center justify-center min-h-[360px] w-full py-16 space-y-4">
    <div className="w-10 h-10 border-3 border-blue-600/20 border-t-blue-600 rounded-full animate-spin" />
    <p className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
      Loading module...
    </p>
  </div>
);

function MainERPLayout() {
  const { isAuthenticated, showCredentialsModal, setShowCredentialsModal } = useAuth();
  const [currentRoute, setCurrentRoute] = useState<string>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Modals state
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);
  const [createInvoiceMode, setCreateInvoiceMode] = useState<'cash' | 'due' | 'collection'>('cash');
  const [isCreateCustomerOpen, setIsCreateCustomerOpen] = useState(false);

  const handleOpenCreateInvoice = (mode: 'cash' | 'due' | 'collection' = 'cash') => {
    setCreateInvoiceMode(mode);
    setIsCreateInvoiceOpen(true);
  };
  const [isCreateVendorOpen, setIsCreateVendorOpen] = useState(false);
  const [isCreateProductOpen, setIsCreateProductOpen] = useState(false);
  const [isCreatePurchaseOpen, setIsCreatePurchaseOpen] = useState(false);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isCreateAccountOpen, setIsCreateAccountOpen] = useState(false);

  // Selected Invoice Detail
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [isInvoiceDetailOpen, setIsInvoiceDetailOpen] = useState(false);

  // Automated Scheduled Background Tasks (Low Stock Alerts & Auto-Backups)
  useEffect(() => {
    // Initialize Firestore realtime multi-terminal sync
    FirestoreSync.initialize();

    // Run initial scan on startup
    ERPStore.checkAndTriggerAllLowStockAlerts();
    ERPStore.checkAndRunScheduledBackup();

    // Set custom monogram logo once on app load
    if (!localStorage.getItem('logo_updated_to_be_monogram_v2')) {
      ERPStore.updateSettings({
        companyName: 'BISMILLHA ELECTRONICS FURNITURE',
        logoUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDQwMCA0MDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CiAgPGRlZnM+CiAgICA8bGluZWFyR3JhZGllbnQgaWQ9ImdvbGQiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPgogICAgICA8c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjRTVDMTU4IiAvPgogICAgICA8c3RvcCBvZmZzZXQ9IjUwJSIgc3RvcC1jb2xvcj0iI0M1OUIyNyIgLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIxMDAlIiBzdG9wLWNvbG9yPSIjRjlFNTk2IiAvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICA8L2RlZnM+CiAgPHBhdGggZD0iTSAxMjAgMTgwIEEgOTAgOTAgMCAxIDEgMjAwIDI0MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ1cmwoI2dvbGQpIiBzdHJva2Utd2lkdGg9IjMiIC8+CiAgPHRleHQgeD0iMjAwIiB5PSIxOTAiIGZvbnQtZmFtaWx5PSJUaW1lcyBOZXcgUm9tYW4sIHNlcmlmIiBmb250LXNpemU9IjEyMCIgZm9udC13ZWlnaHQ9ImJvbGQiIGZpbGw9InVybCgjZ29sZCkiIHRleHQtYW5jaG9yPSJtaWRkbGUiPkJFPC90ZXh0PgogIDx0ZXh0IHg9IjIwMCIgeT0iMjcwIiBmb250LWZhbWlseT0iVGltZXMgTmV3IFJvbWFuLCBzZXJpZiIgZm9udC1zaXplPSIyOCIgZm9udC13ZWlnaHQ9ImJvbGQiIGZpbGw9InVybCgjZ29sZCkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGxldHRlci1zcGFjaW5nPSI2Ij5CSVNNSUxMSEE8L3RleHQ+CiAgPHRleHQgeD0iMjAwIiB5PSIyOTUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjEyIiBmb250LXdlaWdodD0iMzAwIiBmaWxsPSIjNjY2IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBsZXR0ZXItc3BhY2luZz0iNCI+4oCUIEVMRUNUUk9OSUNTIOKAlDwvdGV4dD4KICA8ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxNzUsIDMxMCkiIHN0cm9rZT0idXJsKCNnb2xkKSIgc3Ryb2tlLXdpZHRoPSIxLjUiIGZpbGw9Im5vbmUiPgogICAgPHBhdGggZD0iTSA1IDIwIEwgNSAxMCBBIDIgMiAwIDAgMSA3IDggTCAxNyA4IEEgMiAyIDAgMCAxIDE5IDEwIEwgMTkgMjAiIC8+CiAgICA8cGF0aCBkPSJNIDMgMTUgTCAyMSAxNSBBIDEgMSAwIDAgMSAyMiAxNiBMIDIyIDIyIEwgMiAyMiBMIDIgMTYgQSAxIDEgMCAwIDEgMyAxNSBaIiAvPgogICAgPHBhdGggZD0iTSA2IDIyIEwgNiAyNSBNIDE4IDIyIEwgMTggMjUiIC8+CiAgICA8cGF0aCBkPSJNIDMyIDggTCAyNiAxNSBMIDM4IDE1IFoiIC8+CiAgICA8cGF0aCBkPSJNIDMyIDE1IEwgMzIgMjUiIC8+CiAgICA8cGF0aCBkPSJNIDI4IDI1IEwgMzYgMjUiIC8+CiAgPC9nPgogIDx0ZXh0IHg9IjIwMCIgeT0iMzU1IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMiIgZm9udC13ZWlnaHQ9IjMwMCIgZmlsbD0idXJsKCNnb2xkKSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgbGV0dGVyLXNwYWNpbmc9IjQiPkZVUk5JVFVSRTwvdGV4dD4KPC9zdmc+'
      });
      localStorage.setItem('logo_updated_to_be_monogram_v2', 'true');
    }

    const applyTheme = () => {
      const settings = ERPStore.getSettings();
      if (settings.themeColor) {
        document.documentElement.setAttribute('data-theme', settings.themeColor);
      }
    };
    
    applyTheme();
    window.addEventListener('erp_database_updated', applyTheme);

    // Periodic scanner every 60 seconds
    const interval = setInterval(() => {
      ERPStore.checkAndTriggerAllLowStockAlerts();
      ERPStore.checkAndRunScheduledBackup();
    }, 60000);

    return () => {
      clearInterval(interval);
      window.removeEventListener('erp_database_updated', applyTheme);
    };
  }, []);

  if (!isAuthenticated) {
    return <LoginInterface />;
  }

  // Handle invoice selection for printing / detailed view
  const handleSelectInvoice = (invoiceId: string) => {
    setSelectedInvoiceId(invoiceId);
    setIsInvoiceDetailOpen(true);
  };

  // Helper title map
  const getPageTitle = (route: string) => {
    switch (route) {
      case 'dashboard':
        return 'Dashboard Overview';
      case 'sales-invoice':
        return 'Sales Invoices';
      case 'installments':
        return 'Hire Purchase & EMI Installment Plans';
      case 'service':
      case 'service-tickets':
        return 'Warranty Claims & Repair Services';
      case 'inv-warehouses':
        return 'Warehouses & Stock Transfers';
      case 'sms-gateway':
        return 'SMS & WhatsApp Gateway Configuration';
      case 'sales-quotation':
        return 'Quotations & Estimates';
      case 'sales-return':
        return 'Sales Returns';
      case 'sales-customer':
      case 'crm-contacts':
        return 'Customer Directory';
      case 'sales-statement':
        return 'Customer Statements';
      case 'sales-payment-rcvd':
        return 'Payments Received';
      case 'purchase-items':
      case 'purchase-bills':
        return 'Purchase Orders & Bills';
      case 'purchase-vendors':
      case 'purchase-vendor-stmt':
        return 'Vendor Management';
      case 'prod-list':
      case 'inv-stock':
        return 'Products & Inventory Stock';
      case 'inv-imei':
        return 'IMEI & Serial Number Tracking';
      case 'inv-low-stock':
        return 'Low Stock Alert Center';
      case 'acc-chart':
      case 'acc-cash-bank':
      case 'acc-journal':
        return 'Chart of Accounts & Cash/Bank';
      case 'acc-expense':
        return 'Expenses & Operating Costs';
      case 'crm-leads':
      case 'crm-activities':
        return 'CRM & Sales Pipeline';
      case 'rep-sales':
      case 'rep-purchase':
      case 'rep-pnl':
      case 'rep-due':
      case 'rep-imei':
      case 'rep-login-history':
        return 'Analytics & Reports';
      case 'set-company':
        return 'Company & ERP Settings';
      case 'set-roles':
      case 'user-management':
        return 'User Management & Role Permissions';
      case 'set-backup':
        return 'Automated Backup & Recovery';
      default:
        return 'Bismillah ERP';
    }
  };

  // Render content area according to active route
  const renderContent = () => {
    switch (currentRoute) {
      case 'dashboard':
        return (
          <DashboardView
            onNavigate={setCurrentRoute}
            onOpenCreateInvoice={handleOpenCreateInvoice}
            onOpenCreateCustomer={() => setIsCreateCustomerOpen(true)}
            onOpenCreateVendor={() => setIsCreateVendorOpen(true)}
            onOpenCreateProduct={() => setIsCreateProductOpen(true)}
            onOpenAddExpense={() => setIsAddExpenseOpen(true)}
            onOpenCreateAccount={() => setIsCreateAccountOpen(true)}
          />
        );

      case 'sales-invoice':
      case 'sales-quotation':
      case 'sales-return':
      case 'sales-statement':
        return (
          <InvoiceList
            onOpenCreateInvoice={handleOpenCreateInvoice}
            onSelectInvoice={handleSelectInvoice}
          />
        );

      case 'installments':
        return <InstallmentSalesView />;

      case 'service':
      case 'service-tickets':
        return <ServiceWarrantyView />;

      case 'inv-warehouses':
        return <WarehouseTransferView />;

      case 'sms-gateway':
        return (
          <SmsGatewaySettingsModal
            isOpen={true}
            onClose={() => setCurrentRoute('set-company')}
          />
        );

      case 'sales-payment-rcvd':
      case 'acc-receivable':
        return <CustomerReceivablesView />;

      case 'sales-customer':
      case 'crm-contacts':
        return (
          <CustomerList
            onOpenCreateCustomer={() => setIsCreateCustomerOpen(true)}
          />
        );

      case 'purchase-items':
      case 'purchase-returns':
      case 'purchase-bills':
      case 'purchase-vendors':
      case 'purchase-vendor-stmt':
        return (
          <PurchaseList
            onOpenCreatePurchase={() => setIsCreatePurchaseOpen(true)}
          />
        );

      case 'purchase-payment-made':
      case 'acc-payable':
        return <SupplierPayablesView />;

      case 'prod-category':
        return <CategoryListView />;

      case 'prod-list':
      case 'prod-brand':
      case 'prod-units':
      case 'prod-variants':
      case 'inv-stock':
      case 'inv-adjustment':
        return (
          <ProductList
            onOpenCreateProduct={() => setIsCreateProductOpen(true)}
          />
        );

      case 'inv-low-stock':
        return (
          <LowStockAlertCenter
            onOpenCreateProduct={() => setIsCreateProductOpen(true)}
            onOpenCreatePurchase={() => setIsCreatePurchaseOpen(true)}
          />
        );

      case 'inv-imei':
        return <ImeiTrackingView />;

      case 'acc-chart':
      case 'acc-cash-bank':
      case 'acc-expense':
      case 'acc-journal':
        return (
          <AccountingView
            activeRoute={currentRoute}
            onOpenAddExpense={() => setIsAddExpenseOpen(true)}
            onOpenCreateAccount={() => setIsCreateAccountOpen(true)}
          />
        );

      case 'crm-leads':
      case 'crm-activities':
        return (
          <CrmView
            onOpenCreateCustomer={() => setIsCreateCustomerOpen(true)}
          />
        );

      case 'rep-daily':
      case 'daily-report':
      case 'rep-monthly':
      case 'monthly-report':
      case 'rep-yearly':
      case 'yearly-report':
      case 'rep-sales':
      case 'rep-purchase':
      case 'rep-pnl':
      case 'rep-due':
      case 'rep-imei':
      case 'rep-login-history':
      case 'sales-report':
        return <ReportsView activeRoute={currentRoute} />;

      case 'set-roles':
      case 'user-management':
        return <UserManagementView initialTab={currentRoute === 'set-roles' ? 'roles' : 'users'} />;

      case 'set-company':
      case 'subscription':
      case 'mkt-campaigns':
        return <CompanySettingsView />;

      case 'set-backup':
        return <BackupRestoreView />;

      default:
        return (
          <DashboardView
            onNavigate={setCurrentRoute}
            onOpenCreateInvoice={handleOpenCreateInvoice}
            onOpenCreateCustomer={() => setIsCreateCustomerOpen(true)}
            onOpenCreateVendor={() => setIsCreateVendorOpen(true)}
            onOpenCreateProduct={() => setIsCreateProductOpen(true)}
            onOpenAddExpense={() => setIsAddExpenseOpen(true)}
            onOpenCreateAccount={() => setIsCreateAccountOpen(true)}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 font-sans flex antialiased">
            {/* Navigation Sidebar */}
            <Sidebar
              currentRoute={currentRoute}
              onNavigate={setCurrentRoute}
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
              isMobileOpen={isMobileOpen}
              onCloseMobile={() => setIsMobileOpen(false)}
            />

            {/* Main Content Area */}
            <div
              className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
                sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'
              }`}
            >
              {/* Top Header */}
              <Header
                pageTitle={getPageTitle(currentRoute)}
                onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)}
                onMobileOpen={() => setIsMobileOpen(true)}
                onOpenSearchModal={() => setIsSearchOpen(true)}
                onNavigate={setCurrentRoute}
              />

              {/* Page Content View with Smooth Motion Transitions */}
              <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentRoute}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full"
                  >
                    <Suspense fallback={<ViewLoadingFallback />}>
                      {renderContent()}
                    </Suspense>
                  </motion.div>
                </AnimatePresence>
              </main>
            </div>

            {/* Global Modals */}
            <SearchModal
              isOpen={isSearchOpen}
              onClose={() => setIsSearchOpen(false)}
              onNavigate={setCurrentRoute}
              onSelectInvoice={handleSelectInvoice}
            />

            <CreateInvoiceModal
              isOpen={isCreateInvoiceOpen}
              initialMode={createInvoiceMode}
              onClose={() => setIsCreateInvoiceOpen(false)}
              onInvoiceCreated={(newId) => {
                if (newId) {
                  setSelectedInvoiceId(newId);
                  setIsInvoiceDetailOpen(true);
                }
              }}
            />

            <CreateCustomerModal
              isOpen={isCreateCustomerOpen}
              onClose={() => setIsCreateCustomerOpen(false)}
              onCustomerCreated={() => {
                // Refresh trigger
              }}
            />

            <CreateVendorModal
              isOpen={isCreateVendorOpen}
              onClose={() => setIsCreateVendorOpen(false)}
              onVendorCreated={() => {
                // Refresh trigger
              }}
            />

            <CreateProductModal
              isOpen={isCreateProductOpen}
              onClose={() => setIsCreateProductOpen(false)}
              onProductCreated={() => {
                // Refresh trigger
              }}
            />

            <CreatePurchaseModal
              isOpen={isCreatePurchaseOpen}
              onClose={() => setIsCreatePurchaseOpen(false)}
              onPurchaseCreated={() => {
                // Refresh trigger
              }}
            />

            <AddExpenseModal
              isOpen={isAddExpenseOpen}
              onClose={() => setIsAddExpenseOpen(false)}
              onExpenseAdded={() => {
                // Refresh trigger
              }}
            />

            <CreateAccountModal
              isOpen={isCreateAccountOpen}
              onClose={() => setIsCreateAccountOpen(false)}
              onAccountCreated={() => {
                // Refresh trigger
              }}
            />

            <InvoiceDetailPrintModal
              isOpen={isInvoiceDetailOpen}
              invoiceId={selectedInvoiceId}
              onClose={() => {
                setIsInvoiceDetailOpen(false);
                setSelectedInvoiceId(null);
              }}
            />

            {/* Global Login Credentials Vault Modal */}
            <LoginCredentialsModal
              isOpen={showCredentialsModal}
              onClose={() => setShowCredentialsModal(false)}
            />

            {/* Session Inactivity & Auto-Lock Modals */}
            <InactivityWarningModal />
            <LockScreenModal />
          </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ToastProvider>
        <AuthProvider>
          <SessionSecurityProvider>
            <MainERPLayout />
          </SessionSecurityProvider>
        </AuthProvider>
      </ToastProvider>
    </LanguageProvider>
  );
}

