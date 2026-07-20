/**
 * @fileoverview TUNCAR.TN Vehicle Hierarchy Type Definitions
 * 
 * This module defines the complete 11-tier vehicle hierarchy as per the TUNCAR architectural doctrine.
 * Every spare part or inventory item MUST resolve to a unique vehicle_variant_id (UUID).
 * 
 * Hierarchy: Manufacturer → Model → Generation → Body → Phase → Fuel → Engine Family → Engine → Transmission → DriveType → VehicleVariant (UUID)
 * 
 * @module types/vehicle
 * @version 2.0.0
 * @author TUNCAR.TN Architecture Team
 */

/** Unique identifier type - enforced UUID v4 format */
export type UUID = string;

/** Supported languages for localization */
export type Language = 'ar' | 'fr' | 'en';

/** User roles in the platform */
export type UserRole = 'buyer' | 'seller' | 'superadmin' | null;

/** Supported currencies */
export type Currency = 'TND' | 'EUR' | 'USD';

/** Part condition categories */
export type PartCondition = 'like-new' | 'used' | 'trash' | 'new';

/** Price deviation reasons for seller justification */
export type PriceDeviationReason = 
  | 'damaged-packaging'
  | 'minor-defect'
  | 'missing-accessories'
  | 'rare-part'
  | 'low-availability'
  | 'premium-quality'
  | 'certified-oem'
  | 'other';

// ============================================================================
// TIER 1: Manufacturer (Marque)
// ============================================================================

/**
 * Represents a vehicle manufacturer (e.g., Volkswagen, BMW, Toyota).
 * This is the root of the vehicle hierarchy.
 */
export interface Manufacturer {
  /** Unique manufacturer identifier */
  readonly id: UUID;
  /** Display name in multiple languages */
  name: Record<Language, string>;
  /** ISO country code of origin */
  country: string;
  /** Brand logo URL/path */
  logoUrl: string;
  /** Official website */
  website?: string;
  /** Whether this manufacturer is active in the catalog */
  isActive: boolean;
  /** Associated models */
  models: Model[];
}

// ============================================================================
// TIER 2: Model (Modèle)
// ============================================================================

/**
 * Represents a specific vehicle model (e.g., Golf, Serie 3, Corolla).
 * Models are grouped under manufacturers and contain multiple generations.
 */
export interface Model {
  /** Unique model identifier */
  readonly id: UUID;
  /** Reference to parent manufacturer */
  manufacturerId: UUID;
  /** Display name (e.g., "Golf", "Serie 3") */
  name: Record<Language, string>;
  /** Internal code used by manufacturer (e.g., "Mk6", "E90") */
  internalCode: string;
  /** Vehicle category (hatchback, sedan, SUV, etc.) */
  category: string;
  /** Production start year */
  productionStart: number;
  /** Production end year (null if still in production) */
  productionEnd: number | null;
  /** Associated generations */
  generations: Generation[];
}

// ============================================================================
// TIER 3: Generation (Génération)
// ============================================================================

/**
 * Represents a model generation (e.g., Golf Mk6, Serie 3 E90).
 * Generations represent major design/platform overhauls.
 */
export interface Generation {
  /** Unique generation identifier */
  readonly id: UUID;
  /** Reference to parent model */
  modelId: UUID;
  /** Generation name (e.g., "Mk6", "E90") */
  name: Record<Language, string>;
  /** Generation number (1st, 2nd, etc.) */
  number: number;
  /** Platform code shared with other models */
  platformCode: string;
  /** Production period */
  productionStart: number;
  productionEnd: number | null;
  /** Associated body styles */
  bodies: Body[];
}

// ============================================================================
// TIER 4: Body (Carrosserie)
// ============================================================================

/**
 * Represents a body style variant (e.g., 3-door, 5-door, wagon, convertible).
 * Same generation can have multiple body styles.
 */
export interface Body {
  /** Unique body identifier */
  readonly id: UUID;
  /** Reference to parent generation */
  generationId: UUID;
  /** Body type (e.g., "hatchback-3d", "sedan-4d", "wagon") */
  type: string;
  /** Display name */
  name: Record<Language, string>;
  /** Number of doors */
  doors: number;
  /** Associated phases (facelifts) */
  phases: Phase[];
}

// ============================================================================
// TIER 5: Phase (Phase / Facelift)
// ============================================================================

/**
 * Represents a production phase or facelift within a generation.
 * Phases typically involve minor cosmetic and technical updates.
 */
