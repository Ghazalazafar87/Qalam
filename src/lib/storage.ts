import {
  CATEGORIES,
  DEFAULT_SITE_CONTENT,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
} from '../data/catalog';
import { isSafeImageUrl, sanitizeText } from './sanitize';
import {
  CartItem,
  CategoryInfo,
  CustomerInfo,
  CustomerPreferences,
  CustomerReview,
  DemoOrder,
  OrderItem,
  OrderStatus,
  Product,
  SiteContent,
  StoreData,
  WishlistItem,
} from '../types/store';

export const STORAGE_KEY = 'qalam_paper_store';
export const STORAGE_VERSION = '1.2.0';

export const DEFAULT_CUSTOMER_INFO: CustomerInfo = {
  fullName: '',
  phone: '',
  email: '',
  city: 'Lahore',
  area: '',
  address: '',
  notes: '',
  paymentMethod: 'cod',
};

export const DEFAULT_PREFERENCES: CustomerPreferences = {
  preferredSort: 'featured',
  promoBannerDismissed: false,
};

export function createDefaultStoreData(): StoreData {
  return {
    version: STORAGE_VERSION,
    categories: CATEGORIES.map((c) => ({ ...c })),
    products: INITIAL_PRODUCTS.map((p) => ({ ...p })),
    reviews: INITIAL_REVIEWS.map((r) => ({ ...r })),
    siteContent: { ...DEFAULT_SITE_CONTENT },
    cart: [],
    wishlist: [],
    customerInfo: { ...DEFAULT_CUSTOMER_INFO },
    preferences: { ...DEFAULT_PREFERENCES },
    orders: [],
    shoppingHistory: [],
  };
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function sanitizeStoreData(raw: unknown): StoreData {
  const fallback = createDefaultStoreData();
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const parsed = raw as Partial<StoreData>;
  const needsImageUpgrade = !parsed.version || parsed.version === '1.0.0';
  const canonicalById = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
  const canonicalCatById = new Map(CATEGORIES.map((c) => [c.id, c]));

  const categories =
    Array.isArray(parsed.categories) && parsed.categories.length > 0
      ? parsed.categories
          .filter(
            (c): c is CategoryInfo =>
              Boolean(c && typeof c.id === 'string' && typeof c.name === 'string')
          )
          .map((c) => {
            const fallbackImg = canonicalCatById.get(c.id)?.image || CATEGORIES[0].image;
            return {
              ...c,
              name: sanitizeText(c.name, 80) || c.name,
              shortName: sanitizeText(c.shortName || c.name, 40) || c.name,
              description: sanitizeText(c.description || '', 240),
              image: isSafeImageUrl(c.image || '') ? c.image : fallbackImg,
            };
          })
      : fallback.categories;

  const products =
    Array.isArray(parsed.products) && parsed.products.length > 0
      ? parsed.products
          .filter(
            (p): p is Product =>
              Boolean(
                p &&
                  typeof p.id === 'string' &&
                  typeof p.name === 'string' &&
                  typeof p.price === 'number' &&
                  Number.isFinite(p.price) &&
                  p.price > 0
              )
          )
          .map((p) => {
            const canonical = canonicalById.get(p.id);
            const rawImg = needsImageUpgrade && canonical ? canonical.image : p.image;
            const safeImg = isSafeImageUrl(rawImg || '')
              ? rawImg
              : canonical?.image || INITIAL_PRODUCTS[0].image;
            return {
              ...p,
              name: sanitizeText(p.name, 140) || p.name,
              description: sanitizeText(p.description || '', 1000),
              stock: Number.isFinite(p.stock) && p.stock >= 0 ? Math.round(p.stock) : 0,
              image: safeImg,
            };
          })
      : fallback.products;

  const reviews = Array.isArray(parsed.reviews)
    ? parsed.reviews
        .filter(
          (r): r is CustomerReview =>
            Boolean(r && typeof r.id === 'string' && typeof r.name === 'string' && typeof r.quote === 'string')
        )
        .map((r) => ({
          ...r,
          name: sanitizeText(r.name, 80),
          role: sanitizeText(r.role || 'Customer', 80),
          city: sanitizeText(r.city || 'Pakistan', 60),
          quote: sanitizeText(r.quote, 400),
          rating: Number.isFinite(r.rating) ? Math.min(5, Math.max(1, r.rating)) : 5,
        }))
    : fallback.reviews;

  const rawSite = parsed.siteContent && typeof parsed.siteContent === 'object' ? parsed.siteContent : {};
  const mergedSite = { ...DEFAULT_SITE_CONTENT, ...rawSite };
  const siteContent: SiteContent = {
    brandName: sanitizeText(String(mergedSite.brandName || ''), 60) || DEFAULT_SITE_CONTENT.brandName,
    heroKicker: sanitizeText(String(mergedSite.heroKicker || ''), 100),
    heroTitle: sanitizeText(String(mergedSite.heroTitle || ''), 200) || DEFAULT_SITE_CONTENT.heroTitle,
    heroSubtitle: sanitizeText(String(mergedSite.heroSubtitle || ''), 400) || DEFAULT_SITE_CONTENT.heroSubtitle,
    promoBannerText: sanitizeText(String(mergedSite.promoBannerText || ''), 160),
    freeDeliveryThreshold:
      typeof mergedSite.freeDeliveryThreshold === 'number' &&
      Number.isFinite(mergedSite.freeDeliveryThreshold) &&
      mergedSite.freeDeliveryThreshold >= 0
        ? Math.round(mergedSite.freeDeliveryThreshold)
        : DEFAULT_SITE_CONTENT.freeDeliveryThreshold,
    standardDeliveryFee:
      typeof mergedSite.standardDeliveryFee === 'number' &&
      Number.isFinite(mergedSite.standardDeliveryFee) &&
      mergedSite.standardDeliveryFee >= 0
        ? Math.round(mergedSite.standardDeliveryFee)
        : DEFAULT_SITE_CONTENT.standardDeliveryFee,
    whatsappDisplay:
      sanitizeText(String(mergedSite.whatsappDisplay || ''), 24) ||
      DEFAULT_SITE_CONTENT.whatsappDisplay,
    supportHours: sanitizeText(String(mergedSite.supportHours || ''), 100),
    updatedAt: mergedSite.updatedAt,
  };

  const validProductIds = new Set(products.map((p) => p.id));

  const cart = Array.isArray(parsed.cart)
    ? parsed.cart.filter(
        (c): c is CartItem =>
          Boolean(
            c &&
              typeof c.productId === 'string' &&
              validProductIds.has(c.productId) &&
              typeof c.quantity === 'number' &&
              Number.isFinite(c.quantity) &&
              c.quantity > 0
          )
      )
    : [];

  const wishlist = Array.isArray(parsed.wishlist)
    ? parsed.wishlist.filter(
        (w): w is WishlistItem =>
          Boolean(w && typeof w.productId === 'string' && validProductIds.has(w.productId))
      )
    : [];

  const customerInfo: CustomerInfo =
    parsed.customerInfo && typeof parsed.customerInfo === 'object'
      ? { ...DEFAULT_CUSTOMER_INFO, ...parsed.customerInfo }
      : { ...DEFAULT_CUSTOMER_INFO };

  const preferences: CustomerPreferences =
    parsed.preferences && typeof parsed.preferences === 'object'
      ? { ...DEFAULT_PREFERENCES, ...parsed.preferences }
      : { ...DEFAULT_PREFERENCES };

  const orders = Array.isArray(parsed.orders)
    ? parsed.orders.filter(
        (o): o is DemoOrder => Boolean(o && typeof o.orderId === 'string' && Array.isArray(o.items))
      )
    : [];

  const shoppingHistory = Array.isArray(parsed.shoppingHistory)
    ? parsed.shoppingHistory.filter(
        (id): id is string => typeof id === 'string' && validProductIds.has(id)
      )
    : [];

  return {
    version: STORAGE_VERSION,
    categories: categories.length > 0 ? categories : fallback.categories,
    products: products.length > 0 ? products : fallback.products,
    reviews,
    siteContent,
    cart,
    wishlist,
    customerInfo,
    preferences,
    orders,
    shoppingHistory,
  };
}

export function initializeStoreData(): StoreData {
  if (!isBrowser()) {
    return createDefaultStoreData();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createDefaultStoreData();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }

    const parsed = JSON.parse(raw);
    const sanitized = sanitizeStoreData(parsed);

    if (!parsed || parsed.version !== STORAGE_VERSION) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    }

    return sanitized;
  } catch {
    const recovered = createDefaultStoreData();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(recovered));
    } catch {
      // Ignore storage quota errors
    }
    return recovered;
  }
}

