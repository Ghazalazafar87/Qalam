import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ADMIN_SESSION_KEY,
  getActiveAdminSession,
  loginAdmin,
  logoutAdmin,
  updateAdminProfile,
} from '../lib/adminAuth';
import { sanitizeText } from '../lib/sanitize';
import {
  STORAGE_KEY,
  addItemToCartInStore,
  calculateCartSummary,
  createDemoOrderInStore,
  deleteCategoryFromStore,
  deleteOrderFromStore,
  deleteProductFromStore,
  deleteReviewFromStore,
  initializeStoreData,
  removeCartItemFromStore,
  resetAllStoreData,
  saveStoreData,
  updateCartQuantityInStore,
  updateOrderStatusInStore,
  updateSiteContentInStore,
  upsertCategoryInStore,
  upsertProductInStore,
  upsertReviewInStore,
} from '../lib/storage';
import {
  AdminSection,
  AdminSession,
  CategoryId,
  CategoryInfo,
  CustomerInfo,
  CustomerPreferences,
  CustomerReview,
  DemoOrder,
  OrderStatus,
  Product,
  RouteView,
  SiteContent,
  StoreData,
  ToastNotification,
} from '../types/store';

interface StoreContextValue {
  store: StoreData;
  isHydrated: boolean;
  route: RouteView;
  navigate: (nextRoute: RouteView) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  chatbotOpen: boolean;
  setChatbotOpen: (open: boolean) => void;
  cartSummary: ReturnType<typeof calculateCartSummary>;
  addToCart: (productId: string, variation?: string, quantity?: number, openDrawer?: boolean) => void;
  updateCartQuantity: (productId: string, variation: string, quantity: number) => void;
  removeFromCart: (productId: string, variation: string) => void;
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
  updateCustomerInfo: (info: CustomerInfo) => void;
  updatePreferences: (patch: Partial<CustomerPreferences>) => void;
  placeDemoOrder: (customer: CustomerInfo) => DemoOrder | null;
  recordProductView: (productId: string) => void;
  // Admin auth & protected CRUD
  adminSession: AdminSession | null;
  signInAdmin: (
    email: string,
    password: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  signOutAdmin: () => void;
  updateAdminAccountProfile: (params: {
    displayName: string;
  }) => { ok: true } | { ok: false; error: string };
  upsertProduct: (product: Product) => boolean;
  deleteProduct: (productId: string) => boolean;
  upsertCategory: (category: CategoryInfo) => boolean;
  deleteCategory: (categoryId: string) => { ok: boolean; error?: string };
  updateOrderStatus: (orderId: string, status: OrderStatus) => boolean;
  deleteOrder: (orderId: string) => boolean;
  upsertReview: (review: CustomerReview) => boolean;
  deleteReview: (reviewId: string) => boolean;
  updateSiteContent: (patch: Partial<SiteContent>) => boolean;
  resetDemoStore: () => void;
  toasts: ToastNotification[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const ADMIN_SECTIONS: AdminSection[] = ['overview', 'products', 'categories', 'orders', 'content'];

function parseRouteFromHash(): RouteView {
  if (typeof window === 'undefined') return { page: 'home' };
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash || hash === '/') return { page: 'home' };

  const [pathPart, queryPart] = hash.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart || '');

  if (segments[0] === 'admin') {
    if (segments[1] === 'login') {
      return { page: 'admin-login' };
    }
    const section = ADMIN_SECTIONS.includes(segments[1] as AdminSection)
      ? (segments[1] as AdminSection)
      : 'overview';
    return { page: 'admin', section };
  }
  if (segments[0] === 'shop') {
    const category = params.get('category') as CategoryId | null;
    const filter = params.get('filter') ?? undefined;
    return { page: 'shop', category: category || undefined, filter };
  }
  if (segments[0] === 'product' && segments[1]) {
    return { page: 'product', slug: decodeURIComponent(segments[1]) };
  }
  if (segments[0] === 'wishlist') return { page: 'wishlist' };
  if (segments[0] === 'checkout') return { page: 'checkout' };
  if (segments[0] === 'orders') return { page: 'orders' };
  if (segments[0] === 'contact') return { page: 'contact' };
  if (segments[0] === 'order-confirmation' && segments[1]) {
    return { page: 'order-confirmation', orderId: decodeURIComponent(segments[1]) };
  }
  return { page: 'home' };
}

function serializeRouteToHash(route: RouteView): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'shop': {
      const params = new URLSearchParams();
      if (route.category) params.set('category', route.category);
      if (route.filter) params.set('filter', route.filter);
      const qs = params.toString();
      return qs ? `#/shop?${qs}` : '#/shop';
    }
    case 'product':
      return `#/product/${encodeURIComponent(route.slug)}`;
    case 'wishlist':
      return '#/wishlist';
    case 'checkout':
      return '#/checkout';
    case 'orders':
      return '#/orders';
    case 'contact':
      return '#/contact';
    case 'order-confirmation':
      return `#/order-confirmation/${encodeURIComponent(route.orderId)}`;
    case 'admin-login':
      return '#/admin/login';
    case 'admin':
      return route.section && route.section !== 'overview'
        ? `#/admin/${route.section}`
        : '#/admin';
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<StoreData>(() => initializeStoreData());
  const [isHydrated, setIsHydrated] = useState(false);
  const [route, setRoute] = useState<RouteView>(() => parseRouteFromHash());
  const [searchQuery, setSearchQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() =>
    getActiveAdminSession()
  );

