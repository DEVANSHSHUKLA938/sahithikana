# SahiThikana

A full-stack web app for students and working professionals to find direct-to-owner rooms and home-cooked tiffin services without paying broker fees.

**Live App:** https://sahithikana.vercel.app

## What it does
- **Role-Based Dashboards:** Separate workflows and access controls for Tenants, Property Owners, and Tiffin Service providers.
- **Anti-Broker Verification:** Verification checks before room listings or tiffin kitchens go live.
- **Server-Side Checkout Validation:** Booking and subscription totals are calculated and verified on the server so prices cannot be tampered with from the client.
- **Edge-Case & Input Safety:** Server-side input validation, protected API routes, and clear loading, empty, and error states across listing and checkout flows.

## Architecture Flow
```text
Browser (Next.js App Router + TypeScript + Tailwind CSS)
   │
   ├── Public Pages ──► Listing Search, Filters, Room & Tiffin Details
   │
   └── Protected Actions ──► Next.js API Routes (/api/*)
                                │
                                ├── Auth & Role Guard (Tenant / Owner / Tiffin)
                                ├── Request Validation & Price Calculation
                                └── MongoDB (Users, Listings, Tiffins, Bookings)