export function saveStoreData(data: StoreData): StoreData {
  const payload: StoreData = {
    ...data,
    version: STORAGE_VERSION,
  };
  if (isBrowser()) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors gracefully
    }
  }
  return payload;
}

export function resetAllStoreData(): StoreData {
  const fresh = createDefaultStoreData();
  return saveStoreData(fresh);
}

// Product CRUD helpers
export function upsertProductInStore(data: StoreData, product: Product): StoreData {
  const exists = data.products.some((p) => p.id === product.id);
  const stamped: Product = {
    ...product,
    updatedAt: new Date().toISOString(),
  };
  const nextProducts = exists
    ? data.products.map((p) => (p.id === product.id ? stamped : p))
    : [stamped, ...data.products];
  return saveStoreData({ ...data, products: nextProducts });
}

export function deleteProductFromStore(data: StoreData, productId: string): StoreData {
  return saveStoreData({
    ...data,
    products: data.products.filter((p) => p.id !== productId),
    cart: data.cart.filter((c) => c.productId !== productId),
    wishlist: data.wishlist.filter((w) => w.productId !== productId),
    shoppingHistory: data.shoppingHistory.filter((id) => id !== productId),
  });
}

// Category CRUD helpers
export function upsertCategoryInStore(data: StoreData, category: CategoryInfo): StoreData {
  const exists = data.categories.some((c) => c.id === category.id);
  const now = new Date().toISOString();
  const stamped: CategoryInfo = {
    ...category,
    createdAt: category.createdAt || now,
    updatedAt: now,
  };
  const nextCategories = exists
    ? data.categories.map((c) => (c.id === category.id ? stamped : c))
    : [...data.categories, stamped];
  return saveStoreData({ ...data, categories: nextCategories });
}

