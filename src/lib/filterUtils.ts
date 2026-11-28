import { Product } from '@/types';

export interface FilterState {
  brand: string; // 'all' or brand name
  minPrice: number | null;
  maxPrice: number | null;
  quickPrice: string; // 'all' or preset key
  pageCount: string; // 'all' or '40 Pages', '80 Pages', etc.
  ruling: string; // 'all' or 'Single Rule', 'Square Rule', etc.
  ram: string; // 'all' or '4GB', '6GB', '8GB', etc.
  storage: string; // 'all' or '64GB', '128GB', '256GB', etc.
  inStockOnly: boolean;
  discountOnly: boolean;
  snapPayOnly: boolean;
}

export const INITIAL_FILTER_STATE: FilterState = {
  brand: 'all',
  minPrice: null,
  maxPrice: null,
  quickPrice: 'all',
  pageCount: 'all',
  ruling: 'all',
  ram: 'all',
  storage: 'all',
  inStockOnly: false,
  discountOnly: false,
  snapPayOnly: false,
};

export const KNOWN_BRANDS = [
  'Atlas',
  'Innov8',
  'Samsung',
  'Xiaomi',
  'vivo',
  'OPPO',
  'Honor',
  'Realme',
  'Infinix',
  'Tecno',
  'Nokia',
  'Apple',
  'One Plus',
  'Motorola',
  'Itel',
  'Blackview',
  'Paperline',
  'Homerun',
  'Atlas Excellent',
  'Atlas Play Palz',
  'Atlas Active Fit',
  'Nothing',
  'Nubia',
  'Oscal',
  'Oukitel',
  'Greentel',
  'HMD',
  'Softlogic',
  'UMIDIGI',
  'wiko',
  'ZTE',
  'JEQANG',
  'Faber-Castell',
];

export const KNOWN_PAGE_COUNTS = [
  '40 Pages',
  '80 Pages',
  '120 Pages',
  '160 Pages',
  '200 Pages',
  '400 Pages',
];

export const KNOWN_RULINGS = [
  { id: 'Single Rule', label: 'Single Rule (තනි රූල්)' },
  { id: 'Square Rule', label: 'Square Rule (කොටු රූල්)' },
  { id: 'Double Rule', label: 'Double Rule (දෙපැති රූල්)' },
  { id: 'Blank', label: 'Blank / Unruled (හිස් පිටු)' },
  { id: 'CR Book', label: 'CR Books (සී.ආර්. පොත්)' },
  { id: 'Drawing Book', label: 'Drawing (චිත්‍ර පොත්)' },
];

export const KNOWN_RAMS = ['4GB', '6GB', '8GB', '12GB'];
export const KNOWN_STORAGES = ['64GB', '128GB', '256GB', '512GB'];

export interface PricePreset {
  id: string;
  label: string;
  min: number | null;
  max: number | null;
}

export function getPricePresetsForCategory(category: string): PricePreset[] {
  if (category === 'mobile') {
    return [
      { id: 'under_30k', label: 'Under Rs. 30,000', min: 0, max: 30000 },
      { id: '30k_60k', label: 'Rs. 30k - 60k', min: 30000, max: 60000 },
      { id: '60k_120k', label: 'Rs. 60k - 120k', min: 60000, max: 120000 },
      { id: 'above_120k', label: 'Over Rs. 120,000', min: 120000, max: null },
    ];
  }
  if (category === 'stationery' || category === 'school_bundles') {
    return [
      { id: 'under_100', label: 'Under Rs. 100', min: 0, max: 100 },
      { id: '100_300', label: 'Rs. 100 - 300', min: 100, max: 300 },
      { id: '300_1000', label: 'Rs. 300 - 1,000', min: 300, max: 1000 },
      { id: 'above_1000', label: 'Over Rs. 1,000', min: 1000, max: null },
    ];
  }
  if (category === 'computer' || category === 'chargers') {
    return [
      { id: 'under_1500', label: 'Under Rs. 1,500', min: 0, max: 1500 },
      { id: '1500_5000', label: 'Rs. 1,500 - 5,000', min: 1500, max: 5000 },
      { id: 'above_5000', label: 'Over Rs. 5,000', min: 5000, max: null },
    ];
  }
  return [
    { id: 'under_500', label: 'Under Rs. 500', min: 0, max: 500 },
    { id: '500_2500', label: 'Rs. 500 - 2,500', min: 500, max: 2500 },
    { id: '2500_20000', label: 'Rs. 2,500 - 20,000', min: 2500, max: 20000 },
    { id: '20000_100000', label: 'Rs. 20k - 100k', min: 20000, max: 100000 },
    { id: 'above_100000', label: 'Over Rs. 100,000', min: 100000, max: null },
  ];
}

