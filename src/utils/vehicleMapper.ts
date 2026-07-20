/**
 * @fileoverview TUNCAR.TN Vehicle Data Mapper
 * 
 * Transforms legacy flat vehicle data into the canonical 11-tier hierarchy.
 * Generates deterministic UUIDs for all entities to ensure consistency.
 * 
 * @module utils/vehicleMapper
 * @version 2.0.0
 */

import { v4 as uuidv4, v5 as uuidv5 } from 'uuid';
import type {
  UUID,
  Manufacturer,
  Model,
  Generation,
  Body,
  Phase,
  Fuel,
  EngineFamily,
  Engine,
  Transmission,
  DriveType,
  VehicleVariant,
  LegacyVehicleData,
  VehicleSelectionState,
  Language,
} from '../types/vehicle';

/** Namespace UUID for deterministic generation */
const TUNCAR_NAMESPACE = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';

/**
 * Generates a deterministic UUID v5 from a seed string.
 * Ensures the same input always produces the same UUID.
 */
function deterministicUUID(seed: string): UUID {
  return uuidv5(seed, TUNCAR_NAMESPACE);
}

/**
 * Maps legacy flat vehicle data to the full 11-tier hierarchical structure.
 * 
 * @param legacyData - Raw data from vehicles.json
 * @returns Array of fully structured manufacturers with complete hierarchy
 */
