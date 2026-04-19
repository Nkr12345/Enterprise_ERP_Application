import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Layout from './components/layout/Layout';
import LoadingScreen from './components/common/LoadingScreen';

const Login          = lazy(() => import('./pages/auth/Login'));
const Dashboard      = lazy(() => import('./pages/dashboard/Dashboard'));
const InvoiceList    = lazy(() => import('./pages/invoices/InvoiceList'));
const CreateInvoice  = lazy(() => import('./pages/invoices/CreateInvoice'));
const ClientList     = lazy(() => import('./pages/clients/ClientList'));
const VendorList     = lazy(() => import('./pages/vendors/VendorList'));
const StockDashboard = lazy(() => import('./pages/inventory/StockDashboard'));
const PurchaseList   = lazy(() => import('./pages/purchase/PurchaseList'));
const PaymentList    = lazy(() => import('./pages/payments/PaymentList'));
const GSTDashboard   = lazy(() => import('./pages/gst/GSTDashboard'));
const Reports        = lazy(() => import('./pages/reports/Reports'));
const Settings       = lazy(() => import('./pages/settings/Settings'));
const UserManagement = lazy(() => import('./pages/settings/UserManagement'));
const SellerDashboard= lazy(() => import('./pages/sellers/SellerDashboard'));

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};
const PublicRoute = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
};

export default function App() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index                   element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"        element={<Dashboard />} />
          <Route path="invoices"         element={<InvoiceList />} />
          <Route path="invoices/new"     element={<CreateInvoice />} />
          <Route path="invoices/:id"     element={<CreateInvoice />} />
          <Route path="clients"          element={<ClientList />} />
          <Route path="vendors"          element={<VendorList />} />
          <Route path="inventory"        element={<StockDashboard />} />
          <Route path="purchase"         element={<PurchaseList />} />
          <Route path="payments"         element={<PaymentList />} />
          <Route path="gst"              element={<GSTDashboard />} />
          <Route path="reports"          element={<Reports />} />
          <Route path="sellers"          element={<SellerDashboard />} />
          <Route path="settings"         element={<Settings />} />
          <Route path="settings/:tab"    element={<Settings />} />
          <Route path="users"            element={<UserManagement />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}