/**
 * Extracts product brand from specs, tags, or name
 */
export function getProductBrand(product: Product): string {
  if (product.specs?.Brand && product.specs.Brand.trim()) {
    return product.specs.Brand.trim();
  }
  const searchCorpus = `${product.name} ${product.tags.join(' ')}`;
  for (const b of KNOWN_BRANDS) {
    const regex = new RegExp(`\\b${b}\\b`, 'i');
    if (regex.test(searchCorpus)) {
      return b;
    }
  }
  return 'Other';
}

/**
 * Extracts book page count from specs, tags, or name
 */
export function getProductPages(product: Product): string | null {
  if (product.specs?.Pages && product.specs.Pages.trim()) {
    return product.specs.Pages.trim();
  }
  const match = product.name.match(/\b(20|40|80|100|120|160|200|240|300|400)\s*(?:Pages|Pgs|පිටු)\b/i);
  if (match) {
    return `${match[1]} Pages`;
  }
  return null;
}

/**
 * Extracts book ruling type from name or tags
 */
export function getProductRuling(product: Product): string | null {
  const corpus = `${product.name} ${product.tags.join(' ')}`;
  if (/single rule|තනි රූල්/i.test(corpus)) return 'Single Rule';
  if (/square rule|කොටු රූල්/i.test(corpus)) return 'Square Rule';
  if (/double rule|දෙපැති රූල්/i.test(corpus)) return 'Double Rule';
  if (/cr book|cr/i.test(corpus)) return 'CR Book';
  if (/blank|හිස් පිටු|unruled/i.test(corpus)) return 'Blank';
  if (/drawing|චිත්‍ර/i.test(corpus)) return 'Drawing Book';
  return null;
}

/**
 * Extracts mobile RAM and Storage
 */
export function getProductRam(product: Product): string | null {
  const corpus = `${product.name} ${product.specs?.['Memory (RAM & Storage)'] || ''} ${product.tags.join(' ')}`;
  const match = corpus.match(/\b(4GB|6GB|8GB|12GB|16GB)\s*(?:RAM)?\b/i);
  return match ? match[1].toUpperCase() : null;
}

export function getProductStorage(product: Product): string | null {
  const corpus = `${product.name} ${product.specs?.['Memory (RAM & Storage)'] || ''} ${product.tags.join(' ')}`;
  const match = corpus.match(/\b(32GB|64GB|128GB|256GB|512GB)\s*(?:Storage|ROM)?\b/i);
  return match ? match[1].toUpperCase() : null;
}

/**
 * Checks if a product matches the given filter state
 */
export function matchesFilters(product: Product, filters: FilterState): boolean {
  // Brand
  if (filters.brand !== 'all') {
    const productBrand = getProductBrand(product).toLowerCase();
    if (productBrand !== filters.brand.toLowerCase()) {
      return false;
    }
  }

  // Min Price
  if (filters.minPrice !== null && filters.minPrice !== undefined) {
    if (product.price < filters.minPrice) return false;
  }

  // Max Price
  if (filters.maxPrice !== null && filters.maxPrice !== undefined) {
    if (product.price > filters.maxPrice) return false;
  }

  // Page Count (Stationery/Books)
  if (filters.pageCount !== 'all') {
    const pages = getProductPages(product);
    if (!pages || !pages.toLowerCase().includes(filters.pageCount.toLowerCase().replace(' pages', ''))) {
      return false;
    }
  }

  // Ruling (Stationery/Books)
  if (filters.ruling !== 'all') {
    const ruling = getProductRuling(product);
    if (!ruling || ruling.toLowerCase() !== filters.ruling.toLowerCase()) {
      return false;
    }
  }

  // Mobile RAM
  if (filters.ram !== 'all') {
    const ram = getProductRam(product);
    if (!ram || ram.toLowerCase() !== filters.ram.toLowerCase()) {
      return false;
    }
  }

  // Mobile Storage
  if (filters.storage !== 'all') {
    const storage = getProductStorage(product);
    if (!storage || storage.toLowerCase() !== filters.storage.toLowerCase()) {
      return false;
    }
  }

  // Stock
  if (filters.inStockOnly && !product.inStock) {
    return false;
  }

  // Discount Only
  if (filters.discountOnly) {
    if (!product.originalPrice || product.originalPrice <= product.price) {
      return false;
    }
  }

  // SnapPay Installment Only
  if (filters.snapPayOnly) {
    const isSnapPay =
      product.tags.some((t) => t.toLowerCase().includes('snappay')) ||
      Boolean(product.specs?.['SnapPay Down Payment']);
    if (!isSnapPay) return false;
  }

  return true;
}

