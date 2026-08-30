export type DateFilterType = 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom Date';

export type ImeiStatus = 'IN_STOCK' | 'SOLD' | 'RETURNED' | 'DAMAGED';

export type PaymentStatus = 'Paid' | 'Partial' | 'Unpaid' | 'Overdue';

export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'bKash' | 'Nagad' | 'Card' | 'Credit';

export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won' | 'Lost';

export type StandardUserRole =
  | 'Super Admin'
  | 'Admin'
  | 'Manager'
  | 'Sales Staff'
  | 'Accountant'
  | 'Inventory Manager'
  | 'Auditor / Viewer'
  | 'Custom';

export type UserRole = StandardUserRole | (string & {});

export type RoleStatus = 'Active' | 'Inactive';

export interface RoleDefinition {
  id: string;
  name: string;
  description: string;
  isSystemRole: boolean; // Predefined system roles like Super Admin cannot be deleted
  status: RoleStatus;
  permissions: ModulePermissions;
  color: string; // Color key for badge/accents (e.g. 'purple', 'blue', 'emerald', 'amber', 'rose', 'indigo', 'cyan', 'slate')
  badgeBg?: string;
  createdAt: string;
  updatedAt?: string;
}

export type UserStatus = 'Active' | 'Pending Approval' | 'Suspended' | 'Inactive';

export interface ModulePermissions {
  dashboard: boolean;
  sales: boolean;
  purchase: boolean;
  products: boolean;
  inventory: boolean;
  accounting: boolean;
  crm: boolean;
  reports: boolean;
  settings: boolean;
  backups: boolean;
  userManagement: boolean;
}

export interface UserAccessLog {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  action: 'LOGIN' | 'LOGOUT' | 'ACCESS_GRANTED' | 'ACCESS_RESTRICTED' | 'AUTHORIZED_ALL' | 'REVOKED_ALL' | 'PASSWORD_RESET' | 'PERMISSION_UPDATED' | 'ACCESS_REQUESTED' | 'FAILED_LOGIN';
  details: string;
  ipAddress: string;
  device: string;
  timestamp: string;
  branch?: string;
  status?: 'Success' | 'Failed' | 'Warning' | 'Blocked';
  loginMethod?: 'Password' | 'Quick PIN' | 'Biometric / Fingerprint' | 'Master Session';
}

export interface AccessRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  moduleRequested: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  avatar?: string;
  branch: string;
  status: UserStatus;
  isAuthorizedAllFeatures: boolean; // When true: user can access ALL app features, authorized by Super Admin
  authorizedBy?: string;
  authorizedAt?: string;
  permissions: ModulePermissions;
  pinCode?: string; // 4-digit PIN for quick POS & terminal access
  password?: string;
  lastLogin?: string;
  lastLoginIp?: string;
  lastLoginDevice?: string;
  createdAt: string;
  accessNotes?: string;
}

export type CustomerGroup = 'Retail' | 'Wholesale' | 'Corporate' | 'VIP' | 'Dealer' | 'Regular';

export interface CustomerDocument {
  id: string;
  title: string;
  type:
    | 'NID Front'
    | 'NID Back'
    | 'Trade License'
    | 'Passport'
    | 'Driving License'
    | 'Bank Cheque'
    | 'Photo / Avatar'
    | 'Warranty / Contract Agreement'
    | 'Tax / BIN Certificate'
    | 'Other Document';
  fileUrl?: string;
  fileName: string;
  fileSize?: string;
  mimeType?: string;
  uploadedAt: string;
  notes?: string;
}

export interface CustomerGuarantor {
  name: string;
  phone: string;
  nid?: string;
  relation?: string;
  address?: string;
  occupation?: string;
}

