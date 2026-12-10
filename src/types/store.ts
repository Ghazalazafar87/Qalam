export type CategoryId = string;

export interface CategoryInfo {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  image: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductVariation {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  category: CategoryId;
  description: string;
  highlights: string[];
  price: number;
  discountPrice?: number;
  rating: number;
  reviewCount: number;
  variations: ProductVariation[];
  stock: number;
  image: string;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isFeatured?: boolean;
  isRecommended?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CustomerReview {
  id: string;
  name: string;
  role: string;
  city: string;
  quote: string;
  rating: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface SiteContent {
  brandName: string;
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  promoBannerText: string;
  freeDeliveryThreshold: number;
  standardDeliveryFee: number;
  whatsappDisplay: string;
  supportHours: string;
  updatedAt?: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  selectedVariation: string;
  addedAt: string;
}

export interface WishlistItem {
  productId: string;
  addedAt: string;
}

export interface CustomerInfo {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  area: string;
  address: string;
  notes: string;
  paymentMethod: 'cod' | 'bank_transfer';
}

export interface CustomerPreferences {
  newsletterEmail?: string;
  newsletterSubscribedAt?: string;
  preferredSort: 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'newest';
  promoBannerDismissed: boolean;
}

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  variation: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export type OrderStatus =
  | 'Confirmed'
  | 'Preparing Shipment'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export interface DemoOrder {
  orderId: string;
  createdAt: string;
  updatedAt?: string;
  status: OrderStatus;
  customer: CustomerInfo;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
}

export interface StoreData {
  version: string;
  categories: CategoryInfo[];
  products: Product[];
  reviews: CustomerReview[];
  siteContent: SiteContent;
  cart: CartItem[];
  wishlist: WishlistItem[];
  customerInfo: CustomerInfo;
  preferences: CustomerPreferences;
  orders: DemoOrder[];
  shoppingHistory: string[];
}

export type AdminSection = 'overview' | 'products' | 'categories' | 'orders' | 'content';

export type RouteView =
  | { page: 'home' }
  | { page: 'shop'; category?: CategoryId; filter?: string }
  | { page: 'product'; slug: string }
  | { page: 'wishlist' }
  | { page: 'checkout' }
  | { page: 'order-confirmation'; orderId: string }
  | { page: 'orders' }
  | { page: 'contact' }
  | { page: 'admin-login' }
  | { page: 'admin'; section?: AdminSection };

export interface AdminSession {
  sessionToken: string;
  email: string;
  displayName: string;
  role: 'Administrator';
  issuedAt: string;
  expiresAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  suggestedProducts?: Product[];
  quickLinks?: { label: string; route: RouteView }[];
}

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
