const fs = require('fs');
const execSync = require('child_process').execSync;

const filesToUpdate = [
  'src/components/sales/CashSaleInvoiceModal.tsx',
  'src/components/sales/DueSaleInvoiceModal.tsx',
  'src/components/purchases/CreatePurchaseModal.tsx',
  'src/components/installments/CreateInstallmentModal.tsx',
  'src/components/inventory/CreateProductModal.tsx',
  'src/components/inventory/EditProductModal.tsx',
  'src/components/inventory/StockAdjustModal.tsx',
  'src/components/inventory/LowStockAlertCenter.tsx',
  'src/components/sales/CustomerProfileModal.tsx',
  'src/components/sales/CreateCustomerModal.tsx',
];

for (const file of filesToUpdate) {
  let content = fs.readFileSync(file, 'utf-8');
  
  // Replace `ERPStore.create` with `await ERPStore.create`
  content = content.replace(/([^\w_])(ERPStore\.(createInvoice|createInstallmentSale|createPurchase|createServiceTicket|addProduct|updateProduct|updateProductStock|addCustomer|updateCustomer|addCustomerDocument)\()/g, '$1await $2');
  
  // Make the surrounding function async if it has await
  // A simplistic way: replace `const handleSave = () => {` with `const handleSave = async () => {`
  content = content.replace(/const (\w+) = \(\) => \{/g, (match, name) => {
    return `const ${name} = async () => {`;
  });
  content = content.replace(/const (\w+) = \((\w+): ([^\)]+)\) => \{/g, (match, name, arg1, type1) => {
    return `const ${name} = async (${arg1}: ${type1}) => {`;
  });
  
  fs.writeFileSync(file, content);
}
