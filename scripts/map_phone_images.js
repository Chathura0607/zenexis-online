const fs = require('fs');
const https = require('https');

function checkHead(url) {
  return new Promise((resolve) => {
    try {
      const req = https.request(url, {
        method: 'HEAD',
        headers: { 'User-Agent': 'Mozilla/5.0' }
      }, res => resolve(res.statusCode === 200));
      req.on('error', () => resolve(false));
      req.setTimeout(3500, () => { req.destroy(); resolve(false); });
      req.end();
    } catch {
      resolve(false);
    }
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

const list = JSON.parse(fs.readFileSync('scripts/parsed_phones_raw.json', 'utf8'));

// Extract unique models
const uniqueModels = new Map();
list.forEach(item => {
  // normalize key
  let cleanName = item.name
    .replace(/\s*\(?\d+\s*[\+\x]\s*\d+\s*GB\)?/gi, '')
    .replace(/\s*-\s*\d+\s*[\+\x]\s*\d+\s*GB/gi, '')
    .replace(/\s*\d+\s*[\+\x]\s*\d+\s*GB/gi, '')
    .replace(/\s*\d+\s*GB/gi, '')
    .replace(/\s*\d+\s*[\+\x]\s*\d+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  
  const key = `${item.brand}:::${cleanName}`;
  if (!uniqueModels.has(key)) {
    uniqueModels.set(key, { brand: item.brand, cleanName, items: [] });
  }
  uniqueModels.get(key).items.push(item);
});

console.log(`Found ${uniqueModels.size} unique base models.`);

// Smart generator of candidate slugs for GSMArena
function getSlugs(brand, cleanName) {
  const b = brand.toLowerCase().trim();
  const lower = cleanName.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const slug = lower.replace(/\s+/g, '-');
  
  const slugs = [];

  if (b === 'samsung') {
    let s = lower.replace(/^samsung\s*/, '');
    slugs.push(`samsung-galaxy-${s.replace(/\s+/g, '-')}-1.jpg`);
    slugs.push(`samsung-galaxy-${s.replace(/\s+/g, '-')}.jpg`);
    slugs.push(`samsung-galaxy-${s.replace(/\s*5g/g, '').replace(/\s+/g, '-')}.jpg`);
    slugs.push(`samsung-galaxy-${s.replace(/\s*5g/g, '').replace(/\s+/g, '-')}-1.jpg`);
    slugs.push(`samsung-galaxy-${s.replace(/\s+/g, '-')}-5g.jpg`);
    // Specific Samsung models
    if (s.includes('s24 ultra')) slugs.push('samsung-galaxy-s24-ultra-5g-sm-s928.jpg');
    if (s.includes('s24fe') || s.includes('s24 fe')) slugs.push('samsung-galaxy-s24-fe.jpg');
    if (s.includes('s24')) slugs.push('samsung-galaxy-s24-5g-sm-s921.jpg');
    if (s.includes('a35')) slugs.push('samsung-galaxy-a35.jpg');
    if (s.includes('a55')) slugs.push('samsung-galaxy-a55.jpg');
    if (s.includes('a16')) slugs.push('samsung-galaxy-a16-5g.jpg');
    if (s.includes('a06')) slugs.push('samsung-galaxy-a06-1.jpg');
    if (s.includes('a25')) slugs.push('samsung-galaxy-a25.jpg');
    if (s.includes('f05')) slugs.push('samsung-galaxy-f05.jpg');
    if (s.includes('f15')) slugs.push('samsung-galaxy-f15-5g.jpg');
    if (s.includes('m15')) slugs.push('samsung-galaxy-m15.jpg');
    if (s.includes('m55')) slugs.push('samsung-galaxy-m55.jpg');
    if (s.includes('tab a9 plus') || s.includes('tab a9+')) slugs.push('samsung-galaxy-tab-a9-plus.jpg');
    if (s.includes('tab a9')) slugs.push('samsung-galaxy-tab-a9.jpg');
    if (s.includes('z flip6') || s.includes('z flip 6')) slugs.push('samsung-galaxy-z-flip6.jpg');
    if (s.includes('z fold6') || s.includes('z fold 6')) slugs.push('samsung-galaxy-z-fold6.jpg');
    if (s.includes('tab s9 fe')) slugs.push('samsung-galaxy-tab-s9-fe.jpg');
  } else if (b === 'xiaomi') {
    let s = lower.replace(/^xiaomi\s*/, '');
    slugs.push(`xiaomi-${s.replace(/\s+/g, '-')}.jpg`);
    slugs.push(`xiaomi-redmi-${s.replace(/^redmi\s*/, '').replace(/\s+/g, '-')}.jpg`);
    slugs.push(`xiaomi-redmi-${s.replace(/^note\s*/, 'note-').replace(/\s+/g, '-')}.jpg`);
    slugs.push(`xiaomi-${s.replace(/\s*5g/g, '').replace(/\s+/g, '-')}.jpg`);
    if (s.includes('13c')) slugs.push('xiaomi-redmi-13c.jpg');
    if (s.includes('14c')) slugs.push('xiaomi-redmi-14c.jpg');
    if (s.includes('13')) slugs.push('xiaomi-redmi-13.jpg');
    if (s.includes('note 13 pro')) slugs.push('xiaomi-redmi-note-13-pro-4g.jpg');
    if (s.includes('note 13')) slugs.push('xiaomi-redmi-note-13-4g.jpg');
  } else if (b === 'honor') {
    let s = lower.replace(/^honor\s*/, '');
    slugs.push(`honor-${s.replace(/\s+/g, '-')}.jpg`);
    slugs.push(`honor-${s.replace(/\s*5g/g, '').replace(/\s+/g, '-')}.jpg`);
    slugs.push(`honor-${s.replace(/\s+/g, '-')}-5g.jpg`);
    slugs.push(`honor-${s.replace(/\s+/g, '-')}-1.jpg`);
  } else if (b === 'oppo') {
    let s = lower.replace(/^oppo\s*/, '');
    slugs.push(`oppo-${s.replace(/\s+/g, '-')}.jpg`);
    slugs.push(`oppo-${s.replace(/\s+/g, '-')}-4g.jpg`);
    slugs.push(`oppo-${s.replace(/\s+/g, '-')}-5g.jpg`);
    slugs.push(`oppo-${s.replace(/\s*5g/g, '').replace(/\s+/g, '-')}.jpg`);
  } else if (b === 'vivo') {
    let s = lower.replace(/^vivo\s*/, '');
    slugs.push(`vivo-${s.replace(/\s+/g, '-')}.jpg`);
    slugs.push(`vivo-${s.replace(/\s+/g, '-')}-4g.jpg`);
    slugs.push(`vivo-${s.replace(/\s+/g, '-')}-5g.jpg`);
  } else if (b === 'realme') {
    let s = lower.replace(/^realme\s*/, '');
    slugs.push(`realme-${s.replace(/\s+/g, '-')}.jpg`);
    slugs.push(`realme-${s.replace(/\s+/g, '-')}-4g.jpg`);
    slugs.push(`realme-${s.replace(/\s+/g, '-')}-5g.jpg`);
  } else if (b === 'infinix') {
    let s = lower.replace(/^infinix\s*/, '');
    slugs.push(`infinix-${s.replace(/\s+/g, '-')}.jpg`);
    slugs.push(`infinix-hot-${s.replace(/^hot\s*/, '').replace(/\s+/g, '-')}.jpg`);
    slugs.push(`infinix-note-${s.replace(/^note\s*/, '').replace(/\s+/g, '-')}.jpg`);
  } else if (b === 'tecno') {
    let s = lower.replace(/^tecno\s*/, '');
    slugs.push(`tecno-${s.replace(/\s+/g, '-')}.jpg`);
    slugs.push(`tecno-spark-${s.replace(/^spark\s*/, '').replace(/\s+/g, '-')}.jpg`);
    slugs.push(`tecno-camon-${s.replace(/^camon\s*/, '').replace(/\s+/g, '-')}.jpg`);
  } else if (b === 'motorola') {
    let s = lower.replace(/^motorola\s*/, '');
    slugs.push(`motorola-${s.replace(/\s+/g, '-')}.jpg`);
    slugs.push(`motorola-moto-${s.replace(/\s+/g, '-')}.jpg`);
    slugs.push(`motorola-edge-${s.replace(/^edge\s*/, '').replace(/\s+/g, '-')}.jpg`);
  } else if (b === 'nothing') {
    let s = lower.replace(/^nothing\s*/, '');
    slugs.push(`nothing-${s.replace(/\s+/g, '-')}.jpg`);
    slugs.push(`nothing-phone-${s.replace(/^phone\s*/, '').replace(/\s+/g, '-')}.jpg`);
    slugs.push(`nothing-cmf-phone-1.jpg`);
  } else if (b === 'one plus' || b === 'oneplus') {
    let s = lower.replace(/^oneplus\s*/, '').replace(/^one\s*plus\s*/, '');
    slugs.push(`oneplus-${s.replace(/\s+/g, '-')}.jpg`);
    slugs.push(`oneplus-nord-${s.replace(/^nord\s*/, '').replace(/\s+/g, '-')}.jpg`);
  } else if (b === 'nokia') {
    let s = lower.replace(/^nokia\s*/, '');
    slugs.push(`nokia-${s.replace(/\s+/g, '-')}.jpg`);
  } else if (b === 'blackview') {
    let s = lower.replace(/^blackview\s*/, '');
    slugs.push(`blackview-${s.replace(/\s+/g, '-')}.jpg`);
  }

  return [...new Set(slugs)];
}

async function run() {
  const modelToImage = {};
  let foundCount = 0;
  let i = 0;

  for (const [key, info] of uniqueModels.entries()) {
    i++;
    const slugs = getSlugs(info.brand, info.cleanName);
    let matched = null;

    for (const slug of slugs) {
      const url = `https://fdn2.gsmarena.com/vv/bigpic/${slug}`;
      const ok = await checkHead(url);
      if (ok) {
        matched = url;
        break;
      }
      await sleep(35);
    }

    if (matched) {
      foundCount++;
      modelToImage[key] = matched;
      console.log(`[${foundCount}/${i}] Matched: ${info.cleanName} -> ${matched}`);
    } else {
      modelToImage[key] = null;
    }
  }

  console.log(`\nDONE! Total unique models matched: ${foundCount} out of ${uniqueModels.size}`);
  fs.writeFileSync('scripts/model_image_map.json', JSON.stringify(modelToImage, null, 2));
}

run();
