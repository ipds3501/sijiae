import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';

import { ThemeProvider } from './context/ThemeContext';
import { EmployeeAuthProvider, useEmployeeAuth } from './context/EmployeeAuthContext';
import { PortalDataProvider } from './context/PortalDataContext';
import App from './App.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Admin from './pages/Admin.jsx';
import IntroSplash from './components/IntroSplash.jsx';

import './styles/theme.css';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service worker registration failed silently in unsupported environments
    });
  });
}

// eslint-disable-next-line react-refresh/only-export-components
function RequireEmployee({ children }) {
  const { isLoggedIn } = useEmployeeAuth();
  if (!isLoggedIn) {
    return <Navigate to="/?login=1" replace />;
  }
  return children;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <EmployeeAuthProvider>
        <PortalDataProvider>
          <IntroSplash />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<App />} />
              <Route
                path="/dashboard"
                element={
                  <RequireEmployee>
                    <Dashboard />
                  </RequireEmployee>
                }
              />
              <Route path="/admin" element={<Admin />} />
            </Routes>
          </BrowserRouter>
        </PortalDataProvider>
      </EmployeeAuthProvider>
    </ThemeProvider>
  </React.StrictMode>
);
