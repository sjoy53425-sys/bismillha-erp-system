const fs = require('fs');
let code = fs.readFileSync('src/db/dataStore.ts', 'utf-8');

// List of functions to make async
const funcs = [
  'addProduct', 'updateProduct', 'updateProductStock',
  'addCustomer', 'updateCustomer', 'addCustomerDocument',
  'addSupplier', 'addExpense', 'addAccount', 'addTransaction',
  'createInvoice', 'createInstallmentSale', 'createPurchase', 'createServiceTicket'
];

for (const fn of funcs) {
  // Find `public static fn(`
  const regex = new RegExp(`public static ${fn}\\(`, 'g');
  code = code.replace(regex, `public static async ${fn}(`);
}

// Find `saveDatabase(this.db);` and change to `saveDatabase(this.db, true);` in these functions?
// Actually, I can just replace `FirestoreSync.syncEntity(` with `await FirestoreSync.syncEntity(` globally?
code = code.replace(/FirestoreSync\.syncEntity\(/g, 'await FirestoreSync.syncEntity(');

// Also atomic functions:
code = code.replace(/FirestoreSync\.syncSaleInvoiceAtomic\(/g, 'await FirestoreSync.syncSaleInvoiceAtomic(');
code = code.replace(/FirestoreSync\.syncInstallmentPaymentAtomic\(/g, 'await FirestoreSync.syncInstallmentPaymentAtomic(');
code = code.replace(/FirestoreSync\.syncPurchaseInvoiceAtomic\(/g, 'await FirestoreSync.syncPurchaseInvoiceAtomic(');

fs.writeFileSync('src/db/dataStore.ts', code);