/**
 * Counts how many non-default filters are active
 */
export function countActiveFilters(filters: FilterState): number {
  let count = 0;
  if (filters.brand !== 'all') count++;
  if (filters.minPrice !== null || filters.maxPrice !== null || filters.quickPrice !== 'all') count++;
  if (filters.pageCount !== 'all') count++;
  if (filters.ruling !== 'all') count++;
  if (filters.ram !== 'all') count++;
  if (filters.storage !== 'all') count++;
  if (filters.inStockOnly) count++;
  if (filters.discountOnly) count++;
  if (filters.snapPayOnly) count++;
  return count;
}

/**
 * Extracts all unique available filter options for the current category context
 */
export function getAvailableFilterOptions(products: Product[], category: string) {
  const categoryProducts = category === 'all' ? products : products.filter((p) => p.category === category);

  // Brands with product count
  const brandCountMap = new Map<string, number>();
  categoryProducts.forEach((p) => {
    const b = getProductBrand(p);
    brandCountMap.set(b, (brandCountMap.get(b) || 0) + 1);
  });

  const availableBrands = Array.from(brandCountMap.entries())
    .map(([brand, count]) => ({ brand, count }))
    .sort((a, b) => b.count - a.count);

  // Available Page counts with counts
  const pageCountMap = new Map<string, number>();
  categoryProducts.forEach((p) => {
    const pages = getProductPages(p);
    if (pages) {
      pageCountMap.set(pages, (pageCountMap.get(pages) || 0) + 1);
    }
  });

  const availablePages = Array.from(pageCountMap.entries())
    .map(([pages, count]) => ({ pages, count }))
    .sort((a, b) => {
      const numA = parseInt(a.pages) || 0;
      const numB = parseInt(b.pages) || 0;
      return numA - numB;
    });

  // Available Rulings with counts
  const rulingCountMap = new Map<string, number>();
  categoryProducts.forEach((p) => {
    const ruling = getProductRuling(p);
    if (ruling) {
      rulingCountMap.set(ruling, (rulingCountMap.get(ruling) || 0) + 1);
    }
  });

  const availableRulings = Array.from(rulingCountMap.entries())
    .map(([ruling, count]) => ({ ruling, count }))
    .sort((a, b) => b.count - a.count);

  // Available RAMs
  const ramCountMap = new Map<string, number>();
  categoryProducts.forEach((p) => {
    const ram = getProductRam(p);
    if (ram) {
      ramCountMap.set(ram, (ramCountMap.get(ram) || 0) + 1);
    }
  });

  // Available Storage
  const storageCountMap = new Map<string, number>();
  categoryProducts.forEach((p) => {
    const storage = getProductStorage(p);
    if (storage) {
      storageCountMap.set(storage, (storageCountMap.get(storage) || 0) + 1);
    }
  });

  return {
    brands: availableBrands,
    pages: availablePages,
    rulings: availableRulings,
    rams: Array.from(ramCountMap.entries()).map(([ram, count]) => ({ ram, count })),
    storages: Array.from(storageCountMap.entries()).map(([storage, count]) => ({ storage, count })),
    totalProducts: categoryProducts.length,
  };
}
