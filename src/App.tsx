import React, { Suspense, lazy } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { Navbar } from './components/Navbar';
import { ShoppingChatbot } from './components/ShoppingChatbot';
import { ToastContainer } from './components/ToastContainer';

// Code-split secondary routes and admin modules so public visitors only load required chunks
const ShopCatalog = lazy(() =>
  import('./components/ShopCatalog').then((m) => ({ default: m.ShopCatalog }))
);
const ProductDetailPage = lazy(() =>
  import('./components/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const WishlistPage = lazy(() =>
  import('./components/WishlistPage').then((m) => ({ default: m.WishlistPage }))
);
const CheckoutPage = lazy(() =>
  import('./components/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderConfirmationPage = lazy(() =>
  import('./components/OrderConfirmationPage').then((m) => ({ default: m.OrderConfirmationPage }))
);
const OrdersPage = lazy(() =>
  import('./components/OrdersPage').then((m) => ({ default: m.OrdersPage }))
);
const ContactPage = lazy(() =>
  import('./components/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const AdminLoginPage = lazy(() =>
  import('./components/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

function RouteLoadingFallback() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center px-4 py-16">
      <div className="text-center space-y-2">
        <div className="w-7 h-7 border-2 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-medium text-slate-500">Loading view...</p>
      </div>
    </div>
  );
}

function StorefrontShell() {
  const { route, adminSession } = useStore();

  if (route.page === 'admin-login') {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <AdminLoginPage />
        <ToastContainer />
      </Suspense>
    );
  }

  if (route.page === 'admin') {
    if (!adminSession) {
      return (
        <Suspense fallback={<RouteLoadingFallback />}>
          <AdminLoginPage />
          <ToastContainer />
        </Suspense>
      );
    }
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <AdminDashboard activeSection={route.section} />
        <ToastContainer />
      </Suspense>
    );
  }

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return <HomePage />;
      case 'shop':
        return <ShopCatalog initialCategory={route.category} initialFilter={route.filter} />;
      case 'product':
        return <ProductDetailPage slug={route.slug} />;
      case 'wishlist':
        return <WishlistPage />;
      case 'checkout':
        return <CheckoutPage />;
      case 'order-confirmation':
        return <OrderConfirmationPage orderId={route.orderId} />;
      case 'orders':
        return <OrdersPage />;
      case 'contact':
        return <ContactPage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-slate-900 focus:text-white focus:text-xs focus:font-semibold focus:rounded-lg"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="flex-1">
        <Suspense fallback={<RouteLoadingFallback />}>{renderPage()}</Suspense>
      </main>
      <Footer />
      <CartDrawer />
      <ShoppingChatbot />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <StorefrontShell />
    </StoreProvider>
  );
}
