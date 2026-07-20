# TUNCAR.TN - Automotive Spare Parts Ecosystem

Enterprise-grade automotive spare parts platform built with React, TypeScript, and Vite.

## Quick Start (GitHub Codespaces)

1. **Open in Codespaces:** Click the green `<> Code` button → `Codespaces` → `Create codespace on main`

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **Open in browser:** Click the port 5173 link that appears in the terminal

## Architecture

### 11-Tier Vehicle Hierarchy
```
Manufacturer → Model → Generation → Body → Phase → Fuel → Engine Family → Engine → Transmission → DriveType → VehicleVariant (UUID)
```

**Golden Rule:** Every spare part MUST link to a `vehicle_variant_id` (UUID).

## Features

- **Vehicle Selector:** 11-tier chained selection with breadcrumb navigation
- **Part Browser:** Dual-mode (OEM search + Interactive technical map)
- **Seller Listing:** 7-step wizard with price validation (±40%/-30% bounds)
- **14-Day Guarantee:** Video upload, questionnaire, 24h OEM verification, timeline
- **SuperAdmin Dashboard:** Real-time KPIs, employee monitoring, alerts
- **Multi-language:** AR / FR / EN with RTL support
- **Multi-currency:** TND / EUR / USD

## Tech Stack

- React 19 + TypeScript
- Vite 6
- Framer Motion (animations)
- UUID v5 (deterministic IDs)
- CSS Modules + Glassmorphism

## Project Structure

```
src/
├── types/          # TypeScript interfaces (vehicle, parts, orders)
├── utils/          # Vehicle mapper, price validator
├── context/        # Global state (Vehicle, Part)
├── components/     # All UI components
├── data/           # Vehicle database
├── App.tsx         # Main router
└── main.tsx        # Entry point
```

## License

Proprietary - TUNCAR.TN
