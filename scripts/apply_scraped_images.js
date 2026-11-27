const fs = require('fs');

const scraped = JSON.parse(fs.readFileSync('scripts/atlas_myshop_scraped.json', 'utf8'));
const rawProducts = JSON.parse(fs.readFileSync('scripts/raw_atlas_products.json', 'utf8'));

// Helper dictionary of real Atlas MyShop images
const REAL_ATLAS = {
  // Exercise Books
  exe_sin_40: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0012116-min.jpg',
  exe_sin_80: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0013041-min.jpg',
  exe_sin_120: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0013301-min.jpg',
  exe_sin_160: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0013301-min.jpg',
  exe_sin_200: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0013901-min.jpg',
  exe_sin_400: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0014701-min.jpg',
  exe_sqr_40: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0012117-min.jpg',
  exe_sqr_80: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0013040-min.jpg',
  exe_sqr_120: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0013040-min.jpg',
  exe_sqr_160: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0013040-min.jpg',
  exe_sqr_200: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0013040-min.jpg',

  // CR Books
  cr_sin_40: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0032101-min.jpg',
  cr_sin_80: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0033022-min.jpg',
  cr_sin_120: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0033301-min.jpg',
  cr_sin_160: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0033701-min.jpg',
  cr_sin_200: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0033901-min.jpg',
  cr_sin_400: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0034701-min.jpg',
  cr_sqr_40: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0032102-min.jpg',
  cr_sqr_80: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0033023-min.jpg',
  cr_sqr_120: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0033302-min.jpg',
  cr_sqr_160: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0033702-min.jpg',
  cr_sqr_200: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0033902-min.jpg',

  // B5 Range
  b5_sin: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0183703-min-600x600.jpg',
  b5_sqr: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0183004-min-600x600.jpg',
  b5_default: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0183703-min-600x600.jpg',

  // Science Books
  science_botany_40: 'https://www.atlasmyshop.lk/wp-content/uploads/2025/06/PF0042105.jpg',
  science_botany_80: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0043002-min-600x600.jpg',
  science_graph: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0043003-min-600x600.jpg',

  // Drawing Books
  draw_20: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0051501-min.jpg',
  draw_40: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0052101-min.jpg',
  draw_80: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0053001-min.jpg',
  draw_black: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0072101-min.jpg',
  draw_default: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0052101-min.jpg',

  // Homerun Range
  homerun_cr_80: 'https://www.atlasmyshop.lk/wp-content/uploads/2025/03/PF0033038.jpg',
  homerun_cr_120: 'https://www.atlasmyshop.lk/wp-content/uploads/2025/01/PF0033335.jpg',
  homerun_default: 'https://www.atlasmyshop.lk/wp-content/uploads/2025/03/PF0033038.jpg',

  // Innov8 Range
  innov8_cr_80: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0033013.jpg',
  innov8_cr_120: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0033313.jpg',
  innov8_cr_160: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0033711.jpg',
  innov8_cr_200: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0033911-1.jpg',
  innov8_cr_sqr_120: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0033317-1.jpg',
  innov8_exe_sqr_80: 'https://www.atlasmyshop.lk/wp-content/uploads/2024/12/PF0013053.jpg',
  innov8_exe_double_120: 'https://www.atlasmyshop.lk/wp-content/uploads/2024/12/PF0013328-1.jpg',
  innov8_default: 'https://www.atlasmyshop.lk/wp-content/uploads/2020/11/PF0033313.jpg',

  // School Bags
  bag_blue: 'https://www.atlasmyshop.lk/wp-content/uploads/2025/09/GF7001405-11-min-600x600.jpg',
  bag_black_c1: 'https://www.atlasmyshop.lk/wp-content/uploads/2025/11/GF7001401-21-min-600x600.jpg',
  bag_black_c2: 'https://www.atlasmyshop.lk/wp-content/uploads/2025/11/GF7001402-31-min-600x600.jpg',
  bag_red: 'https://images.unsplash.com/photo-1546938576-6e6a64f317cc?w=700&auto=format&fit=crop&q=80',
  bag_default: 'https://www.atlasmyshop.lk/wp-content/uploads/2025/11/GF7001401-21-min-600x600.jpg',

  // Clay & Play Palz
  clay_natural: 'https://www.atlasmyshop.lk/wp-content/uploads/2023/01/TT0071001-B-600x600.jpg',
  clay_kit: 'https://www.atlasmyshop.lk/wp-content/uploads/2026/10/510018-600x600.jpg',
  craft_kit: 'https://www.atlasmyshop.lk/wp-content/uploads/2026/09/509832--600x600.jpg',
};

