import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  ExternalLink,
  Eye,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShoppingBag,
  Star,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { formatPKR, getEffectivePrice } from '../../data/catalog';
import { sanitizeText } from '../../lib/sanitize';
import { useStore } from '../../context/StoreContext';
import {
  AdminSection,
  CategoryInfo,
  CustomerReview,
  DemoOrder,
  OrderStatus,
  Product,
} from '../../types/store';
import { ProductImage } from '../ProductImage';
import { AdminCategoryModal } from './AdminCategoryModal';
import {
  AdminProfileModal,
  OrderInspectModal,
  ProductInspectModal,
  ReviewEditModal,
} from './AdminDetailModals';
import { AdminProductModal } from './AdminProductModal';
import { ConfirmDialog } from './ConfirmDialog';

type StockFilter = 'all' | 'in-stock' | 'low-stock' | 'out-of-stock' | 'discounted';

const NAV_ITEMS: { id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: FolderTree },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'content', label: 'Site Content', icon: Settings },
];

export const AdminDashboard: React.FC<{ activeSection?: AdminSection }> = ({
  activeSection = 'overview',
}) => {
  const {
    store,
    adminSession,
    navigate,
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
    showToast,
  } = useStore();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Filters & search
  const [productSearch, setProductSearch] = useState('');
  const [productCatFilter, setProductCatFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [categorySearch, setCategorySearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');

  // Modals
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [inspectingProduct, setInspectingProduct] = useState<Product | null>(null);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryInfo | null>(null);

  const [inspectingOrder, setInspectingOrder] = useState<DemoOrder | null>(null);

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<CustomerReview | null>(null);

  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Confirm dialog state
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    action: () => void;
  }>({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Delete',
    action: () => {},
  });

  // Site content form state
  const [siteForm, setSiteForm] = useState(() => ({ ...store.siteContent }));
  useEffect(() => {
    setSiteForm({ ...store.siteContent });
  }, [store.siteContent]);

  // Keep inspected order synced when status updates
  useEffect(() => {
    if (inspectingOrder) {
      const latest = store.orders.find((o) => o.orderId === inspectingOrder.orderId) || null;
      setInspectingOrder(latest);
    }
  }, [store.orders, inspectingOrder?.orderId]);

  // Statistics
  const totalRevenue = useMemo(
    () =>
      store.orders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((sum, o) => sum + o.total, 0),
    [store.orders]
  );

  const lowStockCount = useMemo(
    () => store.products.filter((p) => p.stock > 0 && p.stock <= 15).length,
    [store.products]
  );

  const outOfStockCount = useMemo(
    () => store.products.filter((p) => p.stock <= 0).length,
    [store.products]
  );

  const recentlyAdded = useMemo(
    () =>
      [...store.products]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5),
    [store.products]
  );

  const recentlyUpdated = useMemo(
    () =>
      [...store.products]
        .filter((p) => Boolean(p.updatedAt))
        .sort(
          (a, b) =>
            new Date(b.updatedAt || b.createdAt).getTime() -
            new Date(a.updatedAt || a.createdAt).getTime()
        )
        .slice(0, 5),
    [store.products]
  );

  // Filtered tables
  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return store.products.filter((p) => {
      if (productCatFilter !== 'all' && p.category !== productCatFilter) return false;
      if (stockFilter === 'in-stock' && p.stock <= 0) return false;
      if (stockFilter === 'low-stock' && (p.stock <= 0 || p.stock > 15)) return false;
      if (stockFilter === 'out-of-stock' && p.stock > 0) return false;
      if (stockFilter === 'discounted' && !(p.discountPrice && p.discountPrice < p.price)) {
        return false;
      }
      if (q) {
        const catName = store.categories.find((c) => c.id === p.category)?.name.toLowerCase() ?? '';
        const text = `${p.name} ${p.sku} ${p.description} ${catName}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [store.products, store.categories, productSearch, productCatFilter, stockFilter]);

  const filteredCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    return store.categories.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.shortName.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
  }, [store.categories, categorySearch]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return store.orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (q) {
        const text = `${o.orderId} ${o.customer.fullName} ${o.customer.phone} ${o.customer.city} ${o.customer.area}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [store.orders, orderSearch, orderStatusFilter]);

  if (!adminSession) {
    return null;
  }

  const openAddProduct = () => {
    setEditingProduct(null);
    setProductModalOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductModalOpen(true);
  };

  const askDeleteProduct = (product: Product) => {
    setConfirmState({
      open: true,
      title: 'Delete Product?',
      description: `Are you sure you want to delete "${product.name}" (${product.sku})? It will also be removed from active carts and wishlists.`,
      confirmLabel: 'Delete Product',
      action: () => {
        deleteProduct(product.id);
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  const askDeleteCategory = (category: CategoryInfo) => {
    const count = store.products.filter((p) => p.category === category.id).length;
    if (count > 0) {
      showToast(
        `Move or delete the ${count} product(s) in "${category.name}" before deleting this category.`,
        'error'
      );
      return;
    }
    setConfirmState({
      open: true,
      title: 'Delete Category?',
      description: `Are you sure you want to remove "${category.name}" from the storefront?`,
      confirmLabel: 'Delete Category',
      action: () => {
        deleteCategory(category.id);
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  const askDeleteOrder = (order: DemoOrder) => {
    setConfirmState({
      open: true,
      title: `Delete Order ${order.orderId}?`,
      description: `Remove order receipt for ${order.customer.fullName} (${formatPKR(order.total)}) from LocalStorage history?`,
      confirmLabel: 'Delete Order',
      action: () => {
        deleteOrder(order.orderId);
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  const askDeleteReview = (review: CustomerReview) => {
    setConfirmState({
      open: true,
      title: 'Delete Customer Review?',
      description: `Remove testimonial by ${review.name} (${review.city}) from the homepage?`,
      confirmLabel: 'Delete Review',
      action: () => {
        deleteReview(review.id);
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  const handleSiteContentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const threshold = Number(siteForm.freeDeliveryThreshold);
    const fee = Number(siteForm.standardDeliveryFee);
    if (!Number.isFinite(threshold) || threshold < 0 || !Number.isFinite(fee) || fee < 0) {
      showToast('Shipping amounts must be valid non-negative numbers.', 'error');
      return;
    }
    updateSiteContent({
      brandName: sanitizeText(siteForm.brandName, 60) || 'Qalam & Paper',
      heroKicker: sanitizeText(siteForm.heroKicker, 100),
      heroTitle: sanitizeText(siteForm.heroTitle, 200),
      heroSubtitle: sanitizeText(siteForm.heroSubtitle, 400),
      promoBannerText: sanitizeText(siteForm.promoBannerText, 160),
      freeDeliveryThreshold: Math.round(threshold),
      standardDeliveryFee: Math.round(fee),
      whatsappDisplay: sanitizeText(siteForm.whatsappDisplay, 24) || '03126687237',
      supportHours: sanitizeText(siteForm.supportHours, 100),
    });
  };

  const sectionLabel =
    NAV_ITEMS.find((item) => item.id === activeSection)?.label || 'Overview';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-100 flex flex-col justify-between transition-transform duration-200 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate({ page: 'admin', section: 'overview' })}
              className="font-display text-lg font-bold tracking-tight text-white truncate"
            >
              {store.siteContent.brandName}
            </button>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="Close sidebar"
              className="lg:hidden p-1.5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Nav Links */}
          <nav className="p-3 space-y-1" aria-label="Admin Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              const badgeCount =
                item.id === 'products'
                  ? store.products.length
                  : item.id === 'categories'
                  ? store.categories.length
                  : item.id === 'orders'
                  ? store.orders.length
                  : null;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMobileSidebarOpen(false);
                    navigate({ page: 'admin', section: item.id });
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {badgeCount !== null && (
                    <span
                      className={`text-xs tabular-nums ${
                        active ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Admin Profile & Actions */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="w-full text-left p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 transition-colors flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {adminSession.displayName}
              </p>
              <p className="text-[11px] text-slate-400 truncate">{adminSession.email}</p>
            </div>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 text-xs font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Storefront
            </button>
            <button
              type="button"
              onClick={signOutAdmin}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600/20 text-rose-300 hover:bg-rose-600/30 text-xs font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-500">Admin</span>
              <span className="text-slate-300">/</span>
              <span className="font-semibold text-slate-900">{sectionLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openAddProduct}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 text-white text-xs sm:text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-8">
          {/* OVERVIEW SECTION */}
          {activeSection === 'overview' && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                    Dashboard Overview
                  </h1>
                  <p className="text-sm text-slate-600 mt-1">
                    Real-time inventory, categories, and customer order metrics stored in LocalStorage.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCategory(null);
                      setCategoryModalOpen(true);
                    }}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                  >
                    + New Category
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'admin', section: 'orders' })}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                  >
                    View Orders
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'admin', section: 'content' })}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                  >
                    Edit Hero &amp; Delivery
                  </button>
                </div>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Total Products
                  </p>
                  <p className="font-display text-3xl font-bold text-slate-900 mt-2 tabular-nums">
                    {store.products.length}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 tabular-nums">
                    {store.products.filter((p) => p.discountPrice && p.discountPrice < p.price).length} on active discount
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Total Categories
                  </p>
                  <p className="font-display text-3xl font-bold text-slate-900 mt-2 tabular-nums">
                    {store.categories.length}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Active storefront departments
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Orders &amp; Revenue
                  </p>
                  <p className="font-display text-3xl font-bold text-slate-900 mt-2 tabular-nums">
                    {formatPKR(totalRevenue)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 tabular-nums">
                    Across {store.orders.length} total order(s)
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Inventory Alerts
                  </p>
                  <p className="font-display text-3xl font-bold text-slate-900 mt-2 tabular-nums">
                    {lowStockCount + outOfStockCount}
                  </p>
                  <p className="text-xs text-amber-700 mt-1 tabular-nums">
                    {lowStockCount} low stock · {outOfStockCount} out of stock
                  </p>
                </div>
              </div>

              {/* Recently Added & Recently Updated */}
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Recently Added Products
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'admin', section: 'products' })}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Manage All
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {recentlyAdded.map((item) => (
                      <div key={item.id} className="px-5 py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                            <ProductImage src={item.image} alt={item.name} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                            <p className="text-xs text-slate-500 tabular-nums">
                              {formatPKR(getEffectivePrice(item))} · Stock {item.stock}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openEditProduct(item)}
                          className="p-2 text-slate-400 hover:text-blue-700 shrink-0"
                          aria-label={`Edit ${item.name}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Recently Updated Items
                    </h2>
                    <span className="text-xs text-slate-500">Live edits</span>
                  </div>
                  {recentlyUpdated.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500">
                      Items edited or restocked in the Admin Panel or ordered at checkout will appear here.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {recentlyUpdated.map((item) => (
                        <div key={item.id} className="px-5 py-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                              <ProductImage src={item.image} alt={item.name} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                              <p className="text-xs text-slate-500 tabular-nums">
                                Updated{' '}
                                {new Date(item.updatedAt || item.createdAt).toLocaleDateString('en-PK', {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setInspectingProduct(item)}
                            className="p-2 text-slate-400 hover:text-slate-700 shrink-0"
                            aria-label={`View ${item.name}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* PRODUCTS CRUD SECTION */}
          {activeSection === 'products' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-900">
                    Products Management ({filteredProducts.length})
                  </h1>
                  <p className="text-sm text-slate-600 mt-1">
                    Add, edit, restock, or delete products. Changes sync immediately across the store.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddProduct}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 self-start"
                >
                  <Plus className="w-4 h-4" />
                  Add New Product
                </button>
              </div>

              {/* Filter Bar */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search by product name, SKU, or keyword..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <select
                  value={productCatFilter}
                  onChange={(e) => setProductCatFilter(e.target.value)}
                  className="sm:col-span-4 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value="all">All Categories ({store.categories.length})</option>
                  {store.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <select
                  value={stockFilter}
                  onChange={(e) => setStockFilter(e.target.value as StockFilter)}
                  className="sm:col-span-3 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value="all">All Statuses</option>
                  <option value="in-stock">In Stock</option>
                  <option value="low-stock">Low Stock (≤ 15)</option>
                  <option value="out-of-stock">Out of Stock</option>
                  <option value="discounted">Discounted Items</option>
                </select>
              </div>

              {/* Products Table */}
              {filteredProducts.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                  <p className="font-semibold text-slate-900">No products match your filters</p>
                  <p className="text-sm text-slate-500 mt-1 mb-4">
                    Clear your search or add a new stationery product.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setProductSearch('');
                      setProductCatFilter('all');
                      setStockFilter('all');
                    }}
                    className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                  >
                    Clear Filters
                  </button>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          <th className="py-3 px-4">Product</th>
                          <th className="py-3 px-4">Category</th>
                          <th className="py-3 px-4 text-right">Price (PKR)</th>
                          <th className="py-3 px-4 text-right">Stock</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredProducts.map((product) => {
                          const catName =
                            store.categories.find((c) => c.id === product.category)?.shortName ||
                            product.category;
                          const effective = getEffectivePrice(product);
                          const hasDiscount =
                            Boolean(product.discountPrice && product.discountPrice < product.price);
                          return (
                            <tr key={product.id} className="hover:bg-slate-50/70">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3 min-w-[220px]">
                                  <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                                    <ProductImage src={product.image} alt={product.name} />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-semibold text-slate-900 truncate max-w-[260px]">
                                      {product.name}
                                    </p>
                                    <p className="text-xs font-mono text-slate-500">{product.sku}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                                {catName}
                              </td>
                              <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                                <span className="font-semibold text-slate-900">
                                  {formatPKR(effective)}
                                </span>
                                {hasDiscount && (
                                  <span className="block text-xs text-slate-400 line-through">
                                    {formatPKR(product.price)}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                                <span
                                  className={`text-xs font-semibold ${
                                    product.stock <= 0
                                      ? 'text-rose-600'
                                      : product.stock <= 15
                                      ? 'text-amber-700'
                                      : 'text-emerald-700'
                                  }`}
                                >
                                  {product.stock <= 0 ? 'Out (0)' : product.stock}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setInspectingProduct(product)}
                                    aria-label={`View ${product.name}`}
                                    className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditProduct(product)}
                                    aria-label={`Edit ${product.name}`}
                                    className="p-2 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => askDeleteProduct(product)}
                                    aria-label={`Delete ${product.name}`}
                                    className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CATEGORIES CRUD SECTION */}
          {activeSection === 'categories' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-900">
                    Categories Management ({store.categories.length})
                  </h1>
                  <p className="text-sm text-slate-600 mt-1">
                    Create, rename, or remove storefront shopping departments dynamically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(null);
                    setCategoryModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 self-start"
                >
                  <Plus className="w-4 h-4" />
                  Add Category
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="relative max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={categorySearch}
                    onChange={(e) => setCategorySearch(e.target.value)}
                    placeholder="Search categories..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Short Label</th>
                        <th className="py-3 px-4 text-right">Products</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredCategories.map((cat) => {
                        const prodCount = store.products.filter((p) => p.category === cat.id).length;
                        return (
                          <tr key={cat.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3 min-w-[220px]">
                                <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                                  <ProductImage src={cat.image} alt={cat.name} />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-900">{cat.name}</p>
                                  <p className="text-xs text-slate-500 line-clamp-1 max-w-md">
                                    {cat.description}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                              {cat.shortName}
                            </td>
                            <td className="py-3 px-4 text-right tabular-nums font-semibold text-slate-800">
                              {prodCount}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCategory(cat);
                                    setCategoryModalOpen(true);
                                  }}
                                  aria-label={`Edit ${cat.name}`}
                                  className="p-2 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => askDeleteCategory(cat)}
                                  aria-label={`Delete ${cat.name}`}
                                  className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ORDERS CRUD SECTION */}
          {activeSection === 'orders' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900">
                  Orders Management ({filteredOrders.length})
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Inspect customer Cash on Delivery orders, update fulfillment status, or remove demo orders.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-8 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search by Order ID, customer name, phone, or city..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value as 'all' | OrderStatus)}
                  className="sm:col-span-4 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value="all">All Order Statuses</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Preparing Shipment">Preparing Shipment</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                  <ShoppingBag className="w-9 h-9 text-slate-300 mx-auto mb-2" strokeWidth={1.5} />
                  <p className="font-semibold text-slate-900">No orders found</p>
                  <p className="text-sm text-slate-500 mt-1">
                    Customer orders placed through checkout will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          <th className="py-3 px-4">Order ID</th>
                          <th className="py-3 px-4">Customer</th>
                          <th className="py-3 px-4">City / Area</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Total</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredOrders.map((order) => (
                          <tr key={order.orderId} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                              {order.orderId}
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-semibold text-slate-900">{order.customer.fullName}</p>
                              <p className="text-xs text-slate-500 tabular-nums">{order.customer.phone}</p>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">
                              {order.customer.area}, {order.customer.city}
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={order.status}
                                onChange={(e) =>
                                  updateOrderStatus(order.orderId, e.target.value as OrderStatus)
                                }
                                aria-label={`Status for ${order.orderId}`}
                                className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
                              >
                                <option value="Confirmed">Confirmed</option>
                                <option value="Preparing Shipment">Preparing Shipment</option>
                                <option value="Dispatched">Dispatched</option>
                                <option value="Delivered">Delivered</option>
                                <option value="Cancelled">Cancelled</option>
                              </select>
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                              {formatPKR(order.total)}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setInspectingOrder(order)}
                                  aria-label={`Inspect order ${order.orderId}`}
                                  className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => askDeleteOrder(order)}
                                  aria-label={`Delete order ${order.orderId}`}
                                  className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SITE CONTENT & REVIEWS SECTION */}
          {activeSection === 'content' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900">
                  Website Content, Shipping &amp; Reviews
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Updates here immediately reflect on the public homepage, navigation bar, checkout, and chatbot.
                </p>
              </div>

              {/* Site Content Form */}
              <form
                onSubmit={handleSiteContentSubmit}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
              >
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Storefront Copy &amp; Delivery Settings
                </h2>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Store Brand Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={siteForm.brandName}
                      onChange={(e) => setSiteForm((f) => ({ ...f, brandName: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      WhatsApp &amp; Support Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={siteForm.whatsappDisplay}
                      onChange={(e) =>
                        setSiteForm((f) => ({ ...f, whatsappDisplay: e.target.value }))
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Hero Kicker Label
                    </label>
                    <input
                      type="text"
                      value={siteForm.heroKicker}
                      onChange={(e) => setSiteForm((f) => ({ ...f, heroKicker: e.target.value }))}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Top Announcement Prefix
                    </label>
                    <input
                      type="text"
                      value={siteForm.promoBannerText}
                      onChange={(e) =>
                        setSiteForm((f) => ({ ...f, promoBannerText: e.target.value }))
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hero Headline *
                  </label>
                  <input
                    type="text"
                    required
                    value={siteForm.heroTitle}
                    onChange={(e) => setSiteForm((f) => ({ ...f, heroTitle: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hero Subtitle *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={siteForm.heroSubtitle}
                    onChange={(e) => setSiteForm((f) => ({ ...f, heroSubtitle: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Free Delivery Threshold (PKR)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={siteForm.freeDeliveryThreshold}
                      onChange={(e) =>
                        setSiteForm((f) => ({
                          ...f,
                          freeDeliveryThreshold: Number(e.target.value),
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Standard COD Fee (PKR)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={siteForm.standardDeliveryFee}
                      onChange={(e) =>
                        setSiteForm((f) => ({
                          ...f,
                          standardDeliveryFee: Number(e.target.value),
                        }))
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Support Hours
                    </label>
                    <input
                      type="text"
                      value={siteForm.supportHours}
                      onChange={(e) =>
                        setSiteForm((f) => ({ ...f, supportHours: e.target.value }))
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800"
                  >
                    Save Storefront Settings
                  </button>
                </div>
              </form>

              {/* Customer Reviews Management */}
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Customer Testimonials ({store.reviews.length})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Displayed on the storefront homepage.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingReview(null);
                      setReviewModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Review
                  </button>
                </div>

                {store.reviews.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No customer reviews yet. Add one to display testimonials on the homepage.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {store.reviews.map((rev) => (
                      <div key={rev.id} className="p-5 flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">{rev.name}</span>
                            <span className="text-xs text-slate-500">
                              {rev.role} · {rev.city}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600 tabular-nums">
                              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                              {rev.rating}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600 leading-relaxed">{rev.quote}</p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReview(rev);
                              setReviewModalOpen(true);
                            }}
                            aria-label={`Edit review by ${rev.name}`}
                            className="p-2 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => askDeleteReview(rev)}
                            aria-label={`Delete review by ${rev.name}`}
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Danger Zone: Reset LocalStorage Storefront */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Reset Storefront Catalogue to Defaults
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Restores the original 30 products, 10 categories, reviews, and clears demo orders. Admin credentials remain intact.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      open: true,
                      title: 'Reset All Storefront Data?',
                      description:
                        'This restores the default 30 products, 10 categories, and clears carts, wishlists, and demo orders.',
                      confirmLabel: 'Reset Store Data',
                      action: () => {
                        resetDemoStore();
                        setConfirmState((prev) => ({ ...prev, open: false }));
                      },
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-rose-300 text-rose-700 text-xs font-semibold hover:bg-rose-50 shrink-0 self-start sm:self-auto"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo Store
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      <AdminProductModal
        open={productModalOpen}
        editingProduct={editingProduct}
        categories={store.categories}
        existingProducts={store.products}
        onSave={(product) => {
          upsertProduct(product);
          setProductModalOpen(false);
        }}
        onClose={() => setProductModalOpen(false)}
      />

      <ProductInspectModal
        product={inspectingProduct}
        categories={store.categories}
        onEdit={openEditProduct}
        onClose={() => setInspectingProduct(null)}
      />

      <AdminCategoryModal
        open={categoryModalOpen}
        editingCategory={editingCategory}
        existingCategories={store.categories}
        onSave={(category) => {
          upsertCategory(category);
          setCategoryModalOpen(false);
        }}
        onClose={() => setCategoryModalOpen(false)}
      />

      <OrderInspectModal
        order={inspectingOrder}
        onUpdateStatus={updateOrderStatus}
        onClose={() => setInspectingOrder(null)}
      />

      <ReviewEditModal
        open={reviewModalOpen}
        editingReview={editingReview}
        onSave={(review) => {
          upsertReview(review);
          setReviewModalOpen(false);
        }}
        onClose={() => setReviewModalOpen(false)}
      />

      <AdminProfileModal
        open={profileModalOpen}
        session={adminSession}
        onUpdateProfile={updateAdminAccountProfile}
        onClose={() => setProfileModalOpen(false)}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        onConfirm={confirmState.action}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
};
