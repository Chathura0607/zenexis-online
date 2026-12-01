import { Product, Order, SchoolListRequest, AppNotification, CartItem, CustomerProfile, ProductReview, StudyResource, ProductCategory, PromoAd } from '@/types';
import { INITIAL_PRODUCTS, INITIAL_NOTIFICATIONS, SHOP_CONFIG } from './constants';
import { ATLAS_CATALOG_PRODUCTS } from './atlasCatalog';
import { MOBILE_CATALOG_PRODUCTS } from './mobileCatalog';
import { DEFAULT_PROMO_ADS } from './promoAds';
import {
  saveProductToFirestore,
  deleteProductFromFirestore,
  saveOrderToFirestore,
  deleteOrderFromFirestore,
  saveSchoolRequestToFirestore,
  fetchProductsFromFirestore,
  fetchOrdersFromFirestore,
  fetchSchoolRequestsFromFirestore,
  saveStudyResourceToFirestore,
  fetchStudyResourcesFromFirestore,
  deleteStudyResourceFromFirestore,
  savePromoAdToFirestore,
  fetchPromoAdsFromFirestore,
  deletePromoAdFromFirestore,
  isFirebaseConnected,
  batchSaveProductsToFirestore,
} from './firebase';
import { compressImageToDataUrl } from './imageUtils';
import { sanitizeInput } from './security';

const KEYS = {
  PRODUCTS: 'zenexis_products_v2',
  ORDERS: 'zenexis_orders_v1',
  SCHOOL_REQUESTS: 'zenexis_school_requests_v1',
  NOTIFICATIONS: 'zenexis_notifications_v1',
  CART: 'zenexis_cart_v1',
  CUSTOMER: 'zenexis_customer_v1',
  THEME: 'zenexis_theme_v2',
  REVIEWS: 'zenexis_reviews_v1',
  WISHLIST: 'zenexis_wishlist_v1',
  RECENTLY_VIEWED: 'zenexis_recently_viewed_v1',
  STUDY_RESOURCES: 'zenexis_study_resources_v1',
  PROMO_ADS: 'zenexis_promo_ads_v1',
};

// Safe client-side check
const isClient = typeof window !== 'undefined';

// Wipe legacy hardcoded mock storage if present & purge cancelled test orders
if (isClient) {
  try {
    if (localStorage.getItem('zenexis_products_v1')) {
      localStorage.removeItem('zenexis_products_v1');
    }
    // Clean cancelled test orders from browser storage
    if (!localStorage.getItem('zenexis_test_orders_purged_v2')) {
      const currentOrdersRaw = localStorage.getItem(KEYS.ORDERS);
      if (currentOrdersRaw) {
        const parsed = JSON.parse(currentOrdersRaw);
        if (Array.isArray(parsed)) {
          const nonCancelled = parsed.filter((o: any) => o.status !== 'cancelled');
          localStorage.setItem(KEYS.ORDERS, JSON.stringify(nonCancelled));
        }
      }
      localStorage.setItem('zenexis_test_orders_purged_v2', 'true');
    }
  } catch {
    // ignore
  }
}

// --- PRODUCTS ---
export const getStoredProducts = (): Product[] => {
  if (!isClient) return INITIAL_PRODUCTS;
  try {
    const data = localStorage.getItem(KEYS.PRODUCTS);
    if (!data) {
      localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
      return INITIAL_PRODUCTS;
    }
    const parsed = JSON.parse(data);
    // If existing local storage has 0 products or outdated empty list, auto-seed with Atlas catalog
    if (Array.isArray(parsed)) {
      if (parsed.length === 0 && INITIAL_PRODUCTS.length > 0) {
        localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
        return INITIAL_PRODUCTS;
      }
      // If cached Atlas products have old prices, auto-update to new Ex-Dealer selling prices
      const firstAtlas = parsed.find((p: Product) => p.id === 'atlas-509531');
      if (firstAtlas && firstAtlas.price !== 48.75) {
        const atlasMap = new Map<string, Product>();
        ATLAS_CATALOG_PRODUCTS.forEach((p) => atlasMap.set(p.id, p));
        const refreshed = parsed.map((p: Product) => {
          const cat = atlasMap.get(p.id);
          if (cat) {
            return {
              ...p,
              price: cat.price,
              originalPrice: cat.originalPrice,
              specs: cat.specs,
              description: cat.description,
            };
          }
          return p;
        });
        localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(refreshed));
        return refreshed;
      }

      // Auto-migrate any Atlas school bags mistakenly categorized as 'school_bundles' to 'stationery'
      const hasBagsInBundles = parsed.some(
        (p: Product) => p.category === 'school_bundles' && (p.id.startsWith('atlas-') || p.name.toLowerCase().includes('bag'))
      );
      if (hasBagsInBundles) {
        const fixed = parsed.map((p: Product) => {
          if (p.category === 'school_bundles' && (p.id.startsWith('atlas-') || p.name.toLowerCase().includes('bag'))) {
            return {
              ...p,
              category: 'stationery' as ProductCategory,
              description: p.description.includes('white paper')
                ? `Official genuine Atlas Active Fit ergonomic school backpack. Durable water-resistant fabric, cushioned shoulder straps and spacious compartments for books and stationery. Special direct dealer price: Rs. ${p.price} (Market MRP: Rs. ${p.originalPrice || p.price}). Islandwide Cash on Delivery available from Zenexis Ambalangoda.`
                : p.description,
            };
          }
          return p;
        });
        localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(fixed));
        return fixed;
      }

      // Reset simulated/fake reviews and ratings to 0 on all catalog products
      if (!localStorage.getItem('zenexis_ratings_reset_v2')) {
        const cleared = parsed.map((p: Product) => ({
          ...p,
          rating: 0,
          reviewsCount: 0,
        }));
        localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(cleared));
        localStorage.setItem('zenexis_ratings_reset_v2', 'true');
        return cleared;
      }

      // Ensure all base products from INITIAL_PRODUCTS (both 208 Atlas & 364 Mobiles = 572) exist in client storage
      const existingIds = new Set(parsed.map((p: Product) => p.id));
      const missingBase = INITIAL_PRODUCTS.filter((p) => !existingIds.has(p.id));
      if (missingBase.length > 0) {
        const merged = [...parsed, ...missingBase];
        localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(merged));
        return merged;
      }
    }
    return parsed;
  } catch {
    return INITIAL_PRODUCTS;
  }
};

