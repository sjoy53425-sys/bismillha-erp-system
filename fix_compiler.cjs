const fs = require('fs');
let code = fs.readFileSync('src/db/dataStore.ts', 'utf-8');

// Fix return types in dataStore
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

// Fix TS1308 in getUsers, getUserById, etc that have await by accident? No, those were fixed or they didn't have await?
// Wait, the error is: src/db/dataStore.ts(3848,11): error TS1308: 'await' expressions are only allowed within async functions and at the top levels of modules.
// Let's remove `await` from the lines reported!
// 774, 843, 3564, 3588, 3622, 3719, 3751, 3823, 3848, 3870, 3906, 3926
const linesToRemoveAwait = [774, 843, 3564, 3588, 3622, 3719, 3751, 3823, 3848, 3870, 3906, 3926];
let lines = code.split('\n');
for (const lineNum of linesToRemoveAwait) {
   let i = lineNum - 1;
   lines[i] = lines[i].replace(/await /g, '');
}

code = lines.join('\n');
fs.writeFileSync('src/db/dataStore.ts', code);
