const fs = require('fs');

let appContent = fs.readFileSync('src/App.tsx', 'utf8');

const logoDataUri = fs.readFileSync('logo.txt', 'utf8').trim();

const codeToInsert = `
    // Set custom monogram logo once on app load
    if (!localStorage.getItem('logo_updated_to_be_monogram')) {
      ERPStore.updateSettings({
        companyName: 'BISMILLHA ELECTRONICS FURNITURE',
        logoUrl: '${logoDataUri}'
      });
      localStorage.setItem('logo_updated_to_be_monogram', 'true');
    }
`;

appContent = appContent.replace(/ERPStore\.checkAndRunScheduledBackup\(\);/, 'ERPStore.checkAndRunScheduledBackup();\n' + codeToInsert);

fs.writeFileSync('src/App.tsx', appContent);
