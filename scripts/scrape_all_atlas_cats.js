const fs = require('fs');
const { execSync } = require('child_process');

const urls = [
  'https://www.atlasmyshop.lk/product-category/books/a5-exercise-books/',
  'https://www.atlasmyshop.lk/product-category/books/a4-cr-books/',
  'https://www.atlasmyshop.lk/product-category/books/b5-books/',
  'https://www.atlasmyshop.lk/product-category/books/a5-practical-books/',
  'https://www.atlasmyshop.lk/product-category/books/notebooks/',
  'https://www.atlasmyshop.lk/product-category/books/a4-drawing-books/',
  'https://www.atlasmyshop.lk/product-category/books/a4-science-books/',
  'https://www.atlasmyshop.lk/product-category/bags/school-bags/',
  'https://www.atlasmyshop.lk/product-category/paper-products/copy-papers/',
  'https://www.atlasmyshop.lk/product-category/paper-products/foolscap-papers/',
  'https://www.atlasmyshop.lk/product-category/edu-toys/'
];

const allProducts = new Map();

for (let i = 0; i < urls.length; i++) {
  const url = urls[i];
  console.log(`Fetching [${i + 1}/${urls.length}]: ${url}`);
  try {
    const html = execSync(`curl.exe -s -L "${url}"`, { maxBuffer: 10 * 1024 * 1024 }).toString();
    
    // Find all product links with image
    const linkRegex = /<a[^>]+href="(https:\/\/www\.atlasmyshop\.lk\/product\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
    let m;
    while ((m = linkRegex.exec(html)) !== null) {
      const prodUrl = m[1];
      const inner = m[2];
      const imgMatch = inner.match(/<img[^>]+src="([^">]+)"/i);
      
      // Slug from URL: e.g. atlas-a5-book-exercise-40pgs-single-ruled
      const slug = prodUrl.replace('https://www.atlasmyshop.lk/product/', '').replace(/\/$/, '');
      
      if (imgMatch && !imgMatch[1].includes('icon-min') && !imgMatch[1].includes('booklists-min')) {
        allProducts.set(slug, {
          url: prodUrl,
          slug,
          img: imgMatch[1]
        });
      }
    }
  } catch (err) {
    console.error(`Error fetching ${url}:`, err.message);
  }
}

console.log(`\nSuccessfully scraped ${allProducts.size} real Atlas products with official images!`);
const array = Array.from(allProducts.values());
fs.writeFileSync('scripts/atlas_myshop_scraped.json', JSON.stringify(array, null, 2));
console.log('Saved to scripts/atlas_myshop_scraped.json');

// Print sample items
array.slice(0, 15).forEach(p => console.log(`${p.slug} -> ${p.img}`));
