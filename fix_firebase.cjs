const fs = require('fs');
let code = fs.readFileSync('src/db/firebase.ts', 'utf-8');

code = code.replace("import { getFirestore } from 'firebase/firestore';", 
  "import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';");

code = code.replace(/export const db =[^;]+;/s, 
  `export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
}, firebaseConfig.firestoreDatabaseId);`);

fs.writeFileSync('src/db/firebase.ts', code);
