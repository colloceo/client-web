import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppearanceProvider } from './contexts/AppearanceContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SocketClusterProvider } from './contexts/SocketClusterContext';
import { AppShell } from './components/layout/AppShell';
import { LoginPage } from './pages/auth/LoginPage';
import { WelcomePage } from './pages/auth/WelcomePage';
import { TwoFaPage } from './pages/auth/TwoFaPage';
import { DashboardPage } from './pages/DashboardPage';
import { OrdersPage } from './pages/OrdersPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { NewOrderPage } from './pages/NewOrderPage';
import { ChatPage } from './pages/ChatPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { AccountLayout } from './pages/account/AccountLayout';
import { ProfilePage } from './pages/account/ProfilePage';
import { AddressBookPage } from './pages/account/AddressBookPage';
import { TeamPage } from './pages/account/TeamPage';
import { InvoicesPage } from './pages/account/InvoicesPage';
import { DocumentsPage } from './pages/account/DocumentsPage';
import { SupportPage } from './pages/account/SupportPage';

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/welcome" replace />;
  return <>{children}</>;
};

const GuestOnly: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/" replace />;
  return <>{children}</>;
};

export function App() {
  return (
    <AppearanceProvider>
      <AuthProvider>
        <SocketClusterProvider>
          <BrowserRouter>
            <Routes>
              <Route
                path="/welcome"
                element={
                  <GuestOnly>
                    <WelcomePage />
                  </GuestOnly>
                }
              />
              <Route
                path="/login"
                element={
                  <GuestOnly>
                    <LoginPage />
                  </GuestOnly>
                }
              />
              <Route
                path="/2fa"
                element={
                  <GuestOnly>
                    <TwoFaPage />
                  </GuestOnly>
                }
              />

              <Route
                element={
                  <RequireAuth>
                    <AppShell />
                  </RequireAuth>
                }
              >
                <Route path="/" element={<DashboardPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/orders/:id" element={<OrderDetailPage />} />
                <Route path="/orders/:id/track" element={<TrackOrderPage />} />
                <Route path="/new-order" element={<NewOrderPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/chat/:channelId" element={<ChatPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />

                <Route path="/account" element={<AccountLayout />}>
                  <Route index element={<ProfilePage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="places" element={<AddressBookPage />} />
                  <Route path="team" element={<TeamPage />} />
                  <Route path="invoices" element={<InvoicesPage />} />
                  <Route path="invoices/:id" element={<InvoicesPage />} />
                  <Route path="documents" element={<DocumentsPage />} />
                  <Route path="support" element={<SupportPage />} />
                  <Route path="support/:id" element={<SupportPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </SocketClusterProvider>
      </AuthProvider>
    </AppearanceProvider>
  );
}

export default App;
