/**
 * @fileoverview TUNCAR.TN Navbar Component
 * 
 * High-performance responsive navigation with:
 * - Chained Vehicle Selector (integrated mini version)
 * - Dual-mode Search (VIN-17 / TXT)
 * - Dynamic User Slot (Login/Username)
 * - Global Theme Toggle (Buyer/Seller modes)
 * - Language & Currency selectors
 * 
 * @module components/Navbar
 * @version 2.0.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useVehicle } from '../context/VehicleContext';
import { FaSearch, FaShoppingCart, FaUser, FaLanguage, FaCoins, FaCar, FaWrench, FaShieldAlt, FaUserShield } from 'react-icons/fa';
import './Navbar.css';

/** Navbar props interface */
interface NavbarProps {
  /** View setter for navigation */
  setView: (view: 'buyer' | 'map' | 'profile' | 'cart' | 'seller' | 'guarantee' | 'admin') => void;
  /** Cart item count */
  cartCount?: number;
  /** Cart total amount */
  cartTotal?: number;
  /** Current user name (empty if not logged in) */
  userName?: string;
}

/**
 * Navbar Component
 * 
 * Primary navigation bar for the TUNCAR.TN platform.
 * Features an integrated mini vehicle selector, dual search modes,
 * and role-based navigation items.
 * 
 * @param props - Component props
 * @returns React component
 */