export interface Phase {
  /** Unique phase identifier */
  readonly id: UUID;
  /** Reference to parent body */
  bodyId: UUID;
  /** Phase name (e.g., "Pre-Facelift", "Facelift") */
  name: Record<Language, string>;
  /** Phase order (1, 2, 3...) */
  order: number;
  /** Production period for this phase */
  yearStart: number;
  yearEnd: number;
  /** Associated fuel types */
  fuels: Fuel[];
}

// ============================================================================
// TIER 6: Fuel (Carburant / Énergie)
// ============================================================================

/**
 * Represents a fuel/energy type (petrol, diesel, electric, hybrid).
 * Each phase supports specific fuel types.
 */
export interface Fuel {
  /** Unique fuel identifier */
  readonly id: UUID;
  /** Reference to parent phase */
  phaseId: UUID;
  /** Fuel type code */
  type: 'petrol' | 'diesel' | 'electric' | 'hybrid-petrol' | 'hybrid-diesel' | 'lpg' | 'cng';
  /** Display name */
  name: Record<Language, string>;
  /** Associated engine families */
  engineFamilies: EngineFamily[];
}

// ============================================================================
// TIER 7: Engine Family (Famille de Moteur)
// ============================================================================

/**
 * Represents an engine family (e.g., EA211, N43, M57).
 * Engine families share common design characteristics and parts.
 */
export interface EngineFamily {
  /** Unique engine family identifier */
  readonly id: UUID;
  /** Reference to parent fuel */
  fuelId: UUID;
  /** Family code (e.g., "EA211", "N43") */
  code: string;
  /** Family name */
  name: Record<Language, string>;
  /** Engine configuration (inline-4, V6, etc.) */
  configuration: string;
  /** Displacement range in cc */
  displacementMin: number;
  displacementMax: number;
  /** Associated engines */
  engines: Engine[];
}

// ============================================================================
// TIER 8: Engine (Moteur)
// ============================================================================

/**
 * Represents a specific engine variant (e.g., CBZA, N43B20, M47D20).
 * Contains technical specifications critical for part compatibility.
 */
export interface Engine {
  /** Unique engine identifier */
  readonly id: UUID;
  /** Reference to parent engine family */
  engineFamilyId: UUID;
  /** Engine code (e.g., "CBZA", "N43B20") */
  code: string;
  /** Full name with displacement and power */
  name: Record<Language, string>;
  /** Displacement in cc */
  displacement: number;
  /** Power in kW */
  powerKw: number;
  /** Power in HP */
  powerHp: number;
  /** Torque in Nm */
  torqueNm: number;
  /** Number of cylinders */
  cylinders: number;
  /** Valves per cylinder */
  valvesPerCylinder: number;
  /** Fuel injection type */
  injectionType: string;
  /** Turbo/supercharger info */
  forcedInduction: 'none' | 'turbo' | 'supercharger' | 'twin-turbo';
  /** ECU type (critical for diagnostics/parts) */
  ecuType: string;
  /** Associated transmissions */
  transmissions: Transmission[];
}

// ============================================================================
// TIER 9: Transmission (Boîte de Vitesses)
// ============================================================================

/**
 * Represents a transmission variant (manual, automatic, DSG, etc.).
 */
export interface Transmission {
  /** Unique transmission identifier */
  readonly id: UUID;
  /** Reference to parent engine */
  engineId: UUID;
  /** Transmission type */
  type: 'manual' | 'automatic' | 'cvt' | 'dct' | 'sequential';
  /** Number of gears */
  gears: number;
  /** Manufacturer code (e.g., "MQ250", "GA6L45R") */
  code: string;
  /** Display name */
  name: Record<Language, string>;
  /** Associated drive types */
  driveTypes: DriveType[];
}

// ============================================================================
// TIER 10: DriveType (Type de Traction)
// ============================================================================

/**
 * Represents the drivetrain configuration (FWD, RWD, AWD, etc.).
 */
export interface DriveType {
  /** Unique drive type identifier */
  readonly id: UUID;
  /** Reference to parent transmission */
  transmissionId: UUID;
  /** Drive type code */
  type: 'fwd' | 'rwd' | 'awd' | '4wd';
  /** Display name */
  name: Record<Language, string>;
  /** Differential type */
  differentialType?: string;
  /** Associated vehicle variants */
  variants: VehicleVariant[];
}

// ============================================================================
// TIER 11: VehicleVariant (Variante de Véhicule) - THE UUID ANCHOR
// ============================================================================

