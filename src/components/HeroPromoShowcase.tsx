'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { PromoAd, PromoAdTheme, Product } from '@/types';
import { getProductDisplayImage, getCategoryFallbackImage } from '@/lib/constants';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  MegaphoneIcon,
  SparklesIcon,
} from './icons';

interface HeroPromoShowcaseProps {
  promoAds: PromoAd[];
  products: Product[];
  isModalOpen?: boolean;
  onSelectCategoryAndScroll: (category: string, searchQuery?: string) => void;
  onOpenAllAdsModal: (selectedAdId?: string) => void;
  onOpenProductDetails: (product: Product) => void;
}

const THEME_STYLES: Record<
  PromoAdTheme,
  {
    bg: string;
    badgeBg: string;
    border: string;
    priceColor: string;
    btnGradient: string;
  }
> = {
  cyan: {
    bg: 'from-cyan-500/15 via-blue-500/10 to-slate-50 dark:from-cyan-950/60 dark:via-slate-900 dark:to-slate-950',
    badgeBg: 'bg-cyan-500 text-slate-950',
    border: 'border-cyan-500/30',
    priceColor: 'text-cyan-600 dark:text-cyan-400',
    btnGradient: 'from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950',
  },
  amber: {
    bg: 'from-amber-500/15 via-orange-500/10 to-slate-50 dark:from-amber-950/50 dark:via-slate-900 dark:to-slate-950',
    badgeBg: 'bg-amber-500 text-slate-950',
    border: 'border-amber-500/30',
    priceColor: 'text-amber-600 dark:text-amber-400',
    btnGradient: 'from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950',
  },
  purple: {
    bg: 'from-purple-500/15 via-indigo-500/10 to-slate-50 dark:from-purple-950/50 dark:via-slate-900 dark:to-slate-950',
    badgeBg: 'bg-purple-600 text-white',
    border: 'border-purple-500/30',
    priceColor: 'text-purple-600 dark:text-purple-400',
    btnGradient: 'from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white',
  },
  emerald: {
    bg: 'from-emerald-500/15 via-teal-500/10 to-slate-50 dark:from-emerald-950/50 dark:via-slate-900 dark:to-slate-950',
    badgeBg: 'bg-emerald-500 text-slate-950',
    border: 'border-emerald-500/30',
    priceColor: 'text-emerald-600 dark:text-emerald-400',
    btnGradient: 'from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950',
  },
  rose: {
    bg: 'from-rose-500/15 via-pink-500/10 to-slate-50 dark:from-rose-950/50 dark:via-slate-900 dark:to-slate-950',
    badgeBg: 'bg-rose-500 text-white',
    border: 'border-rose-500/30',
    priceColor: 'text-rose-600 dark:text-rose-400',
    btnGradient: 'from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 text-white',
  },
};

