const fs = require('fs');
let dataStore = fs.readFileSync('src/db/dataStore.ts', 'utf8');

// The DB gets initial data, but if it exists in localStorage, it will keep it.
// I should run a code snippet that updates localStorage or forces the logo update.