export function mapLegacyToHierarchy(legacyData: LegacyVehicleData): Manufacturer[] {
  const manufacturers: Manufacturer[] = [];

  for (const [manufacturerName, manufacturerData] of Object.entries(legacyData)) {
    const manufacturerId = deterministicUUID(`mfg:${manufacturerName}`);

    const models: Model[] = [];
    for (const [modelName, modelData] of Object.entries(manufacturerData.models)) {
      const modelId = deterministicUUID(`mdl:${manufacturerName}:${modelName}`);

      // Extract generation from model name (e.g., "Golf (Mk6)" → "Mk6")
      const generationMatch = modelName.match(/\(([^)]+)\)/);
      const generationCode = generationMatch ? generationMatch[1] : 'Gen1';
      const baseModelName = modelName.replace(/\s*\([^)]+\)/, '').trim();

      const generationId = deterministicUUID(`gen:${manufacturerName}:${modelName}:${generationCode}`);

      // Create default body (5-door hatchback/sedan)
      const bodyId = deterministicUUID(`body:${manufacturerName}:${modelName}:default`);

      const phases: Phase[] = (modelData.phases || []).map((phase, idx) => {
        const phaseId = deterministicUUID(`ph:${manufacturerName}:${modelName}:${phase.name}`);

        // Extract fuel types from variants
        const fuelTypes = new Set<string>();
        const engineFamilies = new Map<string, { code: string; engines: Set<string> }>();

        for (const variant of modelData.variants) {
          if (variant.phase === phase.name) {
            fuelTypes.add(variant.energy);

            // Derive engine family from engine code (first 2-3 chars)
            const familyCode = variant.engine.substring(0, 3);
            if (!engineFamilies.has(familyCode)) {
              engineFamilies.set(familyCode, { code: familyCode, engines: new Set() });
            }
            engineFamilies.get(familyCode)!.engines.add(variant.engine);
          }
        }

        const fuels: Fuel[] = Array.from(fuelTypes).map(fuelType => {
          const fuelId = deterministicUUID(`fuel:${manufacturerName}:${modelName}:${phase.name}:${fuelType}`);

          const engineFamilyList: EngineFamily[] = [];
          for (const [familyCode, familyData] of engineFamilies.entries()) {
            const familyId = deterministicUUID(`ef:${manufacturerName}:${modelName}:${phase.name}:${fuelType}:${familyCode}`);

            const engines: Engine[] = Array.from(familyData.engines).map(engineCode => {
              const engineId = deterministicUUID(`eng:${manufacturerName}:${modelName}:${phase.name}:${fuelType}:${engineCode}`);

              // Find variant data for this engine
              const variantData = modelData.variants.find(v => 
                v.phase === phase.name && v.energy === fuelType && v.engine === engineCode
              );

              // Create transmissions from modelData.transmissions
              const transmissions: Transmission[] = (modelData.transmissions || []).map((transType, tIdx) => {
                const transId = deterministicUUID(`tr:${manufacturerName}:${modelName}:${phase.name}:${fuelType}:${engineCode}:${transType}:${tIdx}`);

                // Default drive type (FWD for most compact cars)
                const driveTypeId = deterministicUUID(`dt:${manufacturerName}:${modelName}:${phase.name}:${fuelType}:${engineCode}:${transType}:fwd`);

                // THE CRITICAL UUID - VehicleVariant
                const vehicleVariantId = deterministicUUID(
                  `vv:${manufacturerName}:${modelName}:${generationCode}:default:${phase.name}:${fuelType}:${familyCode}:${engineCode}:${transType}:fwd`
                );

                const variant: VehicleVariant = {
                  vehicleVariantId,
                  manufacturerId,
                  modelId,
                  generationId,
                  bodyId,
                  phaseId,
                  fuelId,
                  engineFamilyId: familyId,
                  engineId,
                  transmissionId: transId,
                  driveTypeId,
                  fullName: {
                    fr: `${manufacturerName} ${baseModelName} ${generationCode} ${phase.name} ${fuelType} ${engineCode} ${transType} FWD`,
                    ar: `${manufacturerName} ${baseModelName} ${generationCode} ${phase.name} ${fuelType} ${engineCode} ${transType} أمامي`,
                    en: `${manufacturerName} ${baseModelName} ${generationCode} ${phase.name} ${fuelType} ${engineCode} ${transType} FWD`,
                  },
                  specs: {
                    displacement: variantData?.name ? parseFloat(variantData.name.match(/([0-9.]+)/)?.[0] || '0') * 1000 : 0,
                    powerKw: 0, // Would come from external DB
                    powerHp: 0,
                    torqueNm: 0,
                    gears: transType === 'DSG' || transType === 'Automatic' ? 6 : 5,
                    fuelType,
                    driveType: 'FWD',
                  },
                  yearStart: parseInt(phase.name.match(/([0-9]{4})/)?.[0] || '2000'),
                  yearEnd: parseInt(phase.name.match(/([0-9]{4})/g)?.[1] || '2015'),
                  isActive: true,
                  compatibleParts: [],
                };

                const driveType: DriveType = {
                  id: driveTypeId,
                  transmissionId: transId,
                  type: 'fwd',
                  name: { fr: 'Traction Avant', ar: 'دفع أمامي', en: 'Front-Wheel Drive' },
                  differentialType: 'open',
                  variants: [variant],
                };

                return {
                  id: transId,
                  engineId,
                  type: transType.toLowerCase().includes('auto') ? 'automatic' : 
                        transType.toLowerCase().includes('dsg') ? 'dct' : 'manual',
                  gears: transType === 'DSG' ? 7 : 5,
                  code: transType,
                  name: { fr: transType, ar: transType, en: transType },
                  driveTypes: [driveType],
                };
              });

              return {
                id: engineId,
                engineFamilyId: familyId,
                code: engineCode,
                name: {
                  fr: variantData?.name || engineCode,
                  ar: variantData?.name || engineCode,
                  en: variantData?.name || engineCode,
                },
                displacement: variantData?.name ? parseFloat(variantData.name.match(/([0-9.]+)/)?.[0] || '0') * 1000 : 0,
                powerKw: 0,
                powerHp: 0,
                torqueNm: 0,
                cylinders: 4,
                valvesPerCylinder: 4,
                injectionType: fuelType === 'diesel' ? 'common-rail' : 'direct',
                forcedInduction: variantData?.name?.includes('TSI') || variantData?.name?.includes('TDI') ? 'turbo' : 'none',
                ecuType: variantData?.ecu || 'Unknown',
                transmissions,
              };
            });

            engineFamilyList.push({
              id: familyId,
              fuelId,
              code: familyCode,
              name: { fr: `Famille ${familyCode}`, ar: `عائلة ${familyCode}`, en: `${familyCode} Family` },
              configuration: 'inline-4',
              displacementMin: 1000,
              displacementMax: 3000,
              engines,
            });
          }

          return {
            id: fuelId,
            phaseId,
            type: fuelType as any,
            name: {
              fr: fuelType === 'petrol' ? 'Essence' : fuelType === 'diesel' ? 'Diesel' : fuelType,
              ar: fuelType === 'petrol' ? 'بنزين' : fuelType === 'diesel' ? 'ديزل' : fuelType,
              en: fuelType === 'petrol' ? 'Petrol' : fuelType === 'diesel' ? 'Diesel' : fuelType,
            },
            engineFamilies: engineFamilyList,
          };
        });

        return {
          id: phaseId,
          bodyId,
          name: { fr: phase.name, ar: phase.name, en: phase.name },
          order: idx + 1,
          yearStart: parseInt(phase.name.match(/([0-9]{4})/)?.[0] || '2000'),
          yearEnd: parseInt(phase.name.match(/([0-9]{4})/g)?.[1] || '2015'),
          fuels,
        };
      });

      const body: Body = {
        id: bodyId,
        generationId,
        type: 'hatchback-5d',
        name: { fr: '5 portes', ar: '5 أبواب', en: '5-door' },
        doors: 5,
        phases,
      };

      const generation: Generation = {
        id: generationId,
        modelId,
        name: { fr: generationCode, ar: generationCode, en: generationCode },
        number: parseInt(generationCode.replace(/\D/g, '')) || 1,
        platformCode: `${manufacturerName.substring(0, 2).toUpperCase()}${generationCode}`,
        productionStart: 2005,
        productionEnd: 2015,
        bodies: [body],
      };

      models.push({
        id: modelId,
        manufacturerId,
        name: { fr: baseModelName, ar: baseModelName, en: baseModelName },
        internalCode: generationCode,
        category: 'compact',
        productionStart: 2005,
        productionEnd: 2015,
        generations: [generation],
      });
    }

    manufacturers.push({
      id: manufacturerId,
      name: { fr: manufacturerName, ar: manufacturerName, en: manufacturerName },
      country: manufacturerName === 'BMW' ? 'DE' : 'DE',
      logoUrl: `/logos/${manufacturerName.toLowerCase()}.svg`,
      website: `https://www.${manufacturerName.toLowerCase()}.com`,
      isActive: true,
      models,
    });
  }

  return manufacturers;
}

