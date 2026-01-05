/**
 * Application Entry Point
 * 
 * This is the main entry point for the React application.
 * It:
 * - Renders the root App component
 * - Sets up React StrictMode for development
 * - Mounts to the DOM
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// Get root element from HTML
const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found');
}

// Create React root and render app
ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);