export function deleteCategoryFromStore(data: StoreData, categoryId: string): StoreData {
  return saveStoreData({
    ...data,
    categories: data.categories.filter((c) => c.id !== categoryId),
  });
}

// Order CRUD helpers
export function updateOrderStatusInStore(
  data: StoreData,
  orderId: string,
  status: OrderStatus
): StoreData {
  const nextOrders = data.orders.map((o) =>
    o.orderId === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o
  );
  return saveStoreData({ ...data, orders: nextOrders });
}

export function deleteOrderFromStore(data: StoreData, orderId: string): StoreData {
  return saveStoreData({
    ...data,
    orders: data.orders.filter((o) => o.orderId !== orderId),
  });
}

// Review & Site Content CRUD helpers
export function upsertReviewInStore(data: StoreData, review: CustomerReview): StoreData {
  const exists = data.reviews.some((r) => r.id === review.id);
  const now = new Date().toISOString();
  const stamped: CustomerReview = {
    ...review,
    createdAt: review.createdAt || now,
    updatedAt: now,
  };
  const nextReviews = exists
    ? data.reviews.map((r) => (r.id === review.id ? stamped : r))
    : [stamped, ...data.reviews];
  return saveStoreData({ ...data, reviews: nextReviews });
}

export function deleteReviewFromStore(data: StoreData, reviewId: string): StoreData {
  return saveStoreData({
    ...data,
    reviews: data.reviews.filter((r) => r.id !== reviewId),
  });
}

export function updateSiteContentInStore(
  data: StoreData,
  patch: Partial<SiteContent>
): StoreData {
  return saveStoreData({
    ...data,
    siteContent: {
      ...data.siteContent,
      ...patch,
      updatedAt: new Date().toISOString(),
    },
  });
}

// Cart helpers
export function calculateCartSummary(
  cart: CartItem[],
  products: Product[],
  siteContent: SiteContent = DEFAULT_SITE_CONTENT
) {
  let subtotal = 0;
  let totalItems = 0;
  let hasUnavailableItems = false;

  for (const item of cart) {
    const product = products.find((p) => p.id === item.productId);
    if (!product || product.stock <= 0) {
      hasUnavailableItems = true;
      continue;
    }
    const validQty = Math.min(item.quantity, product.stock);
    const unitPrice =
      product.discountPrice && product.discountPrice < product.price
        ? product.discountPrice
        : product.price;
    subtotal += unitPrice * validQty;
    totalItems += validQty;
  }

  const threshold = Math.max(0, siteContent.freeDeliveryThreshold);
  const baseFee = Math.max(0, siteContent.standardDeliveryFee);
  const shippingFee = subtotal === 0 ? 0 : subtotal >= threshold ? 0 : baseFee;
  const total = subtotal + shippingFee;
  const amountToFreeDelivery = Math.max(0, threshold - subtotal);

  return {
    subtotal,
    shippingFee,
    total,
    totalItems,
    amountToFreeDelivery,
    hasUnavailableItems,
  };
}