  useEffect(() => {
    setStore(initializeStoreData());
    setAdminSession(getActiveAdminSession());
    setIsHydrated(true);

    const onHashChange = () => {
      setRoute(parseRouteFromHash());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const onStorageSync = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === null) {
        setStore(initializeStoreData());
      }
      if (e.key === ADMIN_SESSION_KEY || e.key === null) {
        setAdminSession(getActiveAdminSession());
      }
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('storage', onStorageSync);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('storage', onStorageSync);
    };
  }, []);

  // Update dynamic document title, description, OpenGraph, robots & canonical URL per route
  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const brand = store.siteContent.brandName || 'Qalam & Paper';
    let title = `${brand} — Stationery & School Supplies Store`;
    let description =
      'Shop school bags, notebooks, pens, story books, lunch boxes, water bottles, and art supplies across Pakistan with Cash on Delivery.';
    let isPrivateRoute = false;

    if (route.page === 'shop') {
      const cat = route.category
        ? store.categories.find((c) => c.id === route.category)
        : undefined;
      if (cat) {
        title = `${cat.name} | ${brand}`;
        description = cat.description || description;
      } else if (route.filter === 'offers') {
        title = `Special Offers & Discounts | ${brand}`;
      } else {
        title = `All Stationery & School Supplies | ${brand}`;
      }
    } else if (route.page === 'product') {
      const prod = store.products.find((p) => p.slug === route.slug);
      if (prod) {
        title = `${prod.name} | ${brand}`;
        description = prod.description.slice(0, 155);
      }
    } else if (route.page === 'wishlist') {
      title = `Saved Wishlist | ${brand}`;
    } else if (route.page === 'checkout') {
      title = `Cash on Delivery Checkout | ${brand}`;
      isPrivateRoute = true;
    } else if (route.page === 'orders' || route.page === 'order-confirmation') {
      title = `Order History & Receipts | ${brand}`;
      isPrivateRoute = true;
    } else if (route.page === 'contact') {
      title = `Contact & WhatsApp Support | ${brand}`;
    } else if (route.page === 'admin' || route.page === 'admin-login') {
      title = `Admin Portal | ${brand}`;
      isPrivateRoute = true;
    }

    document.title = title;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', description);
    setMeta('meta[name="robots"]', isPrivateRoute ? 'noindex, nofollow' : 'index, follow');

    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);
  }, [route, store.siteContent.brandName, store.categories, store.products]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const navigate = useCallback((nextRoute: RouteView) => {
    setRoute(nextRoute);
    if (typeof window !== 'undefined') {
      const nextHash = serializeRouteToHash(nextRoute);
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Enforce protected admin route redirection
  useEffect(() => {
    if (!isHydrated) return;
    const currentSession = getActiveAdminSession();
    if (route.page === 'admin' && !currentSession) {
      if (adminSession) setAdminSession(null);
      navigate({ page: 'admin-login' });
    } else if (route.page === 'admin-login' && currentSession) {
      if (!adminSession) setAdminSession(currentSession);
      navigate({ page: 'admin', section: 'overview' });
    }
  }, [isHydrated, route.page, adminSession, navigate]);

  const requireAdmin = useCallback((): boolean => {
    const active = getActiveAdminSession();
    if (!active) {
      setAdminSession(null);
      showToast('Administrator session required. Please sign in.', 'error');
      navigate({ page: 'admin-login' });
      return false;
    }
    return true;
  }, [navigate, showToast]);

  const signInAdmin = useCallback(
    async (email: string, password: string) => {
      const res = await loginAdmin(email, password);
      if (res.ok) {
        setAdminSession(res.session);
        showToast(`Welcome back, ${res.session.displayName}.`);
        navigate({ page: 'admin', section: 'overview' });
        return { ok: true as const };
      }
      return res;
    },
    [navigate, showToast]
  );

  const signOutAdmin = useCallback(() => {
    logoutAdmin();
    setAdminSession(null);
    showToast('Signed out of Admin Panel.', 'info');
    navigate({ page: 'admin-login' });
  }, [navigate, showToast]);

  const updateAdminAccountProfile = useCallback(
    (params: { displayName: string }) => {
      const res = updateAdminProfile(params);
      if (res.ok) {
        setAdminSession(res.session);
        showToast('Administrator display name updated.');
        return { ok: true as const };
      }
      return res;
    },
    [showToast]
  );

  const addToCart = useCallback(
    (productId: string, variation?: string, quantity = 1, openDrawer = true) => {
      const product = store.products.find((p) => p.id === productId);
      if (!product) return;
      if (product.stock <= 0) {
        showToast(`${product.name} is currently out of stock.`, 'error');
        return;
      }
      const chosenVariation = variation || product.variations[0]?.name || 'Standard';
      setStore((prev) => addItemToCartInStore(prev, productId, chosenVariation, quantity));
      showToast(`Added "${product.name}" to your cart.`);
      if (openDrawer) {
        setCartOpen(true);
      }
    },
    [store.products, showToast]
  );

  const updateCartQuantity = useCallback(
    (productId: string, variation: string, quantity: number) => {
      setStore((prev) => updateCartQuantityInStore(prev, productId, variation, quantity));
    },
    []
  );

  const removeFromCart = useCallback(
    (productId: string, variation: string) => {
      setStore((prev) => removeCartItemFromStore(prev, productId, variation));
      showToast('Item removed from cart.', 'info');
    },
    [showToast]
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      const product = store.products.find((p) => p.id === productId);
      setStore((prev) => {
        const exists = prev.wishlist.some((w) => w.productId === productId);
        const nextWishlist = exists
          ? prev.wishlist.filter((w) => w.productId !== productId)
          : [{ productId, addedAt: new Date().toISOString() }, ...prev.wishlist];
        return saveStoreData({ ...prev, wishlist: nextWishlist });
      });
      const wasSaved = store.wishlist.some((w) => w.productId === productId);
      if (product) {
        showToast(
          wasSaved ? `Removed "${product.name}" from wishlist.` : `Saved "${product.name}" to wishlist.`,
          wasSaved ? 'info' : 'success'
        );
      }
    },
    [store.products, store.wishlist, showToast]
  );

  const isInWishlist = useCallback(
    (productId: string) => store.wishlist.some((w) => w.productId === productId),
    [store.wishlist]
  );

  const updateCustomerInfo = useCallback((info: CustomerInfo) => {
    const cleanInfo: CustomerInfo = {
      fullName: sanitizeText(info.fullName, 100),
      phone: sanitizeText(info.phone, 24),
      email: sanitizeText(info.email, 120),
      city: sanitizeText(info.city, 60) || 'Lahore',
      area: sanitizeText(info.area, 120),
      address: sanitizeText(info.address, 260),
      notes: sanitizeText(info.notes, 240),
      paymentMethod: info.paymentMethod === 'bank_transfer' ? 'bank_transfer' : 'cod',
    };
    setStore((prev) => saveStoreData({ ...prev, customerInfo: cleanInfo }));
  }, []);

  const updatePreferences = useCallback((patch: Partial<CustomerPreferences>) => {
    setStore((prev) =>
      saveStoreData({
        ...prev,
        preferences: { ...prev.preferences, ...patch },
      })
    );
  }, []);

  const placeDemoOrder = useCallback(
    (customer: CustomerInfo): DemoOrder | null => {
      const { nextData, order } = createDemoOrderInStore(store, customer);
      if (!order) {
        return null;
      }
      setStore(nextData);
      showToast(`Order ${order.orderId} confirmed!`);
      return order;
    },
    [store, showToast]
  );

  const recordProductView = useCallback((productId: string) => {
    setStore((prev) => {
      const deduped = [productId, ...prev.shoppingHistory.filter((id) => id !== productId)].slice(0, 8);
      return saveStoreData({ ...prev, shoppingHistory: deduped });
    });
  }, []);

  const upsertProduct = useCallback(
    (product: Product): boolean => {
      if (!requireAdmin()) return false;
      setStore((prev) => upsertProductInStore(prev, product));
      showToast(`Saved product "${product.name}".`);
      return true;
    },
    [requireAdmin, showToast]
  );

  const deleteProduct = useCallback(
    (productId: string): boolean => {
      if (!requireAdmin()) return false;
      setStore((prev) => deleteProductFromStore(prev, productId));
      showToast('Product deleted from store.', 'info');
      return true;
    },
    [requireAdmin, showToast]
  );

  const upsertCategory = useCallback(
    (category: CategoryInfo): boolean => {
      if (!requireAdmin()) return false;
      setStore((prev) => upsertCategoryInStore(prev, category));
      showToast(`Saved category "${category.name}".`);
      return true;
    },
    [requireAdmin, showToast]
  );

  const deleteCategory = useCallback(
    (categoryId: string): { ok: boolean; error?: string } => {
      if (!requireAdmin()) return { ok: false, error: 'Unauthorized' };
      const linkedCount = store.products.filter((p) => p.category === categoryId).length;
      if (linkedCount > 0) {
        const msg = `Cannot delete: ${linkedCount} product(s) still belong to this category.`;
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      setStore((prev) => deleteCategoryFromStore(prev, categoryId));
      showToast('Category deleted.', 'info');
      return { ok: true };
    },
    [requireAdmin, store.products, showToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus): boolean => {
      if (!requireAdmin()) return false;
      setStore((prev) => updateOrderStatusInStore(prev, orderId, status));
      showToast(`Order ${orderId} marked "${status}".`);
      return true;
    },
    [requireAdmin, showToast]
  );

  const deleteOrder = useCallback(
    (orderId: string): boolean => {
      if (!requireAdmin()) return false;
      setStore((prev) => deleteOrderFromStore(prev, orderId));
      showToast(`Order ${orderId} removed.`, 'info');
      return true;
    },
    [requireAdmin, showToast]
  );

  const upsertReview = useCallback(
    (review: CustomerReview): boolean => {
      if (!requireAdmin()) return false;
      setStore((prev) => upsertReviewInStore(prev, review));
      showToast(`Saved review by "${review.name}".`);
      return true;
    },
    [requireAdmin, showToast]
  );

  const deleteReview = useCallback(
    (reviewId: string): boolean => {
      if (!requireAdmin()) return false;
      setStore((prev) => deleteReviewFromStore(prev, reviewId));
      showToast('Customer review deleted.', 'info');
      return true;
    },
    [requireAdmin, showToast]
  );

  const updateSiteContent = useCallback(
    (patch: Partial<SiteContent>): boolean => {
      if (!requireAdmin()) return false;
      setStore((prev) => updateSiteContentInStore(prev, patch));
      showToast('Storefront content & delivery settings updated.');
      return true;
    },
    [requireAdmin, showToast]
  );

  const resetDemoStore = useCallback(() => {
    if (!requireAdmin()) return;
    const fresh = resetAllStoreData();
    setStore(fresh);
    showToast('Store data reset to initial sample catalogue.', 'info');
  }, [requireAdmin, showToast]);

  const cartSummary = useMemo(
    () => calculateCartSummary(store.cart, store.products, store.siteContent),
    [store.cart, store.products, store.siteContent]
  );

  const value: StoreContextValue = {
    store,
    isHydrated,
    route,
    navigate,
    searchQuery,
    setSearchQuery,
    cartOpen,
    setCartOpen,
    chatbotOpen,
    setChatbotOpen,
    cartSummary,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    toggleWishlist,
    isInWishlist,
    updateCustomerInfo,
    updatePreferences,
    placeDemoOrder,
    recordProductView,
    adminSession,
    signInAdmin,
    signOutAdmin,
    updateAdminAccountProfile,
    upsertProduct,
    deleteProduct,
    upsertCategory,
    deleteCategory,
    updateOrderStatus,
    deleteOrder,
    upsertReview,
    deleteReview,
    updateSiteContent,
    resetDemoStore,
    toasts,
    showToast,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
