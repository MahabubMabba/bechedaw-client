# Bechedaw Client

Frontend application for **Bechedaw.com**, a community marketplace for pre-owned goods built with Next.js App Router and JavaScript.

## Features

- Public browsing without login: Home, Browse Listings, Product Details, Categories, Search Results, About, Contact, and Become a Seller.
- Reusable login-required dialog when logged-out visitors click protected actions (Wishlist, Buy Now, Write a Review, or saving AI recommendations), keeping their intended redirect destination.
- Authentication with Better Auth (email/password + Google OAuth) and short-lived JWTs sent to the Express backend.
- Light and Dark theme toggle using Tailwind CSS tokens (`#F4F3EF` / `#171B18` with `#75836F` accent).
- Buyer Dashboard: Overview, Orders, Order Details & Reviews, Wishlist, Payments, Become a Seller, Notifications, Profile.
- Seller Dashboard: Overview & Revenue Analytics, Add/Edit/Delete Listings, Approval Status, Sales & Orders, Payments, Notifications, Profile.
- Admin Dashboard: Platform Analytics, Manage Users, Seller Applications & Approval, Moderate Listings, Manage Categories, Manage Orders & Refunds, Transactions, Moderate Reviews.
- Stripe Checkout test-mode flow with webhook-driven order confirmation polling on `/payment/success`.
- Floating Gemini AI shopping assistant that recommends only live, approved listings.

## Tech Stack

- Next.js (App Router, JavaScript)
- React 19
- Tailwind CSS v4
- Radix UI / ShadCN-style components
- Lucide React
- Better Auth + MongoDB adapter
- Recharts
- Sonner (toasts)
- next-themes

## Installation

```bash
npm install
```

## Run Commands

```bash
# Development server (http://localhost:3000)
npm run dev

# Production build
npm run build

# Start production build
npm start

# Lint
npm run lint
```

## Environment Variable Names

Configure these in `.env` (or `.env.local`). Never commit or share secret values.

- `NEXT_PUBLIC_APP_URL` — Frontend base URL (e.g. `http://localhost:3000`)
- `NEXT_PUBLIC_API_URL` — Express backend base URL (e.g. `http://localhost:5000`)
- `BETTER_AUTH_SECRET` — Secret used by Better Auth to sign sessions/tokens
- `BETTER_AUTH_URL` — Auth base URL matching the frontend URL
- `BETTER_AUTH_TRUSTED_ORIGINS` — Comma-separated allowed origins for auth requests
- `MONGODB_URI` — MongoDB connection string
- `DB_NAME` — MongoDB database name
- `GOOGLE_CLIENT_ID` — Google OAuth client ID (optional for email/password only)
- `GOOGLE_CLIENT_SECRET` — Google OAuth client secret (optional for email/password only)
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` — Stripe publishable test key

## Stripe Webhook Setup

The webhook endpoint lives on the backend (`bechedaw-server`). After starting both apps, forward Stripe events to:

```bash
stripe listen --forward-to http://localhost:5000/api/payments/webhook
```

Copy the generated signing secret into `STRIPE_WEBHOOK_SECRET` in `bechedaw-server/.env`.

## Key Routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Home page with search, categories, featured/latest listings |
| `/listings` | Public | Browse, filter, sort, paginate listings |
| `/listings/[id]` | Public | Product details, seller stats, Buy Now, Wishlist, Review prompt |
| `/categories` | Public | Browse all active categories |
| `/categories/[id]` | Public | Listings inside a category |
| `/search` | Public | Backend-powered search results |
| `/about`, `/contact`, `/terms` | Public | Info and contact form |
| `/become-seller` | Public | Seller onboarding info |
| `/login`, `/register` | Public | Sign in and registration (buyer or seller application) |
| `/checkout/[id]` | Logged-in | Shipping form & Stripe Checkout redirect |
| `/payment/success`, `/payment/cancel` | Public/Logged-in | Stripe return pages (never mark order paid client-side) |
| `/dashboard/user/*` | Buyer | Orders, Wishlist, Reviews, Payments, Become a Seller |
| `/dashboard/seller/*` | Approved Seller | Analytics, Listings CRUD, Sales, Payments |
| `/dashboard/admin/*` | Admin | Analytics, Users, Sellers, Listings, Categories, Orders, Transactions, Reviews |
