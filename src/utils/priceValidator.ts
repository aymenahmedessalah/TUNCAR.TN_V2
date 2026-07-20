/**
 * @fileoverview TUNCAR.TN Price Validation System
 * 
 * Validates seller listing prices against market averages.
 * Enforces the ±40%/-30% rule with justification requirements.
 * 
 * @module utils/priceValidator
 * @version 2.0.0
 */

import type { PriceValidationResult, PriceDeviationReason, Currency } from '../types/vehicle';

/** 
 * Upper bound deviation: seller can price up to 30% ABOVE market average
 * without justification.
 */
export const UPPER_BOUND_PERCENT = 30;

/** 
 * Lower bound deviation: seller can price down to 40% BELOW market average
 * without justification.
 */
export const LOWER_BOUND_PERCENT = -40;

/**
 * Validates a seller's listing price against the market average.
 * 
 * @param price - Seller's asking price
 * @param marketAverage - Calculated market average for this OEM part
 * @param currency - Currency code
 * @returns PriceValidationResult with bounds and deviation analysis
 * 
 * @example
 * ```typescript
 * const result = validatePrice(150, 200, 'TND');
 * // result.deviation = -25% (within bounds, no justification needed)
 * 
 * const result2 = validatePrice(50, 200, 'TND');
 * // result2.deviation = -75% (outside bounds, justification REQUIRED)
 * ```
 */
export function validatePrice(
  price: number,
  marketAverage: number,
  currency: Currency
): PriceValidationResult {
  if (marketAverage <= 0) {
    return {
      isValid: false,
      marketAverage: 0,
      lowerBound: 0,
      upperBound: 0,
      deviation: 0,
      requiresJustification: true,
      suggestedRange: { min: 0, max: 0 },
    };
  }

  const deviation = ((price - marketAverage) / marketAverage) * 100;
  const lowerBound = marketAverage * (1 + LOWER_BOUND_PERCENT / 100);
  const upperBound = marketAverage * (1 + UPPER_BOUND_PERCENT / 100);

  const isValid = price >= lowerBound && price <= upperBound;
  const requiresJustification = !isValid;

  return {
    isValid,
    marketAverage,
    lowerBound: Math.round(lowerBound * 100) / 100,
    upperBound: Math.round(upperBound * 100) / 100,
    deviation: Math.round(deviation * 100) / 100,
    requiresJustification,
    suggestedRange: {
      min: Math.round(lowerBound * 100) / 100,
      max: Math.round(upperBound * 100) / 100,
    },
  };
}

/**
 * Gets human-readable price deviation description.
 */
export function getPriceDeviationLabel(
  deviation: number,
  lang: 'ar' | 'fr' | 'en'
): string {
  const labels = {
    fr: {
      wayBelow: 'Prix très bas - justification requise',
      below: 'Prix bas - bonne affaire',
      normal: 'Prix dans la fourchette normale',
      above: 'Prix élevé - justification requise',
      wayAbove: 'Prix très élevé - justification requise',
    },
    ar: {
      wayBelow: 'سعر منخفض جداً - يتطلب توضيحاً',
      below: 'سعر منخفض - صفقة جيدة',
      normal: 'سعر ضمن المعدل الطبيعي',
      above: 'سعر مرتفع - يتطلب توضيحاً',
      wayAbove: 'سعر مرتفع جداً - يتطلب توضيحاً',
    },
    en: {
      wayBelow: 'Very low price - justification required',
      below: 'Low price - great deal',
      normal: 'Price within normal range',
      above: 'High price - justification required',
      wayAbove: 'Very high price - justification required',
    },
  };

  const l = labels[lang];
  if (deviation < -40) return l.wayBelow;
  if (deviation < -15) return l.below;
  if (deviation <= 15) return l.normal;
  if (deviation <= 30) return l.above;
  return l.wayAbove;
}

/**
 * Validates price deviation reason selection.
 */
export function isValidDeviationReason(
  reason: PriceDeviationReason,
  deviation: number
): boolean {
  // High-priced reasons (deviation > 0)
  const highPriceReasons: PriceDeviationReason[] = [
    'rare-part',
    'low-availability',
    'premium-quality',
    'certified-oem',
    'other',
  ];

  // Low-priced reasons (deviation < 0)
  const lowPriceReasons: PriceDeviationReason[] = [
    'damaged-packaging',
    'minor-defect',
    'missing-accessories',
    'other',
  ];

  if (deviation > 30) return highPriceReasons.includes(reason);
  if (deviation < -40) return lowPriceReasons.includes(reason);
  return true; // Within bounds, any reason is acceptable
}

/**
 * Calculates platform fee (e.g., 5% commission).
 */
export function calculatePlatformFee(price: number): number {
  return Math.round(price * 0.05 * 100) / 100;
}

/**
 * Calculates total cost for buyer including shipping and fees.
 */
export function calculateTotalCost(
  price: number,
  shippingCost: number,
  currency: Currency
): { subtotal: number; platformFee: number; shipping: number; total: number } {
  const platformFee = calculatePlatformFee(price);
  const subtotal = price;
  const total = subtotal + platformFee + shippingCost;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    platformFee: Math.round(platformFee * 100) / 100,
    shipping: Math.round(shippingCost * 100) / 100,
    total: Math.round(total * 100) / 100,
  };
}
