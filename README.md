# TUNCAR.TN - Enterprise Automotive Spare Parts Platform

## 🏗️ Architecture

TUNCAR.TN is a high-performance automotive spare parts ecosystem built on a **TecDoc-inspired 11-tier vehicle hierarchy**.

### Data Hierarchy (Immutable)
```
Manufacturer → Model → Generation → Body → Phase → Fuel → Engine Family → Engine → Transmission → DriveType → VehicleVariant (UUID)
```

**Golden Rule:** No spare part or inventory item ever links to a generic model. Every record MUST resolve to a `vehicle_variant_id` (UUID).

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install uuid framer-motion
npm install -D @types/uuid

# 2. Ensure src/data/vehicles.json exists with your vehicle data

# 3. Start development
npm run dev
```

## 📁 Project Structure

```
src/
├── types/
│   ├── vehicle.ts      # 11-tier hierarchy types + UUID doctrine
│   ├── parts.ts        # OEM, listings, cart, price validation
│   └── order.ts        # Orders, guarantee, timeline, admin
├── utils/
│   ├── vehicleMapper.ts    # Flat data → Hierarchy + UUID generation
│   └── priceValidator.ts   # ±40%/-30% price validation
├── context/
│   ├── VehicleContext.tsx  # Global vehicle selection state
│   └── PartContext.tsx     # Part browsing, cart, comparisons
├── components/
│   ├── VehicleSelector/    # 11-tier chained selector
│   ├── PartBrowser/        # OEM + Interactive map dual-mode
│   ├── SellerListing/      # Complete seller flow (7 steps)
│   ├── GuaranteeSystem/    # 14-day guarantee + timeline
│   ├── SuperAdmin/         # Full admin dashboard
│   ├── Navbar.tsx          # Navigation with vehicle selector
│   ├── Hero.tsx            # Landing hero
│   ├── TechnicalMap.tsx    # Technical map hotspots
│   ├── TechnicalMapPage.tsx
│   └── AuthPage.tsx
├── App.tsx
└── main.tsx
```

## ✨ Features Implemented

### Core Platform
- ✅ 11-tier vehicle hierarchy with deterministic UUID v5
- ✅ Chained Vehicle Selector with breadcrumb navigation
- ✅ Interactive Technical Map (14 subsystems)
- ✅ OEM reference search
- ✅ Part condition system (like-new / used / trash)
- ✅ Price validation: -40% to +30% market bounds
- ✅ Price deviation justification form

### Seller Flow
- ✅ Method selection (interactive map or manual OEM)
- ✅ OEM validation guide with 3-step checklist
- ✅ Condition selection with visual indicators
- ✅ Photo upload (minimum 3)
- ✅ Review and publish

### 14-Day Guarantee
- ✅ Unboxing video upload with progress ring
- ✅ Structured questionnaire (4 questions + conditional details)
- ✅ 24-hour OEM verification window
- ✅ Visual timeline tracking (5 steps)
- ✅ Resolution tracking (refund/reject)

### SuperAdmin Dashboard
- ✅ 7 tabs: Overview, Employees, Clients, Orders, Shipping, Alerts, Analytics
- ✅ 12 KPI stat cards with live indicators
- ✅ Employee online/offline monitoring
- ✅ Client risk profiling (low/medium/high)
- ✅ Shipping tracking with carrier events
- ✅ System alerts (critical/warning/info)

### UX/UI
- ✅ Multi-language (AR / FR / EN)
- ✅ Multi-currency (TND / EUR / USD)
- ✅ RTL support for Arabic
- ✅ Role-based theming (buyer/seller/admin)
- ✅ Glassmorphism design system
- ✅ Responsive layout
- ✅ Lazy loading for performance

## 🛡️ Architectural Doctrine

1. **UUID-Variant-Only:** Every part links to `vehicle_variant_id`
2. **Deterministic UUIDs:** Same input always produces same UUID (v5)
3. **Price Bounds:** Seller prices must stay within -40%/+30% of market average
4. **Justification Required:** Prices outside bounds require detailed report
5. **14-Day Guarantee:** Buyer protection with video evidence

## 📄 License

Proprietary - TUNCAR.TN
