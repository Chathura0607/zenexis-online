const fs = require('fs');

const sharedStringsXml = fs.readFileSync('temp_excel/xl/sharedStrings.xml', 'utf8');
const strings = [];
const siRegex = /<si>([\s\S]*?)<\/si>/g;
let match;
while ((match = siRegex.exec(sharedStringsXml)) !== null) {
  const siContent = match[1];
  const tMatches = [...siContent.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)];
  strings.push(tMatches.map(m => m[1]).join(''));
}

const sheet1Xml = fs.readFileSync('temp_excel/xl/worksheets/sheet1.xml', 'utf8');
const rowRegex = /<row r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g;
let rowMatch;

const rawProducts = [];
let currentCategory = 'Atlas Stationery';

while ((rowMatch = rowRegex.exec(sheet1Xml)) !== null) {
  const rowNum = parseInt(rowMatch[1]);
  if (rowNum < 12) continue;
  
  const rowContent = rowMatch[2];
  const cellRegex = /<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
  let cellMatch;
  const cells = {};
  
  while ((cellMatch = cellRegex.exec(rowContent)) !== null) {
    const col = cellMatch[1];
    const attrs = cellMatch[2];
    const body = cellMatch[3] || '';
    const typeMatch = attrs.match(/t="([^"]*)"/);
    const type = typeMatch ? typeMatch[1] : null;
    const vMatch = body.match(/<v>([\s\S]*?)<\/v>/);
    let val = vMatch ? vMatch[1] : undefined;
    if (type === 's' && val !== undefined) {
      val = strings[parseInt(val)] || '';
    }
    cells[col] = val !== undefined ? val : '';
  }
  
  if (cells.B && isNaN(cells.B) && cells.B.trim() !== '') {
    currentCategory = cells.B.trim();
  }
  
  const code = cells.C ? cells.C.trim() : '';
  const name = cells.D ? cells.D.trim() : '';
  const exDealer = cells.E ? parseFloat(cells.E) : null;
  const mrp = cells.F ? parseFloat(cells.F) : null;
  
  if (code && name && mrp) {
    rawProducts.push({
      category: currentCategory,
      code,
      name,
      exDealer,
      mrp
    });
  }
}

// Write raw products to a JSON file for analysis
fs.writeFileSync('scripts/raw_atlas_products.json', JSON.stringify(rawProducts, null, 2));
console.log(`Saved ${rawProducts.length} raw products to scripts/raw_atlas_products.json`);
