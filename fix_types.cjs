const fs = require('fs');
let code = fs.readFileSync('src/db/dataStore.ts', 'utf-8');

// Fix return types: `): Type {` -> `): Promise<Type> {` for async functions
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*([a-zA-Z0-9_| \[\]]+)\s*\{/g, (match, name, args, type) => {
  if (type.startsWith('Promise')) return match;
  return `public static async ${name}(${args}): Promise<${type}> {`;
});

// Remove `await` inside `forEach` in `updateRole` and `deleteRole`
// Actually, just change `db.users.forEach(u => {` to `for (const u of db.users) {` in updateRole
code = code.replace(/db\.users\.forEach\(u => \{([^}]*)\}\);/g, 'for (const u of db.users) {$1}');

// Also there are random `await FirestoreSync.syncEntity` in sync functions for users etc.
// Lines 3564, 3588, etc. I need to make those functions async.
const funcsToAsync = [
  'addUser', 'updateUser', 'deleteUser', 'updateUserPermissions', 'addRole', 'updateRole', 'deleteRole'
];
for (const fn of funcsToAsync) {
  const regex = new RegExp(`public static ${fn}\\(`, 'g');
  code = code.replace(regex, `public static async ${fn}(`);
}

// Run the return type fixer again just in case
code = code.replace(/public static async (\w+)\(([^)]*)\):\s*([a-zA-Z0-9_| \[\]]+)\s*\{/g, (match, name, args, type) => {
  if (type.startsWith('Promise')) return match;
  return `public static async ${name}(${args}): Promise<${type}> {`;
});

fs.writeFileSync('src/db/dataStore.ts', code);
