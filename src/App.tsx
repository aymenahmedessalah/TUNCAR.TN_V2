/**
 * @fileoverview TUNCAR.TN Main Application
 * 
 * Root component integrating all platform modules:
 * - Vehicle Selector (11-tier hierarchy)
 * - Part Browser (OEM + Interactive Map)
 * - Seller Listing Flow
 * - 14-Day Guarantee System
 * - SuperAdmin Dashboard
 * 
 * @module App
 * @version 2.0.0
 */

import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useLanguage } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import { VehicleProvider } from './context/VehicleContext';
import { PartProvider } from './context/PartContext';
import Navbar from './components/Navbar';
import Hero from './components/Hero';

// Lazy load heavy components for performance
const VehicleSelector = lazy(() => import('./components/VehicleSelector'));
const PartBrowser = lazy(() => import('./components/PartBrowser'));
const TechnicalMapPage = lazy(() => import('./components/TechnicalMapPage'));
const AuthPage = lazy(() => import('./components/AuthPage'));
const SellerListing = lazy(() => import('./components/SellerListing'));
const GuaranteeSystem = lazy(() => import('./components/GuaranteeSystem'));
const SuperAdmin = lazy(() => import('./components/SuperAdmin'));

/** Loading fallback for lazy components */
const PageLoader = () => (
  <div style={{ 
    display: 'flex', 
    justifyContent: 'center', 
    alignItems: 'center', 
    minHeight: '400px',
    color: 'var(--cyber-blue, #00f2fe)'
  }}>
    <div className="loading-spinner">Chargement...</div>
  </div>
);

/**
 * App Component
 * 
 * Main application router managing view states and global providers.
 * Wraps all components with VehicleProvider and PartProvider to ensure
 * vehicle_variant_id (UUID) is accessible throughout the hierarchy.
 * 
 * @returns React component
 */
export default function App() {
  const [view, setView] = useState<'buyer' | 'map' | 'profile' | 'cart' | 'seller' | 'guarantee' | 'admin'>('buyer');
  const [cartCount, setCartCount] = useState(0);
  const [cartTotal, setCartTotal] = useState(0);
  const { lang } = useLanguage();

  // Apply RTL/LTR based on language
  useEffect(() => {
    document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  // Handle auth success - redirect based on role
  const handleAuthSuccess = (role?: 'buyer' | 'seller' | 'superadmin') => {
    if (role === 'superadmin') {
      setView('admin');
    } else if (role === 'seller') {
      setView('seller');
    } else {
      setView('buyer');
    }
  };

  return (
    <ThemeProvider>
      <VehicleProvider>
        <PartProvider>
          <div className="app-container">
            <Navbar 
              setView={setView} 
              cartCount={cartCount} 
              cartTotal={cartTotal}
              userName="" // Would come from auth context
            />

            <main className="main-content">
              <Suspense fallback={<PageLoader />}>
                {view === 'buyer' && (
                  <div className="view-wrapper">
                    <Hero />
                    <VehicleSelector onSelect={() => setView('map')} />
                  </div>
                )}

                {view === 'map' && (
                  <div className="view-wrapper">
                    <PartBrowser 
                      onAddToCart={(listingId) => {
                        setCartCount(prev => prev + 1);
                        setCartTotal(prev => prev + 150); // Mock price
                      }}
                    />
                  </div>
                )}

                {view === 'profile' && (
                  <AuthPage onAuthSuccess={() => handleAuthSuccess('buyer')} />
                )}

                {view === 'cart' && (
                  <div className="view-wrapper">
                    <h2 style={{ textAlign: 'center', color: 'white', padding: '40px' }}>
                      {lang === 'ar' ? 'سلة المشتريات' : lang === 'fr' ? 'Panier' : 'Shopping Cart'}
                    </h2>
                    <p style={{ textAlign: 'center', color: '#94a3b8' }}>
                      {cartCount} articles | Total: {cartTotal} TND
                    </p>
                  </div>
                )}

                {view === 'seller' && (
                  <div className="view-wrapper">
                    <SellerListing 
                      onPublish={(listing) => {
                        console.log('Listing published:', listing);
                        setView('buyer');
                      }}
                      onCancel={() => setView('buyer')}
                    />
                  </div>
                )}

                {view === 'guarantee' && (
                  <div className="view-wrapper">
                    <GuaranteeSystem
                      order={{
                        orderId: 'order-demo-123',
                        status: 'delivered',
                        deliveryDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
                        guaranteeExpiry: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString(),
                        items: [{
                          oemPartNumber: '1K0615301AA',
                          partName: { fr: 'Disque de frein avant', ar: 'قرص فرامل أمامي', en: 'Front brake disc' },
                          sellerName: 'AutoParts Tunis',
                          price: 145,
                        }]
                      }}
                      onSubmitClaim={(claim) => console.log('Claim submitted:', claim)}
                    />
                  </div>
                )}

                {view === 'admin' && (
                  <div className="view-wrapper">
                    <SuperAdmin />
                  </div>
                )}
              </Suspense>
            </main>
          </div>
        </PartProvider>
      </VehicleProvider>
    </ThemeProvider>
  );
}