export interface Customer {
  id: string;
  customerId: string; // e.g. CUST-1001
  name: string;
  phone: string;
  alternativePhone?: string;
  whatsapp?: string;
  email: string;
  address: string;
  city?: string;
  area?: string;
  division?: string;
  postalCode?: string;
  country?: string;
  shippingAddress?: string;
  isShippingSameAsBilling?: boolean;
  company?: string;
  designation?: string;
  avatarUrl?: string;
  customerGroup?: CustomerGroup;
  status?: 'Active' | 'Inactive' | 'Blocked';
  
  // Financial, Credit & Tax details
  openingBalance: number;
  openingBalanceType?: 'Receivable (Due)' | 'Payable (Advance)';
  creditLimit: number;
  paymentTerms?: string;
  defaultDiscount?: number;
  binTaxNumber?: string;
  tradeLicenseNumber?: string;
  bankName?: string;
  bankAccountNo?: string;
  bankBranch?: string;

  // Identity & KYC Documents
  nidNumber?: string;
  passportNumber?: string;
  documents?: CustomerDocument[];

  // Guarantors / References (for installment/credit sales)
  guarantor1?: CustomerGuarantor;
  guarantor2?: CustomerGuarantor;

  // CRM details
  dateOfBirth?: string;
  anniversaryDate?: string;
  source?: string;
  assignedSalesperson?: string;
  tags?: string[];
  notes?: string;

  // Ledger stats
  totalSales: number;
  totalPaid: number;
  totalDue: number;
  loyaltyPoints?: number;
  createdAt: string;
}

export interface Supplier {
  id: string;
  supplierId: string; // e.g. SUP-2001
  name: string;
  phone: string;
  email: string;
  address: string;
  company?: string;
  openingBalance: number;
  notes?: string;
  totalPurchases: number;
  totalPaid: number;
  totalDue: number;
  createdAt: string;
}

export interface Product {
  id: string;
  sku: string;
  barcode?: string;
  code?: string;
  name: string;
  categoryId: string;
  categoryName: string;
  brandId: string;
  brandName: string;
  unit: string;
  ram?: string;
  storage?: string;
  color?: string;
  purchasePrice: number;
  sellingPrice: number;
  wholesalePrice?: number;
  minStockAlert: number;
  stockQuantity: number;
  hasImei: boolean; // True for Mobile Phones / Serial devices
  warrantyMonths?: number;
  description?: string;
  imageUrl?: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  code: string;
  description?: string;
}

export interface Brand {
  id: string;
  name: string;
  code: string;
}

export interface ImeiRecord {
  id: string;
  productId: string;
  productName: string;
  brandName: string;
  imei1: string;
  imei2?: string;
  serialNumber?: string;
  color?: string;
  ram?: string;
  storage?: string;
  purchasePrice: number;
  sellingPrice?: number;
  status: ImeiStatus;
  supplierId: string;
  supplierName: string;
  purchaseInvoiceId: string;
  purchaseDate: string;
  saleInvoiceId?: string;
  saleDate?: string;
  customerId?: string;
  customerName?: string;
  warrantyMonths?: number;
  notes?: string;
}

export interface SaleItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  imeiRecordId?: string; // linked IMEI if mobile phone
  imei1?: string;
  imei2?: string;
  warrantyMonths?: number;
  quantity: number;
  unitPrice: number;
  discount: number;
  tax: number;
  total: number;
}

export interface SaleInvoice {
  id: string;
  invoiceNumber: string; // e.g. INV-2026-001
  date: string;
  dueDate: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  guarantor1Name?: string;
  guarantor1Phone?: string;
  guarantor1Address?: string;
  guarantor2Name?: string;
  guarantor2Phone?: string;
  guarantor2Address?: string;
  salesperson: string;
  warehouse: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  tax: number;
  grandTotal: number;
  paidAmount: number;
  downPayment?: number;
  dueAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  installmentMonths?: number;
  monthlyInstallment?: number;
  description?: string;
  notes?: string;
  terms?: string;
  createdAt: string;
}

