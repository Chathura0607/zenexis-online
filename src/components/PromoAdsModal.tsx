'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { PromoAd, PromoAdTheme, Product } from '@/types';
import { getProductDisplayImage, getCategoryFallbackImage, SHOP_CONFIG } from '@/lib/constants';
import { createWhatsAppUrl } from '@/lib/whatsapp';
import {
  XIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MegaphoneIcon,
  ShoppingCartIcon,
  WhatsAppIcon,
  CheckIcon,
  SparklesIcon,
} from './icons';
import { addToCart } from '@/lib/storage';

interface PromoAdsModalProps {
  isOpen: boolean;
  onClose: () => void;
  promoAds: PromoAd[];
  initialAdId?: string;
  products: Product[];
  onInspectProduct: (product: Product) => void;
  onInstantBuy: (product: Product) => void;
  onBrowseStoreFilter: (category: string, searchQuery?: string) => void;
}

const MODAL_THEME: Record<
  PromoAdTheme,
  { badge: string; accent: string; border: string; gradient: string }
> = {
  cyan: {
    badge: 'bg-cyan-500 text-slate-950',
    accent: 'text-cyan-600 dark:text-cyan-400',
    border: 'border-cyan-500/30',
    gradient: 'from-cyan-500/15 via-blue-500/10 to-transparent',
  },
  amber: {
    badge: 'bg-amber-500 text-slate-950',
    accent: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-500/30',
    gradient: 'from-amber-500/15 via-orange-500/10 to-transparent',
  },
  purple: {
    badge: 'bg-purple-600 text-white',
    accent: 'text-purple-600 dark:text-purple-400',
    border: 'border-purple-500/30',
    gradient: 'from-purple-500/15 via-indigo-500/10 to-transparent',
  },
  emerald: {
    badge: 'bg-emerald-500 text-slate-950',
    accent: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-500/30',
    gradient: 'from-emerald-500/15 via-teal-500/10 to-transparent',
  },
  rose: {
    badge: 'bg-rose-500 text-white',
    accent: 'text-rose-600 dark:text-rose-400',
    border: 'border-rose-500/30',
    gradient: 'from-rose-500/15 via-pink-500/10 to-transparent',
  },
};