export default function Navbar({ setView, cartCount = 0, cartTotal = 0, userName = "" }: NavbarProps) {
  const { lang, setLang } = useLanguage();
  const { role, setRole } = useTheme();
  const { selectedVariant, isSelectionComplete, resetAll } = useVehicle();

  const [currency, setCurrency] = useState<'TND' | 'EUR' | 'USD'>('TND');
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showCurrMenu, setShowCurrMenu] = useState(false);
  const [searchType, setSearchType] = useState<'text' | 'vin'>('text');
  const [searchTerm, setSearchTerm] = useState('');
  const [showVehicleDropdown, setShowVehicleDropdown] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const vehicleDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (vehicleDropdownRef.current && !vehicleDropdownRef.current.contains(event.target as Node)) {
        setShowVehicleDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Search input dynamic sizing
  const searchWidth = searchType === 'vin' ? 280 : Math.max(250, searchTerm.length * 12 + 60);

  // Handle VIN validation
  const handleVinInput = (value: string) => {
    const cleaned = value.replace(/[^A-HJ-NPR-Z0-9]/gi, '').toUpperCase();
    if (cleaned.length <= 17) {
      setSearchTerm(cleaned);
    }
  };

  // Handle search submit
  const handleSearch = () => {
    if (searchType === 'vin' && searchTerm.length === 17) {
      // In production: API call to decode VIN
      console.log('VIN search:', searchTerm);
      setView('map');
    } else if (searchType === 'text' && searchTerm.length >= 3) {
      // In production: API call for text search
      console.log('Text search:', searchTerm);
      setView('map');
    }
  };

  // Get vehicle display name
  const getVehicleDisplay = () => {
    if (!selectedVariant) return null;
    const name = selectedVariant.fullName[lang] || selectedVariant.fullName.fr;
    return name.length > 35 ? name.substring(0, 35) + '...' : name;
  };

  return (
    <nav className={`navbar ${role || 'buyer'}`}>
      {/* Left Group: Logo + Vehicle Selector + Language + Currency */}
      <div className="left-group">
        <div className="logo" onClick={() => { setView('buyer'); resetAll(); }}>
          TUNCAR.TN
        </div>

        {/* Mini Vehicle Selector */}
        <div className="nav-vehicle-selector" ref={vehicleDropdownRef}>
          <button 
            className={`nav-vehicle-btn ${isSelectionComplete ? 'has-vehicle' : ''}`}
            onClick={() => setShowVehicleDropdown(!showVehicleDropdown)}
          >
            <FaCar />
            <span className="nav-vehicle-text">
              {isSelectionComplete ? getVehicleDisplay() : 
               lang === 'ar' ? 'اختر المركبة' : 
               lang === 'fr' ? 'Choisir véhicule' : 
               'Select Vehicle'}
            </span>
          </button>

          <AnimatePresence>
            {showVehicleDropdown && (
              <motion.div 
                className="nav-vehicle-dropdown"
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                transition={{ duration: 0.2 }}
              >
                {isSelectionComplete ? (
                  <div className="nav-vehicle-info">
                    <div className="nav-vehicle-header">
                      <FaCheckCircle color="#22c55e" />
                      <span>{selectedVariant?.fullName[lang] || selectedVariant?.fullName.fr}</span>
                    </div>
                    <div className="nav-vehicle-uuid">
                      <small>UUID: {selectedVariant?.vehicleVariantId.substring(0, 16)}...</small>
                    </div>
                    <div className="nav-vehicle-actions">
                      <button onClick={() => { setView('map'); setShowVehicleDropdown(false); }}>
                        <FaWrench /> {lang === 'ar' ? 'تصفح القطع' : lang === 'fr' ? 'Parcourir pièces' : 'Browse Parts'}
                      </button>
                      <button onClick={() => { resetAll(); setShowVehicleDropdown(false); }} className="reset">
                        {lang === 'ar' ? 'تغيير' : lang === 'fr' ? 'Changer' : 'Change'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="nav-vehicle-prompt">
                    <p>{lang === 'ar' ? 'لم يتم اختيار مركبة' : lang === 'fr' ? 'Aucun véhicule sélectionné' : 'No vehicle selected'}</p>
                    <button onClick={() => { setView('buyer'); setShowVehicleDropdown(false); }}>
                      {lang === 'ar' ? 'اختر الآن' : lang === 'fr' ? 'Sélectionner' : 'Select Now'}
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Language Dropdown */}
        <div className="nav-dropdown-wrapper">
          <div 
            className="nav-icon" 
            onClick={() => { setShowLangMenu(!showLangMenu); setShowCurrMenu(false); }}
          >
            <FaLanguage /> {lang.toUpperCase()}
          </div>
          <AnimatePresence>
            {showLangMenu && (
              <motion.div 
                className="nav-dropdown"
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
              >
                {(['ar', 'fr', 'en'] as const).filter(l => l !== lang).map(l => (
                  <span key={l} onClick={() => { setLang(l); setShowLangMenu(false); }}>
                    {l.toUpperCase()}
                  </span>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Currency Dropdown */}
        <div className="nav-dropdown-wrapper">
          <div 
            className="nav-icon" 
            onClick={() => { setShowCurrMenu(!showCurrMenu); setShowLangMenu(false); }}
          >
            <FaCoins /> {currency}
          </div>
          <AnimatePresence>
            {showCurrMenu && (
              <motion.div 
                className="nav-dropdown"
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
              >
                {(['TND', 'EUR', 'USD'] as const).filter(c => c !== currency).map(c => (
                  <span key={c} onClick={() => { setCurrency(c); setShowCurrMenu(false); }}>
                    {c}
                  </span>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Center: Search */}
      <div className="search-container">
        <div className="search-slot" style={{ width: searchWidth }}>
          <FaSearch color="#64748b" />
          <input 
            placeholder={
              searchType === 'text' 
                ? (lang === 'ar' ? 'ابحث عن قطعة OEM...' : lang === 'fr' ? 'Chercher une pièce OEM...' : 'Search OEM part...')
                : (lang === 'ar' ? 'أدخل VIN (17)...' : lang === 'fr' ? 'Entrez le VIN (17)...' : 'Enter VIN (17)...')
            }
            value={searchTerm} 
            onChange={(e) => searchType === 'vin' ? handleVinInput(e.target.value) : setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            maxLength={searchType === 'vin' ? 17 : undefined}
            style={{ fontFamily: searchType === 'vin' ? 'monospace' : 'inherit' }}
          />
          <span 
            className="search-toggle" 
            onClick={() => {
              setSearchType(searchType === 'text' ? 'vin' : 'text');
              setSearchTerm('');
            }}
          >
            {searchType === 'text' ? 'VIN' : 'TXT'}
          </span>
          {searchType === 'vin' && (
            <span className={`vin-counter ${searchTerm.length === 17 ? 'valid' : ''}`}>
              {searchTerm.length}/17
            </span>
          )}
        </div>
      </div>

      {/* Right Group: Cart + User + Role Nav */}
      <div className="right-group">
        {/* Role-specific quick links */}
        <div className="nav-role-links">
          {role === 'seller' && (
            <button className="nav-role-btn seller" onClick={() => setView('seller')}>
              <FaWrench /> {lang === 'ar' ? 'إضافة' : lang === 'fr' ? 'Vendre' : 'Sell'}
            </button>
          )}
          {role === 'superadmin' && (
            <button className="nav-role-btn admin" onClick={() => setView('admin')}>
              <FaUserShield /> Admin
            </button>
          )}
        </div>

        <div className="unified-slot">
          {/* Cart */}
          <div className="side-part" onClick={() => setView('cart')}>
            <FaShoppingCart /> 
            {cartCount > 0 && (
              <span className="cart-badge">{cartCount}</span>
            )}
            {cartTotal > 0 && (
              <span className="cart-total">{cartTotal} {currency}</span>
            )}
          </div>

          <div className="divider"></div>

          {/* User / Guarantee */}
          <div className="side-part user-menu-wrapper">
            <div 
              className="user-trigger"
              onClick={() => setShowUserMenu(!showUserMenu)}
            >
              <FaUser /> 
              <span>{userName ? userName : (lang === 'ar' ? 'دخول' : lang === 'fr' ? 'Connexion' : 'Login')}</span>
            </div>

            <AnimatePresence>
              {showUserMenu && (
                <motion.div 
                  className="user-dropdown"
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                >
                  {!userName ? (
                    <>
                      <button onClick={() => { setView('profile'); setShowUserMenu(false); }}>
                        <FaUser /> {lang === 'ar' ? 'تسجيل الدخول' : lang === 'fr' ? 'Se connecter' : 'Login'}
                      </button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => { setView('guarantee'); setShowUserMenu(false); }}>
                        <FaShieldAlt /> {lang === 'ar' ? 'ضماناتي' : lang === 'fr' ? 'Mes garanties' : 'My Guarantees'}
                      </button>
                      <button onClick={() => { setView('profile'); setShowUserMenu(false); }}>
                        <FaUser /> {lang === 'ar' ? 'الملف الشخصي' : lang === 'fr' ? 'Profil' : 'Profile'}
                      </button>
                      <hr />
                      <button className="logout" onClick={() => setShowUserMenu(false)}>
                        {lang === 'ar' ? 'خروج' : lang === 'fr' ? 'Déconnexion' : 'Logout'}
                      </button>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </nav>
  );
}