export interface SalesReturn {
  id: string;
  returnNumber: string;
  invoiceNumber: string;
  date: string;
  customerId: string;
  customerName: string;
  productId: string;
  productName: string;
  imei1?: string;
  quantity: number;
  refundAmount: number;
  reason: string;
  paymentMethod: PaymentMethod;
  createdAt: string;
}

export interface PurchaseItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitCost: number;
  discount: number;
  tax: number;
  total: number;
  imeis?: { imei1: string; imei2?: string; serialNumber?: string }[];
}

export interface PurchaseInvoice {
  id: string;
  purchaseNumber: string; // e.g. PUR-2026-001
  supplierId: string;
  supplierName: string;
  supplierPhone: string;
  date: string;
  dueDate: string;
  warehouse: string;
  items: PurchaseItem[];
  subtotal: number;
  discount: number;
  tax: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  notes?: string;
  createdAt: string;
}

export interface CustomerPaymentRecord {
  id: string;
  receiptNumber: string; // e.g. REC-2026-001
  date: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  invoiceId?: string;
  invoiceNumber?: string;
  paymentType: 'Installment' | 'Due Collection' | 'Advance' | 'Full Settlement';
  amount: number;
  paymentMethod: PaymentMethod;
  accountId: string;
  accountName: string;
  installmentMonthIndex?: number;
  referenceNumber?: string;
  notes?: string;
  receivedBy?: string;
  createdAt: string;
}

export interface SupplierPaymentRecord {
  id: string;
  paymentNumber: string; // e.g. VPY-2026-001
  date: string;
  supplierId: string;
  supplierName: string;
  supplierPhone?: string;
  purchaseInvoiceId?: string;
  purchaseInvoiceNumber?: string;
  paymentType: 'Bill Payment' | 'Due Clearance' | 'Advance' | 'Partial Payment';
  amount: number;
  paymentMethod: PaymentMethod;
  accountId: string;
  accountName: string;
  referenceNumber?: string;
  notes?: string;
  paidBy?: string;
  createdAt: string;
}

export interface Account {
  id: string;
  accountNumber: string;
  name: string;
  type: 'Asset' | 'Liability' | 'Equity' | 'Income' | 'Expense';
  subType: 'Cash' | 'Bank' | 'Mobile Banking' | 'Accounts Receivable' | 'Accounts Payable' | 'Operating Expense' | 'Sales Revenue' | 'Cost of Goods Sold';
  balance: number;
  lastTransactionDate?: string;
  accountDetails?: string; // e.g. Bank Account # or bKash Number
}

export interface Transaction {
  id: string;
  transactionNumber: string;
  date: string;
  accountId: string;
  accountName: string;
  type: 'Deposit' | 'Withdrawal' | 'Transfer' | 'Income' | 'Expense' | 'Invoice Payment' | 'Bill Payment';
  amount: number;
  payeeOrPayer?: string;
  category?: string;
  reference?: string; // Invoice # or Bill #
  description: string;
  paymentMethod: PaymentMethod;
}

export interface Expense {
  id: string;
  expenseNumber: string;
  date: string;
  category: string;
  accountId: string;
  accountName: string;
  amount: number;
  description: string;
  paymentMethod: PaymentMethod;
  payee?: string;
  createdAt: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string;
  company?: string;
  source: 'Facebook' | 'Walk-in' | 'Website' | 'Referral' | 'Phone Query';
  status: LeadStatus;
  assignedTo: string;
  estimatedValue: number;
  notes?: string;
  createdAt: string;
  lastFollowUp?: string;
}

export interface FollowUp {
  id: string;
  leadId: string;
  leadName: string;
  date: string;
  type: 'Call' | 'Meeting' | 'Email' | 'WhatsApp';
  notes: string;
  status: 'Pending' | 'Completed';
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'warning' | 'info' | 'success' | 'danger';
  date: string;
  read: boolean;
  link?: string;
}