export const saveStoredProducts = (products: Product[]) => {
  if (!isClient) return;
  localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products));
  window.dispatchEvent(new Event('zenexis_products_updated'));
};

/**
 * 1-Click Sync: Merges the 208 Atlas 2026 products into client storage & Firestore database
 */
export const syncAtlasCatalog = async (): Promise<{ count: number; added: number }> => {
  const current = getStoredProducts();
  const currentMap = new Map<string, Product>();
  current.forEach((p) => currentMap.set(p.id, p));

  let added = 0;
  ATLAS_CATALOG_PRODUCTS.forEach((p) => {
    if (!currentMap.has(p.id)) {
      currentMap.set(p.id, p);
      added++;
    } else {
      const existing = currentMap.get(p.id)!;
      currentMap.set(p.id, {
        ...existing,
        price: p.price,
        originalPrice: p.originalPrice,
        image: existing.image || p.image,
      });
    }
  });

  const merged = Array.from(currentMap.values());
  saveStoredProducts(merged);

  if (isFirebaseConnected()) {
    try {
      await batchSaveProductsToFirestore(ATLAS_CATALOG_PRODUCTS);
    } catch (e) {
      console.warn('Firebase batch sync warning:', e);
    }
  }

  return { count: merged.length, added };
};

/**
 * 1-Click Sync: Merges the 364 Mobile phones & devices into client storage & Firestore database
 */
export const syncMobileCatalog = async (): Promise<{ count: number; added: number }> => {
  const current = getStoredProducts();
  const currentMap = new Map<string, Product>();
  current.forEach((p) => currentMap.set(p.id, p));

  let added = 0;
  MOBILE_CATALOG_PRODUCTS.forEach((p) => {
    if (!currentMap.has(p.id)) {
      currentMap.set(p.id, p);
      added++;
    } else {
      const existing = currentMap.get(p.id)!;
      currentMap.set(p.id, {
        ...existing,
        price: p.price,
        originalPrice: p.originalPrice,
        image: existing.image || p.image,
      });
    }
  });

  const merged = Array.from(currentMap.values());
  saveStoredProducts(merged);

  if (isFirebaseConnected()) {
    try {
      await batchSaveProductsToFirestore(MOBILE_CATALOG_PRODUCTS);
    } catch (e) {
      console.warn('Firebase batch sync warning for mobiles:', e);
    }
  }

  return { count: merged.length, added };
};

/**
 * Sync both Atlas Stationery (208) and Mobile Devices (364)
 */
export const syncAllCatalogs = async (): Promise<{ count: number; added: number }> => {
  const r1 = await syncAtlasCatalog();
  const r2 = await syncMobileCatalog();
  return { count: r2.count, added: r1.added + r2.added };
};

/**
 * Sync products directly with Google Cloud Firestore / Zenexis POS
 */
export const syncProductsWithFirestore = async (): Promise<Product[]> => {
  if (!isFirebaseConnected()) {
    return getStoredProducts();
  }
  try {
    const res = await fetchProductsFromFirestore();
    if (res.success && res.products && res.products.length > 0) {
      // Merge Cloud products with local & INITIAL_PRODUCTS so no items are ever lost!
      const current = getStoredProducts();
      const productMap = new Map<string, Product>();

      // 1. Base catalog products (all 572 items)
      INITIAL_PRODUCTS.forEach((p) => productMap.set(p.id, p));

      // 2. Current local modifications
      current.forEach((p) => productMap.set(p.id, p));

      // 3. Firestore Cloud truth (status, prices, live stock, newly added)
      res.products.forEach((p) => {
        const existing = productMap.get(p.id);
        if (existing) {
          const isBagInBundle =
            (p.id.startsWith('atlas-') || p.name.toLowerCase().includes('bag')) &&
            (p.category === 'school_bundles' || existing.category === 'school_bundles');
          const correctedCategory = isBagInBundle ? 'stationery' : (p.category || existing.category);

          productMap.set(p.id, {
            ...existing,
            ...p,
            rating: 0,
            reviewsCount: 0,
            category: correctedCategory,
            image: p.image && p.image.trim().length > 5 ? p.image : existing.image,
            specs: { ...existing.specs, ...p.specs },
          });
        } else {
          productMap.set(p.id, {
            ...p,
            rating: 0,
            reviewsCount: 0,
          });
        }
      });

      const merged = Array.from(productMap.values());
      saveStoredProducts(merged);
      return merged;
    } else if (res.success && (!res.products || res.products.length === 0)) {
      // If Firestore collection has 0 items, upload all 572 products
      const local = getStoredProducts();
      if (local.length > 0) {
        await batchSaveProductsToFirestore(local);
        return local;
      }
    }
  } catch (err) {
    console.warn('Failed to background sync Firestore products:', err);
  }
  return getStoredProducts();
};

