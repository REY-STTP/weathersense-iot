import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { WeatherSceneProvider } from './context/WeatherSceneContext';
import { AppLayout } from './layouts/AppLayout';
import { AdminRoute } from './components/auth/AdminRoute';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { LiveMonitoringPage } from './pages/LiveMonitoringPage';
import { HistoricalDataPage } from './pages/HistoricalDataPage';
import { WeatherPredictionPage } from './pages/WeatherPredictionPage';
import { DeviceManagementPage } from './pages/DeviceManagementPage';
import { DeviceDetailPage } from './pages/DeviceDetailPage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <WeatherSceneProvider>
            <BrowserRouter>
              <Routes>
                {/* Login Khusus Admin */}
                <Route path="/login" element={<LoginPage />} />

                {/* Aplikasi Utama (Publik: tanpa sidebar + latar pemandangan cuaca dinamis) */}
                <Route element={<AppLayout />}>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/live" element={<LiveMonitoringPage />} />
                  <Route path="/history" element={<HistoricalDataPage />} />
                  <Route path="/analysis" element={<WeatherPredictionPage />} />
                  <Route path="/devices/:id" element={<DeviceDetailPage />} />

                  {/* Rute Khusus Admin (dilindungi frontend & backend) */}
                  <Route
                    path="/devices"
                    element={
                      <AdminRoute>
                        <DeviceManagementPage />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <AdminRoute>
                        <SettingsPage />
                      </AdminRoute>
                    }
                  />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </WeatherSceneProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
};

export default App;