export interface BackupScheduleConfig {
  enabled: boolean;
  intervalMinutes: number; // e.g. 15, 30, 60, 1440 (daily)
  autoDownload: boolean;
  maxSnapshots: number; // e.g. 10
  lastBackupTime?: string;
}

export interface CloudSyncConfig {
  enabled: boolean;
  provider: 's3' | 'gcs' | 'r2' | 'custom';
  bucketName: string;
  endpointUrl?: string; // e.g. https://s3.ap-southeast-1.amazonaws.com or custom endpoint
  region: string; // e.g. ap-southeast-1, us-east-1
  accessKeyId: string;
  secretAccessKey: string;
  storagePrefix: string; // e.g. "bismillah-erp/snapshots/"
  encryptionPassword?: string; // Master encryption password for client-side AES-256-GCM
  autoSyncOnSchedule: boolean;
  lastSyncTime?: string;
  lastSyncStatus?: 'success' | 'failed' | 'idle';
  lastSyncMessage?: string;
}

export interface EncryptedCloudPayload {
  version: string;
  algorithm: 'AES-256-GCM';
  iv: string; // base64
  salt: string; // base64
  ciphertext: string; // base64
  checksumSha256: string; // SHA-256 of plain JSON
  metadata: {
    snapshotId: string;
    timestamp: string;
    label: string;
    companyName: string;
    originalSizeBytes: number;
    counts: {
      products: number;
      customers: number;
      sales: number;
      purchases: number;
      expenses: number;
      accounts: number;
    };
  };
}

export interface CloudSnapshotSummary {
  id: string;
  key: string;
  timestamp: string;
  label: string;
  encryptedSizeBytes: number;
  originalSizeBytes: number;
  algorithm: string;
  checksumSha256: string;
  counts: {
    products: number;
    customers: number;
    sales: number;
    purchases: number;
    expenses: number;
    accounts: number;
  };
  syncedAt: string;
  provider: string;
  bucket: string;
}

export interface BackupSnapshot {
  id: string;
  timestamp: string;
  label: string;
  sizeBytes: number;
  isAuto: boolean;
  counts: {
    products: number;
    customers: number;
    sales: number;
    purchases: number;
    expenses: number;
    accounts: number;
  };
  dataJson: string;
}

export interface SystemBackupCredentials {
  backupId: string;
  password: string;
  generatedAt: string;
  lastRotatedAt?: string;
  fingerprintSha256?: string;
  note?: string;
}

export interface SessionSecurityConfig {
  autoLockEnabled: boolean;
  idleTimeoutMinutes: number; // default 30
  warningSecondsBeforeLock: number; // default 60
  securityPin: string; // default e.g. '1234'
  securityPassword?: string; // default e.g. 'admin123'
  lockOnWindowBlur?: boolean;
  lastLockedAt?: string;
  autoBackupOnLock?: boolean;
}

export interface CompanySettings {
  companyName: string;
  tagline: string;
  logoUrl?: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  country: string;
  vatNumber?: string;
  binNumber?: string;
  currencySymbol: string; // ৳
  currencyCode: string; // BDT
  defaultTaxRate: number; // e.g. 5%
  invoicePrefix: string;
  purchasePrefix: string;
  invoiceHeaderNote: string;
  bankAccountInfo?: string;
  invoiceFooterTerms: string;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  userProfilePicture?: string;
  themeColor?: string;
  backupConfig?: BackupScheduleConfig;
  cloudSyncConfig?: CloudSyncConfig;
  systemBackupCredentials?: SystemBackupCredentials;
  sessionSecurityConfig?: SessionSecurityConfig;
  smsGatewayConfig?: SmsGatewayConfig;
}

export type PaperSize = 'A4' | 'A5' | 'Letter' | '80mm' | '58mm';

// ==================== INSTALLMENT & EMI MANAGEMENT (HIRE PURCHASE) ====================

export type InstallmentFrequency = 'Monthly' | 'Weekly' | 'Bi-Weekly';
export type InstallmentStatus = 'Active' | 'Completed' | 'Defaulted' | 'Cancelled';

