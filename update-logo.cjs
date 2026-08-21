const fs = require('fs');

const svgContent = `<svg width="400" height="400" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#E5C158" />
      <stop offset="50%" stop-color="#C59B27" />
      <stop offset="100%" stop-color="#F9E596" />
    </linearGradient>
  </defs>
  <path d="M 120 180 A 90 90 0 1 1 200 240" fill="none" stroke="url(#gold)" stroke-width="2" />
  <text x="200" y="190" font-family="Times New Roman, serif" font-size="120" font-weight="bold" fill="url(#gold)" text-anchor="middle">BE</text>
  <text x="200" y="270" font-family="Times New Roman, serif" font-size="28" font-weight="bold" fill="url(#gold)" text-anchor="middle" letter-spacing="6">BISMILLHA</text>
  <text x="200" y="295" font-family="sans-serif" font-size="12" font-weight="300" fill="#666" text-anchor="middle" letter-spacing="4">— ELECTRONICS —</text>
  <g transform="translate(175, 310)" stroke="url(#gold)" stroke-width="1.5" fill="none">
    <path d="M 5 20 L 5 10 A 2 2 0 0 1 7 8 L 17 8 A 2 2 0 0 1 19 10 L 19 20" />
    <path d="M 3 15 L 21 15 A 1 1 0 0 1 22 16 L 22 22 L 2 22 L 2 16 A 1 1 0 0 1 3 15 Z" />
    <path d="M 6 22 L 6 25 M 18 22 L 18 25" />
    <path d="M 32 8 L 26 15 L 38 15 Z" />
    <path d="M 32 15 L 32 25" />
    <path d="M 28 25 L 36 25" />
  </g>
  <text x="200" y="355" font-family="sans-serif" font-size="12" font-weight="300" fill="url(#gold)" text-anchor="middle" letter-spacing="4">FURNITURE</text>
</svg>`;

// We will replace Bismillah Electronics with BISMILLHA ELECTRONICS FURNITURE
// And we'll use Base64 for the SVG logo.
const b64 = Buffer.from(svgContent).toString('base64');
const dataUri = `data:image/svg+xml;base64,${b64}`;

let initialData = fs.readFileSync('src/db/initialData.ts', 'utf8');
initialData = initialData.replace(/companyName:\s*'[^']+',/, `companyName: 'BISMILLHA ELECTRONICS FURNITURE',`);
initialData = initialData.replace(/logoUrl:\s*'[^']*',?/, '');
initialData = initialData.replace(/companyName: 'BISMILLHA ELECTRONICS FURNITURE',/, `companyName: 'BISMILLHA ELECTRONICS FURNITURE',\n  logoUrl: '${dataUri}',`);

fs.writeFileSync('src/db/initialData.ts', initialData);
