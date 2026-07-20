/**
 * @fileoverview TUNCAR.TN Vehicle Context Provider
 * 
 * Manages global vehicle selection state across the 11-tier hierarchy.
 * Ensures every part lookup resolves to a vehicle_variant_id (UUID).
 * 
 * @module context/VehicleContext
 * @version 2.0.0
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import type { 
  UUID, 
  VehicleSelectionState, 
  VehicleVariant,
  Manufacturer 
} from '../types/vehicle';
import { 
  getNextStep, 
  getOptionsForStep, 
  resetFromStep,
  findVariantById 
} from '../utils/vehicleMapper';

// ============================================================================
// Context Interface
// ============================================================================

interface VehicleContextType {
  /** Current selection state through the hierarchy */
  selection: VehicleSelectionState;
  /** The fully resolved vehicle variant (null until complete) */
  selectedVariant: VehicleVariant | null;
  /** Whether a complete variant has been selected */
  isSelectionComplete: boolean;
  /** The current step key being selected */
  currentStep: keyof VehicleSelectionState | null;
  /** Available options for the current step */
  currentOptions: any[];
  /** Update a specific step in the selection */
  selectStep: (step: keyof VehicleSelectionState, value: UUID) => void;
  /** Reset selection from a specific step */
  resetFrom: (step: keyof VehicleSelectionState) => void;
  /** Complete reset */
  resetAll: () => void;
  /** Find variant details by UUID */
  getVariantById: (id: UUID) => VehicleVariant | null;
  /** Full manufacturer data (loaded from mapper) */
  manufacturers: Manufacturer[];
  /** Set manufacturer data */
  setManufacturers: (data: Manufacturer[]) => void;
}

// ============================================================================
// Initial State
// ============================================================================

const initialSelection: VehicleSelectionState = {
  manufacturerId: null,
  modelId: null,
  generationId: null,
  bodyId: null,
  phaseId: null,
  fuelId: null,
  engineFamilyId: null,
  engineId: null,
  transmissionId: null,
  driveTypeId: null,
  vehicleVariantId: null,
};

// ============================================================================
// Context Creation
// ============================================================================

const VehicleContext = createContext<VehicleContextType>({
  selection: initialSelection,
  selectedVariant: null,
  isSelectionComplete: false,
  currentStep: 'manufacturerId',
  currentOptions: [],
  selectStep: () => {},
  resetFrom: () => {},
  resetAll: () => {},
  getVariantById: () => null,
  manufacturers: [],
  setManufacturers: () => {},
});

// ============================================================================
// Provider Component
// ============================================================================

/**
 * VehicleContext Provider
 * 
 * Wraps the application to provide global vehicle selection state.
 * Every component that needs vehicle variant data should use the `useVehicle` hook.
 * 
 * @example
 * ```tsx
 * <VehicleProvider>
 *   <App />
 * </VehicleProvider>
 * ```
 */
export const VehicleProvider = ({ children }: { children: ReactNode }) => {
  const [selection, setSelection] = useState<VehicleSelectionState>(initialSelection);
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<VehicleVariant | null>(null);

  /** Determine current step based on selection state */
  const currentStep = getNextStep(selection);

  /** Get available options for current step */
  const currentOptions = currentStep 
    ? getOptionsForStep(manufacturers, selection, currentStep)
    : [];

  /** Check if selection is complete (all steps filled) */
  const isSelectionComplete = selection.vehicleVariantId !== null;

  /**
   * Select a value for a specific step and auto-resolve downstream.
   * 
   * @param step - The step key being selected
   * @param value - The UUID value for this step
   */
  const selectStep = useCallback((step: keyof VehicleSelectionState, value: UUID) => {
    setSelection(prev => {
      // Reset all downstream steps when a parent changes
      const newState = resetFromStep(prev, step);
      newState[step] = value;

      // If this is the final step (vehicleVariantId), resolve the variant
      if (step === 'vehicleVariantId') {
        const variant = findVariantById(manufacturers, value);
        setSelectedVariant(variant);
      }

      return newState;
    });
  }, [manufacturers]);

  /**
   * Reset selection from a specific step onward.
   * 
   * @param step - The step to reset from (inclusive)
   */
  const resetFrom = useCallback((step: keyof VehicleSelectionState) => {
    setSelection(prev => {
      const newState = resetFromStep(prev, step);
      setSelectedVariant(null);
      return newState;
    });
  }, []);

  /**
   * Complete reset of all selection state.
   */
  const resetAll = useCallback(() => {
    setSelection(initialSelection);
    setSelectedVariant(null);
  }, []);

  /**
   * Find a variant by its UUID from loaded manufacturers.
   * 
   * @param id - The vehicle variant UUID
   * @returns The VehicleVariant or null
   */
  const getVariantById = useCallback((id: UUID) => {
    return findVariantById(manufacturers, id);
  }, [manufacturers]);

  return (
    <VehicleContext.Provider
      value={{
        selection,
        selectedVariant,
        isSelectionComplete,
        currentStep,
        currentOptions,
        selectStep,
        resetFrom,
        resetAll,
        getVariantById,
        manufacturers,
        setManufacturers,
      }}
    >
      {children}
    </VehicleContext.Provider>
  );
};

// ============================================================================
// Custom Hook
// ============================================================================

/**
 * useVehicle Hook
 * 
 * Provides access to the global vehicle selection state.
 * Must be used within a VehicleProvider.
 * 
 * @returns VehicleContextType with selection state and actions
 * @throws Error if used outside VehicleProvider
 * 
 * @example
 * ```tsx
 * const { selection, selectStep, currentOptions } = useVehicle();
 * ```
 */
export const useVehicle = () => {
  const context = useContext(VehicleContext);
  if (!context) {
    throw new Error('useVehicle must be used within a VehicleProvider');
  }
  return context;
};
