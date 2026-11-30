'use client';

import React, { useState } from 'react';
import {
  SparklesIcon,
  LaptopIcon,
  BookOpenIcon,
  SmartphoneIcon,
  ZapIcon,
  ShoppingBagIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CheckIcon,
  FilterIcon,
} from './icons';
import {
  FilterState,
  getPricePresetsForCategory,
  getAvailableFilterOptions,
  countActiveFilters,
  INITIAL_FILTER_STATE,
} from '@/lib/filterUtils';
import { Product, ProductCategory } from '@/types';
import { CATEGORIES } from '@/lib/constants';

interface DesktopFilterSidebarProps {
  products: Product[];
  activeCategory: string;
  setActiveCategory: (catId: string) => void;
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  matchedCount: number;
  onCollapse?: () => void;
}

export const DesktopFilterSidebar: React.FC<DesktopFilterSidebarProps> = ({
  products,
  activeCategory,
  setActiveCategory,
  filters,
  setFilters,
  matchedCount,
  onCollapse,
}) => {
  const [isCategoriesExpanded, setIsCategoriesExpanded] = useState(true);
  const options = getAvailableFilterOptions(products, activeCategory);
  const pricePresets = getPricePresetsForCategory(activeCategory);
  const activeCount = countActiveFilters(filters);

  const getCategoryIcon = (id: string) => {
    switch (id) {
      case 'computer':
        return <LaptopIcon className="w-4 h-4" />;
      case 'stationery':
        return <BookOpenIcon className="w-4 h-4" />;
      case 'mobile':
        return <SmartphoneIcon className="w-4 h-4" />;
      case 'chargers':
        return <ZapIcon className="w-4 h-4" />;
      case 'school_bundles':
        return <ShoppingBagIcon className="w-4 h-4" />;
      default:
        return <SparklesIcon className="w-4 h-4" />;
    }
  };

  const getCategoryProductCount = (catId: string) => {
    if (catId === 'all') return products.length;
    return products.filter((p) => p.category === catId).length;
  };

  const handleQuickPrice = (presetId: string, min: number | null, max: number | null) => {
    if (filters.quickPrice === presetId) {
      setFilters((prev) => ({
        ...prev,
        quickPrice: 'all',
        minPrice: null,
        maxPrice: null,
      }));
    } else {
      setFilters((prev) => ({
        ...prev,
        quickPrice: presetId,
        minPrice: min,
        maxPrice: max,
      }));
    }
  };

  const isStationeryContext =
    activeCategory === 'stationery' ||
    activeCategory === 'school_bundles' ||
    activeCategory === 'all';

  const isMobileContext =
    activeCategory === 'mobile' ||
    activeCategory === 'all';

  return (
    <aside className="w-72 shrink-0 space-y-4">
      {/* 1. ALL CATEGORIES VERTICAL MENU (Like Atlas MyShop) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-sm overflow-hidden">
        {/* Header Button */}
        <button
          type="button"
          onClick={() => setIsCategoriesExpanded(!isCategoriesExpanded)}
          className="w-full px-4 py-3.5 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 text-slate-950 font-black text-sm flex items-center justify-between shadow-md transition-all active:scale-[0.99]"
        >
          <div className="flex items-center gap-2.5">
            <span className="text-base">☰</span>
            <span className="tracking-wide uppercase text-xs sm:text-sm">All Categories</span>
          </div>
          <span className={`transform transition-transform text-xs ${isCategoriesExpanded ? 'rotate-180' : ''}`}>
            ▼
          </span>
        </button>

        {/* Categories List */}
        {isCategoriesExpanded && (
          <div className="py-1 divide-y divide-slate-100 dark:divide-slate-800/60">
            {CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.id;
              const count = getCategoryProductCount(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.id);
                    // Reset sub-filters on main category change
                    setFilters((prev) => ({
                      ...prev,
                      brand: 'all',
                      pageCount: 'all',
                      ruling: 'all',
                      ram: 'all',
                      storage: 'all',
                      quickPrice: 'all',
                      minPrice: null,
                      maxPrice: null,
                    }));
                  }}
                  className={`w-full px-4 py-2.5 text-xs font-semibold flex items-center justify-between transition-colors group ${
                    isActive
                      ? 'bg-amber-500/10 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 font-bold border-l-4 border-amber-500'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-cyan-600 dark:hover:text-cyan-400'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`shrink-0 transition-transform group-hover:scale-110 ${isActive ? 'text-amber-500' : 'text-slate-400 dark:text-slate-500'}`}>
                      {getCategoryIcon(cat.id)}
                    </span>
                    <span className="truncate">{cat.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-cyan-500/10 group-hover:text-cyan-600">
                      {count}
                    </span>
                    <ChevronRightIcon className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${isActive ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600'}`} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. FILTER CARD (Like Atlas MyShop Filter by Price, Brands, etc.) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-sm p-4 space-y-5 text-xs text-slate-700 dark:text-slate-300">
        {/* Card Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <FilterIcon className="w-4 h-4 text-amber-500" />
            <h3 className="font-black text-slate-900 dark:text-white uppercase tracking-wider text-xs">
              Filters
            </h3>
            {activeCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-[9px]">
                {activeCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {activeCount > 0 && (
              <button
                type="button"
                onClick={() => setFilters(INITIAL_FILTER_STATE)}
                className="text-[11px] font-bold text-rose-500 hover:text-rose-600 hover:underline"
              >
                Reset
              </button>
            )}
            {onCollapse && (
              <button
                type="button"
                onClick={onCollapse}
                className="px-2 py-1 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-bold transition flex items-center gap-1 border border-slate-200 dark:border-slate-700"
                title="Hide sidebar to the left (වමට සඟවන්න)"
              >
                <span>◀</span>
                <span>Hide</span>
              </button>
            )}
          </div>
        </div>

        {/* SECTION A: FILTER BY PRICE */}
        <div className="space-y-2.5">
          <h4 className="font-black text-slate-900 dark:text-white uppercase tracking-wider text-[11px] flex items-center justify-between">
            <span>Filter by Price</span>
            <span className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400 font-bold">
              Rs. {filters.minPrice?.toLocaleString() ?? 0} — {filters.maxPrice ? `Rs. ${filters.maxPrice.toLocaleString()}` : 'Max'}
            </span>
          </h4>

          {/* Quick Price Buttons */}
          <div className="flex flex-wrap gap-1">
            {pricePresets.map((preset) => {
              const isSelected = filters.quickPrice === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleQuickPrice(preset.id, preset.min, preset.max)}
                  className={`px-2 py-1 rounded-lg border text-[10px] font-bold transition ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm font-black'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-amber-500/50 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Min / Max Inputs */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <span className="text-[10px] text-slate-400 block mb-0.5">Min (Rs.)</span>
              <input
                type="number"
                placeholder="0"
                value={filters.minPrice ?? ''}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    quickPrice: 'custom',
                    minPrice: e.target.value === '' ? null : Number(e.target.value),
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-amber-500 text-xs font-mono"
              />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block mb-0.5">Max (Rs.)</span>
              <input
                type="number"
                placeholder="Any"
                value={filters.maxPrice ?? ''}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    quickPrice: 'custom',
                    maxPrice: e.target.value === '' ? null : Number(e.target.value),
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-amber-500 text-xs font-mono"
              />
            </div>
          </div>
        </div>

        <div className="h-px bg-slate-100 dark:bg-slate-800/80" />

        {/* SECTION B: FILTER BY BRANDS */}
        {options.brands.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-black text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                Filter by Brands
              </h4>
              {filters.brand !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, brand: 'all' }))}
                  className="text-[10px] text-amber-500 font-bold hover:underline"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
              {options.brands.map(({ brand, count }) => {
                const isSelected = filters.brand.toLowerCase() === brand.toLowerCase();
                return (
                  <button
                    key={brand}
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        brand: isSelected ? 'all' : brand,
                      }))
                    }
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between transition ${
                      isSelected
                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/30'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center text-[9px] ${isSelected ? 'bg-amber-500 border-amber-500 text-slate-950 font-black' : 'border-slate-300 dark:border-slate-700'}`}>
                        {isSelected && '✓'}
                      </span>
                      <span>{brand}</span>
                    </div>
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* SECTION C: BOOK PAGES (If Stationery / Bundles / All) */}
        {isStationeryContext && options.pages.length > 0 && (
          <>
            <div className="h-px bg-slate-100 dark:bg-slate-800/80" />
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-black text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                  Book Pages (පිටු ගණන)
                </h4>
                {filters.pageCount !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, pageCount: 'all' }))}
                    className="text-[10px] text-amber-500 font-bold hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {options.pages.map(({ pages, count }) => {
                  const isSelected = filters.pageCount === pages;
                  return (
                    <button
                      key={pages}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          pageCount: isSelected ? 'all' : pages,
                        }))
                      }
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition flex items-center gap-1 ${
                        isSelected
                          ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-500/50'
                      }`}
                    >
                      <span>{pages}</span>
                      <span className="text-[10px] opacity-75">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* SECTION D: RULING STYLE (If Stationery) */}
        {isStationeryContext && options.rulings.length > 0 && (
          <>
            <div className="h-px bg-slate-100 dark:bg-slate-800/80" />
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-black text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                  Ruling Type (රූල් රටාව)
                </h4>
                {filters.ruling !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, ruling: 'all' }))}
                    className="text-[10px] text-amber-500 font-bold hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="space-y-1">
                {options.rulings.map(({ ruling, count }) => {
                  const isSelected = filters.ruling === ruling;
                  return (
                    <button
                      key={ruling}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          ruling: isSelected ? 'all' : ruling,
                        }))
                      }
                      className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between transition ${
                        isSelected
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/30'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span>{ruling}</span>
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* SECTION E: MOBILE RAM & STORAGE (If Mobile) */}
        {isMobileContext && (options.rams.length > 0 || options.storages.length > 0) && (
          <>
            <div className="h-px bg-slate-100 dark:bg-slate-800/80" />
            <div className="space-y-3">
              {options.rams.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="font-black text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                    RAM Memory
                  </h4>
                  <div className="flex flex-wrap gap-1">
                    {['4GB', '6GB', '8GB', '12GB'].map((ramVal) => {
                      const isSelected = filters.ram === ramVal;
                      return (
                        <button
                          key={ramVal}
                          type="button"
                          onClick={() =>
                            setFilters((prev) => ({
                              ...prev,
                              ram: isSelected ? 'all' : ramVal,
                            }))
                          }
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${
                            isSelected
                              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {ramVal}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {options.storages.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="font-black text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                    Storage
                  </h4>
                  <div className="flex flex-wrap gap-1">
                    {['64GB', '128GB', '256GB'].map((storageVal) => {
                      const isSelected = filters.storage === storageVal;
                      return (
                        <button
                          key={storageVal}
                          type="button"
                          onClick={() =>
                            setFilters((prev) => ({
                              ...prev,
                              storage: isSelected ? 'all' : storageVal,
                            }))
                          }
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${
                            isSelected
                              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {storageVal}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* SECTION F: AVAILABILITY & SPECIAL */}
        <div className="h-px bg-slate-100 dark:bg-slate-800/80" />
        <div className="space-y-2">
          <label className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.inStockOnly}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, inStockOnly: e.target.checked }))
              }
              className="rounded text-amber-500 focus:ring-0 w-3.5 h-3.5"
            />
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              In-Stock Only
            </span>
          </label>

          <label className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.discountOnly}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, discountOnly: e.target.checked }))
              }
              className="rounded text-amber-500 focus:ring-0 w-3.5 h-3.5"
            />
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Discounts Only
            </span>
          </label>

          {isMobileContext && (
            <label className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.snapPayOnly}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, snapPayOnly: e.target.checked }))
                }
                className="rounded text-amber-500 focus:ring-0 w-3.5 h-3.5"
              />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                SnapPay Easy Pay
              </span>
            </label>
          )}
        </div>

        {/* Results summary button */}
        <div className="pt-2">
          <div className="w-full py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-center font-bold text-xs text-slate-700 dark:text-slate-300">
            {matchedCount} Products Found
          </div>
        </div>
      </div>
    </aside>
  );
};
