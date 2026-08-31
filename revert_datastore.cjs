const fs = require('fs');
let code = fs.readFileSync('src/db/dataStore.ts', 'utf-8');

// Remove `async ` from public static methods
code = code.replace(/public static async /g, 'public static ');
code = code.replace(/static async /g, 'static ');

// Remove Promise<> from return types
code = code.replace(/: Promise<([^>]+)>/g, ': $1');

// Remove `await ` from `await FirestoreSync`
code = code.replace(/await FirestoreSync/g, 'FirestoreSync');

fs.writeFileSync('src/db/dataStore.ts', code);
