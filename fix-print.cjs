const fs = require('fs');
let printUtil = fs.readFileSync('src/utils/printUtility.ts', 'utf8');

printUtil = printUtil.replace(/Bismillah Telecom & Electronics/g, 'BISMILLHA ELECTRONICS FURNITURE');
printUtil = printUtil.replace(/Bismillah/g, 'BISMILLHA');
fs.writeFileSync('src/utils/printUtility.ts', printUtil);