export const HeroPromoShowcase: React.FC<HeroPromoShowcaseProps> = ({
  promoAds,
  products,
  isModalOpen = false,
  onSelectCategoryAndScroll,
  onOpenAllAdsModal,
}) => {
  const activeAds = useMemo(
    () => promoAds.filter((ad) => ad.isActive !== false),
    [promoAds]
  );

  // Slide 0 = Zenexis Showroom Hub, Slides 1..N = Active Promo Ads
  const totalSlides = 1 + activeAds.length;
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Keep slideIndex safe if ads list shrinks
  const safeIndex = slideIndex < totalSlides ? slideIndex : 0;

  // Auto-rotate between Showroom Hub & Promo Ads every 4.8 seconds
  useEffect(() => {
    if (isPaused || isModalOpen || totalSlides <= 1) return;
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % totalSlides);
    }, 4800);
    return () => clearInterval(timer);
  }, [isPaused, isModalOpen, totalSlides]);

  const goToPrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSlideIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const goToNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSlideIndex((prev) => (prev + 1) % totalSlides);
  };

  const isShowroomSlide = safeIndex === 0;
  const currentAd: PromoAd | null =
    !isShowroomSlide && activeAds[safeIndex - 1] ? activeAds[safeIndex - 1] : null;

  // Resolve primary linked product for live price/image enrichment
  const resolvePrimaryProduct = (ad: PromoAd): Product | undefined => {
    if (ad.linkedProductId) {
      const match = products.find((p) => p.id === ad.linkedProductId);
      if (match) return match;
    }
    if (ad.linkedProductIds && ad.linkedProductIds.length > 0) {
      for (const pid of ad.linkedProductIds) {
        const match = products.find((p) => p.id === pid);
        if (match) return match;
      }
    }
    return undefined;
  };

  const resolveLinkedThumbnails = (ad: PromoAd): Product[] => {
    if (!ad.linkedProductIds || ad.linkedProductIds.length === 0) return [];
    return ad.linkedProductIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p))
      .slice(0, 3);
  };

  const theme = currentAd
    ? THEME_STYLES[currentAd.accentTheme || 'cyan'] || THEME_STYLES.cyan
    : THEME_STYLES.cyan;

  const primaryProduct = currentAd ? resolvePrimaryProduct(currentAd) : undefined;
  const displayPosterImage =
    currentAd?.image ||
    (primaryProduct ? getProductDisplayImage(primaryProduct) : '');
  const linkedThumbnails = currentAd ? resolveLinkedThumbnails(currentAd) : [];

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative rounded-2xl sm:rounded-3xl bg-white dark:bg-gradient-to-br dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden"
    >
      {/* Card Header: Showroom & Promo Switcher Tabs */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1.5 min-w-0">
          {/* Showroom Tab */}
          <button
            type="button"
            onClick={() => setSlideIndex(0)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all shrink-0 ${
              isShowroomSlide
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-sm font-black'
                : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <span className="w-4 h-4 rounded bg-slate-950/15 flex items-center justify-center font-black text-[10px]">
              Z
            </span>
            <span>Showroom</span>
          </button>

          {/* Product Promo Ads Tab */}
          {activeAds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (!isShowroomSlide) {
                  onOpenAllAdsModal(currentAd?.id);
                } else {
                  setSlideIndex(1);
                }
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all shrink-0 ${
                !isShowroomSlide
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-sm font-black'
                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20'
              }`}
              title={!isShowroomSlide ? 'Click to view all Promo Ads' : 'Switch to Promo Ads'}
            >
              <MegaphoneIcon className="w-3.5 h-3.5" />
              <span>Promo Ads</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${
                  !isShowroomSlide
                    ? 'bg-slate-950 text-amber-300'
                    : 'bg-amber-500 text-slate-950'
                }`}
              >
                {activeAds.length}
              </span>
            </button>
          )}
        </div>

        {/* Right Controls: Hours Badge + Prev / Next Arrows */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="hidden xl:inline-flex px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
            Open 8AM - 8:30PM
          </span>

          {totalSlides > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={goToPrev}
                className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition active:scale-90"
                title="Previous slide"
                aria-label="Previous slide"
              >
                <ChevronLeftIcon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={goToNext}
                className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition active:scale-90"
                title="Next slide"
                aria-label="Next slide"
              >
                <ChevronRightIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* SLIDE BODY */}
      <div className="pt-2.5 min-h-[268px] flex flex-col justify-between">
        {isShowroomSlide ? (
          /* SLIDE 0: ZENEXIS SHOWROOM HIGHLIGHTS (Exact Screenshot 2 Feature Set) */
          <div key="slide-showroom" className="animate-card-swap space-y-2 text-xs">
            <div className="flex items-center justify-between px-1 pb-0.5">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-xs">
                  Zenexis Showroom Highlights
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Ambalangoda (Near Bus Stand) • Same-Day Dispatch
                </p>
              </div>
              {activeAds.length > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenAllAdsModal(activeAds[0]?.id)}
                  className="text-[10px] font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
                >
                  <SparklesIcon className="w-3 h-3" />
                  <span>See Promo Ads →</span>
                </button>
              )}
            </div>

            <Link
              href="/school-season"
              className="p-2.5 bg-slate-50 dark:bg-slate-950/60 hover:bg-amber-500/10 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between transition-all hover:translate-x-0.5 group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-base shrink-0">🎒</span>
                <div className="min-w-0">
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs group-hover:text-amber-500 transition-colors truncate">
                    School Booklist Pre-Order
                  </h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    Upload paper list photo • Skip queue
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-500 text-slate-950 rounded shrink-0 ml-2">
                Try AI Scan
              </span>
            </Link>

            <Link
              href="/resources"
              className="p-2.5 bg-slate-50 dark:bg-slate-950/60 hover:bg-purple-500/10 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between transition-all hover:translate-x-0.5 group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-base shrink-0">📚</span>
                <div className="min-w-0">
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs group-hover:text-purple-400 transition-colors truncate">
                    Free Study Papers & Kids Sheets
                  </h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    6-11 Term tests, O/L notes, coloring sheets
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-600 text-white rounded shrink-0 ml-2">
                100% Free
              </span>
            </Link>

            <button
              type="button"
              onClick={() => onSelectCategoryAndScroll('computer')}
              className="w-full text-left p-2.5 bg-slate-50 dark:bg-slate-950/60 hover:bg-cyan-500/10 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between transition-all hover:translate-x-0.5 group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-base shrink-0">💻</span>
                <div className="min-w-0">
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs group-hover:text-cyan-400 transition-colors truncate">
                    Computer & Peripherals
                  </h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    Mice, Keyboards, Flash Drives
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 shrink-0 ml-2 group-hover:translate-x-0.5 transition-transform">
                View Items →
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectCategoryAndScroll('mobile')}
              className="w-full text-left p-2.5 bg-slate-50 dark:bg-slate-950/60 hover:bg-emerald-500/10 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between transition-all hover:translate-x-0.5 group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-base shrink-0">📱</span>
                <div className="min-w-0">
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs group-hover:text-emerald-400 transition-colors truncate">
                    Smartphones & Accessories
                  </h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    Fast Chargers, Cables, Phones
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0 ml-2">
                TRCSL Approved
              </span>
            </button>
          </div>
        ) : currentAd ? (
          /* SLIDE 1..N: PROMOTIONAL PRODUCT AD POST CARD (Click to view ALL ads!) */
          <div
            key={`slide-ad-${currentAd.id}`}
            onClick={() => onOpenAllAdsModal(currentAd.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenAllAdsModal(currentAd.id);
              }
            }}
            className={`animate-card-swap group relative flex-1 rounded-2xl bg-gradient-to-br ${theme.bg} border ${theme.border} p-3 sm:p-3.5 cursor-pointer transition-all hover:shadow-lg flex flex-col justify-between overflow-hidden`}
            title="Click to inspect all promotional product posts & buy!"
          >
            {/* Top Badge & View All Promos Action */}
            <div className="flex items-center justify-between gap-2 mb-2">
              {currentAd.badge ? (
                <span
                  className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black tracking-wide shadow-sm ${theme.badgeBg}`}
                >
                  {currentAd.badge}
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black bg-cyan-500 text-slate-950">
                  FEATURED PROMO
                </span>
              )}

              <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 bg-white/80 dark:bg-slate-900/80 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 group-hover:border-amber-500/50 transition-colors">
                Tap to View All {activeAds.length} Ads ↗
              </span>
            </div>

            {/* Middle Content: Ad Visual + Copy */}
            <div className="grid grid-cols-12 gap-3 items-center flex-1">
              {/* Poster Image Box (Uncropped object-contain) */}
              <div className="col-span-5 relative aspect-square rounded-xl bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-2 flex items-center justify-center shadow-md overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    displayPosterImage ||
                    getCategoryFallbackImage(currentAd.linkedCategory || 'mobile')
                  }
                  alt={currentAd.title}
                  className="w-full h-full object-contain object-center group-hover:scale-108 transition-transform duration-500"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = getCategoryFallbackImage(
                      currentAd.linkedCategory || 'mobile'
                    );
                  }}
                />
                {linkedThumbnails.length > 1 && (
                  <div className="absolute bottom-1 right-1 flex -space-x-1.5">
                    {linkedThumbnails.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        className="w-5 h-5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden p-0.5 shadow"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getProductDisplayImage(item)}
                          alt={item.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Ad Headline, Caption & Price */}
              <div className="col-span-7 space-y-1.5 min-w-0">
                <h3 className="font-black text-slate-900 dark:text-white text-sm sm:text-base leading-snug line-clamp-2 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                  {currentAd.title}
                </h3>

                {currentAd.subtitle && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                    {currentAd.subtitle}
                  </p>
                )}

                {currentAd.highlightPrice && (
                  <p className={`text-xs sm:text-sm font-black pt-0.5 ${theme.priceColor}`}>
                    {currentAd.highlightPrice}
                  </p>
                )}
              </div>
            </div>

            {/* Bottom Call to Action Strip */}
            <div className="mt-3 pt-2 border-t border-slate-200/70 dark:border-slate-800/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 font-semibold truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="truncate">
                  {linkedThumbnails.length > 0
                    ? `${linkedThumbnails.length} Store Items Featured`
                    : 'Click to explore offer'}
                </span>
              </div>

              <span
                className={`px-3 py-1.5 rounded-xl bg-gradient-to-r ${theme.btnGradient} font-black text-[11px] shadow-sm shrink-0 flex items-center gap-1 animate-shimmer-sheen`}
              >
                <span>{currentAd.ctaText || 'View Offer'}</span>
                <span className="group-hover:translate-x-0.5 transition-transform">➔</span>
              </span>
            </div>
          </div>
        ) : null}

        {/* Bottom Slide Dots & All-Ads Trigger */}
        <div className="flex items-center justify-between gap-2 pt-2.5 mt-1">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {Array.from({ length: totalSlides }).map((_, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    isActive
                      ? idx === 0
                        ? 'w-6 bg-cyan-500'
                        : 'w-6 bg-amber-500'
                      : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                  }`}
                  title={idx === 0 ? 'Showroom Highlights' : activeAds[idx - 1]?.title || `Promo ${idx}`}
                  aria-label={`Go to slide ${idx + 1}`}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isPaused && (
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                Paused
              </span>
            )}
            {activeAds.length > 0 && (
              <button
                type="button"
                onClick={() => onOpenAllAdsModal(currentAd?.id || activeAds[0]?.id)}
                className="text-[11px] font-extrabold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1"
              >
                <span>All Promos ({activeAds.length})</span>
                <span>↗</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
