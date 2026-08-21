const fs = require('fs');
let dash = fs.readFileSync('src/components/dashboard/DashboardView.tsx', 'utf8');
dash = dash.replace(/✨ Bismillah ERP Enterprise/g, "✨ {settings.companyName ? `${settings.companyName.split(' ')[0]} ERP` : 'Bismillah ERP Enterprise'}");
fs.writeFileSync('src/components/dashboard/DashboardView.tsx', dash);
