'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  SparklesIcon,
  ShoppingBagIcon,
  TruckIcon,
  ShieldCheckIcon,
  MapPinIcon,
  PhoneIcon,
  WhatsAppIcon,
  ClockIcon,
  LaptopIcon,
  BookOpenIcon,
  SmartphoneIcon,
  ZapIcon,
  FilterIcon,
  CheckIcon,
  HeartIcon,
  GridIcon,
  ListIcon,
} from '@/components/icons';
import { Navbar } from '@/components/Navbar';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { ProductCard } from '@/components/ProductCard';
import { ProductListItem } from '@/components/ProductListItem';
import { DesktopFilterSidebar } from '@/components/DesktopFilterSidebar';
import { ProductDetailModal } from '@/components/ProductDetailModal';
import { CartDrawer } from '@/components/CartDrawer';
import { ProductFilterDrawer } from '@/components/ProductFilterDrawer';
import { NotificationModal } from '@/components/NotificationModal';
import { OrderSuccessModal } from '@/components/OrderSuccessModal';
import { AIChatModal } from '@/components/AIChatModal';
import { AuthModal } from '@/components/AuthModal';
import { CustomerProfileDrawer } from '@/components/CustomerProfileDrawer';
import { Product, Order, CustomerProfile } from '@/types';
import {
  getStoredProducts,
  getLoggedInCustomer,
  getSavedTheme,
  applyTheme,
  syncProductsWithFirestore,
  getWishlist,
  getRecentlyViewed,
  addToCart,
} from '@/lib/storage';
import { CATEGORIES, SHOP_CONFIG } from '@/lib/constants';
import { createWhatsAppUrl } from '@/lib/whatsapp';
import {
  FilterState,
  INITIAL_FILTER_STATE,
  matchesFilters,
  countActiveFilters,
  getAvailableFilterOptions,
  getPricePresetsForCategory,
} from '@/lib/filterUtils';

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price_low' | 'price_high' | 'rating'>('featured');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [isSyncing, setIsSyncing] = useState(true);
  const [isWishlistActive, setIsWishlistActive] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [isHeroVisible, setIsHeroVisible] = useState(true);

  // Advanced Category & Search Filter State
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTER_STATE);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  // Catalog View Mode & Display Limit (Grid vs List like Atlas MyShop)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [itemsPerPage, setItemsPerPage] = useState<number>(24);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);

  // Modals state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isNotifsOpen, setIsNotifsOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const loadProducts = () => {
    setProducts(getStoredProducts());
    setCustomer(getLoggedInCustomer());
    setWishlistIds(getWishlist());
    setRecentlyViewedIds(getRecentlyViewed());
  };

  const handleInstantBuy = (product: Product) => {
    addToCart(product, 1);
    setIsCartOpen(true);
  };

  const scrollToCatalogDirect = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    const el = document.getElementById('catalog');
    if (el) {
      const navHeight = 90;
      const targetPos = el.getBoundingClientRect().top + window.pageYOffset - navHeight;
      window.scrollTo({ top: targetPos, behavior: 'smooth' });
    }
  };

  const toggleHero = () => {
    setIsHeroVisible((prev) => {
      const next = !prev;
      try {
        if (!next) {
          sessionStorage.setItem('zenexis_hero_dismissed', 'true');
        } else {
          sessionStorage.removeItem('zenexis_hero_dismissed');
        }
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    // If opened on dedicated admin domain (e.g. zenexis-admin.vercel.app or admin.zenexis.lk)
    if (typeof window !== 'undefined') {
      const host = window.location.hostname.toLowerCase();
      if (host.startsWith('zenexis-admin') || host.startsWith('admin.')) {
        window.location.replace('/admin');
        return;
      }
    }

    // Apply saved theme preference on load
    applyTheme(getSavedTheme());
    loadProducts();

    try {
      if (sessionStorage.getItem('zenexis_hero_dismissed') === 'true') {
        setIsHeroVisible(false);
      }
      const savedView = localStorage.getItem('zenexis_catalog_view_mode');
      if (savedView === 'grid' || savedView === 'list') {
        setViewMode(savedView);
      }
      const savedSidebar = localStorage.getItem('zenexis_desktop_sidebar_open');
      if (savedSidebar !== null) {
        setIsDesktopSidebarOpen(savedSidebar === 'true');
      }
    } catch {}

    // Auto-scroll to catalog logic (Smooth glide to products)
    let userHasScrolled = false;
    const onUserScroll = () => {
      if (window.scrollY > 40) {
        userHasScrolled = true;
      }
    };
    window.addEventListener('scroll', onUserScroll, { passive: true });

    // 1. If URL already has #catalog, scroll immediately
    if (window.location.hash === '#catalog') {
      const hashTimer = setTimeout(scrollToCatalogDirect, 180);
      return () => {
        clearTimeout(hashTimer);
        window.removeEventListener('scroll', onUserScroll);
      };
    }

    // 2. Smooth auto-scroll after 2.4s if user is still idle at the very top of the page
    const autoScrollTimer = setTimeout(() => {
      if (!userHasScrolled && window.scrollY < 30) {
        scrollToCatalogDirect();
      }
    }, 2400);

    // Trigger Firestore cloud sync for live POS products
    syncProductsWithFirestore()
      .then((synced) => {
        if (synced && synced.length > 0) {
          setProducts(synced);
        }
      })
      .finally(() => {
        setIsSyncing(false);
      });

    const handleCustUpdate = () => setCustomer(getLoggedInCustomer());
    const handleWishlistUpdate = () => setWishlistIds(getWishlist());
    const handleRecentUpdate = () => setRecentlyViewedIds(getRecentlyViewed());

    window.addEventListener('zenexis_products_updated', loadProducts);
    window.addEventListener('zenexis_customer_updated', handleCustUpdate);
    window.addEventListener('zenexis_wishlist_updated', handleWishlistUpdate);
    window.addEventListener('zenexis_recently_viewed_updated', handleRecentUpdate);

    return () => {
      clearTimeout(autoScrollTimer);
      window.removeEventListener('scroll', onUserScroll);
      window.removeEventListener('zenexis_products_updated', loadProducts);
      window.removeEventListener('zenexis_customer_updated', handleCustUpdate);
      window.removeEventListener('zenexis_wishlist_updated', handleWishlistUpdate);
      window.removeEventListener('zenexis_recently_viewed_updated', handleRecentUpdate);
    };
  }, []);

  // Filter products using category, search query, wishlist and multi-faceted criteria
  const filteredProducts = products
    .filter((p) => {
      if (isWishlistActive && !wishlistIds.includes(p.id)) {
        return false;
      }
      const matchesCategory = activeCategory === 'all' || p.category === activeCategory;
      const matchesSearch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.nameSi && p.nameSi.toLowerCase().includes(searchQuery.toLowerCase())) ||
        p.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStock = !inStockOnly || p.inStock;
      const matchesCustomFilters = matchesFilters(p, filters);
      return matchesCategory && matchesSearch && matchesStock && matchesCustomFilters;
    })
    .sort((a, b) => {
      if (sortBy === 'price_low') return a.price - b.price;
      if (sortBy === 'price_high') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
    });

  const currentFilterOptions = getAvailableFilterOptions(products, activeCategory);
  const activeFilterCount = countActiveFilters(filters) + (inStockOnly ? 1 : 0);
  const categoryPricePresets = getPricePresetsForCategory(activeCategory);

  const handleViewModeChange = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    try {
      localStorage.setItem('zenexis_catalog_view_mode', mode);
    } catch {}
  };

  const toggleDesktopSidebar = () => {
    setIsDesktopSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('zenexis_desktop_sidebar_open', String(next));
      } catch {}
      return next;
    });
  };

  const displayedProducts =
    itemsPerPage === -1
      ? filteredProducts
      : filteredProducts.slice(0, itemsPerPage);

  const recentlyViewedProducts = recentlyViewedIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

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

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col selection:bg-cyan-500 selection:text-slate-950 pb-24 sm:pb-0 transition-colors">
      {/* Navbar */}
      <Navbar
        onOpenCart={() => setIsCartOpen(true)}
        onOpenNotifications={() => setIsNotifsOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenWishlist={() => setIsWishlistActive(!isWishlistActive)}
        wishlistActive={isWishlistActive}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
      />

      <main className="flex-1">
        {/* HERO SECTION (Collapsible & Compact E-Commerce Banner) */}
        {!isHeroVisible ? (
          <div className="bg-slate-100/90 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 py-2.5 px-4 backdrop-blur-md">
            <div className="max-w-[1600px] mx-auto flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-semibold">Zenexis Showroom Ambalangoda</span>
                <span className="text-slate-400 dark:text-slate-500 hidden sm:inline">• Live Store Inventory Catalog</span>
              </div>
              <button
                onClick={toggleHero}
                className="text-cyan-600 dark:text-cyan-400 font-bold hover:underline flex items-center gap-1 text-[11px]"
              >
                <span>Show Store Intro ▾</span>
              </button>
            </div>
          </div>
        ) : (
          <section className="relative overflow-hidden py-4 sm:py-7 bg-gradient-to-b from-cyan-50/50 via-slate-50 to-white dark:from-slate-900/70 dark:via-[#070b14] dark:to-[#070b14] border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
            {/* Background Tech Glows */}
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
                {/* Left Column */}
                <div className="lg:col-span-7 space-y-3 sm:space-y-4 text-center lg:text-left">
                  {/* Location Pill & Hide Banner Toggle */}
                  <div className="flex items-center justify-center lg:justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-cyan-500/30 text-cyan-600 dark:text-cyan-400 text-[11px] sm:text-xs font-semibold backdrop-blur-md shadow-sm">
                      <MapPinIcon className="w-3.5 h-3.5 text-cyan-500" />
                      <span>Zenexis Showroom • Ambalangoda</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    </div>

                    <button
                      onClick={toggleHero}
                      className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-200/80 dark:bg-slate-800/80 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-medium transition"
                      title="Hide intro banner to view products directly"
                    >
                      <span>✕ Hide Banner</span>
                    </button>
                  </div>

                  {/* Main Heading */}
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                    Your Smart Store for{' '}
                    <span className="bg-gradient-to-r from-cyan-500 via-teal-400 to-blue-600 bg-clip-text text-transparent">
                      Tech & School
                    </span>{' '}
                    Supplies
                  </h1>

                  {/* Description */}
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                    Genuine Computer Accessories, Keypad & Smartphones, Complete Stationery, and Unique Gift Items with <strong>Island-wide Cash on Delivery</strong>.
                  </p>

                  {/* Badges Bar */}
                  <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap items-center justify-center lg:justify-start sm:gap-2.5 pt-0.5 text-[10px] sm:text-xs">
                    <div className="flex items-center justify-center gap-1 px-2 py-1 bg-white dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-slate-700 dark:text-slate-300">
                      <TruckIcon className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                      <span className="truncate">Island-wide COD</span>
                    </div>
                    <div className="flex items-center justify-center gap-1 px-2 py-1 bg-white dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-slate-700 dark:text-slate-300">
                      <ShieldCheckIcon className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="truncate">TRCSL Genuine</span>
                    </div>
                    <div className="flex items-center justify-center gap-1 px-2 py-1 bg-white dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-slate-700 dark:text-slate-300">
                      <ClockIcon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate">Store Pickup</span>
                    </div>
                  </div>

                  {/* CTA Buttons */}
                  <div className="grid grid-cols-2 sm:flex sm:flex-row items-center justify-center lg:justify-start gap-2 pt-1">
                    <button
                      onClick={scrollToCatalogDirect}
                      className="w-full sm:w-auto px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-lg shadow-cyan-500/20 transition transform active:scale-95 flex items-center justify-center gap-1.5"
                    >
                      <ShoppingBagIcon className="w-4 h-4 text-slate-950 shrink-0" />
                      <span>Browse Products ↓</span>
                    </button>

                    <Link
                      href="/school-season"
                      className="w-full sm:w-auto px-4 sm:px-6 py-2.5 sm:py-3 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/30 font-black text-xs sm:text-sm rounded-xl transition flex items-center justify-center gap-1.5 active:scale-95"
                    >
                      <span>🎒 School List</span>
                      <span className="text-[9px] px-1.5 py-0.2 bg-amber-400 text-slate-950 rounded font-bold">
                        -10%
                      </span>
                    </Link>

                    <a
                      href={createWhatsAppUrl(SHOP_CONFIG.whatsappNumber, 'Hello Zenexis! I want to inquire about your products.')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="col-span-2 sm:col-span-1 w-full sm:w-auto px-3.5 sm:px-4 py-2 sm:py-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5"
                    >
                      <WhatsAppIcon className="w-4 h-4 fill-emerald-500 shrink-0" />
                      <span>WhatsApp 0701120945</span>
                    </a>
                  </div>
                </div>

                {/* Right Column: Hero Highlight Card (Desktop Only - Compact & Category-Driven) */}
                <div className="hidden lg:block lg:col-span-5 relative">
                  <div className="relative rounded-2xl bg-white dark:bg-gradient-to-br dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-4 shadow-xl overflow-hidden transition-colors">
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center font-black text-slate-950 text-base shadow">
                          Z
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 dark:text-white text-xs">Zenexis Showroom</h3>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">Ambalangoda (Near Bus Stand)</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                        Open 8AM - 8:30PM
                      </span>
                    </div>

                    {/* Highlights Grid */}
                    <div className="py-2.5 space-y-2 text-xs">
                      <Link
                        href="/school-season"
                        className="p-2.5 bg-slate-50 dark:bg-slate-950/60 hover:bg-amber-500/10 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between transition group"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-base">🎒</span>
                          <div>
                            <h4 className="font-bold text-slate-900 dark:text-white text-xs group-hover:text-amber-500">School Booklist Pre-Order</h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">Upload paper list photo • Skip queue</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-500 text-slate-950 rounded">
                          Try AI Scan
                        </span>
                      </Link>

                      <Link
                        href="/resources"
                        className="p-2.5 bg-slate-50 dark:bg-slate-950/60 hover:bg-purple-500/10 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between transition group"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-base">📚</span>
                          <div>
                            <h4 className="font-bold text-slate-900 dark:text-white text-xs group-hover:text-purple-400">Free Study Papers & Kids Sheets</h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">6-11 Term tests, O/L notes, coloring sheets</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-600 text-white rounded">
                          100% Free
                        </span>
                      </Link>

                      <button
                        onClick={() => {
                          setActiveCategory('computer_accessories');
                          scrollToCatalogDirect();
                        }}
                        className="w-full text-left p-2.5 bg-slate-50 dark:bg-slate-950/60 hover:bg-cyan-500/10 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between transition group"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-base">💻</span>
                          <div>
                            <h4 className="font-bold text-slate-900 dark:text-white text-xs group-hover:text-cyan-400">Computer & Peripherals</h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">Mice, Keyboards, Flash Drives</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400">
                          View Items →
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          setActiveCategory('phones_mobiles');
                          scrollToCatalogDirect();
                        }}
                        className="w-full text-left p-2.5 bg-slate-50 dark:bg-slate-950/60 hover:bg-emerald-500/10 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between transition group"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-base">📱</span>
                          <div>
                            <h4 className="font-bold text-slate-900 dark:text-white text-xs group-hover:text-emerald-400">Smartphones & Accessories</h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">Fast Chargers, Cables, Phones</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                          TRCSL Approved
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SCHOOL SEASON PROMO BANNER (Compact Single-Row Strip) */}
        <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 mt-3 relative z-20">
          <div className="relative rounded-2xl bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-600/15 border border-amber-500/30 px-4 py-2.5 backdrop-blur-xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 text-center sm:text-left">
              <span className="text-lg shrink-0">🎒</span>
              <div>
                <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  School Season Special: <strong className="text-amber-500">10% OFF</strong> on Booklist Packages!
                </span>
                <span className="hidden md:inline text-xs text-slate-500 dark:text-slate-400 ml-2">
                  Avoid shop crowds in Ambalangoda. Upload your handwritten list photo & pick up packed.
                </span>
              </div>
            </div>
            <Link
              href="/school-season"
              className="px-3.5 py-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-xs rounded-xl shadow transition transform active:scale-95 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>Upload List</span>
              <span>➔</span>
            </Link>
          </div>
        </section>

        {/* FREE STUDY & KIDS HUB PROMO STRIP */}
        <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 mt-2.5 relative z-20">
          <div className="relative rounded-2xl bg-gradient-to-r from-purple-500/15 via-indigo-500/10 to-purple-600/15 border border-purple-500/30 px-4 py-2.5 backdrop-blur-xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 text-center sm:text-left">
              <span className="text-lg shrink-0">📚</span>
              <div>
                <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  Zenexis Free Learning Hub: <strong className="text-purple-600 dark:text-purple-400">100% Free</strong> Term Papers, O/L & A/L Short Notes & Kids Coloring Sheets!
                </span>
                <span className="hidden md:inline text-xs text-slate-500 dark:text-slate-400 ml-2">
                  Grade 6-11 past papers with answers, printable preschool sheets & revision guides.
                </span>
              </div>
            </div>
            <Link
              href="/resources"
              className="px-3.5 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow transition transform active:scale-95 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>Explore Free Hub</span>
              <span>➔</span>
            </Link>
          </div>
        </section>

        {/* PRODUCT CATALOG SECTION */}
        <section id="catalog" className="pt-4 sm:pt-6 pb-12 sm:pb-16 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 text-xs font-bold mb-2 border border-cyan-500/20">
                <SparklesIcon className="w-3.5 h-3.5" />
                <span>Featured Inventory</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                Explore Available Products
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                {products.length > 0
                  ? `Showing ${displayedProducts.length} of ${filteredProducts.length} verified products ready for pickup or island-wide delivery.`
                  : 'Genuine computer accessories, complete stationery, mobiles & unique gift items in Ambalangoda.'}
              </p>
            </div>
          </div>

          {/* Wishlist Active Filter Banner */}
          {isWishlistActive && (
            <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-500 flex items-center justify-center">
                  <HeartIcon className="w-5 h-5" filled />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Your Saved Wishlist ({wishlistIds.length} {wishlistIds.length === 1 ? 'item' : 'items'})
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Products you bookmarked for later. Click the heart on any card to remove.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsWishlistActive(false)}
                className="px-4 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 transition whitespace-nowrap"
              >
                ✕ View All Products
              </button>
            </div>
          )}

          {/* Categories Horizontal Selector (Universal Top Bar across Desktop & Mobile) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-4 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  setActiveCategory(cat.id);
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
                className={`px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs font-bold transition flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 shadow-sm dark:shadow-none active:scale-95 ${
                  activeCategory === cat.id
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/20'
                    : 'bg-white dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                }`}
              >
                {getCategoryIcon(cat.id)}
                <span>{cat.name}</span>
              </button>
            ))}
          </div>

          {/* Collapsed Left Floating Sidebar Tab (When desktop sidebar is scrolled/closed to the left) */}
          {!isDesktopSidebarOpen && (
            <button
              type="button"
              onClick={toggleDesktopSidebar}
              className="hidden lg:flex fixed left-0 top-1/2 -translate-y-1/2 z-40 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 font-black text-xs py-3.5 px-2.5 rounded-r-2xl shadow-2xl shadow-amber-500/30 items-center gap-2 transition-all hover:pl-3.5 group cursor-pointer border border-amber-400/80 border-l-0"
              title="Open Filters Sidebar (පෙරහන් විවෘත කරන්න)"
            >
              <FilterIcon className="w-4 h-4 text-slate-950" />
              <span className="[writing-mode:vertical-lr] rotate-180 uppercase tracking-widest text-[11px] font-black text-slate-950">
                Filters
              </span>
              {activeFilterCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-slate-950 text-amber-300 text-[10px] flex items-center justify-center font-bold">
                  {activeFilterCount}
                </span>
              )}
            </button>
          )}

          {/* Quick Smart Filters Bar for Mobile & Compact Screens */}
          <div className="lg:hidden mb-4">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar">
              {/* Filter Drawer Trigger Pill */}
              <button
                type="button"
                onClick={() => setIsFilterDrawerOpen(true)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 shrink-0 border ${
                  activeFilterCount > 0
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-amber-500/50'
                }`}
              >
                <FilterIcon className="w-3.5 h-3.5" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-slate-950 text-amber-300 text-[10px] flex items-center justify-center font-bold">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 shrink-0 mx-0.5" />

              {/* Quick Brand Pills */}
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, brand: 'all' }))}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 border ${
                  filters.brand === 'all'
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 border-transparent shadow-sm'
                    : 'bg-white dark:bg-slate-900/80 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                }`}
              >
                All Brands
              </button>

              {currentFilterOptions.brands.slice(0, 8).map(({ brand, count }) => {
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
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 border flex items-center gap-1 ${
                      isSelected
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 border-amber-400 shadow-sm font-black'
                        : 'bg-white dark:bg-slate-900/80 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-amber-500/40'
                    }`}
                  >
                    <span>{brand}</span>
                    <span className="text-[10px] opacity-70">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SIDE-BY-SIDE DESKTOP LAYOUT (Atlas MyShop Style Left Sidebar + Main Products) */}
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Desktop Left Sidebar (Collapsible with smooth animation) */}
            {isDesktopSidebarOpen && (
              <div className="hidden lg:block sticky top-24 self-start animate-in slide-in-from-left duration-300 shrink-0">
                <DesktopFilterSidebar
                  products={products}
                  activeCategory={activeCategory}
                  setActiveCategory={setActiveCategory}
                  filters={filters}
                  setFilters={setFilters}
                  matchedCount={filteredProducts.length}
                  onCollapse={toggleDesktopSidebar}
                />
              </div>
            )}

            {/* Main Products Area */}
            <div className="flex-1 min-w-0 w-full space-y-4">
              {/* Product Toolbar (View Switcher, Items Count, Sort, In-Stock, Toggle Sidebar) */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-3.5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                {/* Left side: Results Count, Mobile Filter Button, Desktop Sidebar Toggle */}
                <div className="flex items-center gap-2.5 flex-wrap">
                  {/* Desktop Sidebar Toggle Button */}
                  <button
                    type="button"
                    onClick={toggleDesktopSidebar}
                    className={`hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
                      isDesktopSidebarOpen
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                        : 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 border-amber-400 font-black shadow-sm'
                    }`}
                    title={isDesktopSidebarOpen ? 'Hide Filters Sidebar (වමට සඟවන්න)' : 'Show Filters Sidebar (පෙරහන් පෙන්වන්න)'}
                  >
                    <span>{isDesktopSidebarOpen ? '◀ Hide Filters' : '▶ Show Filters'}</span>
                    {!isDesktopSidebarOpen && activeFilterCount > 0 && (
                      <span className="w-4 h-4 rounded-full bg-slate-950 text-amber-300 text-[10px] flex items-center justify-center font-bold">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>

                  {/* Mobile Filter Button */}
                  <button
                    type="button"
                    onClick={() => setIsFilterDrawerOpen(true)}
                    className={`lg:hidden px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border ${
                      activeFilterCount > 0
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-black'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <FilterIcon className="w-3.5 h-3.5" />
                    <span>Filter</span>
                    {activeFilterCount > 0 && (
                      <span className="w-4 h-4 rounded-full bg-slate-950 text-amber-300 text-[10px] flex items-center justify-center font-bold">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>

                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Showing <strong className="text-amber-600 dark:text-amber-400">{displayedProducts.length}</strong> of{' '}
                    <strong>{filteredProducts.length}</strong> products
                  </span>
                </div>

                {/* Right side: Show items, Grid/List view switcher, In-Stock & Sort Dropdown */}
                <div className="flex items-center gap-2.5 flex-wrap self-end sm:self-auto">
                  {/* Show items per page (Atlas MyShop style: Show 12 / 24 / 48 / All) */}
                  <div className="hidden md:flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-slate-600 dark:text-slate-300 mr-1">Show:</span>
                    {[12, 24, 48, -1].map((count) => {
                      const isSelected = itemsPerPage === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setItemsPerPage(count)}
                          className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-bold transition ${
                            isSelected
                              ? 'bg-amber-500 text-slate-950 font-black'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {count === -1 ? 'All' : count}
                        </button>
                      );
                    })}
                  </div>

                  <div className="hidden md:block w-px h-4 bg-slate-200 dark:bg-slate-800" />

                  {/* Grid vs List View Switcher Buttons (Atlas MyShop Style) */}
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700/80">
                    <button
                      type="button"
                      onClick={() => handleViewModeChange('grid')}
                      className={`p-1.5 rounded-lg transition ${
                        viewMode === 'grid'
                          ? 'bg-white dark:bg-slate-900 text-amber-500 dark:text-amber-400 shadow-sm font-bold'
                          : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                      }`}
                      title="Grid View (සමචතුරස්‍ර දසුන)"
                    >
                      <GridIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleViewModeChange('list')}
                      className={`p-1.5 rounded-lg transition ${
                        viewMode === 'list'
                          ? 'bg-white dark:bg-slate-900 text-amber-500 dark:text-amber-400 shadow-sm font-bold'
                          : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                      }`}
                      title="List View (ලැයිස්තු දසුන)"
                    >
                      <ListIcon className="w-4 h-4" />
                    </button>
                  </div>

                  {/* In-Stock Only */}
                  <label className="text-xs text-slate-700 dark:text-slate-400 flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={(e) => setInStockOnly(e.target.checked)}
                      className="rounded text-amber-500 focus:ring-0 w-3.5 h-3.5"
                    />
                    <span className="hidden sm:inline">In-Stock</span>
                  </label>

                  {/* Sort Dropdown */}
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="featured">Featured First</option>
                    <option value="price_low">Price: Low to High</option>
                    <option value="price_high">Price: High to Low</option>
                    <option value="rating">Top Rated</option>
                  </select>
                </div>
              </div>

              {/* Active Applied Filters Strip */}
              {activeFilterCount > 0 && (
                <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs animate-in fade-in">
                  <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-300">
                    Active Filters:
                  </span>

                  {filters.brand !== 'all' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-900 dark:text-amber-200 font-bold border border-amber-500/40">
                      <span>Brand: {filters.brand}</span>
                      <button
                        type="button"
                        onClick={() => setFilters((p) => ({ ...p, brand: 'all' }))}
                        className="hover:text-red-500 ml-0.5"
                        title="Remove Brand filter"
                      >
                        ✕
                      </button>
                    </span>
                  )}

                  {filters.pageCount !== 'all' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-900 dark:text-amber-200 font-bold border border-amber-500/40">
                      <span>Pages: {filters.pageCount}</span>
                      <button
                        type="button"
                        onClick={() => setFilters((p) => ({ ...p, pageCount: 'all' }))}
                        className="hover:text-red-500 ml-0.5"
                        title="Remove Page filter"
                      >
                        ✕
                      </button>
                    </span>
                  )}

                  {filters.ruling !== 'all' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-900 dark:text-amber-200 font-bold border border-amber-500/40">
                      <span>Ruling: {filters.ruling}</span>
                      <button
                        type="button"
                        onClick={() => setFilters((p) => ({ ...p, ruling: 'all' }))}
                        className="hover:text-red-500 ml-0.5"
                        title="Remove Ruling filter"
                      >
                        ✕
                      </button>
                    </span>
                  )}

                  {filters.ram !== 'all' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-900 dark:text-amber-200 font-bold border border-amber-500/40">
                      <span>RAM: {filters.ram}</span>
                      <button
                        type="button"
                        onClick={() => setFilters((p) => ({ ...p, ram: 'all' }))}
                        className="hover:text-red-500 ml-0.5"
                        title="Remove RAM filter"
                      >
                        ✕
                      </button>
                    </span>
                  )}

                  {filters.storage !== 'all' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-900 dark:text-amber-200 font-bold border border-amber-500/40">
                      <span>Storage: {filters.storage}</span>
                      <button
                        type="button"
                        onClick={() => setFilters((p) => ({ ...p, storage: 'all' }))}
                        className="hover:text-red-500 ml-0.5"
                        title="Remove Storage filter"
                      >
                        ✕
                      </button>
                    </span>
                  )}

                  {(filters.minPrice !== null || filters.maxPrice !== null) && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-900 dark:text-amber-200 font-bold border border-amber-500/40">
                      <span>
                        Price: Rs. {filters.minPrice?.toLocaleString() ?? 0} -{' '}
                        {filters.maxPrice ? `Rs. ${filters.maxPrice.toLocaleString()}` : 'Any'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setFilters((p) => ({
                            ...p,
                            minPrice: null,
                            maxPrice: null,
                            quickPrice: 'all',
                          }))
                        }
                        className="hover:text-red-500 ml-0.5"
                        title="Remove Price filter"
                      >
                        ✕
                      </button>
                    </span>
                  )}

                  {filters.discountOnly && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/15 text-red-700 dark:text-red-300 font-bold border border-red-500/30">
                      <span>Discounts Only</span>
                      <button
                        type="button"
                        onClick={() => setFilters((p) => ({ ...p, discountOnly: false }))}
                        className="hover:text-red-500 ml-0.5"
                      >
                        ✕
                      </button>
                    </span>
                  )}

                  {filters.snapPayOnly && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/30">
                      <span>SnapPay Installments</span>
                      <button
                        type="button"
                        onClick={() => setFilters((p) => ({ ...p, snapPayOnly: false }))}
                        className="hover:text-red-500 ml-0.5"
                      >
                        ✕
                      </button>
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setFilters(INITIAL_FILTER_STATE);
                      setInStockOnly(false);
                    }}
                    className="text-[11px] font-bold text-rose-500 hover:text-rose-600 hover:underline ml-auto"
                  >
                    Clear All Filters ✕
                  </button>
                </div>
              )}

              {/* Product Content: Grid View OR List View */}
              {isSyncing ? (
                <div className={viewMode === 'grid' ? "grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4" : "space-y-3"}>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <div
                      key={i}
                      className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3 sm:p-4 space-y-3 animate-pulse"
                    >
                      <div className="w-full aspect-square bg-slate-200 dark:bg-slate-800 rounded-xl" />
                      <div className="h-3.5 bg-slate-200 dark:bg-slate-800 rounded-md w-3/4" />
                      <div className="h-3 bg-slate-100 dark:bg-slate-800/60 rounded-md w-1/2" />
                      <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-xl w-full mt-2" />
                    </div>
                  ))}
                </div>
              ) : products.length === 0 ? (
                <div className="text-center py-16 px-4 bg-white dark:bg-slate-900/40 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none space-y-4 max-w-lg mx-auto">
                  <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mx-auto border border-cyan-500/20">
                    <ShoppingBagIcon className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      New Stock Arriving Soon!
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      අලුත් තොග ළඟදීම පැමිණේ...
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
                    We are currently updating our Ambalangoda showroom catalog with the latest computer items, cables, and stationery. Looking for a specific item today? Message us directly on WhatsApp!
                  </p>
                  <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
                    <a
                      href={createWhatsAppUrl(SHOP_CONFIG.whatsappNumber, 'Hi Zenexis, I want to inquire about available products and stock at your Ambalangoda showroom.')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-2xl shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2"
                    >
                      <WhatsAppIcon className="w-4 h-4 fill-slate-950" />
                      <span>Inquire via WhatsApp</span>
                    </a>
                    <Link
                      href="/school-season"
                      className="px-5 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs rounded-2xl border border-slate-200 dark:border-slate-700 transition flex items-center justify-center gap-2"
                    >
                      <span>🎒</span>
                      <span>School Booklist Hub</span>
                    </Link>
                  </div>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="text-center py-16 bg-white dark:bg-slate-900/40 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none space-y-4 px-4 max-w-xl mx-auto">
                  {activeCategory === 'school_bundles' ? (
                    <>
                      <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-3xl">
                        📚
                      </div>
                      <h3 className="text-lg font-black text-slate-900 dark:text-white">
                        Looking for Complete School Booklists?
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        We prepare complete school booklist packs for Grade 1 through A/L with an exclusive 10% School Season discount! You can upload your handwritten booklist or select your grade package.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        <Link
                          href="/school-season"
                          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 transition flex items-center gap-2"
                        >
                          <span>🎒 Upload School Booklist</span>
                        </Link>
                        <button
                          onClick={() => setActiveCategory('stationery')}
                          className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition"
                        >
                          Browse School & Stationery
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <ShoppingBagIcon className="w-12 h-12 mx-auto text-slate-400 dark:text-slate-600 opacity-60" />
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">No products matched your search.</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Try clearing some filters or ask our team on WhatsApp if we have it in Ambalangoda!
                      </p>
                      <button
                        onClick={() => {
                          setSearchQuery('');
                          setActiveCategory('all');
                          setInStockOnly(false);
                          setFilters(INITIAL_FILTER_STATE);
                        }}
                        className="px-4 py-2 bg-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow transition hover:bg-amber-400"
                      >
                        Reset All Filters
                      </button>
                    </>
                  )}
                </div>
              ) : viewMode === 'grid' ? (
                <div
                  className={
                    isDesktopSidebarOpen
                      ? "grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4"
                      : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-5 gap-2.5 sm:gap-4"
                  }
                >
                  {displayedProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onOpenDetails={(p) => setSelectedProduct(p)}
                      onInstantBuy={handleInstantBuy}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {displayedProducts.map((product) => (
                    <ProductListItem
                      key={product.id}
                      product={product}
                      onOpenDetails={(p) => setSelectedProduct(p)}
                      onInstantBuy={handleInstantBuy}
                    />
                  ))}
                </div>
              )}

              {/* Load More Button when there are more items to display */}
              {itemsPerPage !== -1 && filteredProducts.length > displayedProducts.length && (
                <div className="pt-6 pb-2 text-center">
                  <button
                    type="button"
                    onClick={() => setItemsPerPage((prev) => prev + 24)}
                    className="px-6 py-3 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 transition active:scale-95 inline-flex items-center gap-2"
                  >
                    <span>Load More Products</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-950/20 text-slate-950 text-[10px]">
                      +{filteredProducts.length - displayedProducts.length} more
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Recently Viewed Products (Daraz & Amazon Style Browsing History) */}
          {recentlyViewedProducts.length > 0 && (
            <div className="mt-14 pt-10 border-t border-slate-200 dark:border-slate-800/80">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                    <ClockIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      Recently Viewed / ඔබ මෑතකදී බැලූ භාණ්ඩ
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Items you checked earlier during this session
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    localStorage.removeItem('zenexis_recently_viewed_v1');
                    window.dispatchEvent(new Event('zenexis_recently_viewed_updated'));
                  }}
                  className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-medium transition"
                >
                  Clear History
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {recentlyViewedProducts.map((p) => (
                  <ProductCard
                    key={`recent-${p.id}`}
                    product={p}
                    onOpenDetails={(selected) => setSelectedProduct(selected)}
                    onInstantBuy={handleInstantBuy}
                  />
                ))}
              </div>
            </div>
          )}
        </section>

        {/* WHY CHOOSE ZENEXIS */}
        <section className="py-10 bg-slate-100/70 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800/80 transition-colors">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-8">
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                Why Buy from Zenexis Ambalangoda?
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                Combining local trusted service in Ambalangoda with next-generation online convenience.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mb-4 border border-cyan-500/20">
                  <TruckIcon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Island-wide COD Delivery</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  Safely receive your computer accessories, chargers, and books anywhere in Sri Lanka with Cash on Delivery.
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4 border border-emerald-500/20">
                  <WhatsAppIcon className="w-6 h-6 fill-emerald-500 dark:fill-emerald-400" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Instant WhatsApp Automation</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  No messy forms or forgotten orders. Order confirmations, quotes, and pickup alerts are sent directly to your phone.
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4 border border-amber-500/20">
                  <ClockIcon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Zero Time Waste on School Lists</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  Upload your handwritten list. We calculate discounts, pack the books, and let you walk in & pick up in 2 minutes!
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-white dark:bg-[#05070d] border-t border-slate-200 dark:border-slate-800/80 py-8 text-xs text-slate-600 dark:text-slate-400 transition-colors">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Col 1 */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center font-black text-slate-950 text-base">
                  Z
                </div>
                <span className="text-lg font-black text-slate-900 dark:text-white">ZENEXIS</span>
              </div>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                Your premier tech accessories, mobile phones, and school stationery shop in Ambalangoda.
              </p>
            </div>

            {/* Col 2 */}
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-3">Quick Navigation</h4>
              <ul className="space-y-2">
                <li><a href="#catalog" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition">All Products</a></li>
                <li><Link href="/school-season" className="hover:text-amber-600 dark:hover:text-amber-400 transition">🎒 School Season Hub</Link></li>
                <li><Link href="/track" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition">Track Your Order</Link></li>
                <li>
                  <button
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        window.dispatchEvent(new CustomEvent('zenexis_open_install_prompt'));
                      }
                    }}
                    className="hover:text-cyan-600 dark:hover:text-cyan-400 transition text-left flex items-center gap-1 text-cyan-500 font-semibold"
                  >
                    <span>📲 Install Zenexis App</span>
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 3 */}
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-3">Location & Hours</h4>
              <p className="text-slate-800 dark:text-slate-300 font-semibold">Zenexis Showroom</p>
              <p className="text-slate-600 dark:text-slate-400">Ambalangoda (Near Bus Stand)</p>
              <p className="text-slate-600 dark:text-slate-400 mt-2">Monday – Sunday: 8:00 AM – 8:30 PM</p>
            </div>

            {/* Col 4 */}
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-3">Direct Contact</h4>
              <p className="text-slate-800 dark:text-slate-300 flex items-center gap-1.5">
                <PhoneIcon className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>Hotline: 0701120945</span>
              </p>
              <p className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5 mt-1">
                <WhatsAppIcon className="w-3.5 h-3.5 fill-emerald-500" />
                <span>WhatsApp: 0701120945</span>
              </p>
              <div className="mt-4">
                <a
                  href={createWhatsAppUrl(SHOP_CONFIG.whatsappNumber, 'Hello Zenexis!')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 rounded-xl font-bold transition"
                >
                  <WhatsAppIcon className="w-4 h-4 fill-emerald-500" />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200 dark:border-slate-800/80 text-center text-slate-500 text-[11px] flex flex-col sm:flex-row items-center justify-between gap-2">
            <p>© {new Date().getFullYear()} Zenexis Online. All rights reserved. Ambalangoda.</p>
            <p>Designed for High Performance • PWA Mobile Ready</p>
          </div>
        </div>
      </footer>

      {/* Floating AI Assistant Chatbot */}
      <AIChatModal />

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav onOpenCart={() => setIsCartOpen(true)} />

      {/* Slide-over Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onOrderSuccess={(order) => setCompletedOrder(order)}
      />

      {/* Product Filter Drawer (Multi-faceted filter by Price, Brands, Book Pages, Rulings, RAM/Storage) */}
      <ProductFilterDrawer
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        filters={filters}
        setFilters={setFilters}
        products={products}
        activeCategory={activeCategory}
        matchedCount={filteredProducts.length}
      />

      {/* Notification Center Modal */}
      <NotificationModal
        isOpen={isNotifsOpen}
        onClose={() => setIsNotifsOpen(false)}
      />

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onOpenCart={() => setIsCartOpen(true)}
      />

      {/* Order Success Confirmation Modal */}
      <OrderSuccessModal
        order={completedOrder}
        onClose={() => setCompletedOrder(null)}
      />

      {/* Customer Authentication Modal (Google / Password) */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={(loggedCust) => {
          setCustomer(loggedCust);
        }}
      />

      {/* Customer Profile & Order History Drawer */}
      <CustomerProfileDrawer
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        customer={customer}
      />
    </div>
  );
}