export const addProduct = async (product: Product): Promise<{ success: boolean; error?: string }> => {
  // Compress image before saving to avoid large payloads (>1MB)
  let cleanProduct = { ...product };
  if (cleanProduct.image && cleanProduct.image.startsWith('data:image')) {
    try {
      cleanProduct.image = await compressImageToDataUrl(cleanProduct.image, 800, 800, 0.75);
    } catch {}
  }

  const current = getStoredProducts();
  const updated = [cleanProduct, ...current.filter((p) => p.id !== cleanProduct.id)];
  saveStoredProducts(updated);

  let cloudSuccess = true;
  let cloudError = undefined;

  // Sync to Firestore
  if (isFirebaseConnected()) {
    try {
      const res = await saveProductToFirestore(cleanProduct);
      if (!res.success) {
        cloudSuccess = false;
        cloudError = res.error;
        console.warn('Firestore add product sync warning:', res.error);
      }
    } catch (err: any) {
      cloudSuccess = false;
      cloudError = err?.message;
      console.warn('Firestore sync failed:', err);
    }
  }

  // Auto-broadcast a notification to customers that a new item arrived!
  addNotification({
    id: `notif-${Date.now()}`,
    title: `✨ New Item Arrived: ${cleanProduct.name}`,
    message: `Now available in stock at Zenexis Ambalangoda for Rs. ${cleanProduct.price.toLocaleString()}! Order online or via WhatsApp.`,
    type: 'product',
    date: 'Just Now',
    read: false,
    link: `/#product-${cleanProduct.id}`,
  });

  return { success: cloudSuccess, error: cloudError };
};

export const updateProduct = async (updatedProduct: Product): Promise<{ success: boolean; error?: string }> => {
  let cleanProduct = { ...updatedProduct };
  if (cleanProduct.image && cleanProduct.image.startsWith('data:image')) {
    try {
      cleanProduct.image = await compressImageToDataUrl(cleanProduct.image, 800, 800, 0.75);
    } catch {}
  }

  const current = getStoredProducts();
  const updated = current.map((p) => (p.id === cleanProduct.id ? cleanProduct : p));
  saveStoredProducts(updated);

  // Sync to Firestore
  if (isFirebaseConnected()) {
    try {
      const res = await saveProductToFirestore(cleanProduct);
      if (!res.success) {
        return { success: false, error: res.error };
      }
    } catch (err: any) {
      return { success: false, error: err?.message };
    }
  }

  return { success: true };
};

export const deleteProduct = (id: string) => {
  const current = getStoredProducts();
  const updated = current.filter((p) => p.id !== id);
  saveStoredProducts(updated);

  // Sync delete to Firestore
  if (isFirebaseConnected()) {
    deleteProductFromFirestore(id).catch((err) =>
      console.warn('Firestore delete product sync warning:', err)
    );
  }
};

