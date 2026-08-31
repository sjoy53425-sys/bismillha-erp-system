const fs = require('fs');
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
  content = content.replace(/await ERPStore\./g, 'ERPStore.');
  content = content.replace(/const handleSave = async \(\) => \{/g, 'const handleSave = () => {');
  // Revert other async wrappers if necessary, but actually leaving them async is harmless if they don't use await
  fs.writeFileSync(file, content);
}
