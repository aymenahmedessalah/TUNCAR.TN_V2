/**
 * @fileoverview TUNCAR.TN Application Entry Point
 * 
 * Initializes React root with all global providers:
 * - LanguageProvider (AR/FR/EN localization)
 * - StrictMode for development checks
 * 
 * @module main
 * @version 2.0.0
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { LanguageProvider } from './context/LanguageContext';
import './index.css';

// Root element validation
const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found. Ensure <div id="root"></div> exists in index.html');
}

const root = ReactDOM.createRoot(rootElement);

root.render(
  <React.StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </React.StrictMode>
);
