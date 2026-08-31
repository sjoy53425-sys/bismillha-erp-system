const fs = require('fs');
let code = fs.readFileSync('src/db/dataStore.ts', 'utf-8');

// Change `function saveDatabase(db: ERPDatabase, immediate = false) {`
// to always use immediate=true
code = code.replace(/function saveDatabase\(db: ERPDatabase, immediate = false\) \{/g, 'function saveDatabase(db: ERPDatabase, immediate = true) {');

fs.writeFileSync('src/db/dataStore.ts', code);
