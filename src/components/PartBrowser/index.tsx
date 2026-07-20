/**
 * @fileoverview TUNCAR.TN Part Browser Component
 * 
 * Dual-mode part browsing: OEM reference search + Interactive technical map.
 * All parts are filtered by vehicle_variant_id (UUID).
 * 
 * @module components/PartBrowser
 * @version 2.0.0
 */

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import { useVehicle } from '../../context/VehicleContext';
import { useParts } from '../../context/PartContext';
import { calculatePriceIndicator } from '../../types/parts';
import type { Subsystem, PartCondition } from '../../types/parts';
import { FaSearch, FaMap, FaList, FaFilter, FaShoppingCart, FaBalanceScale } from 'react-icons/fa';
import './PartBrowser.css';

/**
 * Subsystem definitions for the interactive map
 */
const SUBSYSTEMS: { id: Subsystem; label: Record<'ar'|'fr'|'en', string>; icon: string }[] = [
  { id: 'engine', label: { fr: 'Moteur', ar: 'المحرك', en: 'Engine' }, icon: '🔧' },
  { id: 'transmission', label: { fr: 'Transmission', ar: 'ناقل الحركة', en: 'Transmission' }, icon: '⚙️' },
  { id: 'suspension', label: { fr: 'Suspension', ar: 'الم suspension', en: 'Suspension' }, icon: '🔩' },
  { id: 'brakes', label: { fr: 'Freins', ar: 'الفرامل', en: 'Brakes' }, icon: '🛑' },
  { id: 'electrical', label: { fr: 'Électrique', ar: 'الكهرباء', en: 'Electrical' }, icon: '⚡' },
  { id: 'bodywork', label: { fr: 'Carrosserie', ar: 'الهيكل', en: 'Bodywork' }, icon: '🚗' },
  { id: 'interior', label: { fr: 'Intérieur', ar: 'الداخلية', en: 'Interior' }, icon: '🪑' },
  { id: 'exhaust', label: { fr: 'Échappement', ar: 'العادم', en: 'Exhaust' }, icon: '💨' },
  { id: 'cooling', label: { fr: 'Refroidissement', ar: 'التبريد', en: 'Cooling' }, icon: '❄️' },
  { id: 'fuel-system', label: { fr: 'Carburant', ar: 'الوقود', en: 'Fuel System' }, icon: '⛽' },
  { id: 'steering', label: { fr: 'Direction', ar: 'التوجيه', en: 'Steering' }, icon: '🔄' },
  { id: 'ac-heating', label: { fr: 'Clim/Chauffage', ar: 'التكييف', en: 'AC/Heating' }, icon: '🌡️' },
  { id: 'lighting', label: { fr: 'Éclairage', ar: 'الإضاءة', en: 'Lighting' }, icon: '💡' },
  { id: 'safety', label: { fr: 'Sécurité', ar: 'الأمان', en: 'Safety' }, icon: '🛡️' },
];

/** Part condition options with colors */
const CONDITIONS: { value: PartCondition; label: Record<'ar'|'fr'|'en', string>; color: string }[] = [
  { value: 'like-new', label: { fr: 'Comme neuf', ar: 'كالجديد', en: 'Like New' }, color: '#22c55e' },
  { value: 'used', label: { fr: 'Usagé', ar: 'مستعمل', en: 'Used' }, color: '#eab308' },
  { value: 'trash', label: { fr: 'À recycler', ar: 'للتدوير', en: 'For Recycling' }, color: '#ef4444' },
];

interface PartBrowserProps {
  /** Callback when a part is added to cart */
  onAddToCart?: (listingId: string) => void;
  /** Callback to view part details */
  onViewDetails?: (listingId: string) => void;
}

/**
 * PartBrowser Component
 * 
 * Provides two browsing modes:
 * 1. **OEM Search**: Direct reference number input with autocomplete
 * 2. **Interactive Map**: Visual car diagram with clickable subsystems
 * 
 * @param props - Component props
 * @returns React component
 */
