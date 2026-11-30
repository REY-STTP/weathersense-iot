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

                {/* Aplikasi Utama: User/Publik hanya memiliki 1 halaman Beranda Monitoring (/) */}
                <Route element={<AppLayout />}>
                  <Route path="/" element={<DashboardPage />} />

                  {/* Halaman lanjutan khusus Admin */}
                  <Route
                    path="/live"
                    element={
                      <AdminRoute redirectTo="/">
                        <LiveMonitoringPage />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="/history"
                    element={
                      <AdminRoute redirectTo="/">
                        <HistoricalDataPage />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="/analysis"
                    element={
                      <AdminRoute redirectTo="/">
                        <WeatherPredictionPage />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="/devices/:id"
                    element={
                      <AdminRoute redirectTo="/">
                        <DeviceDetailPage />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="/devices"
                    element={
                      <AdminRoute redirectTo="/login">
                        <DeviceManagementPage />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <AdminRoute redirectTo="/login">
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