export const PromoAdsModal: React.FC<PromoAdsModalProps> = ({
  isOpen,
  onClose,
  promoAds,
  initialAdId,
  products,
  onInspectProduct,
  onInstantBuy,
  onBrowseStoreFilter,
}) => {
  const activeAds = useMemo(
    () => promoAds.filter((ad) => ad.isActive !== false),
    [promoAds]
  );

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (initialAdId) {
      const idx = activeAds.findIndex((a) => a.id === initialAdId);
      setSelectedIdx(idx >= 0 ? idx : 0);
    } else {
      setSelectedIdx(0);
    }
  }, [isOpen, initialAdId, activeAds]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen || activeAds.length === 0) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        setSelectedIdx((prev) => (prev - 1 + activeAds.length) % activeAds.length);
      } else if (e.key === 'ArrowRight') {
        setSelectedIdx((prev) => (prev + 1) % activeAds.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeAds.length, onClose]);

  if (!isOpen || activeAds.length === 0) return null;

  const safeIdx = selectedIdx < activeAds.length ? selectedIdx : 0;
  const currentAd = activeAds[safeIdx];
  const theme = MODAL_THEME[currentAd.accentTheme || 'cyan'] || MODAL_THEME.cyan;

  // Match all linked products for this ad post
  const getLinkedProductsForAd = (ad: PromoAd): Product[] => {
    const matched: Product[] = [];
    const seen = new Set<string>();

    const pushProduct = (p?: Product) => {
      if (p && !seen.has(p.id)) {
        seen.add(p.id);
        matched.push(p);
      }
    };

    if (ad.linkedProductId) {
      pushProduct(products.find((p) => p.id === ad.linkedProductId));
    }
    if (ad.linkedProductIds) {
      ad.linkedProductIds.forEach((pid) => {
        pushProduct(products.find((p) => p.id === pid));
      });
    }

    // Fallback search match if fewer than 4 items linked explicitly
    if (matched.length < 4 && (ad.linkedSearchQuery || (ad.linkedCategory && ad.linkedCategory !== 'all'))) {
      const q = (ad.linkedSearchQuery || '').toLowerCase();
      products.forEach((p) => {
        if (matched.length >= 6) return;
        const catOk = !ad.linkedCategory || ad.linkedCategory === 'all' || p.category === ad.linkedCategory;
        const searchOk = !q || p.name.toLowerCase().includes(q) || p.tags.some((t) => t.toLowerCase().includes(q));
        if (catOk && searchOk) {
          pushProduct(p);
        }
      });
    }

    return matched;
  };

  const promotedItems = getLinkedProductsForAd(currentAd);
  const primaryItem = promotedItems[0];
  const mainPosterImage =
    currentAd.image ||
    (primaryItem ? getProductDisplayImage(primaryItem) : getCategoryFallbackImage(currentAd.linkedCategory || 'mobile'));

  const handleQuickCart = (product: Product) => {
    addToCart(product, 1);
    setAddedId(product.id);
    setTimeout(() => setAddedId(null), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div
        className="fixed inset-0"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-5xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/70 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-md shrink-0">
              <MegaphoneIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                  Zenexis Product Promo Posts
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-black shrink-0">
                  {safeIdx + 1} / {activeAds.length}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                ප්‍රවර්ධන දැන්වීම් සියල්ල මෙතනින් නරඹා භාණ්ඩ ඇණවුම් කරන්න
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition shrink-0"
            title="Close Promo Gallery"
            aria-label="Close"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Spotlight Ad Post Stage */}
          <div
            key={`spotlight-${currentAd.id}`}
            className={`animate-card-swap rounded-2xl sm:rounded-3xl bg-gradient-to-br ${theme.gradient} border ${theme.border} p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center relative`}
          >
            {/* Left: Large Poster Image */}
            <div className="lg:col-span-5 relative aspect-square rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-center shadow-lg overflow-hidden">
              {currentAd.badge && (
                <span
                  className={`absolute top-3 left-3 z-10 px-3 py-1 rounded-xl text-xs font-black shadow-md ${theme.badge}`}
                >
                  {currentAd.badge}
                </span>
              )}

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mainPosterImage}
                alt={currentAd.title}
                className="w-full h-full object-contain object-center"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = getCategoryFallbackImage(
                    currentAd.linkedCategory || 'mobile'
                  );
                }}
              />

              {/* Prev/Next Controls on Image */}
              {activeAds.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIdx((prev) => (prev - 1 + activeAds.length) % activeAds.length)
                    }
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-900/80 hover:bg-slate-950 text-white flex items-center justify-center shadow-lg transition active:scale-90"
                    title="Previous Ad"
                  >
                    <ChevronLeftIcon className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIdx((prev) => (prev + 1) % activeAds.length)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-900/80 hover:bg-slate-950 text-white flex items-center justify-center shadow-lg transition active:scale-90"
                    title="Next Ad"
                  >
                    <ChevronRightIcon className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Right: Ad Details & Promoted Products */}
            <div className="lg:col-span-7 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  <SparklesIcon className="w-3.5 h-3.5" />
                  <span>ZENEXIS OFFICIAL PROMO OFFER • AMBALANGODA</span>
                </div>

                <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight">
                  {currentAd.title}
                </h3>

                {currentAd.subtitle && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {currentAd.subtitle}
                  </p>
                )}

                {currentAd.highlightPrice && (
                  <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-bold uppercase">
                      Promo Offer:
                    </span>
                    <span className={`text-sm sm:text-base font-black ${theme.accent}`}>
                      {currentAd.highlightPrice}
                    </span>
                  </div>
                )}
              </div>

              {/* Action Buttons Bar */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {primaryItem && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onInstantBuy(primaryItem);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs shadow-md transition active:scale-95 flex items-center gap-1.5"
                    >
                      <span>⚡ Order Featured Item</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onInspectProduct(primaryItem);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs transition flex items-center gap-1.5"
                    >
                      <span>🔍 Full Specs</span>
                    </button>
                  </>
                )}

                {(currentAd.linkedCategory || currentAd.linkedSearchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onBrowseStoreFilter(
                        currentAd.linkedCategory || 'all',
                        currentAd.linkedSearchQuery
                      );
                    }}
                    className="px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 font-bold text-xs transition"
                  >
                    🛍️ Browse in Catalog →
                  </button>
                )}

                <a
                  href={createWhatsAppUrl(
                    SHOP_CONFIG.whatsappNumber,
                    `Hello Zenexis! I saw your promo ad "${currentAd.title}" (${currentAd.highlightPrice || ''}) and would like more details.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-bold text-xs transition flex items-center gap-1.5"
                >
                  <WhatsAppIcon className="w-4 h-4 fill-emerald-500" />
                  <span>Ask WhatsApp</span>
                </a>
              </div>

              {/* Linked Store Items Showcase */}
              {promotedItems.length > 0 && (
                <div className="pt-2 space-y-2">
                  <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Items Promoted in This Post ({promotedItems.length})
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                    {promotedItems.map((item) => {
                      const isAdded = addedId === item.id;
                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            onClose();
                            onInspectProduct(item);
                          }}
                          className="p-2.5 rounded-xl bg-white dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 flex items-center gap-2.5 cursor-pointer transition group shadow-sm"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={getProductDisplayImage(item)}
                            alt={item.name}
                            className="w-12 h-12 rounded-lg object-contain p-1 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <h5 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-cyan-600 dark:group-hover:text-cyan-400">
                              {item.name}
                            </h5>
                            <div className="flex items-baseline gap-1.5 mt-0.5">
                              <span className="text-xs font-black text-slate-900 dark:text-white">
                                Rs. {item.price.toLocaleString()}
                              </span>
                              {item.originalPrice && (
                                <span className="text-[10px] text-slate-400 line-through">
                                  Rs. {item.originalPrice.toLocaleString()}
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleQuickCart(item);
                            }}
                            disabled={!item.inStock}
                            className={`p-2 rounded-lg border text-xs font-bold transition shrink-0 ${
                              isAdded
                                ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                                : 'bg-slate-100 dark:bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-cyan-600 dark:text-cyan-400 border-slate-200 dark:border-slate-700'
                            }`}
                            title="Add to Cart"
                          >
                            {isAdded ? (
                              <CheckIcon className="w-3.5 h-3.5" />
                            ) : (
                              <ShoppingCartIcon className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ALL PROMO POSTS GALLERY (Browse all ads right here!) */}
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  All Active Promotional Posts ({activeAds.length})
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Select any promo card below to preview & shop featured deals
                </p>
              </div>
              <div className="hidden sm:flex items-center gap-1 text-[11px] text-slate-400">
                <span>Tip: Use ◀ ▶ arrow keys</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {activeAds.map((ad, idx) => {
                const isSelected = idx === safeIdx;
                const cardTheme = MODAL_THEME[ad.accentTheme || 'cyan'] || MODAL_THEME.cyan;
                return (
                  <button
                    key={ad.id}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`text-left rounded-2xl p-2.5 border transition-all duration-200 flex flex-col justify-between group ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/30 shadow-md -translate-y-0.5'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-cyan-500/40 hover:-translate-y-0.5'
                    }`}
                  >
                    <div className="space-y-2 w-full">
                      <div className="relative aspect-[4/3] rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-2 flex items-center justify-center overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={
                            ad.image ||
                            getCategoryFallbackImage(ad.linkedCategory || 'mobile')
                          }
                          alt={ad.title}
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                        />
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[9px] font-black">
                            Viewing
                          </span>
                        )}
                      </div>

                      <div className="space-y-0.5">
                        {ad.badge && (
                          <span className="text-[9px] font-black text-slate-500 dark:text-slate-400 block truncate">
                            {ad.badge}
                          </span>
                        )}
                        <h5 className="text-[11px] font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                          {ad.title}
                        </h5>
                      </div>
                    </div>

                    {ad.highlightPrice && (
                      <p className={`text-[10px] font-black mt-1.5 truncate ${cardTheme.accent}`}>
                        {ad.highlightPrice}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
