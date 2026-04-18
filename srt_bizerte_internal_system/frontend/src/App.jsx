import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MessageProvider } from './context/MessageContext';
import { SecurityProvider } from './context/SecurityContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import BusManagement from './pages/BusManagement';
import LigneManagement from './pages/LigneManagement';
import StationManagement from './pages/StationManagement';
import UserManagement from './pages/UserManagement';
import ArchivedUsers from './pages/ArchivedUsers';
import ChangePassword from './pages/ChangePassword';
import AgenceManagement from './pages/AgenceManagement';
import LigneStationManagement from './pages/LigneStationManagement';
import './App.css';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user[5] === 1 && window.location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user[2])) {
    return <Navigate to="/" replace />;
  }

  return children;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/change-password" element={
        <ProtectedRoute>
          <ChangePassword />
        </ProtectedRoute>
      } />

      <Route path="/" element={
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      }>
        <Route index element={<Dashboard />} />

        <Route path="bus" element={
          <ProtectedRoute allowedRoles={['admin', 'responsable', 'agent']}>
            <BusManagement />
          </ProtectedRoute>
        } />

        <Route path="lignes" element={
          <ProtectedRoute allowedRoles={['admin', 'responsable', 'agent']}>
            <LigneManagement />
          </ProtectedRoute>
        } />

        <Route path="stations" element={
          <ProtectedRoute allowedRoles={['admin', 'responsable', 'agent']}>
            <StationManagement />
          </ProtectedRoute>
        } />

        <Route path="utilisateurs" element={
          <ProtectedRoute allowedRoles={['admin', 'responsable']}>
            <UserManagement />
          </ProtectedRoute>
        } />

        <Route path="utilisateurs/archives" element={
          <ProtectedRoute allowedRoles={['admin', 'responsable']}>
            <ArchivedUsers />
          </ProtectedRoute>
        } />

        <Route path="agences" element={
          <ProtectedRoute allowedRoles={['admin', 'responsable', 'agent']}>
            <AgenceManagement />
          </ProtectedRoute>
        } />

        <Route path="lignestations" element={
          <ProtectedRoute allowedRoles={['admin', 'responsable', 'agent']}>
            <LigneStationManagement />
          </ProtectedRoute>
        } />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <MessageProvider>
        <SecurityProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </SecurityProvider>
      </MessageProvider>
    </AuthProvider>
  );
}

export default App;