export function addItemToCartInStore(
  data: StoreData,
  productId: string,
  variation: string,
  quantity = 1
): StoreData {
  const product = data.products.find((p) => p.id === productId);
  if (!product || product.stock <= 0) return data;

  const safeQty = Math.max(1, Math.min(quantity, product.stock));
  const existing = data.cart.find(
    (c) => c.productId === productId && c.selectedVariation === variation
  );

  let nextCart: CartItem[];
  if (existing) {
    nextCart = data.cart.map((c) =>
      c.productId === productId && c.selectedVariation === variation
        ? { ...c, quantity: Math.min(product.stock, c.quantity + safeQty) }
        : c
    );
  } else {
    nextCart = [
      ...data.cart,
      {
        productId,
        selectedVariation: variation,
        quantity: safeQty,
        addedAt: new Date().toISOString(),
      },
    ];
  }

  return saveStoreData({ ...data, cart: nextCart });
}

export function updateCartQuantityInStore(
  data: StoreData,
  productId: string,
  variation: string,
  quantity: number
): StoreData {
  if (quantity <= 0) {
    return removeCartItemFromStore(data, productId, variation);
  }

  const product = data.products.find((p) => p.id === productId);
  if (!product || product.stock <= 0) {
    return removeCartItemFromStore(data, productId, variation);
  }
  const clamped = Math.min(quantity, product.stock);

  const nextCart = data.cart.map((c) =>
    c.productId === productId && c.selectedVariation === variation
      ? { ...c, quantity: clamped }
      : c
  );
  return saveStoreData({ ...data, cart: nextCart });
}

export function removeCartItemFromStore(
  data: StoreData,
  productId: string,
  variation: string
): StoreData {
  const nextCart = data.cart.filter(
    (c) => !(c.productId === productId && c.selectedVariation === variation)
  );
  return saveStoreData({ ...data, cart: nextCart });
}

function generateUniqueOrderId(orders: DemoOrder[]): string {
  let maxSeq = 1040;
  for (const ord of orders) {
    const m = /^QP-(\d+)$/.exec(ord.orderId);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
    }
  }
  return `QP-${maxSeq + 1}`;
}

// Order creation CRUD
export function createDemoOrderInStore(
  data: StoreData,
  customer: CustomerInfo
): { nextData: StoreData; order: DemoOrder | null } {
  const items: OrderItem[] = [];

  for (const cartItem of data.cart) {
    const product = data.products.find((p) => p.id === cartItem.productId);
    if (!product || product.stock <= 0) continue;
    const unitPrice =
      product.discountPrice && product.discountPrice < product.price
        ? product.discountPrice
        : product.price;
    const qty = Math.min(cartItem.quantity, product.stock);
    if (qty <= 0) continue;
    items.push({
      productId: product.id,
      name: product.name,
      image: product.image,
      variation: cartItem.selectedVariation,
      unitPrice,
      quantity: qty,
      lineTotal: unitPrice * qty,
    });
  }

  if (items.length === 0) {
    return { nextData: data, order: null };
  }

  const sanitizedCustomer: CustomerInfo = {
    fullName: sanitizeText(customer.fullName, 100),
    phone: sanitizeText(customer.phone, 24),
    email: sanitizeText(customer.email, 120),
    city: sanitizeText(customer.city, 60) || 'Lahore',
    area: sanitizeText(customer.area, 120),
    address: sanitizeText(customer.address, 260),
    notes: sanitizeText(customer.notes, 240),
    paymentMethod: customer.paymentMethod === 'bank_transfer' ? 'bank_transfer' : 'cod',
  };

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const threshold = Math.max(0, data.siteContent.freeDeliveryThreshold);
  const baseFee = Math.max(0, data.siteContent.standardDeliveryFee);
  const shippingFee = subtotal >= threshold ? 0 : baseFee;
  const total = subtotal + shippingFee;

  const order: DemoOrder = {
    orderId: generateUniqueOrderId(data.orders),
    createdAt: new Date().toISOString(),
    status: 'Confirmed',
    customer: sanitizedCustomer,
    items,
    subtotal,
    shippingFee,
    total,
  };

  const nextProducts = data.products.map((product) => {
    const orderedQty = items
      .filter((i) => i.productId === product.id)
      .reduce((acc, i) => acc + i.quantity, 0);
    if (orderedQty === 0) return product;
    return {
      ...product,
      stock: Math.max(0, product.stock - orderedQty),
      updatedAt: new Date().toISOString(),
    };
  });

  const nextData = saveStoreData({
    ...data,
    products: nextProducts,
    cart: [],
    customerInfo: sanitizedCustomer,
    orders: [order, ...data.orders],
  });

  return { nextData, order };
}
