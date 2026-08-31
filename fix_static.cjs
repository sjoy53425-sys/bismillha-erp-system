const fs = require('fs');
let code = fs.readFileSync('src/db/dataStore.ts', 'utf-8');

code = code.replace(/static (\w+User[a-zA-Z0-9_]*|addRole|updateRole|deleteRole)\(/g, 'static async $1(');
code = code.replace(/static async (\w+)\(([^)]*)\):\s*User\s*\{/g, 'static async $1($2): Promise<User> {');
code = code.replace(/static async (\w+)\(([^)]*)\):\s*RoleDefinition\s*\{/g, 'static async $1($2): Promise<RoleDefinition> {');

fs.writeFileSync('src/db/dataStore.ts', code);
