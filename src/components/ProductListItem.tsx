'use client';

import React, { useState, useEffect } from 'react';
import { Product } from '@/types';
import {
  ShoppingCartIcon,
  WhatsAppIcon,
  StarIcon,
  CheckIcon,
  HeartIcon,
  SparklesIcon,
} from './icons';
import {
  addToCart,
  toggleWishlist,
  isInWishlist,
  addRecentlyViewed,
} from '@/lib/storage';
import { generateDirectWhatsAppQueryUrl } from '@/lib/whatsapp';
import { getProductDisplayImage, getCategoryFallbackImage } from '@/lib/constants';

interface ProductListItemProps {
  product: Product;
  onOpenDetails: (product: Product) => void;
  onInstantBuy?: (product: Product) => void;
}

export const ProductListItem: React.FC<ProductListItemProps> = ({
  product,
  onOpenDetails,
  onInstantBuy,
}) => {
  const [added, setAdded] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);

  useEffect(() => {
    setIsFavorited(isInWishlist(product.id));
    const handleWishlistChange = () => {
      setIsFavorited(isInWishlist(product.id));
    };
    window.addEventListener('zenexis_wishlist_updated', handleWishlistChange);
    return () => window.removeEventListener('zenexis_wishlist_updated', handleWishlistChange);
  }, [product.id]);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const handleInstantBuyClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onInstantBuy) {
      onInstantBuy(product);
    } else {
      addToCart(product, 1);
    }
  };

  const handleCardClick = () => {
    addRecentlyViewed(product.id);
    onOpenDetails(product);
  };

  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const whatsappUrl = generateDirectWhatsAppQueryUrl(product.name);

  return (
    <div
      onClick={handleCardClick}
      id={`product-list-${product.id}`}
      className="group relative bg-white dark:bg-slate-900/70 hover:bg-slate-50 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800/80 hover:border-cyan-500/50 rounded-2xl sm:rounded-3xl p-3 sm:p-4 transition-all duration-300 flex flex-col sm:flex-row gap-3 sm:gap-5 shadow-sm hover:-translate-y-0.5 hover:shadow-xl hover:shadow-cyan-500/10 cursor-pointer overflow-hidden items-center sm:items-stretch"
    >
      {/* Product Image Box */}
      <div className="relative w-full sm:w-40 md:w-48 aspect-square sm:aspect-auto rounded-xl sm:rounded-2xl overflow-hidden bg-white dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800/60 flex items-center justify-center p-2.5 sm:p-3 shrink-0">
        {/* Discount / Category Badge */}
        <div className="absolute top-2 left-2 z-10 pointer-events-none">
          {discountPercent > 0 ? (
            <span className="px-1.5 py-0.5 rounded-md bg-red-500/90 text-white font-black text-[9px] sm:text-[10px] tracking-wide shadow-md">
              -{discountPercent}% OFF
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/90 text-cyan-700 dark:text-cyan-400 font-bold text-[9px] sm:text-[10px] border border-slate-200 dark:border-slate-700">
              {product.category.replace('_', ' ')}
            </span>
          )}
        </div>

        {/* Wishlist Heart Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const nowFav = toggleWishlist(product.id);
            setIsFavorited(nowFav);
          }}
          className={`absolute top-2 right-2 z-20 p-1.5 rounded-lg sm:rounded-xl backdrop-blur-md transition-all duration-200 ${
            isFavorited
              ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30 scale-105'
              : 'bg-white/80 dark:bg-slate-900/80 text-slate-400 hover:text-rose-500 border border-slate-200/80 dark:border-slate-800'
          }`}
          title={isFavorited ? 'Remove from Wishlist' : 'Add to Wishlist'}
        >
          <HeartIcon className="w-3.5 h-3.5" filled={isFavorited} />
        </button>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={getProductDisplayImage(product)}
          alt={product.name}
          className="w-full h-full object-contain object-center group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).src = getCategoryFallbackImage(product.category);
          }}
        />
      </div>

      {/* Middle Details Box */}
      <div className="flex-1 flex flex-col justify-between min-w-0 w-full">
        <div className="space-y-1">
          {/* Rating & Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] uppercase font-extrabold tracking-wider text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
              {product.category.replace('_', ' ')}
            </span>

            {product.reviewsCount && product.reviewsCount > 0 ? (
              <div className="flex items-center gap-1">
                <div className="flex text-amber-400">
                  <StarIcon className="w-3.5 h-3.5 fill-amber-400" />
                </div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {product.rating}
                </span>
                <span className="text-[10px] text-slate-400">
                  ({product.reviewsCount})
                </span>
              </div>
            ) : (
              <span className="text-[10px] text-slate-400">0 reviews</span>
            )}

            {product.isSchoolSeason && (
              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                School Pack
              </span>
            )}

            {product.inStock ? (
              product.stockCount <= 5 ? (
                <span className="text-[10px] font-bold text-amber-500 flex items-center gap-1 animate-pulse">
                  ⚡ Only {product.stockCount} left
                </span>
              ) : (
                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  In Stock
                </span>
              )
            ) : (
              <span className="text-[10px] font-semibold text-rose-500">
                Out of Stock
              </span>
            )}
          </div>

          {/* Product Title */}
          <h3 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base leading-snug group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
            {product.name}
          </h3>

          {/* Sinhala Subtitle */}
          {product.nameSi && (
            <p className="text-xs text-slate-500 dark:text-slate-400 font-light">
              {product.nameSi}
            </p>
          )}

          {/* Specs Snippet / Highlights */}
          {product.specs && Object.keys(product.specs).length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1.5">
              {Object.entries(product.specs)
                .slice(0, 4)
                .map(([key, value]) => (
                  <span
                    key={key}
                    className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60"
                  >
                    <strong className="text-slate-700 dark:text-slate-200">{key}:</strong>{' '}
                    {value}
                  </span>
                ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed pt-1">
              {product.description}
            </p>
          )}
        </div>

        {/* Bottom tags */}
        {product.tags && product.tags.length > 0 && (
          <div className="hidden md:flex flex-wrap gap-1 pt-2">
            {product.tags.slice(0, 5).map((t, i) => (
              <span
                key={i}
                className="text-[9px] text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
              >
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Right Pricing & Actions Box */}
      <div className="w-full sm:w-48 lg:w-56 shrink-0 sm:border-l sm:border-slate-200 sm:dark:border-slate-800/80 sm:pl-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-200 dark:border-slate-800/80 flex flex-col justify-between">
        <div>
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
            Cash / Direct Price
          </span>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              Rs. {product.price.toLocaleString()}
            </span>
            {product.originalPrice && (
              <span className="text-xs text-slate-400 line-through">
                Rs. {product.originalPrice.toLocaleString()}
              </span>
            )}
          </div>
          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
            ✓ Islandwide Cash on Delivery
          </p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-1.5 pt-3">
          <button
            type="button"
            onClick={handleInstantBuyClick}
            disabled={!product.inStock}
            className={`w-full py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 shadow-md ${
              !product.inStock
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed shadow-none'
                : 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 shadow-amber-500/25 active:scale-95'
            }`}
          >
            <span>⚡</span>
            <span>Order Now</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!product.inStock}
              className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 border ${
                !product.inStock
                  ? 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-400 cursor-not-allowed'
                  : added
                  ? 'bg-emerald-500 text-slate-950 border-emerald-500 font-black'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/90 dark:hover:bg-slate-700/90 text-cyan-600 dark:text-cyan-400 border-slate-200 dark:border-slate-700/80 active:scale-95'
              }`}
            >
              {added ? (
                <>
                  <CheckIcon className="w-3.5 h-3.5" />
                  <span>Added!</span>
                </>
              ) : (
                <>
                  <ShoppingCartIcon className="w-3.5 h-3.5" />
                  <span>Add to Cart</span>
                </>
              )}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="p-1.5 px-2 rounded-xl text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 transition flex items-center justify-center gap-1 shrink-0 active:scale-95"
              title="Ask about this item on WhatsApp"
            >
              <WhatsAppIcon className="w-4 h-4 fill-emerald-500" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
