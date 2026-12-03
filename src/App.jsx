import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FLProvider } from './context/FLContext';
import { MainLayout } from './components/layout/MainLayout';

// Pages
import { Login } from './pages/Login';
import { AdminDashboard } from './pages/AdminDashboard';
import { BankDashboard } from './pages/BankDashboard';
import { FederatedTraining } from './pages/FederatedTraining';
import { BanksList } from './pages/BanksList';
import { CreditPrediction } from './pages/CreditPrediction';
import { Analytics } from './pages/Analytics';
import { LogsView } from './pages/LogsView';
import { LocalTraining } from './pages/LocalTraining';
import { ModelUpdate } from './pages/ModelUpdate';
import { DatasetPreparation } from './pages/DatasetPreparation';

// Helper component to route root '/' depending on auth and user role
const RootRedirect = () => {
  const { isAuthenticated, currentUser } = useAuth();
  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/login" replace />;
  }
  if (currentUser.role === 'bank') {
    return <Navigate to="/bank-dashboard" replace />;
  }
  return <Navigate to="/dashboard" replace />;
};

// Guard: Bank client nodes cannot access consortium registry of other banks
const AdminOnlyRoute = ({ children }) => {
  const { currentUser } = useAuth();
  if (currentUser?.role === 'bank') {
    return <Navigate to="/bank-dashboard" replace />;
  }
  return children;
};

// Guard: Admin cannot access bank-only pages
const BankOnlyRoute = ({ children }) => {
  const { currentUser } = useAuth();
  if (currentUser?.role === 'admin') {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FLProvider>
          <Routes>
            <Route path="/login" element={<Login />} />

            {/* Application Protected Layout */}
            <Route path="/" element={<MainLayout />}>
              <Route index element={<RootRedirect />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="bank-dashboard" element={<BankDashboard />} />
              <Route path="federated-training" element={<FederatedTraining />} />
              <Route
                path="local-training"
                element={
                  <BankOnlyRoute>
                    <LocalTraining />
                  </BankOnlyRoute>
                }
              />
              <Route
                path="model-update"
                element={
                  <BankOnlyRoute>
                    <ModelUpdate />
                  </BankOnlyRoute>
                }
              />
              <Route 
                path="banks" 
                element={
                  <AdminOnlyRoute>
                    <BanksList />
                  </AdminOnlyRoute>
                } 
              />
              <Route
                path="dataset-preparation"
                element={
                  <AdminOnlyRoute>
                    <DatasetPreparation />
                  </AdminOnlyRoute>
                }
              />
              <Route path="credit-prediction" element={<CreditPrediction />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="logs" element={<LogsView />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </FLProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
