/**
 * @fileoverview TUNCAR.TN Spare Parts Type Definitions
 * 
 * Defines all types related to spare parts, inventory, pricing, and seller listings.
 * Every part MUST link to a vehicle_variant_id (UUID) per architectural doctrine.
 * 
 * @module types/parts
 * @version 2.0.0
 */

import type { UUID, Language, Currency, PartCondition, PriceDeviationReason } from './vehicle';

// ============================================================================
// Part Categories & Subsystems
// ============================================================================

/** Main vehicle subsystems for the interactive technical map */
export type Subsystem = 
  | 'engine'
  | 'transmission'
  | 'suspension'
  | 'brakes'
  | 'electrical'
  | 'bodywork'
  | 'interior'
  | 'exhaust'
  | 'cooling'
  | 'fuel-system'
  | 'steering'
  | 'ac-heating'
  | 'lighting'
  | 'safety';

/** Sub-subsystem classification for granular navigation */
export interface SubSubsystem {
  readonly id: UUID;
  subsystem: Subsystem;
  name: Record<Language, string>;
  code: string;
  description?: Record<Language, string>;
}

/** Leaf-level part category */
export interface PartCategory {
  readonly id: UUID;
  subSubsystemId: UUID;
  name: Record<Language, string>;
  oemPrefixes: string[]; // OEM reference prefixes (e.g., "1K0", "03L")
}

// ============================================================================
// OEM Reference System
// ============================================================================

/**
 * Represents an OEM (Original Equipment Manufacturer) part reference.
 * This is the canonical identifier for parts across the platform.
 */
export interface OEMReference {
  /** Unique OEM reference ID */
  readonly id: UUID;
  /** The actual OEM part number (e.g., "1K0615301AA") */
  partNumber: string;
  /** Manufacturer who issued this reference */
  manufacturerId: UUID;
  /** Part name/description */
  name: Record<Language, string>;
  /** Category in the subsystem hierarchy */
  categoryId: UUID;
  /** Weight in kg (for shipping calculations) */
  weightKg: number;
  /** Dimensions for shipping */
  dimensions: { length: number; width: number; height: number };
  /** Whether this is a restricted/safety-critical part */
  isSafetyCritical: boolean;
  /** Compatible vehicle variants (UUIDs) */
  compatibleVariantIds: UUID[];
  /** Cross-references to equivalent parts */
  crossReferences: string[];
  /** Average market price (for seller guidance) */
  averageMarketPrice: Record<Currency, number>;
  /** Technical specifications */
  specs?: Record<string, string>;
}

// ============================================================================
// Seller Listings
// ============================================================================

/**
 * Represents a seller's listing for a used/new spare part.
 * CRITICAL: Must reference a vehicle_variant_id.
 */
export interface PartListing {
  /** Unique listing ID */
  readonly listingId: UUID;
  /** The vehicle variant this part belongs to (DOCTRINE: NEVER NULL) */
  vehicleVariantId: UUID;
  /** The OEM reference for this part */
  oemReferenceId: UUID;
  /** Seller ID */
  sellerId: UUID;
  /** Part condition */
  condition: PartCondition;
  /** Seller's asking price */
  price: number;
  /** Currency */
  currency: Currency;
  /** 
   * Price deviation from market average.
   * If > +30% or < -40%, seller MUST provide justification.
   */
  priceDeviation: number; // percentage from average
  /** Justification for price deviation (required if outside bounds) */
  priceJustification?: {
    reason: PriceDeviationReason;
    description: string;
    report: string; // Free text report from seller
  };
  /** Photos of the actual part */
  photos: string[];
  /** Detailed condition description */
  conditionDescription: Record<Language, string>;
  /** Mileage of donor vehicle in km */
  donorMileage?: number;
  /** Whether the part has been tested */
  isTested: boolean;
  /** Test results if tested */
  testResults?: string;
  /** Warranty offered by seller in days */
  sellerWarrantyDays: number;
  /** Shipping options */
  shippingOptions: ShippingOption[];
  /** Listing status */
  status: 'active' | 'reserved' | 'sold' | 'withdrawn';
  /** Creation timestamp */
  createdAt: string;
  /** Last update timestamp */
  updatedAt: string;
}

/** Shipping option for a listing */
export interface ShippingOption {
  readonly id: UUID;
  method: 'standard' | 'express' | 'pickup';
  carrier: string;
  cost: number;
  estimatedDays: number;
  isInsured: boolean;
}

// ============================================================================
// Price Validation
// ============================================================================

/**
 * Result of price validation against market bounds.
 */
export interface PriceValidationResult {
  /** Whether the price is within acceptable bounds */
  isValid: boolean;
  /** The market average price for reference */
  marketAverage: number;
  /** Lower bound (-40% from average) */
  lowerBound: number;
  /** Upper bound (+30% from average) */
  upperBound: number;
  /** Actual deviation percentage */
  deviation: number;
  /** Whether justification is required */
  requiresJustification: boolean;
  /** Suggested price range */
  suggestedRange: { min: number; max: number };
}

// ============================================================================
// Part Search & Comparison
// ============================================================================

/** Search filters for part browsing */
export interface PartSearchFilters {
  vehicleVariantId?: UUID;
  subsystem?: Subsystem;
  subSubsystemId?: UUID;
  categoryId?: UUID;
  condition?: PartCondition[];
  priceMin?: number;
  priceMax?: number;
  sellerRating?: number;
  location?: string;
  hasWarranty?: boolean;
  isTested?: boolean;
}

/** Part comparison entry for the buyer */
export interface PartComparison {
  listingId: UUID;
  oemReferenceId: UUID;
  sellerName: string;
  condition: PartCondition;
  price: number;
  currency: Currency;
  priceIndicator: 'high-priced' | 'great-deal' | 'lower-priced' | 'market-rate';
  sellerRating: number;
  warrantyDays: number;
  shippingCost: number;
  totalCost: number;
  photoUrl: string;
}

/** Price indicator calculation based on market position */
export function calculatePriceIndicator(
  price: number, 
  marketAverage: number
): PartComparison['priceIndicator'] {
  const ratio = price / marketAverage;
  if (ratio > 1.15) return 'high-priced';
  if (ratio < 0.85) return 'lower-priced';
  if (ratio < 0.95) return 'great-deal';
  return 'market-rate';
}

// ============================================================================
// Cart & Inventory
// ============================================================================

/** Shopping cart item */
export interface CartItem {
  readonly cartItemId: UUID;
  listingId: UUID;
  quantity: number;
  addedAt: string;
}

/** Cart state */
export interface Cart {
  readonly cartId: UUID;
  buyerId: UUID;
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  shippingTotal: number;
  grandTotal: number;
  currency: Currency;
}
