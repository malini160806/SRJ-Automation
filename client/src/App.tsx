import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CandidateSessionProvider } from './context/CandidateSessionContext.js';
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext.js';
import { RegisterPage } from './pages/candidate/RegisterPage.js';
import { ConfirmationPage } from './pages/candidate/ConfirmationPage.js';
import { InstructionsPage } from './pages/candidate/InstructionsPage.js';
import { CameraSetupPage } from './pages/candidate/CameraSetupPage.js';
import { InterviewPage } from './pages/candidate/InterviewPage.js';
import { CompletePage } from './pages/candidate/CompletePage.js';
import { TerminatedPage } from './pages/candidate/TerminatedPage.js';
import { AdminLoginPage } from './pages/admin/LoginPage.js';
import { AdminDashboardPage } from './pages/admin/DashboardPage.js';
import { AdminCandidateDetailPage } from './pages/admin/CandidateDetailPage.js';

function ProtectedAdminRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAdminAuth();
  if (!isAuthenticated) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <AdminAuthProvider>
        <CandidateSessionProvider>
          <Routes>
            <Route path="/" element={<RegisterPage />} />
            <Route path="/confirmation" element={<ConfirmationPage />} />
            <Route path="/instructions" element={<InstructionsPage />} />
            <Route path="/camera-setup" element={<CameraSetupPage />} />
            <Route path="/interview" element={<InterviewPage />} />
            <Route path="/complete" element={<CompletePage />} />
            <Route path="/terminated" element={<TerminatedPage />} />

            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route
              path="/admin"
              element={
                <ProtectedAdminRoute>
                  <AdminDashboardPage />
                </ProtectedAdminRoute>
              }
            />
            <Route
              path="/admin/candidates/:id"
              element={
                <ProtectedAdminRoute>
                  <AdminCandidateDetailPage />
                </ProtectedAdminRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </CandidateSessionProvider>
      </AdminAuthProvider>
    </BrowserRouter>
  );
}

export default App;