export interface InstallmentSchedule {
  installmentNo: number;
  dueDate: string;
  amount: number;
  principalAmount: number;
  interestAmount: number;
  paidAmount: number;
  paidDate?: string;
  status: 'Pending' | 'Paid' | 'Partial' | 'Overdue';
  penalty: number;
  notes?: string;
  paymentMethod?: PaymentMethod;
  transactionRef?: string;
  receivedBy?: string;
}

export interface InstallmentSale {
  id: string;
  agreementNo: string; // e.g. EMI-2026-001
  invoiceId?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  guarantorName?: string;
  guarantorPhone?: string;
  guarantorNid?: string;
  guarantorAddress?: string;
  productDetails: string;
  productId?: string;
  totalProductPrice: number;
  downPayment: number;
  principalBalance: number;
  interestRatePercent: number;
  totalInterest: number;
  totalPayable: number;
  installmentCount: number;
  frequency: InstallmentFrequency;
  startDate: string;
  maturityDate: string;
  status: InstallmentStatus;
  schedules: InstallmentSchedule[];
  totalPaid: number;
  remainingDue: number;
  notes?: string;
  createdAt: string;
}

// ==================== WARRANTY & AFTER-SALES SERVICE / REPAIR MANAGEMENT ====================

export type ServiceStage =
  | 'Received'
  | 'Diagnosis'
  | 'Sent to Technician'
  | 'Awaiting Parts'
  | 'Repaired'
  | 'Ready for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type ServicePriority = 'Low' | 'Normal' | 'High' | 'Urgent';
export type WarrantyStatus = 'Valid' | 'Expired' | 'Void' | 'No Warranty';

