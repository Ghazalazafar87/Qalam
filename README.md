# Qalam & Paper — Stationery & School Supplies E-Commerce Store

A modern, mobile-first Pakistani stationery and school supplies e-commerce storefront built with **React, TypeScript, Vite, and Tailwind CSS**, using **Browser LocalStorage** as its zero-backend persistence layer. Ready for instant deployment on **Vercel**.

---

## Features

- **10 Complete Shopping Categories (30 Sample Products):**
  1. School Bags & Backpacks
  2. Readers & Story Books
  3. Lunch Boxes
  4. Water Bottles
  5. Pencil Holders & Pouches
  6. Pens, Pencils & Markers
  7. Notebooks & Registers
  8. Painting & Drawing Supplies
  9. Art & Craft Materials
  10. School Accessories
- **Pakistani E-Commerce Experience:**
  - Prices formatted in PKR (`Rs. 360`, `Rs. 1,499`, `Rs. 3,199`)
  - Cash on Delivery (COD) checkout with City, Area/Sector, Complete Street Address, and `03XX-XXXXXXX` phone validation
  - Automatic free delivery threshold (`Rs. 2,500+`)
- **Rule-Based Interactive Shopping Assistant:**
  - Queries live LocalStorage catalogue by category, keywords, discount offers, and PKR budget (`"water bottle under 1500"`)
  - Displays clickable product cards with direct **Add to Cart** actions inside chat
- **WhatsApp Business Integration (`03126687237`):**
  - Floating WhatsApp button (`https://wa.me/923126687237`)
  - Pre-filled WhatsApp order inquiry on product detail pages and order confirmation receipts
  - Dedicated Contact Us page

- **Protected Admin Panel (`#/admin` & `#/admin/login`):**
  - Restricted single-administrator sign-in verified against a salted PBKDF2-SHA256 digest (`src/lib/adminAuth.ts`)
  - Protected routes automatically redirect unauthenticated users to `#/admin/login` without exposing credentials in the public storefront
  - Complete CRUD management for Products, Categories, Customer Orders, Storefront Copy/Shipping Settings, and Customer Reviews
  - Real-time synchronization between the Admin Dashboard and the public storefront

---

## 1. Installation Instructions

```bash
npm install
```

## 2. Running the Development Server

Start the local development server on port `3000`:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

To verify TypeScript types and the production bundle:

```bash
npm run lint
npm run build
```

---

## 3. Project Structure

```text
├── index.html                  # Document entry, SEO meta tags, Google Fonts
├── metadata.json               # App metadata
├── package.json                # Dependencies and build scripts
├── vercel.json                 # Vercel SPA rewrite rules
└── src/
    ├── App.tsx                 # Root StoreProvider, storefront shell, and admin shell
    ├── index.css               # Tailwind CSS v4 config and typography tokens
    ├── main.tsx                # React 19 DOM entry point
    ├── assets/images/          # Studio product & hero photography
    ├── types/store.ts          # TypeScript interfaces for products, cart, orders, admin
    ├── data/catalog.ts         # 10 categories, 30 PKR products, default site content & reviews
    ├── lib/
    │   ├── storage.ts          # Centralized versioned LocalStorage CRUD engine
    │   ├── adminAuth.ts        # Salted PBKDF2-SHA256 admin credentials & session management
    │   ├── sanitize.ts         # Input text/slug/URL/email validation helpers
    │   └── chatbotEngine.ts    # Lightweight rule-based product & FAQ assistant
    ├── context/
    │   └── StoreContext.tsx    # Synchronized React Context state, route guards & hash routing
    └── components/
        ├── Navbar.tsx
        ├── HomePage.tsx
        ├── ShopCatalog.tsx
        ├── ProductCard.tsx
        ├── ProductDetailPage.tsx
        ├── ProductImage.tsx
        ├── CartDrawer.tsx
        ├── CheckoutPage.tsx
        ├── OrderConfirmationPage.tsx
        ├── WishlistPage.tsx
        ├── OrdersPage.tsx
        ├── ContactPage.tsx
        ├── ShoppingChatbot.tsx
        ├── ToastContainer.tsx
        ├── Footer.tsx
        └── admin/
            ├── AdminLoginPage.tsx
            ├── AdminDashboard.tsx
            ├── AdminProductModal.tsx
            ├── AdminCategoryModal.tsx
            ├── AdminDetailModals.tsx
            └── ConfirmDialog.tsx
```

---

## 4. How LocalStorage Persistence & Admin Auth Work

All storefront state is persisted under a single versioned key (`qalam_paper_store`, schema version `1.2.0`) inside `src/lib/storage.ts`:

- **First Visit Initialization:** On initial load in a browser (`typeof window !== 'undefined'`), `initializeStoreData()` seeds the 30-item product catalogue, 10 categories, customer reviews, and default site settings without overwriting existing data on subsequent reloads.
- **Data Stored:**
  - `products` & `categories` (full CRUD via the protected Admin Panel)
  - `siteContent` (dynamic brand name, hero headline/subtitle, promo banner, delivery fee/threshold, WhatsApp number)
  - `reviews` (customer testimonials displayed on the homepage)
  - `cart`, `wishlist`, `customerInfo`, `preferences`, `orders`, `shoppingHistory`
- **Admin Authentication (`src/lib/adminAuth.ts`):**
  - Session state is stored under `qalam_paper_admin_session_v2` (12-hour session token expiry) and validated strictly against the authorized administrator email.
  - Password verification uses salted PBKDF2-SHA256 in the browser; plain-text passwords are never stored in `localStorage` or exposed in the public interface.
  - Note: Client-side LocalStorage authentication is designed for zero-backend/demo deployments; a full multi-user production deployment should pair with a server-side auth & database layer.

---

## 5. Deploying on Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in the [Vercel Dashboard](https://vercel.com/new).
3. Keep the detected **Vite** framework preset:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy**. No environment variables or external database credentials are required.