export default function PartBrowser({ onAddToCart, onViewDetails }: PartBrowserProps) {
  const { lang } = useLanguage();
  const { selectedVariant, isSelectionComplete } = useVehicle();
  const { 
    activeSubsystem, 
    setActiveSubsystem, 
    listings, 
    comparisons,
    addToComparison,
    filters,
    setFilters 
  } = useParts();

  const [browseMode, setBrowseMode] = useState<'map' | 'oem'>('map');
  const [oemSearch, setOemSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Filter listings based on current filters and selected variant
  const filteredListings = listings.filter(listing => {
    if (selectedVariant && listing.vehicleVariantId !== selectedVariant.vehicleVariantId) return false;
    if (activeSubsystem && !listing.oemReferenceId?.includes(activeSubsystem)) return false; // Simplified
    if (filters.condition?.length && !filters.condition.includes(listing.condition)) return false;
    if (filters.priceMin && listing.price < filters.priceMin) return false;
    if (filters.priceMax && listing.price > filters.priceMax) return false;
    if (oemSearch && !listing.oemReferenceId?.toLowerCase().includes(oemSearch.toLowerCase())) return false;
    return true;
  });

  // Handle subsystem selection from map
  const handleSubsystemClick = useCallback((subsystem: Subsystem) => {
    setActiveSubsystem(subsystem);
    setBrowseMode('oem'); // Switch to list view when subsystem selected
  }, [setActiveSubsystem]);

  // Handle OEM search
  const handleOEMSearch = (value: string) => {
    setOemSearch(value);
    if (value.length >= 3) {
      // In production: trigger API search
      setFilters({ ...filters, oemQuery: value });
    }
  };

  // Get price indicator badge
  const getPriceBadge = (price: number, marketAvg: number) => {
    const indicator = calculatePriceIndicator(price, marketAvg);
    const badges = {
      'high-priced': { label: '↑', color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
      'great-deal': { label: '★', color: '#22c55e', bg: 'rgba(34,197,94,0.1)' },
      'lower-priced': { label: '↓', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
      'market-rate': { label: '=', color: '#64748b', bg: 'rgba(100,116,139,0.1)' },
    };
    return badges[indicator];
  };

  // Render interactive car map
  const renderInteractiveMap = () => {
    return (
      <div className="pb-map-container">
        <div className="pb-car-silhouette">
          {/* Simplified car silhouette with hotspot zones */}
          <svg viewBox="0 0 400 200" className="pb-car-svg">
            {/* Car body outline */}
            <path 
              d="M50,140 Q50,100 80,90 L120,85 L150,60 Q170,50 230,50 Q290,50 310,60 L340,85 L360,90 Q390,100 390,140 L390,160 L50,160 Z" 
              fill="none" 
              stroke="rgba(14,165,233,0.3)" 
              strokeWidth="2"
            />
            {/* Wheels */}
            <circle cx="100" cy="155" r="25" fill="none" stroke="rgba(14,165,233,0.3)" strokeWidth="2" />
            <circle cx="320" cy="155" r="25" fill="none" stroke="rgba(14,165,233,0.3)" strokeWidth="2" />

            {/* Hotspot zones */}
            {SUBSYSTEMS.slice(0, 6).map((sub, idx) => {
              const positions = [
                { x: 200, y: 75, r: 30 }, // engine (hood)
                { x: 200, y: 115, r: 25 }, // transmission (center)
                { x: 100, y: 120, r: 20 }, // suspension (front wheel)
                { x: 320, y: 120, r: 20 }, // brakes (rear wheel)
                { x: 280, y: 75, r: 20 }, // electrical
                { x: 150, y: 75, r: 20 }, // bodywork
              ];
              const pos = positions[idx];
              return (
                <g key={sub.id} className="pb-hotspot-group">
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={pos.r}
                    fill={activeSubsystem === sub.id ? 'rgba(14,165,233,0.3)' : 'rgba(14,165,233,0.05)'}
                    stroke={activeSubsystem === sub.id ? 'var(--cyber-blue)' : 'rgba(14,165,233,0.3)'}
                    strokeWidth="2"
                    className="pb-hotspot-zone"
                    onClick={() => handleSubsystemClick(sub.id)}
                  />
                  <text
                    x={pos.x}
                    y={pos.y + 5}
                    textAnchor="middle"
                    fill="white"
                    fontSize="12"
                    fontWeight="bold"
                    pointerEvents="none"
                  >
                    {sub.icon}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Subsystem grid below map */}
        <div className="pb-subsystem-grid">
          {SUBSYSTEMS.map(sub => (
            <motion.button
              key={sub.id}
              className={`pb-subsystem-btn ${activeSubsystem === sub.id ? 'active' : ''}`}
              onClick={() => handleSubsystemClick(sub.id)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <span className="pb-subsystem-icon">{sub.icon}</span>
              <span className="pb-subsystem-label">{sub.label[lang]}</span>
            </motion.button>
          ))}
        </div>
      </div>
    );
  };

  // Render OEM search interface
  const renderOEMSearch = () => {
    return (
      <div className="pb-oem-container">
        <div className="pb-oem-search-bar">
          <FaSearch className="pb-search-icon" />
          <input
            type="text"
            value={oemSearch}
            onChange={(e) => handleOEMSearch(e.target.value)}
            placeholder={
              lang === 'ar' ? 'أدخل رقم OEM...' : 
              lang === 'fr' ? 'Entrez la référence OEM...' : 
              'Enter OEM reference...'
            }
            className="pb-oem-input"
          />
          <button 
            className="pb-filter-toggle"
            onClick={() => setShowFilters(!showFilters)}
          >
            <FaFilter />
          </button>
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div 
              className="pb-filters-panel"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
            >
              <div className="pb-filter-group">
                <label>{lang === 'ar' ? 'الحالة' : lang === 'fr' ? 'État' : 'Condition'}</label>
                <div className="pb-condition-filters">
                  {CONDITIONS.map(cond => (
                    <button
                      key={cond.value}
                      className={`pb-condition-btn ${filters.condition?.includes(cond.value) ? 'active' : ''}`}
                      onClick={() => {
                        const current = filters.condition || [];
                        const updated = current.includes(cond.value)
                          ? current.filter(c => c !== cond.value)
                          : [...current, cond.value];
                        setFilters({ ...filters, condition: updated });
                      }}
                      style={{ 
                        borderColor: cond.color,
                        background: filters.condition?.includes(cond.value) ? cond.color : 'transparent'
                      }}
                    >
                      {cond.label[lang]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pb-filter-group">
                <label>{lang === 'ar' ? 'السعر' : lang === 'fr' ? 'Prix' : 'Price'}</label>
                <div className="pb-price-range">
                  <input
                    type="number"
                    placeholder="Min"
                    value={filters.priceMin || ''}
                    onChange={(e) => setFilters({ ...filters, priceMin: Number(e.target.value) })}
                  />
                  <span>-</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={filters.priceMax || ''}
                    onChange={(e) => setFilters({ ...filters, priceMax: Number(e.target.value) })}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results list */}
        <div className="pb-results-list">
          {filteredListings.length === 0 ? (
            <div className="pb-no-results">
              {lang === 'ar' ? 'لا توجد نتائج' : 
               lang === 'fr' ? 'Aucun résultat' : 
               'No results found'}
            </div>
          ) : (
            filteredListings.map(listing => {
              const badge = getPriceBadge(listing.price, 200); // Mock market avg
              return (
                <motion.div
                  key={listing.listingId}
                  className="pb-listing-card"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  layout
                >
                  <div className="pb-listing-image">
                    {listing.photos?.[0] ? (
                      <img src={listing.photos[0]} alt="Part" />
                    ) : (
                      <div className="pb-listing-placeholder">📦</div>
                    )}
                  </div>

                  <div className="pb-listing-info">
                    <h4>{listing.oemReferenceId}</h4>
                    <p className="pb-listing-condition">
                      <span 
                        className="pb-condition-dot"
                        style={{ 
                          background: CONDITIONS.find(c => c.value === listing.condition)?.color 
                        }}
                      />
                      {CONDITIONS.find(c => c.value === listing.condition)?.label[lang]}
                    </p>
                    <p className="pb-listing-seller">Seller ID: {listing.sellerId.substring(0, 8)}</p>
                  </div>

                  <div className="pb-listing-price">
                    <div className="pb-price-main">
                      {listing.price} {listing.currency}
                      <span 
                        className="pb-price-badge"
                        style={{ color: badge.color, background: badge.bg }}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <div className="pb-price-actions">
                      <button 
                        className="pb-action-btn compare"
                        onClick={() => addToComparison({
                          listingId: listing.listingId,
                          oemReferenceId: listing.oemReferenceId,
                          sellerName: 'Seller',
                          condition: listing.condition,
                          price: listing.price,
                          currency: listing.currency,
                          priceIndicator: calculatePriceIndicator(listing.price, 200),
                          sellerRating: 4.5,
                          warrantyDays: listing.sellerWarrantyDays,
                          shippingCost: 15,
                          totalCost: listing.price + 15,
                          photoUrl: listing.photos?.[0] || '',
                        })}
                        title="Compare"
                      >
                        <FaBalanceScale />
                      </button>
                      <button 
                        className="pb-action-btn cart"
                        onClick={() => onAddToCart?.(listing.listingId)}
                        title="Add to cart"
                      >
                        <FaShoppingCart />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  if (!isSelectionComplete) {
    return (
      <div className="pb-container pb-no-variant">
        <div className="pb-alert">
          {lang === 'ar' ? 'يرجى اختيار مركبة أولاً' : 
           lang === 'fr' ? 'Veuillez d\'abord sélectionner un véhicule' : 
           'Please select a vehicle first'}
        </div>
      </div>
    );
  }

  return (
    <div className="pb-container" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {/* Mode toggle */}
      <div className="pb-mode-toggle">
        <button 
          className={browseMode === 'map' ? 'active' : ''}
          onClick={() => setBrowseMode('map')}
        >
          <FaMap /> {lang === 'ar' ? 'الخريطة' : lang === 'fr' ? 'Carte' : 'Map'}
        </button>
        <button 
          className={browseMode === 'oem' ? 'active' : ''}
          onClick={() => setBrowseMode('oem')}
        >
          <FaList /> {lang === 'ar' ? 'OEM' : 'OEM'}
        </button>
      </div>

      {/* Variant info bar */}
      <div className="pb-variant-bar">
        <span className="pb-variant-name">
          {selectedVariant?.fullName[lang] || selectedVariant?.fullName.fr}
        </span>
        <span className="pb-variant-uuid">
          {selectedVariant?.vehicleVariantId.substring(0, 8)}...
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={browseMode}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          {browseMode === 'map' ? renderInteractiveMap() : renderOEMSearch()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