/**
 * Finds a VehicleVariant by its UUID from the hierarchical data.
 * 
 * @param manufacturers - Full manufacturer hierarchy
 * @param vehicleVariantId - The UUID to search for
 * @returns The VehicleVariant or null if not found
 */
export function findVariantById(
  manufacturers: Manufacturer[],
  vehicleVariantId: UUID
): VehicleVariant | null {
  for (const mfg of manufacturers) {
    for (const model of mfg.models) {
      for (const gen of model.generations) {
        for (const body of gen.bodies) {
          for (const phase of body.phases) {
            for (const fuel of phase.fuels) {
              for (const family of fuel.engineFamilies) {
                for (const engine of family.engines) {
                  for (const trans of engine.transmissions) {
                    for (const drive of trans.driveTypes) {
                      for (const variant of drive.variants) {
                        if (variant.vehicleVariantId === vehicleVariantId) {
                          return variant;
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  return null;
}

/**
 * Gets the next required selection step based on current state.
 */
export function getNextStep(
  state: VehicleSelectionState
): keyof VehicleSelectionState | null {
  const steps: (keyof VehicleSelectionState)[] = [
    'manufacturerId', 'modelId', 'generationId', 'bodyId', 'phaseId',
    'fuelId', 'engineFamilyId', 'engineId', 'transmissionId', 'driveTypeId', 'vehicleVariantId'
  ];

  for (const step of steps) {
    if (state[step] === null) return step;
  }
  return null;
}

/**
 * Gets available options for the current step based on previous selections.
 */
export function getOptionsForStep(
  manufacturers: Manufacturer[],
  state: VehicleSelectionState,
  step: keyof VehicleSelectionState
): any[] {
  switch (step) {
    case 'manufacturerId':
      return manufacturers;
    case 'modelId': {
      const mfg = manufacturers.find(m => m.id === state.manufacturerId);
      return mfg?.models || [];
    }
    case 'generationId': {
      const mfg = manufacturers.find(m => m.id === state.manufacturerId);
      const model = mfg?.models.find(mo => mo.id === state.modelId);
      return model?.generations || [];
    }
    case 'bodyId': {
      const mfg = manufacturers.find(m => m.id === state.manufacturerId);
      const model = mfg?.models.find(mo => mo.id === state.modelId);
      const gen = model?.generations.find(g => g.id === state.generationId);
      return gen?.bodies || [];
    }
    case 'phaseId': {
      const mfg = manufacturers.find(m => m.id === state.manufacturerId);
      const model = mfg?.models.find(mo => mo.id === state.modelId);
      const gen = model?.generations.find(g => g.id === state.generationId);
      const body = gen?.bodies.find(b => b.id === state.bodyId);
      return body?.phases || [];
    }
    case 'fuelId': {
      const mfg = manufacturers.find(m => m.id === state.manufacturerId);
      const model = mfg?.models.find(mo => mo.id === state.modelId);
      const gen = model?.generations.find(g => g.id === state.generationId);
      const body = gen?.bodies.find(b => b.id === state.bodyId);
      const phase = body?.phases.find(p => p.id === state.phaseId);
      return phase?.fuels || [];
    }
    case 'engineFamilyId': {
      const mfg = manufacturers.find(m => m.id === state.manufacturerId);
      const model = mfg?.models.find(mo => mo.id === state.modelId);
      const gen = model?.generations.find(g => g.id === state.generationId);
      const body = gen?.bodies.find(b => b.id === state.bodyId);
      const phase = body?.phases.find(p => p.id === state.phaseId);
      const fuel = phase?.fuels.find(f => f.id === state.fuelId);
      return fuel?.engineFamilies || [];
    }
    case 'engineId': {
      const mfg = manufacturers.find(m => m.id === state.manufacturerId);
      const model = mfg?.models.find(mo => mo.id === state.modelId);
      const gen = model?.generations.find(g => g.id === state.generationId);
      const body = gen?.bodies.find(b => b.id === state.bodyId);
      const phase = body?.phases.find(p => p.id === state.phaseId);
      const fuel = phase?.fuels.find(f => f.id === state.fuelId);
      const family = fuel?.engineFamilies.find(ef => ef.id === state.engineFamilyId);
      return family?.engines || [];
    }
    case 'transmissionId': {
      const mfg = manufacturers.find(m => m.id === state.manufacturerId);
      const model = mfg?.models.find(mo => mo.id === state.modelId);
      const gen = model?.generations.find(g => g.id === state.generationId);
      const body = gen?.bodies.find(b => b.id === state.bodyId);
      const phase = body?.phases.find(p => p.id === state.phaseId);
      const fuel = phase?.fuels.find(f => f.id === state.fuelId);
      const family = fuel?.engineFamilies.find(ef => ef.id === state.engineFamilyId);
      const engine = family?.engines.find(e => e.id === state.engineId);
      return engine?.transmissions || [];
    }
    case 'driveTypeId': {
      const mfg = manufacturers.find(m => m.id === state.manufacturerId);
      const model = mfg?.models.find(mo => mo.id === state.modelId);
      const gen = model?.generations.find(g => g.id === state.generationId);
      const body = gen?.bodies.find(b => b.id === state.bodyId);
      const phase = body?.phases.find(p => p.id === state.phaseId);
      const fuel = phase?.fuels.find(f => f.id === state.fuelId);
      const family = fuel?.engineFamilies.find(ef => ef.id === state.engineFamilyId);
      const engine = family?.engines.find(e => e.id === state.engineId);
      const trans = engine?.transmissions.find(t => t.id === state.transmissionId);
      return trans?.driveTypes || [];
    }
    case 'vehicleVariantId': {
      const mfg = manufacturers.find(m => m.id === state.manufacturerId);
      const model = mfg?.models.find(mo => mo.id === state.modelId);
      const gen = model?.generations.find(g => g.id === state.generationId);
      const body = gen?.bodies.find(b => b.id === state.bodyId);
      const phase = body?.phases.find(p => p.id === state.phaseId);
      const fuel = phase?.fuels.find(f => f.id === state.fuelId);
      const family = fuel?.engineFamilies.find(ef => ef.id === state.engineFamilyId);
      const engine = family?.engines.find(e => e.id === state.engineId);
      const trans = engine?.transmissions.find(t => t.id === state.transmissionId);
      const drive = trans?.driveTypes.find(d => d.id === state.driveTypeId);
      return drive?.variants || [];
    }
    default:
      return [];
  }
}

/**
 * Resets selection from a specific step onward.
 */
export function resetFromStep(
  state: VehicleSelectionState,
  fromStep: keyof VehicleSelectionState
): VehicleSelectionState {
  const steps: (keyof VehicleSelectionState)[] = [
    'manufacturerId', 'modelId', 'generationId', 'bodyId', 'phaseId',
    'fuelId', 'engineFamilyId', 'engineId', 'transmissionId', 'driveTypeId', 'vehicleVariantId'
  ];

  const fromIndex = steps.indexOf(fromStep);
  const newState = { ...state };

  for (let i = fromIndex; i < steps.length; i++) {
    newState[steps[i]] = null;
  }

  return newState;
}
