import {Capacitor} from '@capacitor/core';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Only register the PWA Service Worker on standard web browsers.
// Skip registration inside Capacitor native WebViews (https://localhost) to avoid native asset caching conflicts.
if (!Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => reg.update().catch(() => {}))
      .catch(() => {
        // Ignore service worker registration errors in unsupported browsers
      });
  });
}

createRoot(document.getElementById('root')!).render(<App />);

