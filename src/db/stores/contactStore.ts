import { Customer, Supplier, CustomerPaymentRecord, SupplierPaymentRecord, CustomerDocument, CustomerGuarantor } from '../../types';
import { ERPDatabase } from '../../types';

export class ContactStore {
  // ================= CUSTOMERS =================
  public static getCustomers(db: ERPDatabase): Customer[] {
    return db.customers || [];
  }

  public static getCustomerById(db: ERPDatabase, id: string): Customer | undefined {
    return db.customers.find(c => c.id === id);
  }

  public static addCustomer(db: ERPDatabase, customer: Omit<Customer, 'id' | 'createdAt'>): Customer {
    const count = db.customers.length + 1;
    const newCustomer: Customer = {
      ...customer,
      id: 'cust-' + Date.now(),
      customerId: customer.customerId || `CUST-${1000 + count}`,
      totalSales: customer.totalSales || 0,
      totalPaid: customer.totalPaid || 0,
      totalDue: customer.totalDue !== undefined ? customer.totalDue : (customer.openingBalance || 0),
      documents: customer.documents || [],
      guarantor1: customer.guarantor1,
      guarantor2: customer.guarantor2,
      createdAt: new Date().toISOString().split('T')[0]
    };
    db.customers.unshift(newCustomer);
    return newCustomer;
  }

  public static updateCustomer(db: ERPDatabase, id: string, updates: Partial<Customer>): Customer | null {
    const index = db.customers.findIndex(c => c.id === id);
    if (index === -1) return null;
    db.customers[index] = { ...db.customers[index], ...updates };
    return db.customers[index];
  }

  public static deleteCustomer(db: ERPDatabase, id: string): boolean {
    const index = db.customers.findIndex(c => c.id === id);
    if (index === -1) return false;
    db.customers.splice(index, 1);
    return true;
  }

  public static addCustomerDocument(db: ERPDatabase, customerId: string, doc: Omit<CustomerDocument, 'id' | 'uploadedAt'>): CustomerDocument | null {
    const customer = db.customers.find(c => c.id === customerId);
    if (!customer) return null;
    const newDoc: CustomerDocument = {
      ...doc,
      id: 'doc-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      uploadedAt: new Date().toISOString()
    };
    if (!customer.documents) customer.documents = [];
    customer.documents.unshift(newDoc);
    return newDoc;
  }

  public static updateCustomerGuarantor(db: ERPDatabase, customerId: string, guarantor: CustomerGuarantor): boolean {
    const customer = db.customers.find(c => c.id === customerId);
    if (!customer) return false;
    customer.guarantor1 = guarantor;
    return true;
  }

  public static getCustomerReceivablesSummary(db: ERPDatabase) {
    let totalReceivables = 0;
    let overdueCount = 0;
    const customersWithDue = db.customers.filter(c => (c.totalDue || 0) > 0);
    customersWithDue.forEach(c => {
      totalReceivables += c.totalDue || 0;
      if ((c.creditLimit || 0) > 0 && (c.totalDue || 0) > (c.creditLimit || 0)) {
        overdueCount++;
      }
    });
    return {
      totalReceivables,
      customerCount: customersWithDue.length,
      overdueCount
    };
  }

  // ================= SUPPLIERS / VENDORS =================
  public static getSuppliers(db: ERPDatabase): Supplier[] {
    return db.suppliers || [];
  }

  public static getSupplierById(db: ERPDatabase, id: string): Supplier | undefined {
    return db.suppliers.find(s => s.id === id);
  }

  public static addSupplier(db: ERPDatabase, supplier: Omit<Supplier, 'id' | 'createdAt'>): Supplier {
    const count = db.suppliers.length + 1;
    const newSupplier: Supplier = {
      ...supplier,
      id: 'sup-' + Date.now(),
      supplierId: supplier.supplierId || `SUP-${1000 + count}`,
      totalPurchases: supplier.totalPurchases || 0,
      totalPaid: supplier.totalPaid || 0,
      totalDue: supplier.totalDue !== undefined ? supplier.totalDue : (supplier.openingBalance || 0),
      createdAt: new Date().toISOString().split('T')[0]
    };
    db.suppliers.unshift(newSupplier);
    return newSupplier;
  }

  public static updateSupplier(db: ERPDatabase, id: string, updates: Partial<Supplier>): Supplier | null {
    const index = db.suppliers.findIndex(s => s.id === id);
    if (index === -1) return null;
    db.suppliers[index] = { ...db.suppliers[index], ...updates };
    return db.suppliers[index];
  }

  public static deleteSupplier(db: ERPDatabase, id: string): boolean {
    const index = db.suppliers.findIndex(s => s.id === id);
    if (index === -1) return false;
    db.suppliers.splice(index, 1);
    return true;
  }

  // ================= PAYMENTS =================
  public static getCustomerPayments(db: ERPDatabase): CustomerPaymentRecord[] {
    return db.customerPayments || [];
  }

  public static addCustomerPayment(db: ERPDatabase, payment: Omit<CustomerPaymentRecord, 'id' | 'createdAt'>): CustomerPaymentRecord {
    const newPayment: CustomerPaymentRecord = {
      ...payment,
      id: 'pay-cust-' + Date.now(),
      receiptNumber: payment.receiptNumber || `REC-2026-${String(db.customerPayments.length + 1).padStart(3, '0')}`,
      createdAt: new Date().toISOString()
    };
    db.customerPayments.unshift(newPayment);

    // Update customer balance
    const customer = db.customers.find(c => c.id === payment.customerId);
    if (customer) {
      customer.totalPaid = (customer.totalPaid || 0) + payment.amount;
      customer.totalDue = Math.max(0, (customer.totalDue || 0) - payment.amount);
    }

    return newPayment;
  }

  public static getSupplierPayments(db: ERPDatabase): SupplierPaymentRecord[] {
    return db.supplierPayments || [];
  }

  public static addSupplierPayment(db: ERPDatabase, payment: Omit<SupplierPaymentRecord, 'id' | 'createdAt'>): SupplierPaymentRecord {
    const newPayment: SupplierPaymentRecord = {
      ...payment,
      id: 'pay-sup-' + Date.now(),
      paymentNumber: payment.paymentNumber || `VPY-2026-${String(db.supplierPayments.length + 1).padStart(3, '0')}`,
      createdAt: new Date().toISOString()
    };
    db.supplierPayments.unshift(newPayment);

    // Update supplier balance
    const supplier = db.suppliers.find(s => s.id === payment.supplierId);
    if (supplier) {
      supplier.totalPaid = (supplier.totalPaid || 0) + payment.amount;
      supplier.totalDue = Math.max(0, (supplier.totalDue || 0) - payment.amount);
    }

    return newPayment;
  }
}
