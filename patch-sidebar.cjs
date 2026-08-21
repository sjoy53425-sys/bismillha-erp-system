const fs = require('fs');

let sidebar = fs.readFileSync('src/components/layout/Sidebar.tsx', 'utf8');

// Add settings state
sidebar = sidebar.replace('const [lowStockCount, setLowStockCount] = useState<number>(0);', 'const [lowStockCount, setLowStockCount] = useState<number>(0);\n  const [settings, setSettings] = useState(ERPStore.getSettings());');

sidebar = sidebar.replace('const analytics = ERPStore.getInventoryAnalytics();\n      setLowStockCount(analytics.lowStockCount);', 'const analytics = ERPStore.getInventoryAnalytics();\n      setLowStockCount(analytics.lowStockCount);\n      setSettings(ERPStore.getSettings());');

// Replace logo usage
const newLogo = `
            {settings.logoUrl ? (
              <div className="w-10 h-10 shrink-0 flex items-center justify-center rounded-2xl bg-white border border-slate-200 p-1 shadow-sm">
                <img src={settings.logoUrl} alt="Logo" className="max-w-full max-h-full object-contain" />
              </div>
            ) : (
              <AestheticBLogo className="w-10 h-10" />
            )}
            {!collapsed && (
              <div className="overflow-hidden">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-slate-900 text-sm sm:text-base tracking-wider uppercase font-sans truncate" style={{ maxWidth: '140px' }} title={settings.companyName}>
                    {settings.companyName ? settings.companyName.split(' ')[0] : 'BISMILLAH'}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold rounded-md tracking-widest shadow-xs">
                    ERP
                  </span>
                </div>
`;

sidebar = sidebar.replace(/<AestheticBLogo className="w-10 h-10" \/>\s*\{!collapsed && \(\s*<div className="overflow-hidden">\s*<div className="flex items-center gap-1\.5">\s*<span className="font-extrabold text-slate-900 text-sm sm:text-base tracking-wider uppercase font-sans">\s*BISMILLAH\s*<\/span>\s*<span className="text-\[10px\] px-1\.5 py-0\.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold rounded-md tracking-widest shadow-xs">\s*ERP\s*<\/span>\s*<\/div>/g, newLogo.trim());

fs.writeFileSync('src/components/layout/Sidebar.tsx', sidebar);
