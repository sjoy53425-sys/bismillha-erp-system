const fs = require('fs');
let code = fs.readFileSync('src/db/dataStore.ts', 'utf-8');

// Fix `async` missing on functions
code = code.replace(/public static deleteCustomerDocument/g, 'public static async deleteCustomerDocument');
code = code.replace(/public static addCategory/g, 'public static async addCategory');
code = code.replace(/public static deleteCategory/g, 'public static async deleteCategory');
code = code.replace(/public static deleteSupplier/g, 'public static async deleteSupplier');
code = code.replace(/public static deleteProduct/g, 'public static async deleteProduct');
code = code.replace(/public static addLead/g, 'public static async addLead');
code = code.replace(/public static updateLeadStatus/g, 'public static async updateLeadStatus');

// Fix return types properly
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*Customer\s*\{/g, 'public static async $1($2): Promise<Customer> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*Customer \s*\|\s* undefined\s*\{/g, 'public static async $1($2): Promise<Customer | undefined> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*CustomerDocument\s*\{/g, 'public static async $1($2): Promise<CustomerDocument> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*boolean\s*\{/g, 'public static async $1($2): Promise<boolean> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*Supplier\s*\{/g, 'public static async $1($2): Promise<Supplier> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*Category\s*\{/g, 'public static async $1($2): Promise<Category> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*Product\s*\{/g, 'public static async $1($2): Promise<Product> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*Product \s*\|\s* null\s*\{/g, 'public static async $1($2): Promise<Product | null> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*Product \s*\|\s* undefined\s*\{/g, 'public static async $1($2): Promise<Product | undefined> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*SaleInvoice\s*\{/g, 'public static async $1($2): Promise<SaleInvoice> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*PurchaseInvoice\s*\{/g, 'public static async $1($2): Promise<PurchaseInvoice> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*Expense\s*\{/g, 'public static async $1($2): Promise<Expense> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*Account\s*\{/g, 'public static async $1($2): Promise<Account> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*Transaction\s*\{/g, 'public static async $1($2): Promise<Transaction> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*Lead\s*\{/g, 'public static async $1($2): Promise<Lead> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*Lead \s*\|\s* undefined\s*\{/g, 'public static async $1($2): Promise<Lead | undefined> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*RoleDefinition \s*\|\s* null\s*\{/g, 'public static async $1($2): Promise<RoleDefinition | null> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*User\s*\{/g, 'public static async $1($2): Promise<User> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*User \s*\|\s* undefined\s*\{/g, 'public static async $1($2): Promise<User | undefined> {');
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*RoleDefinition\s*\{/g, 'public static async $1($2): Promise<RoleDefinition> {');

fs.writeFileSync('src/db/dataStore.ts', code);
