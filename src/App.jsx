import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { VaultProvider, useVault } from './context/VaultContext';
import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import EmergencyContactsPage from './pages/EmergencyContactsPage';
import ContactBookPage from './pages/ContactBookPage';
import PersonalNotesPage from './pages/PersonalNotesPage';
import MediaVaultPage from './pages/MediaVaultPage';
import ProtectedRecordsPage from './pages/ProtectedRecordsPage';
import FavoritesPage from './pages/FavoritesPage';
import SettingsPage from './pages/SettingsPage';

function AuthLoadingScreen() {
  return (
    <div
      className="flex min-h-dvh items-center justify-center"
      style={{ backgroundColor: 'var(--mv-bg)' }}
    >
      <div className="text-center">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#16834A] border-t-transparent" />
        <p className="mt-3 text-sm font-medium" style={{ color: 'var(--mv-text-muted)' }}>
          Loading ROYS · MyVault...
        </p>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, authLoading } = useVault();
  if (authLoading) return <AuthLoadingScreen />;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, authLoading } = useVault();
  if (authLoading) return <AuthLoadingScreen />;
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <VaultProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage initialMode="login" />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <LoginPage initialMode="register" />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="emergency-contacts" element={<EmergencyContactsPage />} />
            <Route path="contacts" element={<ContactBookPage />} />
            <Route path="notes" element={<PersonalNotesPage />} />
            <Route path="media" element={<MediaVaultPage />} />
            <Route path="protected" element={<ProtectedRecordsPage />} />
            <Route path="favorites" element={<FavoritesPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </VaultProvider>
  );
}