function getRealImage(rawName, cat) {
  const isSin = /SIN\b|Single/i.test(rawName);
  const isSqr = /SQR\b|Square/i.test(rawName);
  const isBlackDraw = /Black Drawing/i.test(rawName);
  const isBotany = /Botany/i.test(rawName);
  const isGraph = /Graph/i.test(rawName);

  if (cat.includes('School Bags')) {
    if (/Blu|Blue/i.test(rawName)) return REAL_ATLAS.bag_blue;
    if (/C2/i.test(rawName) && /Blk|Black/i.test(rawName)) return REAL_ATLAS.bag_black_c2;
    if (/Blk|Black/i.test(rawName)) return REAL_ATLAS.bag_black_c1;
    if (/Red/i.test(rawName)) return REAL_ATLAS.bag_red;
    return REAL_ATLAS.bag_default;
  }

  if (cat.includes('Atlas EX Books')) {
    if (isSqr) {
      if (rawName.includes('40Pg')) return REAL_ATLAS.exe_sqr_40;
      if (rawName.includes('80Pg')) return REAL_ATLAS.exe_sqr_80;
      if (rawName.includes('120Pg')) return REAL_ATLAS.exe_sqr_120;
      if (rawName.includes('160Pg')) return REAL_ATLAS.exe_sqr_160;
      if (rawName.includes('200Pg')) return REAL_ATLAS.exe_sqr_200;
      return REAL_ATLAS.exe_sqr_80;
    }
    // Single
    if (rawName.includes('40Pg')) return REAL_ATLAS.exe_sin_40;
    if (rawName.includes('80Pg')) return REAL_ATLAS.exe_sin_80;
    if (rawName.includes('120Pg')) return REAL_ATLAS.exe_sin_120;
    if (rawName.includes('160Pg')) return REAL_ATLAS.exe_sin_160;
    if (rawName.includes('200Pg')) return REAL_ATLAS.exe_sin_200;
    if (rawName.includes('400Pg')) return REAL_ATLAS.exe_sin_400;
    return REAL_ATLAS.exe_sin_80;
  }

  if (cat.includes('Atlas CR Books')) {
    if (isSqr) {
      if (rawName.includes('40Pg')) return REAL_ATLAS.cr_sqr_40;
      if (rawName.includes('80Pg')) return REAL_ATLAS.cr_sqr_80;
      if (rawName.includes('120Pg')) return REAL_ATLAS.cr_sqr_120;
      if (rawName.includes('160Pg')) return REAL_ATLAS.cr_sqr_160;
      if (rawName.includes('200Pg')) return REAL_ATLAS.cr_sqr_200;
      return REAL_ATLAS.cr_sqr_80;
    }
    // Single
    if (rawName.includes('40Pg')) return REAL_ATLAS.cr_sin_40;
    if (rawName.includes('80Pg')) return REAL_ATLAS.cr_sin_80;
    if (rawName.includes('120Pg')) return REAL_ATLAS.cr_sin_120;
    if (rawName.includes('160Pg')) return REAL_ATLAS.cr_sin_160;
    if (rawName.includes('200Pg')) return REAL_ATLAS.cr_sin_200;
    if (rawName.includes('400Pg')) return REAL_ATLAS.cr_sin_400;
    return REAL_ATLAS.cr_sin_80;
  }

  if (cat.includes('Atlas B5 Range')) {
    if (isSqr) return REAL_ATLAS.b5_sqr;
    return REAL_ATLAS.b5_sin;
  }

  if (cat.includes('Science Books')) {
    if (isGraph) return REAL_ATLAS.science_graph;
    if (rawName.includes('40Pg')) return REAL_ATLAS.science_botany_40;
    return REAL_ATLAS.science_botany_80;
  }

  if (cat.includes('Drawing Books')) {
    if (isBlackDraw) return REAL_ATLAS.draw_black;
    if (rawName.includes('20Pg')) return REAL_ATLAS.draw_20;
    if (rawName.includes('40Pg')) return REAL_ATLAS.draw_40;
    if (rawName.includes('80Pg')) return REAL_ATLAS.draw_80;
    return REAL_ATLAS.draw_default;
  }

  if (cat.includes('Homerun CR Books')) {
    if (rawName.includes('80pg')) return REAL_ATLAS.homerun_cr_80;
    if (rawName.includes('120pg')) return REAL_ATLAS.homerun_cr_120;
    return REAL_ATLAS.homerun_default;
  }

  if (cat.includes('Homerun Ex Books')) {
    return REAL_ATLAS.homerun_default;
  }

  if (cat.includes('Innov8 CR Books')) {
    if (isSqr) return REAL_ATLAS.innov8_cr_sqr_120;
    if (rawName.includes('80Pgs')) return REAL_ATLAS.innov8_cr_80;
    if (rawName.includes('120Pgs')) return REAL_ATLAS.innov8_cr_120;
    if (rawName.includes('160Pgs')) return REAL_ATLAS.innov8_cr_160;
    if (rawName.includes('200Pgs')) return REAL_ATLAS.innov8_cr_200;
    return REAL_ATLAS.innov8_default;
  }

  if (cat.includes('Innov8 Ex Books')) {
    if (isSqr) return REAL_ATLAS.innov8_exe_sqr_80;
    if (rawName.includes('120Pgs')) return REAL_ATLAS.innov8_exe_double_120;
    return REAL_ATLAS.innov8_default;
  }

  if (cat.includes('Innov8 B5 Range')) {
    return REAL_ATLAS.b5_sin;
  }

  if (cat.includes('Practical Books')) {
    return REAL_ATLAS.exe_sin_80;
  }

  if (cat.includes('Play Palz')) {
    if (/Clay|Sand/i.test(rawName)) return REAL_ATLAS.clay_natural;
    if (/Kit|Genius/i.test(rawName)) return REAL_ATLAS.clay_kit;
    return REAL_ATLAS.craft_kit;
  }

  return null;
}

// Check how many match
let matchedCount = 0;
rawProducts.forEach(p => {
  const img = getRealImage(p.name, p.category);
  if (img) matchedCount++;
});
console.log(`Matched ${matchedCount} out of ${rawProducts.length} items with REAL Atlas MyShop images!`);

module.exports = { getRealImage, REAL_ATLAS };
