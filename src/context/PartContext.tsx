/**
 * @fileoverview TUNCAR.TN Part Context Provider
 * 
 * Manages part browsing, selection, cart, and comparison state.
 * All part operations are tied to a vehicle_variant_id (UUID).
 * 
 * @module context/PartContext
 * @version 2.0.0
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import type { UUID, Currency } from '../types/vehicle';
import type { 
  PartListing, 
  PartComparison, 
  Cart, 
  CartItem,
  PartSearchFilters,
  Subsystem 
} from '../types/parts';
import { calculatePriceIndicator } from '../types/parts';

// ============================================================================
// Context Interface
// ============================================================================

interface PartContextType {
  /** Currently selected subsystem in the technical map */
  activeSubsystem: Subsystem | null;
  /** Currently selected OEM reference */
  selectedOEM: string | null;
  /** Active part listings for current vehicle variant */
  listings: PartListing[];
  /** Shopping cart */
  cart: Cart | null;
  /** Parts being compared */
  comparisons: PartComparison[];
  /** Current search filters */
  filters: PartSearchFilters;
  /** Loading state */
  isLoading: boolean;

  // Actions
  setActiveSubsystem: (subsystem: Subsystem | null) => void;
  setSelectedOEM: (oem: string | null) => void;
  setListings: (listings: PartListing[]) => void;
  addToCart: (listingId: UUID, quantity?: number) => void;
  removeFromCart: (cartItemId: UUID) => void;
  addToComparison: (comparison: PartComparison) => void;
  removeFromComparison: (listingId: UUID) => void;
  setFilters: (filters: PartSearchFilters) => void;
  clearFilters: () => void;
  setIsLoading: (loading: boolean) => void;
}

// ============================================================================
// Initial State
// ============================================================================

const initialFilters: PartSearchFilters = {};

// ============================================================================
// Context Creation
// ============================================================================

const PartContext = createContext<PartContextType>({
  activeSubsystem: null,
  selectedOEM: null,
  listings: [],
  cart: null,
  comparisons: [],
  filters: initialFilters,
  isLoading: false,
  setActiveSubsystem: () => {},
  setSelectedOEM: () => {},
  setListings: () => {},
  addToCart: () => {},
  removeFromCart: () => {},
  addToComparison: () => {},
  removeFromComparison: () => {},
  setFilters: () => {},
  clearFilters: () => {},
  setIsLoading: () => {},
});

// ============================================================================
// Provider Component
// ============================================================================

/**
 * PartContext Provider
 * 
 * Manages all part-related state: browsing, cart, comparisons, filters.
 * 
 * @example
 * ```tsx
 * <PartProvider>
 *   <PartBrowser />
 * </PartProvider>
 * ```
 */
export const PartProvider = ({ children }: { children: ReactNode }) => {
  const [activeSubsystem, setActiveSubsystem] = useState<Subsystem | null>(null);
  const [selectedOEM, setSelectedOEM] = useState<string | null>(null);
  const [listings, setListings] = useState<PartListing[]>([]);
  const [cart, setCart] = useState<Cart | null>(null);
  const [comparisons, setComparisons] = useState<PartComparison[]>([]);
  const [filters, setFiltersState] = useState<PartSearchFilters>(initialFilters);
  const [isLoading, setIsLoading] = useState(false);

  const addToCart = useCallback((listingId: UUID, quantity: number = 1) => {
    setCart(prev => {
      if (!prev) return null; // Cart not initialized

      const existingItem = prev.items.find(item => item.listingId === listingId);
      if (existingItem) {
        return {
          ...prev,
          items: prev.items.map(item =>
            item.listingId === listingId
              ? { ...item, quantity: item.quantity + quantity }
              : item
          ),
        };
      }

      const newItem: CartItem = {
        cartItemId: crypto.randomUUID(),
        listingId,
        quantity,
        addedAt: new Date().toISOString(),
      };

      return {
        ...prev,
        items: [...prev.items, newItem],
        totalItems: prev.totalItems + quantity,
      };
    });
  }, []);

  const removeFromCart = useCallback((cartItemId: UUID) => {
    setCart(prev => {
      if (!prev) return null;
      const item = prev.items.find(i => i.cartItemId === cartItemId);
      if (!item) return prev;

      return {
        ...prev,
        items: prev.items.filter(i => i.cartItemId !== cartItemId),
        totalItems: prev.totalItems - item.quantity,
      };
    });
  }, []);

  const addToComparison = useCallback((comparison: PartComparison) => {
    setComparisons(prev => {
      if (prev.find(c => c.listingId === comparison.listingId)) return prev;
      if (prev.length >= 4) return [...prev.slice(1), comparison]; // Max 4 comparisons
      return [...prev, comparison];
    });
  }, []);

  const removeFromComparison = useCallback((listingId: UUID) => {
    setComparisons(prev => prev.filter(c => c.listingId !== listingId));
  }, []);

  const setFilters = useCallback((newFilters: PartSearchFilters) => {
    setFiltersState(prev => ({ ...prev, ...newFilters }));
  }, []);

  const clearFilters = useCallback(() => {
    setFiltersState(initialFilters);
  }, []);

  return (
    <PartContext.Provider
      value={{
        activeSubsystem,
        selectedOEM,
        listings,
        cart,
        comparisons,
        filters,
        isLoading,
        setActiveSubsystem,
        setSelectedOEM,
        setListings,
        addToCart,
        removeFromCart,
        addToComparison,
        removeFromComparison,
        setFilters,
        clearFilters,
        setIsLoading,
      }}
    >
      {children}
    </PartContext.Provider>
  );
};

// ============================================================================
// Custom Hook
// ============================================================================

/**
 * useParts Hook
 * 
 * Provides access to part browsing, cart, and comparison state.
 * Must be used within a PartProvider.
 * 
 * @returns PartContextType with part state and actions
 * @throws Error if used outside PartProvider
 */
export const useParts = () => {
  const context = useContext(PartContext);
  if (!context) {
    throw new Error('useParts must be used within a PartProvider');
  }
  return context;
};