// --- CART ---
export const getStoredCart = (): CartItem[] => {
  if (!isClient) return [];
  try {
    const data = localStorage.getItem(KEYS.CART);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveStoredCart = (cart: CartItem[]) => {
  if (!isClient) return;
  localStorage.setItem(KEYS.CART, JSON.stringify(cart));
  window.dispatchEvent(new Event('zenexis_cart_updated'));
};

export const addToCart = (product: Product, quantity = 1) => {
  const cart = getStoredCart();
  const existingIdx = cart.findIndex((item) => item.product.id === product.id);
  if (existingIdx > -1) {
    cart[existingIdx].quantity += quantity;
  } else {
    cart.push({ product, quantity });
  }
  saveStoredCart(cart);
};

export const removeFromCart = (productId: string) => {
  const cart = getStoredCart();
  const updated = cart.filter((item) => item.product.id !== productId);
  saveStoredCart(updated);
};

export const updateCartQuantity = (productId: string, quantity: number) => {
  const cart = getStoredCart();
  if (quantity <= 0) {
    removeFromCart(productId);
    return;
  }
  const idx = cart.findIndex((item) => item.product.id === productId);
  if (idx > -1) {
    cart[idx].quantity = quantity;
    saveStoredCart(cart);
  }
};

export const clearCart = () => {
  saveStoredCart([]);
};

// --- ORDERS ---
export const getStoredOrders = (): Order[] => {
  if (!isClient) return [];
  try {
    const data = localStorage.getItem(KEYS.ORDERS);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveStoredOrders = (orders: Order[]) => {
  if (!isClient) return;
  localStorage.setItem(KEYS.ORDERS, JSON.stringify(orders));
  window.dispatchEvent(new Event('zenexis_orders_updated'));
};

/**
 * Sync orders directly with Google Cloud Firestore 'online_orders'
 */
export const syncOrdersWithFirestore = async (): Promise<Order[]> => {
  if (!isFirebaseConnected()) {
    return getStoredOrders();
  }
  try {
    const res = await fetchOrdersFromFirestore();
    if (res.success && res.orders) {
      const local = getStoredOrders();
      if (res.orders.length === 0 && local.every((o) => o.status === 'cancelled')) {
        saveStoredOrders([]);
        return [];
      }
      const orderMap = new Map<string, Order>();

      // First populate with local
      local.forEach((o) => {
        const key = o.orderNumber || o.id;
        orderMap.set(key, o);
      });

      // Override with cloud (Firestore is authoritative for cross-device orders)
      res.orders.forEach((o) => {
        const key = o.orderNumber || o.id;
        orderMap.set(key, o);
      });

      const merged = Array.from(orderMap.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      saveStoredOrders(merged);
      return merged;
    }
  } catch (err) {
    console.warn('Failed to sync orders from Firestore:', err);
  }
  return getStoredOrders();
};

export const createOrder = (orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt'>): Order => {
  const currentOrders = getStoredOrders();
  const orderNumber = `ZNX-${Math.floor(100000 + Math.random() * 900000)}`;
  const now = new Date().toISOString();

  const newOrder: Order = {
    ...orderData,
    customerName: sanitizeInput(orderData.customerName),
    phone: sanitizeInput(orderData.phone),
    address: orderData.address ? sanitizeInput(orderData.address) : undefined,
    city: orderData.city ? sanitizeInput(orderData.city) : undefined,
    id: `ord-${Date.now()}`,
    orderNumber,
    createdAt: now,
    updatedAt: now,
  };

  saveStoredOrders([newOrder, ...currentOrders]);

  // Sync order to Cloud Firestore in isolated 'online_orders' collection
  if (isFirebaseConnected()) {
    saveOrderToFirestore(newOrder).catch((err) =>
      console.warn('Firestore order sync warning:', err)
    );
  }

  // Create notification
  addNotification({
    id: `notif-${Date.now()}`,
    title: `📦 Order #${orderNumber} Placed`,
    message: `Thank you ${newOrder.customerName}! Your order for Rs. ${newOrder.total.toLocaleString()} has been received and is being prepared.`,
    type: 'order',
    date: 'Just Now',
    read: false,
    link: `/track?order=${orderNumber}`,
  });

  return newOrder;
};

export const updateOrderStatus = (
  orderId: string,
  status: Order['status'],
  extra?: {
    scheduledPickupDate?: string;
    scheduledPickupTime?: string;
    trackingNumber?: string;
    cancellationReason?: string;
    cancelledBy?: 'admin' | 'customer';
    cancelledAt?: string;
  }
) => {
  const current = getStoredOrders();
  const products = getStoredProducts();
  let productsModified = false;

  const updated = current.map((ord) => {
    if (ord.id === orderId || ord.orderNumber === orderId) {
      let isStockDeducted = ord.isStockDeducted ?? false;
      const isApprovedOrBeyond =
        ['approved', 'processing', 'ready_for_pickup', 'out_for_delivery', 'completed'].includes(status);

      // Deduct stock when order is approved or moved to processing/completed
      if (isApprovedOrBeyond && !isStockDeducted) {
        ord.items.forEach((item) => {
          const pIdx = products.findIndex(
            (p) => p.id === item.product.id || p.name.toLowerCase() === item.product.name.toLowerCase()
          );
          if (pIdx > -1) {
            const currentStock = products[pIdx].stockCount ?? 10;
            const newStock = Math.max(0, currentStock - item.quantity);
            products[pIdx].stockCount = newStock;
            products[pIdx].inStock = newStock > 0;
            productsModified = true;

            // Sync updated product stock to Firestore
            if (isFirebaseConnected()) {
              saveProductToFirestore(products[pIdx]).catch((err) =>
                console.warn('Firestore stock deduction sync warning:', err)
              );
            }
          }
        });
        isStockDeducted = true;
      }

      // Restore stock if an approved order is cancelled
      if (status === 'cancelled' && isStockDeducted) {
        ord.items.forEach((item) => {
          const pIdx = products.findIndex(
            (p) => p.id === item.product.id || p.name.toLowerCase() === item.product.name.toLowerCase()
          );
          if (pIdx > -1) {
            const currentStock = products[pIdx].stockCount ?? 0;
            const newStock = currentStock + item.quantity;
            products[pIdx].stockCount = newStock;
            products[pIdx].inStock = newStock > 0;
            productsModified = true;

            // Sync updated product stock to Firestore
            if (isFirebaseConnected()) {
              saveProductToFirestore(products[pIdx]).catch((err) =>
                console.warn('Firestore stock restoration sync warning:', err)
              );
            }
          }
        });
        isStockDeducted = false;
      }

      const updatedOrd: Order = {
        ...ord,
        status,
        isStockDeducted,
        ...(extra || {}),
        updatedAt: new Date().toISOString(),
      };

      // Sync update to Firestore
      if (isFirebaseConnected()) {
        saveOrderToFirestore(updatedOrd).catch((err) =>
          console.warn('Firestore order status sync warning:', err)
        );
      }
      return updatedOrd;
    }
    return ord;
  });

  if (productsModified) {
    saveStoredProducts(products);
  }

  saveStoredOrders(updated);
};

/**
 * Permanently delete an order from client storage & Firestore
 */
export const deleteOrder = async (orderId: string): Promise<boolean> => {
  if (!isClient) return false;
  const current = getStoredOrders();
  const target = current.find((o) => o.id === orderId || o.orderNumber === orderId);
  const updated = current.filter((o) => o.id !== orderId && o.orderNumber !== orderId);
  saveStoredOrders(updated);

  if (target && isFirebaseConnected()) {
    try {
      await deleteOrderFromFirestore(target.orderNumber || target.id);
    } catch (e) {
      console.warn('Failed to delete order from Firestore:', e);
    }
  }
  return true;
};

/**
 * Permanently clear all cancelled orders from client storage & Firestore
 */
export const clearCancelledOrders = async (): Promise<number> => {
  if (!isClient) return 0;
  const current = getStoredOrders();
  const cancelled = current.filter((o) => o.status === 'cancelled');
  const activeOrders = current.filter((o) => o.status !== 'cancelled');
  saveStoredOrders(activeOrders);

  if (isFirebaseConnected()) {
    for (const order of cancelled) {
      try {
        await deleteOrderFromFirestore(order.orderNumber || order.id);
      } catch (e) {
        console.warn('Failed to delete cancelled order from Firestore:', e);
      }
    }
  }
  return cancelled.length;
};

// --- SCHOOL SEASON REQUESTS ---
export const getStoredSchoolRequests = (): SchoolListRequest[] => {
  if (!isClient) return [];
  try {
    const data = localStorage.getItem(KEYS.SCHOOL_REQUESTS);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveStoredSchoolRequests = (requests: SchoolListRequest[]) => {
  if (!isClient) return;
  localStorage.setItem(KEYS.SCHOOL_REQUESTS, JSON.stringify(requests));
  window.dispatchEvent(new Event('zenexis_school_updated'));
};

/**
 * Sync school booklist requests directly with Google Cloud Firestore
 */
export const syncSchoolRequestsWithFirestore = async (): Promise<SchoolListRequest[]> => {
  if (!isFirebaseConnected()) {
    return getStoredSchoolRequests();
  }
  try {
    const res = await fetchSchoolRequestsFromFirestore();
    if (res.success && res.requests) {
      const local = getStoredSchoolRequests();
      const reqMap = new Map<string, SchoolListRequest>();
      local.forEach((r) => {
        const key = r.requestNumber || r.id;
        reqMap.set(key, r);
      });
      res.requests.forEach((r) => {
        const key = r.requestNumber || r.id;
        reqMap.set(key, r);
      });
      const merged = Array.from(reqMap.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      saveStoredSchoolRequests(merged);
      return merged;
    }
  } catch (err) {
    console.warn('Failed to sync school requests from Firestore:', err);
  }
  return getStoredSchoolRequests();
};

export const createSchoolRequest = (
  requestData: Omit<SchoolListRequest, 'id' | 'requestNumber' | 'createdAt' | 'updatedAt'>
): SchoolListRequest => {
  const current = getStoredSchoolRequests();
  const requestNumber = `SCH-${Math.floor(1000 + Math.random() * 9000)}`;
  const now = new Date().toISOString();

  const newRequest: SchoolListRequest = {
    ...requestData,
    customerName: sanitizeInput(requestData.customerName),
    phone: sanitizeInput(requestData.phone),
    schoolName: requestData.schoolName ? sanitizeInput(requestData.schoolName) : undefined,
    notes: requestData.notes ? sanitizeInput(requestData.notes) : undefined,
    id: `sch-${Date.now()}`,
    requestNumber,
    createdAt: now,
    updatedAt: now,
  };

  saveStoredSchoolRequests([newRequest, ...current]);

  // Sync to Firestore 'school_requests' collection
  if (isFirebaseConnected()) {
    saveSchoolRequestToFirestore(newRequest).catch((err) =>
      console.warn('Firestore school request sync warning:', err)
    );
  }

  addNotification({
    id: `notif-${Date.now()}`,
    title: `🎒 Booklist Request #${requestNumber} Received`,
    message: `We received your handwritten book list for ${newRequest.studentName || 'student'}. Our team is reviewing the quote and setting your pickup time!`,
    type: 'school',
    date: 'Just Now',
    read: false,
    link: `/school-season`,
  });

  return newRequest;
};

export const updateSchoolRequest = (updatedReq: SchoolListRequest) => {
  const current = getStoredSchoolRequests();
  const updated = current.map((r) => {
    if (r.id === updatedReq.id) {
      const u = { ...updatedReq, updatedAt: new Date().toISOString() };
      if (isFirebaseConnected()) {
        saveSchoolRequestToFirestore(u).catch((err) =>
          console.warn('Firestore school update sync warning:', err)
        );
      }
      return u;
    }
    return r;
  });
  saveStoredSchoolRequests(updated);
};

// --- NOTIFICATIONS ---
export const getStoredNotifications = (): AppNotification[] => {
  if (!isClient) return INITIAL_NOTIFICATIONS;
  try {
    const data = localStorage.getItem(KEYS.NOTIFICATIONS);
    if (!data) {
      localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
      return INITIAL_NOTIFICATIONS;
    }
    return JSON.parse(data);
  } catch {
    return INITIAL_NOTIFICATIONS;
  }
};

export const saveStoredNotifications = (notifs: AppNotification[]) => {
  if (!isClient) return;
  localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(notifs));
  window.dispatchEvent(new Event('zenexis_notifs_updated'));
};

export const addNotification = (notif: AppNotification) => {
  const current = getStoredNotifications();
  const updated = [notif, ...current];
  saveStoredNotifications(updated);
};

export const markNotificationRead = (id: string) => {
  const current = getStoredNotifications();
  const updated = current.map((n) => (n.id === id ? { ...n, read: true } : n));
  saveStoredNotifications(updated);
};

export const markAllNotificationsRead = () => {
  const current = getStoredNotifications();
  const updated = current.map((n) => ({ ...n, read: true }));
  saveStoredNotifications(updated);
};

// --- CUSTOMER PROFILE & AUTH ---
export const getLoggedInCustomer = (): CustomerProfile | null => {
  if (!isClient) return null;
  try {
    const data = localStorage.getItem(KEYS.CUSTOMER);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

export const saveLoggedInCustomer = (customer: CustomerProfile | null) => {
  if (!isClient) return;
  if (customer) {
    localStorage.setItem(KEYS.CUSTOMER, JSON.stringify(customer));
  } else {
    localStorage.removeItem(KEYS.CUSTOMER);
  }
  window.dispatchEvent(new Event('zenexis_customer_updated'));
};

export const customerLogout = () => {
  saveLoggedInCustomer(null);
};

// --- THEME (DARK / LIGHT MODE) ---
export const getSavedTheme = (): 'dark' | 'light' => {
  if (!isClient) return 'light';
  try {
    const saved = localStorage.getItem(KEYS.THEME);
    if (saved === 'light' || saved === 'dark') return saved;
    return 'light';
  } catch {
    return 'light';
  }
};

export const saveTheme = (theme: 'dark' | 'light') => {
  if (!isClient) return;
  localStorage.setItem(KEYS.THEME, theme);
  applyTheme(theme);
  window.dispatchEvent(new Event('zenexis_theme_updated'));
};

export const applyTheme = (theme: 'dark' | 'light') => {
  if (!isClient) return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
    root.classList.remove('light');
    root.setAttribute('data-theme', 'dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.add('light');
    root.classList.remove('dark');
    root.setAttribute('data-theme', 'light');
    root.style.colorScheme = 'light';
  }
};

// --- WISHLIST (FAVORITES) ---
export const getWishlist = (): string[] => {
  if (!isClient) return [];
  try {
    const data = localStorage.getItem(KEYS.WISHLIST);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const toggleWishlist = (productId: string): boolean => {
  if (!isClient) return false;
  const current = getWishlist();
  const exists = current.includes(productId);
  const updated = exists ? current.filter((id) => id !== productId) : [...current, productId];
  localStorage.setItem(KEYS.WISHLIST, JSON.stringify(updated));
  window.dispatchEvent(new Event('zenexis_wishlist_updated'));
  return !exists;
};

export const isInWishlist = (productId: string): boolean => {
  return getWishlist().includes(productId);
};

// --- RECENTLY VIEWED PRODUCTS ---
export const getRecentlyViewed = (): string[] => {
  if (!isClient) return [];
  try {
    const data = localStorage.getItem(KEYS.RECENTLY_VIEWED);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const addRecentlyViewed = (productId: string) => {
  if (!isClient) return;
  const current = getRecentlyViewed().filter((id) => id !== productId);
  const updated = [productId, ...current].slice(0, 10);
  localStorage.setItem(KEYS.RECENTLY_VIEWED, JSON.stringify(updated));
  window.dispatchEvent(new Event('zenexis_recently_viewed_updated'));
};

// --- PRODUCT REVIEWS & RATINGS ---
export const getProductReviews = (productId: string): ProductReview[] => {
  if (!isClient) return [];
  try {
    const data = localStorage.getItem(KEYS.REVIEWS);
    const allReviews: ProductReview[] = data ? JSON.parse(data) : [];
    const productReviews = allReviews.filter((r) => r.productId === productId);
    return productReviews;
  } catch {
    return [];
  }
};

export const addProductReview = (
  reviewData: Omit<ProductReview, 'id' | 'createdAt'>
): ProductReview => {
  const newReview: ProductReview = {
    ...reviewData,
    customerName: sanitizeInput(reviewData.customerName),
    city: reviewData.city ? sanitizeInput(reviewData.city) : undefined,
    comment: sanitizeInput(reviewData.comment),
    id: `rev-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };

  if (!isClient) return newReview;
  try {
    const data = localStorage.getItem(KEYS.REVIEWS);
    const allReviews: ProductReview[] = data ? JSON.parse(data) : [];
    const updated = [newReview, ...allReviews];
    localStorage.setItem(KEYS.REVIEWS, JSON.stringify(updated));
    window.dispatchEvent(new Event('zenexis_reviews_updated'));

    // Automatically recalculate product average rating & review count
    const productReviews = updated.filter((r) => r.productId === reviewData.productId);
    const avgRating = Number(
      (productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length).toFixed(1)
    );
    const products = getStoredProducts();
    const prodIndex = products.findIndex((p) => p.id === reviewData.productId);
    if (prodIndex > -1) {
      products[prodIndex].rating = avgRating;
      products[prodIndex].reviewsCount = productReviews.length;
      saveStoredProducts(products);
    }
  } catch (e) {
    console.warn('Failed to save review:', e);
  }

  return newReview;
};

// --- STUDY & KIDS RESOURCES (Lead Magnet Hub) ---

/**
 * Production Empty State: All papers and educational collections
 * are managed directly from the Zenexis Admin Panel and Firestore database.
 */
export const INITIAL_STUDY_RESOURCES: StudyResource[] = [];

export const getStoredResources = (): StudyResource[] => {
  if (!isClient) return INITIAL_STUDY_RESOURCES;
  try {
    const data = localStorage.getItem(KEYS.STUDY_RESOURCES);
    if (!data) {
      localStorage.setItem(KEYS.STUDY_RESOURCES, JSON.stringify(INITIAL_STUDY_RESOURCES));
      return INITIAL_STUDY_RESOURCES;
    }
    const parsed: StudyResource[] = JSON.parse(data);

    // Filter out old legacy sample papers (user requested removal so they start completely clean)
    const filtered = parsed.filter(
      (item) =>
        !item.id.startsWith('res-term-') &&
        !item.id.startsWith('res-ol-') &&
        !item.id.startsWith('res-al-') &&
        !item.id.startsWith('res-kids-')
    );

    // Ensure all items have a valid collectionId
    let needsUpdate = filtered.length !== parsed.length;
    const normalized = filtered.map((item) => {
      if (!item.collectionId) {
        needsUpdate = true;
        const g = (item.grade || '').toLowerCase();
        let colId = 'grade_10';
        if (g.includes('pre') || g.includes('kinder')) colId = 'preschool';
        else if (g.includes('13')) colId = 'grade_13';
        else if (g.includes('12')) colId = 'grade_12';
        else if (g.includes('11')) colId = 'grade_11';
        else if (g.includes('10')) colId = 'grade_10';
        else if (g.includes('9')) colId = 'grade_9';
        else if (g.includes('8')) colId = 'grade_8';
        else if (g.includes('7')) colId = 'grade_7';
        else if (g.includes('6')) colId = 'grade_6';
        else if (g.includes('5')) colId = 'grade_5';
        else if (g.includes('4')) colId = 'grade_4';
        else if (g.includes('3')) colId = 'grade_3';
        else if (g.includes('2')) colId = 'grade_2';
        else if (g.includes('1')) colId = 'grade_1';
        else if (g.includes('a/l') || g.includes('al')) colId = 'al_past';
        else if (g.includes('o/l') || g.includes('ol')) colId = 'ol_past';
        else if (item.category === 'short_notes') colId = 'short_notes';
        return { ...item, collectionId: colId };
      }
      return item;
    });

    if (needsUpdate) {
      localStorage.setItem(KEYS.STUDY_RESOURCES, JSON.stringify(normalized));
      return normalized;
    }

    return normalized;
  } catch {
    return INITIAL_STUDY_RESOURCES;
  }
};

export const saveStoredResources = (resources: StudyResource[]) => {
  if (!isClient) return;
  localStorage.setItem(KEYS.STUDY_RESOURCES, JSON.stringify(resources));
  window.dispatchEvent(new Event('zenexis_resources_updated'));
};

export const addStudyResource = async (
  resource: StudyResource
): Promise<{ success: boolean; error?: string }> => {
  const current = getStoredResources();
  const updated = [resource, ...current];
  saveStoredResources(updated);

  if (isFirebaseConnected()) {
    try {
      const res = await saveStudyResourceToFirestore(resource);
      if (!res.success) return { success: false, error: res.error };
    } catch (err: any) {
      return { success: false, error: err?.message };
    }
  }

  return { success: true };
};

export const updateStudyResource = async (
  resource: StudyResource
): Promise<{ success: boolean; error?: string }> => {
  const current = getStoredResources();
  const updated = current.map((r) => (r.id === resource.id ? resource : r));
  saveStoredResources(updated);

  if (isFirebaseConnected()) {
    try {
      const res = await saveStudyResourceToFirestore(resource);
      if (!res.success) return { success: false, error: res.error };
    } catch (err: any) {
      return { success: false, error: err?.message };
    }
  }

  return { success: true };
};

export const deleteStudyResource = async (
  id: string
): Promise<{ success: boolean; error?: string }> => {
  const current = getStoredResources();
  const updated = current.filter((r) => r.id !== id);
  saveStoredResources(updated);

  if (isFirebaseConnected()) {
    try {
      const res = await deleteStudyResourceFromFirestore(id);
      if (!res.success) return { success: false, error: res.error };
    } catch (err: any) {
      return { success: false, error: err?.message };
    }
  }

  return { success: true };
};

export const incrementResourceDownload = (id: string) => {
  const current = getStoredResources();
  const resIndex = current.findIndex((r) => r.id === id);
  if (resIndex > -1) {
    current[resIndex].downloadsCount = (current[resIndex].downloadsCount || 0) + 1;
    saveStoredResources(current);
    if (isFirebaseConnected()) {
      saveStudyResourceToFirestore(current[resIndex]).catch(() => {});
    }
  }
};

export const syncResourcesWithFirestore = async (): Promise<{
  success: boolean;
  count: number;
  error?: string;
}> => {
  if (!isFirebaseConnected()) {
    return { success: false, count: 0, error: 'Firebase not connected' };
  }

  try {
    const cloudRes = await fetchStudyResourcesFromFirestore();
    if (cloudRes.success && cloudRes.resources.length > 0) {
      saveStoredResources(cloudRes.resources);
      return { success: true, count: cloudRes.resources.length };
    } else if (cloudRes.success && cloudRes.resources.length === 0) {
      // Pre-seed cloud with initial resources if empty
      const local = getStoredResources();
      for (const item of local) {
        await saveStudyResourceToFirestore(item);
      }
      return { success: true, count: local.length };
    }
    return { success: false, count: 0, error: cloudRes.error };
  } catch (err: any) {
    return { success: false, count: 0, error: err?.message };
  }
};

// --- PROMOTIONAL PRODUCT ADS ---

export const getStoredPromoAds = (): PromoAd[] => {
  if (!isClient) return DEFAULT_PROMO_ADS;
  try {
    const raw = localStorage.getItem(KEYS.PROMO_ADS);
    if (raw === null) {
      return DEFAULT_PROMO_ADS;
    }
    const parsed: PromoAd[] = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return DEFAULT_PROMO_ADS;
    }
    return parsed;
  } catch {
    return DEFAULT_PROMO_ADS;
  }
};

export const saveStoredPromoAds = (ads: PromoAd[]) => {
  if (!isClient) return;
  try {
    localStorage.setItem(KEYS.PROMO_ADS, JSON.stringify(ads));
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new Event('zenexis_promo_ads_updated'));
};

export const addPromoAd = async (
  ad: PromoAd
): Promise<{ success: boolean; error?: string }> => {
  let optimizedAd = { ...ad };
  if (optimizedAd.image && optimizedAd.image.startsWith('data:image')) {
    try {
      optimizedAd.image = await compressImageToDataUrl(optimizedAd.image, 900, 900, 0.78);
    } catch {}
  }

  const current = getStoredPromoAds();
  const updated = [optimizedAd, ...current];
  saveStoredPromoAds(updated);

  if (isFirebaseConnected()) {
    try {
      // Ensure any unseeded initial default ads exist in Firestore alongside the new one
      const cloudCheck = await fetchPromoAdsFromFirestore();
      if (cloudCheck.success && cloudCheck.ads.length === 0) {
        await Promise.allSettled(current.map((item) => savePromoAdToFirestore(item)));
      }
      const res = await savePromoAdToFirestore(optimizedAd);
      if (!res.success) return { success: false, error: res.error };
    } catch (err: any) {
      return { success: false, error: err?.message };
    }
  }

  return { success: true };
};

export const updatePromoAd = async (
  ad: PromoAd
): Promise<{ success: boolean; error?: string }> => {
  let optimizedAd = { ...ad };
  if (optimizedAd.image && optimizedAd.image.startsWith('data:image')) {
    try {
      optimizedAd.image = await compressImageToDataUrl(optimizedAd.image, 900, 900, 0.78);
    } catch {}
  }

  const current = getStoredPromoAds();
  const exists = current.some((item) => item.id === optimizedAd.id);
  const updated = exists
    ? current.map((item) => (item.id === optimizedAd.id ? optimizedAd : item))
    : [optimizedAd, ...current];
  saveStoredPromoAds(updated);

  if (isFirebaseConnected()) {
    try {
      const cloudCheck = await fetchPromoAdsFromFirestore();
      if (cloudCheck.success && cloudCheck.ads.length === 0) {
        await Promise.allSettled(updated.map((item) => savePromoAdToFirestore(item)));
      } else {
        const res = await savePromoAdToFirestore(optimizedAd);
        if (!res.success) return { success: false, error: res.error };
      }
    } catch (err: any) {
      return { success: false, error: err?.message };
    }
  }

  return { success: true };
};

export const deletePromoAd = async (
  id: string
): Promise<{ success: boolean; error?: string }> => {
  const current = getStoredPromoAds();
  const updated = current.filter((item) => item.id !== id);
  saveStoredPromoAds(updated);

  if (isFirebaseConnected()) {
    try {
      const cloudCheck = await fetchPromoAdsFromFirestore();
      if (cloudCheck.success && cloudCheck.ads.length === 0) {
        await Promise.allSettled(updated.map((item) => savePromoAdToFirestore(item)));
      } else {
        const res = await deletePromoAdFromFirestore(id);
        if (!res.success) return { success: false, error: res.error };
      }
    } catch (err: any) {
      return { success: false, error: err?.message };
    }
  }

  return { success: true };
};

export const resetPromoAdsToDefault = async (): Promise<PromoAd[]> => {
  saveStoredPromoAds(DEFAULT_PROMO_ADS);
  if (isFirebaseConnected()) {
    try {
      await Promise.allSettled(DEFAULT_PROMO_ADS.map((item) => savePromoAdToFirestore(item)));
    } catch {}
  }
  return DEFAULT_PROMO_ADS;
};

export const syncPromoAdsWithFirestore = async (): Promise<PromoAd[]> => {
  if (!isFirebaseConnected()) {
    return getStoredPromoAds();
  }

  try {
    const cloudRes = await fetchPromoAdsFromFirestore();
    if (cloudRes.success && cloudRes.ads.length > 0) {
      saveStoredPromoAds(cloudRes.ads);
      return cloudRes.ads;
    }
    return getStoredPromoAds();
  } catch {
    return getStoredPromoAds();
  }
};