/**
 * Represents the FINAL, UNIQUE vehicle variant.
 * THIS IS THE UUID ANCHOR POINT. Every spare part MUST link to this ID.
 * 
 * @example
 * "Volkswagen Golf Mk6 5-door Phase II 1.2 TSI (CBZA) Manual FWD"
 * resolves to a single vehicle_variant_id UUID.
 */
export interface VehicleVariant {
  /** 
   * THE CRITICAL UUID - This is the anchor point for all parts, inventory, and orders.
   * No part may exist without linking to a valid vehicle_variant_id.
   */
  readonly vehicleVariantId: UUID;

  /** Hierarchical references (denormalized for performance) */
  manufacturerId: UUID;
  modelId: UUID;
  generationId: UUID;
  bodyId: UUID;
  phaseId: UUID;
  fuelId: UUID;
  engineFamilyId: UUID;
  engineId: UUID;
  transmissionId: UUID;
  driveTypeId: UUID;

  /** Human-readable full name */
  fullName: Record<Language, string>;

  /** Technical specifications summary */
  specs: {
    displacement: number;
    powerKw: number;
    powerHp: number;
    torqueNm: number;
    gears: number;
    fuelType: string;
    driveType: string;
  };

  /** Production period for this specific variant */
  yearStart: number;
  yearEnd: number | null;

  /** Whether this variant is active in the catalog */
  isActive: boolean;

  /** OEM part references compatible with this variant */
  compatibleParts?: string[];
}

// ============================================================================
// Selection State Types
// ============================================================================

/**
 * Tracks the current selection state through the 11-tier hierarchy.
 * Used by the Chained Vehicle Selector component.
 */
export interface VehicleSelectionState {
  manufacturerId: UUID | null;
  modelId: UUID | null;
  generationId: UUID | null;
  bodyId: UUID | null;
  phaseId: UUID | null;
  fuelId: UUID | null;
  engineFamilyId: UUID | null;
  engineId: UUID | null;
  transmissionId: UUID | null;
  driveTypeId: UUID | null;
  /** The final resolved vehicle variant UUID */
  vehicleVariantId: UUID | null;
}

/**
 * Step configuration for the chained selector UI.
 */
export interface SelectionStep {
  key: keyof VehicleSelectionState;
  label: Record<Language, string>;
  order: number;
  isRequired: boolean;
}

/** The complete 11 selection steps in order */
export const SELECTION_STEPS: SelectionStep[] = [
  { key: 'manufacturerId', label: { fr: 'Marque', ar: 'الماركة', en: 'Brand' }, order: 1, isRequired: true },
  { key: 'modelId', label: { fr: 'Modèle', ar: 'الموديل', en: 'Model' }, order: 2, isRequired: true },
  { key: 'generationId', label: { fr: 'Génération', ar: 'الجيل', en: 'Generation' }, order: 3, isRequired: true },
  { key: 'bodyId', label: { fr: 'Carrosserie', ar: 'الهيكل', en: 'Body' }, order: 4, isRequired: true },
  { key: 'phaseId', label: { fr: 'Phase', ar: 'المرحلة', en: 'Phase' }, order: 5, isRequired: true },
  { key: 'fuelId', label: { fr: 'Carburant', ar: 'الوقود', en: 'Fuel' }, order: 6, isRequired: true },
  { key: 'engineFamilyId', label: { fr: 'Famille Moteur', ar: 'عائلة المحرك', en: 'Engine Family' }, order: 7, isRequired: true },
  { key: 'engineId', label: { fr: 'Moteur', ar: 'المحرك', en: 'Engine' }, order: 8, isRequired: true },
  { key: 'transmissionId', label: { fr: 'Transmission', ar: 'ناقل الحركة', en: 'Transmission' }, order: 9, isRequired: true },
  { key: 'driveTypeId', label: { fr: 'Traction', ar: 'الدفع', en: 'Drive Type' }, order: 10, isRequired: true },
  { key: 'vehicleVariantId', label: { fr: 'Variante', ar: 'النسخة', en: 'Variant' }, order: 11, isRequired: true },
];

/**
 * Flat data structure from legacy vehicles.json (for migration purposes).
 */
export interface LegacyVehicleData {
  [manufacturer: string]: {
    models: {
      [modelName: string]: {
        phases: Array<{ name: string }>;
        transmissions: string[];
        variants: Array<{
          name: string;
          energy: string;
          phase: string;
          engine: string;
          ecu: string;
        }>;
      };
    };
  };
}
