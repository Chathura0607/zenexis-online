'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ShoppingCartIcon,
  SearchIcon,
  BellIcon,
  WhatsAppIcon,
  PackageIcon,
  SunIcon,
  MoonIcon,
  UserIcon,
  HeartIcon,
  DownloadIcon,
} from './icons';
import { SHOP_CONFIG } from '@/lib/constants';
import {
  getStoredCart,
  getStoredNotifications,
  getLoggedInCustomer,
  getSavedTheme,
  saveTheme,
  getWishlist,
} from '@/lib/storage';
import { createWhatsAppUrl } from '@/lib/whatsapp';
import { CustomerProfile } from '@/types';

interface NavbarProps {
  onOpenCart: () => void;
  onOpenNotifications: () => void;
  onOpenAuth?: () => void;
  onOpenProfile?: () => void;
  onOpenWishlist?: () => void;
  wishlistActive?: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeCategory?: string;
  setActiveCategory?: (cat: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenCart,
  onOpenNotifications,
  onOpenAuth,
  onOpenProfile,
  onOpenWishlist,
  wishlistActive,
  searchQuery,
  setSearchQuery,
}) => {
  const [cartCount, setCartCount] = useState(0);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const updateState = () => {
    const cart = getStoredCart();
    setCartCount(cart.reduce((sum, item) => sum + item.quantity, 0));

    const notifs = getStoredNotifications();
    setUnreadNotifs(notifs.filter((n) => !n.read).length);

    setWishlistCount(getWishlist().length);
    setCustomer(getLoggedInCustomer());
    setTheme(getSavedTheme());
  };

  useEffect(() => {
    updateState();
    window.addEventListener('zenexis_cart_updated', updateState);
    window.addEventListener('zenexis_notifs_updated', updateState);
    window.addEventListener('zenexis_customer_updated', updateState);
    window.addEventListener('zenexis_theme_updated', updateState);
    window.addEventListener('zenexis_wishlist_updated', updateState);
    return () => {
      window.removeEventListener('zenexis_cart_updated', updateState);
      window.removeEventListener('zenexis_notifs_updated', updateState);
      window.removeEventListener('zenexis_customer_updated', updateState);
      window.removeEventListener('zenexis_theme_updated', updateState);
      window.removeEventListener('zenexis_wishlist_updated', updateState);
    };
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    saveTheme(next);
  };

  const whatsappGeneralUrl = createWhatsAppUrl(
    SHOP_CONFIG.whatsappNumber,
    'Hello Zenexis (Ambalangoda)! I would like to inquire about your products.'
  );

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-white/90 dark:bg-slate-950/85 border-b border-slate-200 dark:border-slate-800/80 transition-colors shadow-sm">
      {/* Top Promotional Announcement Banner */}
      <div className="bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 animate-gradient-flow px-3 py-1.5 text-xs font-medium text-white text-center flex items-center justify-center gap-2 overflow-hidden shadow-inner">
        <span className="hidden sm:inline">🎒 <strong>School Season Special:</strong> 10% OFF on all Booklist packages! | </span>
        <span className="inline">🚚 <strong>Island-wide Cash on Delivery</strong> | 🏪 Ambalangoda</span>
        <span className="hidden md:inline">| 📞 WhatsApp: <strong>{SHOP_CONFIG.phone}</strong></span>
      </div>

      {/* Main Navbar */}
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2.5 sm:gap-3.5">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
            <div className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/25 group-hover:scale-105 group-hover:rotate-3 transition-all duration-300">
              <span className="text-lg sm:text-2xl font-black text-slate-950 tracking-tighter">Z</span>
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full border-2 border-white dark:border-slate-950 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-lg sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                  ZENEXIS
                </span>
                <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-500 border border-cyan-500/20">
                  Online
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 hidden sm:block truncate">
                Ambalangoda, Sri Lanka
              </p>
            </div>
          </Link>

          {/* Search Bar (Desktop & Tablet with Smooth Moving Placeholder Text) */}
          <div className="hidden md:flex flex-1 min-w-[200px] lg:min-w-[260px] max-w-xl relative mx-1 lg:mx-3">
            <div className="relative w-full group">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                placeholder={isSearchFocused ? 'Type product name, brand, or specs...' : ''}
                aria-label="Search products"
                className="w-full pl-10 pr-12 py-2.5 bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/25 transition-all shadow-inner"
              />
              <SearchIcon className="w-4 h-4 text-slate-400 group-focus-within:text-cyan-500 transition-colors absolute left-3.5 top-3 pointer-events-none" />

              {/* Animated Sliding Marquee Text when Empty & Unfocused */}
              {!searchQuery && !isSearchFocused && (
                <div className="search-marquee-viewport absolute left-10 right-4 inset-y-0 flex items-center overflow-hidden pointer-events-none select-none">
                  <span className="animate-search-glide text-xs sm:text-sm text-slate-400 dark:text-slate-500 font-medium pr-2">
                    Search Samsung phones, Atlas books, mice, keyboards, fast chargers & gift items...
                  </span>
                </div>
              )}

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-2.5 text-xs font-bold text-slate-400 hover:text-slate-700 dark:hover:text-white transition"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-1 sm:gap-1.5 xl:gap-2 shrink-0">
            {/* Free Study Hub & Kids Sheets Link */}
            <Link
              href="/resources"
              className="hidden lg:flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 border border-purple-500/30 text-xs font-semibold transition-all hover:-translate-y-0.5 active:scale-95"
              title="Free Term Test Papers & Notes"
            >
              <span>📚</span>
              <span className="hidden 2xl:inline">Free Papers & Notes</span>
              <span className="2xl:hidden">Study Hub</span>
              <span className="text-[9px] px-1.5 py-0.2 bg-purple-500 text-white rounded-full font-bold">
                FREE
              </span>
            </Link>

            {/* School Season Special Link */}
            <Link
              href="/school-season"
              className="hidden xl:flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 dark:text-amber-400 border border-amber-500/30 text-xs font-semibold transition-all hover:-translate-y-0.5 active:scale-95"
              title="Upload School Booklist"
            >
              <span>🎒</span>
              <span>School List</span>
              <span className="text-[9px] px-1.5 py-0.2 bg-amber-400 text-slate-950 rounded-full font-bold">
                -10%
              </span>
            </Link>

            {/* Track Orders Link */}
            <Link
              href="/track"
              className="hidden sm:flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 text-xs font-medium transition-all hover:-translate-y-0.5 active:scale-95"
              title="Track Order"
            >
              <PackageIcon className="w-4 h-4 text-cyan-500" />
              <span className="hidden lg:inline">Track</span>
            </Link>

            {/* Install / Download App Quick Action */}
            <button
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('zenexis_open_install_prompt'));
                }
              }}
              className="hidden lg:flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 border border-cyan-500/30 text-xs font-semibold transition-all hover:-translate-y-0.5 active:scale-95"
              title="Download & Install Zenexis App on Phone or PC"
            >
              <DownloadIcon className="w-4 h-4 text-cyan-500" />
              <span className="hidden 2xl:inline">Install App</span>
              <span className="2xl:hidden">App</span>
            </button>

            {/* WhatsApp Quick Chat */}
            <a
              href={whatsappGeneralUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:flex items-center gap-1.5 p-2 xl:px-2.5 xl:py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30 text-xs font-semibold transition-all hover:-translate-y-0.5 active:scale-95"
              title="Chat with Zenexis on WhatsApp (0701120945)"
            >
              <WhatsAppIcon className="w-4 h-4 fill-emerald-500 dark:fill-emerald-400" />
              <span className="hidden 2xl:inline">0701120945</span>
            </a>

            {/* Theme Toggle Button (Dark / Light Mode) */}
            <button
              onClick={toggleTheme}
              className="p-2 sm:p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 transition-all hover:-translate-y-0.5 active:scale-95"
              title={`Switch to ${theme === 'dark' ? 'Light (Normal)' : 'Dark'} Mode`}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <SunIcon className="w-4 h-4 text-amber-400" />
              ) : (
                <MoonIcon className="w-4 h-4 text-indigo-500" />
              )}
            </button>

            {/* Wishlist Heart Button */}
            <button
              onClick={onOpenWishlist}
              className={`relative p-2 sm:p-2.5 rounded-xl border transition-all hover:-translate-y-0.5 active:scale-95 ${
                wishlistActive
                  ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
                  : 'bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-rose-500'
              }`}
              aria-label="Wishlist"
              title="Saved Wishlist"
            >
              <HeartIcon className="w-4 h-4" filled={wishlistCount > 0} />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white font-black text-[9px] flex items-center justify-center shadow">
                  {wishlistCount}
                </span>
              )}
            </button>

            {/* Notification Bell */}
            <button
              onClick={onOpenNotifications}
              className="relative p-2 sm:p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 transition-all hover:-translate-y-0.5 active:scale-95"
              aria-label="Notifications"
            >
              <BellIcon className="w-4 h-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-cyan-500 text-slate-950 font-black text-[9px] flex items-center justify-center animate-bounce">
                  {unreadNotifs}
                </span>
              )}
            </button>

            {/* Customer Account Button */}
            {customer ? (
              <button
                onClick={onOpenProfile}
                className="flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-xs font-bold text-cyan-600 dark:text-cyan-400 transition-all hover:-translate-y-0.5 active:scale-95"
                title="View My Profile & Orders"
              >
                {customer.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={customer.avatar}
                    alt={customer.name}
                    className="w-6 h-6 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-lg bg-cyan-500 text-slate-950 flex items-center justify-center font-black text-[11px]">
                    {customer.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden xl:inline max-w-[80px] truncate">{customer.name.split(' ')[0]}</span>
              </button>
            ) : (
              <button
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 text-xs font-bold transition-all hover:-translate-y-0.5 active:scale-95"
                title="Sign In / Register"
              >
                <UserIcon className="w-4 h-4 text-cyan-500" />
                <span className="hidden xl:inline">Sign In</span>
              </button>
            )}

            {/* Desktop Cart Button (Mobile uses thumb-friendly MobileBottomNav) */}
            <button
              onClick={onOpenCart}
              className="hidden sm:flex relative items-center gap-2 px-3 sm:px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-xs sm:text-sm shadow-md shadow-cyan-500/20 transition-all hover:-translate-y-0.5 active:scale-95 animate-shimmer-sheen group"
            >
              <ShoppingCartIcon className="w-4 h-4 text-slate-950" />
              <span>Cart</span>
              {cartCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-slate-950 text-cyan-400 text-[10px] flex items-center justify-center font-black">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar with Smooth Moving Placeholder */}
        <div className="md:hidden pb-2.5">
          <div className="relative w-full group">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              placeholder={isSearchFocused ? 'Type product name or brand...' : ''}
              aria-label="Search products"
              className="w-full pl-9 pr-12 py-2.5 bg-slate-100/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/25 transition-all shadow-inner"
            />
            <SearchIcon className="w-4 h-4 text-slate-400 group-focus-within:text-cyan-500 transition-colors absolute left-3 top-3 pointer-events-none" />

            {!searchQuery && !isSearchFocused && (
              <div className="search-marquee-viewport absolute left-9 right-4 inset-y-0 flex items-center overflow-hidden pointer-events-none select-none">
                <span className="animate-search-glide text-xs text-slate-400 dark:text-slate-500 font-medium pr-2">
                  Search Samsung phones, Atlas books, mice, keyboards, chargers...
                </span>
              </div>
            )}

            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