export interface ServiceJobTicket {
  id: string;
  ticketNumber: string; // e.g. SRV-2026-0101
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  itemType: 'Electronics' | 'Furniture' | 'Other';
  brand: string;
  modelName: string;
  serialOrImei: string;
  purchaseInvoiceNo?: string;
  purchaseDate?: string;
  warrantyStatus: WarrantyStatus;
  warrantyExpireDate?: string;
  reportedIssue: string;
  accessoriesReceived?: string;
  technicianNotes?: string;
  assignedTechnician?: string;
  receivedDate: string;
  estimatedDeliveryDate?: string;
  actualDeliveryDate?: string;
  stage: ServiceStage;
  priority: ServicePriority;
  sparePartsCost: number;
  laborCharge: number;
  discount: number;
  totalCost: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

// ==================== MULTI-WAREHOUSE & GODOWN TRANSFERS ====================

export interface Warehouse {
  id: string;
  code: string;
  name: string;
  type: 'Showroom' | 'Godown' | 'Service Center';
  location: string;
  address: string;
  contactPerson: string;
  contactPhone: string;
  isDefault?: boolean;
  status: 'Active' | 'Inactive';
}

export type StockTransferStatus = 'Draft' | 'Pending' | 'In-Transit' | 'Received' | 'Verified' | 'Cancelled';

export interface StockTransferItem {
  productId: string;
  productName: string;
  sku: string;
  imeiNumbers?: string[];
  quantity: number;
  unitPrice: number;
  notes?: string;
}

export interface StockTransfer {
  id: string;
  transferNo: string; // e.g. TR-2026-0001
  fromWarehouseId: string;
  fromWarehouseName: string;
  toWarehouseId: string;
  toWarehouseName: string;
  date: string;
  expectedArrivalDate?: string;
  items: StockTransferItem[];
  totalQuantity: number;
  status: StockTransferStatus;
  requestedBy: string;
  approvedBy?: string;
  receivedBy?: string;
  notes?: string;
  createdAt: string;
}

// ==================== AUTOMATED SMS & WHATSAPP GATEWAY ====================

export type SmsGatewayProvider =
  | 'click_to_chat'
  | 'twilio'
  | 'ssl_wireless'
  | 'infobip'
  | 'custom_webhook'
  | 'whatsapp_cloud_api';

export interface SmsGatewayConfig {
  enabled: boolean;
  provider: SmsGatewayProvider;
  senderId?: string;
  apiKey?: string;
  apiSecret?: string;
  accountSid?: string;
  endpointUrl?: string;
  whatsappPhoneNumberId?: string;
  whatsappAccessToken?: string;
  autoSendInvoice: boolean;
  autoSendPaymentReceipt: boolean;
  autoSendInstallmentReminder: boolean;
  autoSendServiceUpdate: boolean;
  invoiceSmsTemplate?: string;
  paymentSmsTemplate?: string;
  installmentSmsTemplate?: string;
  serviceSmsTemplate?: string;
}

export interface SmsLog {
  id: string;
  recipientPhone: string;
  recipientName: string;
  messageType: 'Invoice' | 'Payment Receipt' | 'Installment Reminder' | 'Service Update' | 'Custom';
  channel: 'SMS' | 'WhatsApp';
  content: string;
  status: 'Sent' | 'Failed' | 'Queued' | 'Opened';
  sentAt: string;
  errorMessage?: string;
}

export interface StockAdjustment {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  previousStock: number;
  newStock: number;
  quantityChange: number;
  reason: string;
  adjustedBy: string;
  date: string;
  createdAt: string;
}

// ==================== ERP DATABASE STRUCTURE ====================

export interface ERPDatabase {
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
  roles?: RoleDefinition[];
  userAccessLogs: UserAccessLog[];
  accessRequests: AccessRequest[];
  installmentSales: InstallmentSale[];
  serviceTickets: ServiceJobTicket[];
  warehouses: Warehouse[];
  stockTransfers: StockTransfer[];
  stockAdjustments?: StockAdjustment[];
  smsLogs: SmsLog[];
  currentUserId?: string;
}

export interface DailyFullWorkSummary {
  date: string;
  formattedDate: string;
  dayName: string;
  isToday: boolean;
  totalSales: number;
  invoiceCount: number;
  salesPaidCash: number;
  salesDueAmount: number;
  totalDiscount: number;
  totalItemsSold: number;
  invoices: SaleInvoice[];
  salesReturns: SalesReturn[];
  refundAmount: number;
  invoiceCashCollections: number;
  customerDueCollections: number;
  installmentCollectionsTotal: number;
  totalCollections: number;
  customerPayments: CustomerPaymentRecord[];
  installmentCollections: Array<{
    id: string;
    agreementNo: string;
    customerName: string;
    customerPhone?: string;
    installmentNo: number;
    amount: number;
    paidDate: string;
    paymentMethod?: string;
  }>;
  totalPurchases: number;
  purchaseCount: number;
  purchasesPaidCash: number;
  purchasesDueAmount: number;
  supplierPaymentsTotal: number;
  purchases: PurchaseInvoice[];
  supplierPayments: SupplierPaymentRecord[];
  totalExpenses: number;
  expenseCount: number;
  expenses: Expense[];
  expensesByCategory: Record<string, number>;
  totalCashInflows: number;
  totalCashOutflows: number;
  netCashFlow: number;
  dailyCogs: number;
  grossProfit: number;
  netProfit: number;
  grossMarginPct: number;
  netMarginPct: number;
  transactions: Transaction[];
  totalTransactionsCount: number;
  newCustomers: Customer[];
  transactedCustomersCount: number;
  serviceTickets: ServiceJobTicket[];
  paymentMethods: Record<string, number>;
}

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'backup';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message: string;
  timestamp?: string;
  durationMs?: number;
  action?: ToastAction;
  meta?: {
    counts?: {
      products?: number;
      sales?: number;
      customers?: number;
    };
    category?: 'backup' | 'cloud' | 'system' | 'general';
    snapshotId?: string;
  };
}
