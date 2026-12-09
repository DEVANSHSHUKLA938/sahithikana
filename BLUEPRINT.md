# SahiThikana — Master Engineering Blueprint

## 3 Non-Negotiable Architecture Rules
1. Zero-Sleep Hosting: Next.js App Router on Vercel (0 cold-start sleep) + Cached MongoDB Atlas connection (lib/mongodb.ts).
2. Zero-Timeout Uploads: Cloudinary Direct Signed Upload via Parchi API (app/api/upload/sign/route.ts) so heavy videos never hit serverless 10s timeouts.
3. No-Forgetting Tracker: Every completed file must be marked [x] in this file before moving to the next step.

## 3 Budget Tiers (Auto-Assigned by Rent)
- Local (< Rs 6,000): Budget single rooms, lodges, basic PGs
- Plus (Rs 6,000 - Rs 12,000): Furnished PGs, AC rooms, shared flats
- Select (> Rs 12,000): Co-living studios, 1RK, 1BHK flats

## 6 Core Features
1. Default Bilingual (EN / Hindi) + Regional Switcher (Tamil, Telugu, Kannada, Marathi, Bengali)
2. Live-Video Verification (30-sec live geotagged room video, no old photos)
3. Asli Kharcha Calculator (Base Rent + Bijli/unit + Cooler/AC + Tiffin)
4. Move-In Saboot Vault (Immutable timestamped move-in video lock)
5. AI Rent Agreement Checker + Parent WhatsApp Connect (One-click report & receipt share)
6. Integrated Tiffin (3-day trial) & 1-Click Maintenance Complaint

---

## 5-Phase Execution Checklist

### Phase 1: Setup & Keys
- [x] MongoDB Atlas, Cloudinary, Gemini AI keys configured in .env.local
- [x] Next.js + Tailwind + Mongoose setup

### Phase 2: Database Models & Direct Signed Upload (Parchi API)
- [x] lib/mongodb.ts (Cached IPv4 MongoDB connection)
- [x] lib/cloudinary.ts (Cloudinary config)
- [x] models/Agreement.ts (AI agreement analysis schema)
- [x] models/User.ts (Tenant/Owner + Parent WhatsApp + Language schema)
- [x] models/Property.ts (Auto priceTier Local/Plus/Select + Live Video + Asli Kharcha fields)
- [x] models/SabootVault.ts (Immutable move-in proof schema)
- [x] app/api/upload/sign/route.ts (Cloudinary Parchi / Signature API)

### Phase 3: Core APIs & Parent WhatsApp Connect
- [x] app/api/auth/route.ts (Phone login + HTTP-only JWT cookie)
- [x] app/api/properties/route.ts (GET filter by city/priceTier/type + POST create listing)
- [x] app/api/vault/route.ts (GET/POST immutable move-in proof)
- [x] lib/whatsapp.ts (Parent WhatsApp Share helper ready for UI)

### Phase 4: Clean Bilingual Anti-AI UI
- [x] i18n/dictionaries.ts & LangContext (EN / Hindi + 5 regional languages)
- [x] app/page.tsx (Home Search + Local / Plus / Select tabs + Verified Property Cards)
- [x] app/check-agreement/page.tsx (Dedicated route for AI Rent Agreement Analyzer + Parent WhatsApp)
- [x] app/property/[id]/page.tsx (Live Video Player + Asli Kharcha Calculator + Tiffin + WhatsApp Share)
- [x] app/owner/list/page.tsx (Bilingual Owner Listing Form + Direct Cloudinary Video Upload)
- [x] app/vault/page.tsx (Move-In Saboot Vault page)

### Phase 5: PWA & Zero-Sleep Live Deployment
- [x] public/manifest.json (Mobile PWA installable app)
- [ ] GitHub Push + Vercel Production Deploy + Live End-to-End Verification

- [x] Proptech Color & Labeled Form UI Overhaul (Teal/Coral/Amber theme, explicit English/Hindi labels above all inputs, zero Hinglish)
- [x] Custom Brand Logo (public/logo.svg, app/icon.svg, BrandLogo.tsx) & proprietary Legal Shield badge
- [x] Standalone Home-Tiffin 3-Day Trial module (/tiffin), Role-Adaptive Navbar (Student/Owner/Admin), & Voice-Guided Form Filling (VoiceInput.tsx)
