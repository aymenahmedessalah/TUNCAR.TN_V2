/**
 * @fileoverview TUNCAR.TN Vehicle Selector Component
 * 
 * Intelligent chained vehicle selector implementing the 11-tier hierarchy.
 * Auto-expands based on user input and resolves to vehicle_variant_id (UUID).
 * 
 * @module components/VehicleSelector
 * @version 2.0.0
 */

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import { useVehicle } from '../../context/VehicleContext';
import { mapLegacyToHierarchy } from '../../utils/vehicleMapper';
import { SELECTION_STEPS, type VehicleSelectionState, type UUID } from '../../types/vehicle';
import vehicleData from '../../data/vehicles.json';
import './VehicleSelector.css';

/**
 * VehicleSelector Props
 */
interface VehicleSelectorProps {
  /** Callback when a complete variant is selected */
  onSelect?: () => void;
  /** Whether to show the technical map after selection */
  showMapOnComplete?: boolean;
}

/**
 * VehicleSelector Component
 * 
 * Implements the 11-tier chained selection:
 * Manufacturer → Model → Generation → Body → Phase → Fuel → Engine Family → Engine → Transmission → DriveType → VehicleVariant (UUID)
 * 
 * @param props - Component props
 * @returns React component
 * 
 * @example
 * ```tsx
 * <VehicleSelector onSelect={() => setView('map')} />
 * ```
 */
export default function VehicleSelector({ onSelect, showMapOnComplete = true }: VehicleSelectorProps) {
  const { lang } = useLanguage();
  const { 
    selection, 
    selectStep, 
    resetFrom, 
    resetAll,
    currentStep,
    currentOptions,
    isSelectionComplete,
    selectedVariant,
    manufacturers,
    setManufacturers 
  } = useVehicle();

  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize manufacturer data on mount
  useEffect(() => {
    if (!isInitialized && manufacturers.length === 0) {
      const hierarchy = mapLegacyToHierarchy(vehicleData as any);
      setManufacturers(hierarchy);
      setIsInitialized(true);
    }
  }, [isInitialized, manufacturers.length, setManufacturers]);

  // Handle step selection
  const handleSelect = (step: keyof VehicleSelectionState, value: UUID) => {
    selectStep(step, value);

    // If final step selected, trigger callback
    if (step === 'vehicleVariantId' && onSelect) {
      setTimeout(onSelect, 300);
    }
  };

  // Get display name for an option based on current language
  const getOptionName = (option: any): string => {
    if (!option) return '';
    if (option.name && typeof option.name === 'object') {
      return option.name[lang] || option.name.fr || option.name.en || '';
    }
    if (option.fullName && typeof option.fullName === 'object') {
      return option.fullName[lang] || option.fullName.fr || option.fullName.en || '';
    }
    return option.name || option.code || String(option);
  };

  // Get current step label
  const getStepLabel = (stepKey: keyof VehicleSelectionState): string => {
    const step = SELECTION_STEPS.find(s => s.key === stepKey);
    return step?.label[lang] || step?.label.fr || '';
  };

  // Get selected value display for status bar
  const getSelectedDisplay = (stepKey: keyof VehicleSelectionState): string => {
    const value = selection[stepKey];
    if (!value) return '';

    // Find the selected option in current options or traverse hierarchy
    const option = currentOptions.find((opt: any) => opt.id === value || opt.vehicleVariantId === value);
    if (option) return getOptionName(option);

    // For completed steps, we need to find the name from the hierarchy
    // This is a simplified display - in production, cache names in selection state
    return value.substring(0, 8) + '...';
  };

  // Render status bar showing current selection path
  const renderStatusBar = () => {
    const completedSteps = SELECTION_STEPS.filter(s => selection[s.key] !== null);
    if (completedSteps.length === 0) return null;

    return (
      <div className="vs-status-bar">
        {completedSteps.map((step, index) => (
          <div key={step.key} className="status-group">
            <span 
              className="status-text" 
              onClick={() => resetFrom(step.key)}
              title={`${getStepLabel(step.key)}: ${getSelectedDisplay(step.key)}`}
            >
              {getSelectedDisplay(step.key)}
            </span>
            {index < completedSteps.length - 1 && (
              <span className="status-arrow">›</span>
            )}
          </div>
        ))}
        <button className="reset-btn" onClick={resetAll}>
          {lang === 'ar' ? 'إعادة تعيين' : lang === 'fr' ? 'Réinitialiser' : 'Reset'}
        </button>
      </div>
    );
  };

  // Render selection grid for current step
  const renderSelectionGrid = () => {
    if (!currentStep) {
      return (
        <motion.div
          key="complete"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="vs-complete-message"
        >
          <div className="vs-complete-icon">✓</div>
          <h2>
            {lang === 'ar' ? 'تم اختيار المركبة!' : 
             lang === 'fr' ? 'Véhicule sélectionné!' : 
             'Vehicle Selected!'}
          </h2>
          <p>{selectedVariant?.fullName[lang] || selectedVariant?.fullName.fr}</p>
          <div className="vs-variant-uuid">
            <small>UUID: {selectedVariant?.vehicleVariantId}</small>
          </div>
        </motion.div>
      );
    }

    const stepLabel = getStepLabel(currentStep);
    const instruction = lang === 'ar' ? 'يرجى اختيار:' : 
                       lang === 'fr' ? 'Veuillez sélectionner:' : 
                       'Please select:';

    return (
      <motion.div
        key={currentStep}
        initial={{ opacity: 0, x: lang === 'ar' ? 20 : -20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        <h2 className="vs-instruction">{instruction} {stepLabel}</h2>
        <div className="vs-grid">
          {currentOptions.map((option: any) => {
            const displayName = getOptionName(option);
            const isBrand = currentStep === 'manufacturerId';
            const isVariant = currentStep === 'vehicleVariantId';

            return (
              <motion.button
                key={option.id || option.vehicleVariantId}
                onClick={() => handleSelect(currentStep, option.id || option.vehicleVariantId)}
                className={`vs-card ${isVariant ? 'vs-variant-card' : ''}`}
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.98 }}
              >
                {isBrand && (
                  <img 
                    src={`/logos/${displayName.toLowerCase().replace(/\s+/g, '')}.svg`}
                    alt={displayName}
                    className="vs-card-logo"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                )}

                <div className="vs-card-content">
                  <span className="vs-card-main-text">{displayName}</span>

                  {option.code && option.code !== displayName && (
                    <span className="vs-card-sub-text">{option.code}</span>
                  )}

                  {isVariant && option.specs && (
                    <div className="vs-variant-specs">
                      <span>{option.specs.displacement}cc</span>
                      <span>{option.specs.gears} vit.</span>
                    </div>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    );
  };

  if (!isInitialized) {
    return (
      <div className="vs-container">
        <div className="vs-loading">
          {lang === 'ar' ? 'جاري التحميل...' : 
           lang === 'fr' ? 'Chargement...' : 
           'Loading...'}
        </div>
      </div>
    );
  }

  return (
    <div className="vs-container" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {renderStatusBar()}

      <AnimatePresence mode="wait">
        {renderSelectionGrid()}
      </AnimatePresence>
    </div>
  );
}
