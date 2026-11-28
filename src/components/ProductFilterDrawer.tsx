'use client';

import React from 'react';
import {
  XIcon,
  FilterIcon,
  CheckIcon,
  SparklesIcon,
  SmartphoneIcon,
  BookOpenIcon,
  LaptopIcon,
  ZapIcon,
} from './icons';
import {
  FilterState,
  getPricePresetsForCategory,
  getAvailableFilterOptions,
  countActiveFilters,
  INITIAL_FILTER_STATE,
} from '@/lib/filterUtils';
import { Product } from '@/types';

interface ProductFilterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  products: Product[];
  activeCategory: string;
  matchedCount: number;
}

export const ProductFilterDrawer: React.FC<ProductFilterDrawerProps> = ({
  isOpen,
  onClose,
  filters,
  setFilters,
  products,
  activeCategory,
  matchedCount,
}) => {
  if (!isOpen) return null;

  const options = getAvailableFilterOptions(products, activeCategory);
  const pricePresets = getPricePresetsForCategory(activeCategory);
  const activeCount = countActiveFilters(filters);

  const handleReset = () => {
    setFilters(INITIAL_FILTER_STATE);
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
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity animate-in fade-in"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-950/60 backdrop-blur">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center border border-cyan-500/20">
              <FilterIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>Filter Products</span>
                {activeCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-black">
                    {activeCount} Active
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                පෙරහන් මගින් ඉක්මනින් භාණ්ඩ සොයන්න
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeCount > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-bold text-rose-500 hover:text-rose-600 hover:underline px-2 py-1"
              >
                Reset All
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition"
              title="Close Filters"
            >
              <XIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Filter Options */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs text-slate-700 dark:text-slate-300">
          {/* 1. PRICE RANGE */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                💰 Price Range (මිල පරාසය)
              </h4>
              {(filters.minPrice !== null || filters.maxPrice !== null) && (
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      minPrice: null,
                      maxPrice: null,
                      quickPrice: 'all',
                    }))
                  }
                  className="text-[10px] text-cyan-600 dark:text-cyan-400 font-bold hover:underline"
                >
                  Clear Price
                </button>
              )}
            </div>

            {/* Quick Price Buttons */}
            <div className="flex flex-wrap gap-1.5">
              {pricePresets.map((preset) => {
                const isActive = filters.quickPrice === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleQuickPrice(preset.id, preset.min, preset.max)}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition ${
                      isActive
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-cyan-500/50 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Custom Min / Max Inputs */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">
                  Min (රු.)
                </label>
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
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-cyan-500 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-1">
                  Max (රු.)
                </label>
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
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-cyan-500 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          <div className="h-px bg-slate-200 dark:bg-slate-800/80" />

          {/* 2. BRANDS */}
          {options.brands.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                  🏷️ Brand (වෙළඳ නාමය)
                </h4>
                {filters.brand !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, brand: 'all' }))}
                    className="text-[10px] text-cyan-600 dark:text-cyan-400 font-bold hover:underline"
                  >
                    All Brands
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, brand: 'all' }))}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition flex items-center gap-1.5 ${
                    filters.brand === 'all'
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 border-cyan-400 shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-cyan-500/50 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>All Brands</span>
                  <span className="text-[10px] opacity-75">({options.totalProducts})</span>
                </button>

                {options.brands.map(({ brand, count }) => {
                  const isActive = filters.brand.toLowerCase() === brand.toLowerCase();
                  return (
                    <button
                      key={brand}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          brand: isActive ? 'all' : brand,
                        }))
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 border-cyan-400 shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-cyan-500/50 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span>{brand}</span>
                      <span className="text-[10px] opacity-75">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. STATIONERY: BOOK PAGES */}
          {isStationeryContext && options.pages.length > 0 && (
            <>
              <div className="h-px bg-slate-200 dark:bg-slate-800/80" />
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                    📄 Book Pages (පිටු ගණන)
                  </h4>
                  {filters.pageCount !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setFilters((prev) => ({ ...prev, pageCount: 'all' }))}
                      className="text-[10px] text-cyan-600 dark:text-cyan-400 font-bold hover:underline"
                    >
                      All Pages
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, pageCount: 'all' }))}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition ${
                      filters.pageCount === 'all'
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-cyan-500/50'
                    }`}
                  >
                    All Pages
                  </button>
                  {options.pages.map(({ pages, count }) => {
                    const isActive = filters.pageCount === pages;
                    return (
                      <button
                        key={pages}
                        type="button"
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            pageCount: isActive ? 'all' : pages,
                          }))
                        }
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition flex items-center gap-1.5 ${
                          isActive
                            ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm'
                            : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-cyan-500/50'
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

          {/* 4. STATIONERY: RULING TYPE */}
          {isStationeryContext && options.rulings.length > 0 && (
            <>
              <div className="h-px bg-slate-200 dark:bg-slate-800/80" />
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                    📏 Book Ruling (රූල් රටාව)
                  </h4>
                  {filters.ruling !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setFilters((prev) => ({ ...prev, ruling: 'all' }))}
                      className="text-[10px] text-cyan-600 dark:text-cyan-400 font-bold hover:underline"
                    >
                      All Rulings
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, ruling: 'all' }))}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition ${
                      filters.ruling === 'all'
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-cyan-500/50'
                    }`}
                  >
                    All Types
                  </button>
                  {options.rulings.map(({ ruling, count }) => {
                    const isActive = filters.ruling === ruling;
                    return (
                      <button
                        key={ruling}
                        type="button"
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            ruling: isActive ? 'all' : ruling,
                          }))
                        }
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition flex items-center gap-1.5 ${
                          isActive
                            ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm'
                            : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-cyan-500/50'
                        }`}
                      >
                        <span>{ruling}</span>
                        <span className="text-[10px] opacity-75">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* 5. MOBILES: RAM & STORAGE */}
          {isMobileContext && (options.rams.length > 0 || options.storages.length > 0) && (
            <>
              <div className="h-px bg-slate-200 dark:bg-slate-800/80" />
              <div className="space-y-4">
                {/* RAM */}
                {options.rams.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                        ⚡ RAM Memory
                      </h4>
                      {filters.ram !== 'all' && (
                        <button
                          type="button"
                          onClick={() => setFilters((prev) => ({ ...prev, ram: 'all' }))}
                          className="text-[10px] text-cyan-600 dark:text-cyan-400 font-bold hover:underline"
                        >
                          All RAM
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {['4GB', '6GB', '8GB', '12GB'].map((ramVal) => {
                        const isActive = filters.ram === ramVal;
                        return (
                          <button
                            key={ramVal}
                            type="button"
                            onClick={() =>
                              setFilters((prev) => ({
                                ...prev,
                                ram: isActive ? 'all' : ramVal,
                              }))
                            }
                            className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold transition ${
                              isActive
                                ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                                : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-cyan-500/50'
                            }`}
                          >
                            {ramVal}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Storage */}
                {options.storages.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                        💾 Internal Storage
                      </h4>
                      {filters.storage !== 'all' && (
                        <button
                          type="button"
                          onClick={() => setFilters((prev) => ({ ...prev, storage: 'all' }))}
                          className="text-[10px] text-cyan-600 dark:text-cyan-400 font-bold hover:underline"
                        >
                          All Storage
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {['64GB', '128GB', '256GB', '512GB'].map((storageVal) => {
                        const isActive = filters.storage === storageVal;
                        return (
                          <button
                            key={storageVal}
                            type="button"
                            onClick={() =>
                              setFilters((prev) => ({
                                ...prev,
                                storage: isActive ? 'all' : storageVal,
                              }))
                            }
                            className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold transition ${
                              isActive
                                ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                                : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-cyan-500/50'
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

          <div className="h-px bg-slate-200 dark:bg-slate-800/80" />

          {/* 6. SPECIAL FILTERS & STOCK */}
          <div className="space-y-2.5">
            <h4 className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
              ✨ Features & Availability
            </h4>

            <div className="space-y-2">
              <label className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.inStockOnly}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, inStockOnly: e.target.checked }))
                  }
                  className="rounded text-cyan-500 focus:ring-0 w-4 h-4"
                />
                <span className="font-semibold text-xs text-slate-800 dark:text-slate-200">
                  In-Stock Only (දැනට තොග ඇති භාණ්ඩ)
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.discountOnly}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, discountOnly: e.target.checked }))
                  }
                  className="rounded text-cyan-500 focus:ring-0 w-4 h-4"
                />
                <span className="font-semibold text-xs text-slate-800 dark:text-slate-200">
                  Discounted Deals (වට්ටම් සහිත භාණ්ඩ)
                </span>
              </label>

              {isMobileContext && (
                <label className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.snapPayOnly}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, snapPayOnly: e.target.checked }))
                    }
                    className="rounded text-cyan-500 focus:ring-0 w-4 h-4"
                  />
                  <span className="font-semibold text-xs text-slate-800 dark:text-slate-200">
                    SnapPay Installment Available (මාසික වාරික ක්‍රමයට)
                  </span>
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            disabled={activeCount === 0}
            className="px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-bold transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-xs shadow-lg shadow-cyan-500/25 transition flex items-center justify-center gap-2"
          >
            <span>Show {matchedCount} Products</span>
            <span>➔</span>
          </button>
        </div>
      </div>
    </div>
  );
};
