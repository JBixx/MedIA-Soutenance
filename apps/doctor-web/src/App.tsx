import { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { ROUTES } from '@/constants/routes';
import { ToastContainer } from '@/components/ui/toast';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { DashboardLayout } from '@/components/layout';

/* Lazy-loaded pages for code splitting */
const LandingPage = lazy(() => import('@/pages/landing/LandingPage').then(m => ({ default: m.LandingPage })));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage').then(m => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage').then(m => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage').then(m => ({ default: m.ForgotPasswordPage })));
const DoctorForcePasswordPage = lazy(() => import('@/pages/auth/DoctorForcePasswordPage').then(m => ({ default: m.DoctorForcePasswordPage })));
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage').then(m => ({ default: m.DashboardPage })));
const PatientsListPage = lazy(() => import('@/pages/patients/PatientsListPage').then(m => ({ default: m.PatientsListPage })));
const PatientDetailPage = lazy(() => import('@/pages/patients/PatientDetailPage').then(m => ({ default: m.PatientDetailPage })));
const ConsultationPage = lazy(() => import('@/pages/consultation/ConsultationPage').then(m => ({ default: m.ConsultationPage })));
const PublicTeleconsultationJoinPage = lazy(() => import('@/pages/consultation/PublicTeleconsultationJoinPage').then(m => ({ default: m.PublicTeleconsultationJoinPage })));
const EmergencyDashboard = lazy(() => import('@/pages/emergency/EmergencyDashboard').then(m => ({ default: m.EmergencyDashboard })));
const ConsultationHistoryPage = lazy(() => import('@/pages/history/ConsultationHistoryPage').then(m => ({ default: m.ConsultationHistoryPage })));
const SchedulePage = lazy(() => import('@/pages/schedule/SchedulePage').then(m => ({ default: m.SchedulePage })));
const MessagesPage = lazy(() => import('@/pages/messages/MessagesPage').then(m => ({ default: m.MessagesPage })));
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage').then(m => ({ default: m.SettingsPage })));
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage').then(m => ({ default: m.AdminDashboardPage })));
const AdminStatsPage = lazy(() => import('@/pages/admin/AdminStatsPage').then(m => ({ default: m.AdminStatsPage })));
const AdminDoctorsValidationPage = lazy(() => import('@/pages/admin/AdminDoctorsValidationPage').then(m => ({ default: m.AdminDoctorsValidationPage })));
const AdminDoctorReviewDetailPage = lazy(() => import('@/pages/admin/AdminDoctorReviewDetailPage').then(m => ({ default: m.AdminDoctorReviewDetailPage })));
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsersPage').then(m => ({ default: m.AdminUsersPage })));
const AdminDoctorAccountDetailPage = lazy(() => import('@/pages/admin/AdminDoctorAccountDetailPage').then(m => ({ default: m.AdminDoctorAccountDetailPage })));
const AdminAccountPage = lazy(() => import('@/pages/admin/AdminAccountPage').then(m => ({ default: m.AdminAccountPage })));

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, checkAuth, isLoading, user } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center"><LoadingSpinner size="lg" /></div>;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (user?.role === 'doctor' && user.mustChangePassword && location.pathname !== ROUTES.DOCTOR_FORCE_PASSWORD) {
    return <Navigate to={ROUTES.DOCTOR_FORCE_PASSWORD} replace />;
  }

  if (user?.role === 'doctor' && !user.mustChangePassword && location.pathname === ROUTES.DOCTOR_FORCE_PASSWORD) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  return <>{children}</>;
}

function AdminProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore();
  if (user?.role !== 'admin') {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuthStore();

  if (isAuthenticated) {
    return <Navigate to={user?.role === 'admin' ? ROUTES.ADMIN_DASHBOARD : ROUTES.DASHBOARD} replace />;
  }

  return <>{children}</>;
}

function SuspenseWrapper({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center"><LoadingSpinner size="lg" /></div>}>
      {children}
    </Suspense>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ToastContainer />
      <Routes>
        <Route path={ROUTES.HOME} element={<SuspenseWrapper><LandingPage /></SuspenseWrapper>} />
        <Route
          path={ROUTES.LOGIN}
          element={<PublicRoute><SuspenseWrapper><LoginPage /></SuspenseWrapper></PublicRoute>}
        />
        <Route
          path={ROUTES.REGISTER}
          element={<PublicRoute><SuspenseWrapper><RegisterPage /></SuspenseWrapper></PublicRoute>}
        />
        <Route
          path={ROUTES.FORGOT_PASSWORD}
          element={<PublicRoute><SuspenseWrapper><ForgotPasswordPage /></SuspenseWrapper></PublicRoute>}
        />
        <Route
          path={ROUTES.DOCTOR_FORCE_PASSWORD}
          element={<ProtectedRoute><SuspenseWrapper><DoctorForcePasswordPage /></SuspenseWrapper></ProtectedRoute>}
        />
        <Route
          path={ROUTES.DASHBOARD}
          element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}
        >
          <Route index element={<SuspenseWrapper><DashboardPage /></SuspenseWrapper>} />
        </Route>
        <Route
          path={ROUTES.ADMIN_DASHBOARD}
          element={<ProtectedRoute><AdminProtectedRoute><DashboardLayout /></AdminProtectedRoute></ProtectedRoute>}
        >
          <Route index element={<SuspenseWrapper><AdminDashboardPage /></SuspenseWrapper>} />
        </Route>
        <Route
          path={ROUTES.ADMIN_STATS}
          element={<ProtectedRoute><AdminProtectedRoute><DashboardLayout /></AdminProtectedRoute></ProtectedRoute>}
        >
          <Route index element={<SuspenseWrapper><AdminStatsPage /></SuspenseWrapper>} />
        </Route>
        <Route
          path={ROUTES.ADMIN_DOCTORS}
          element={<ProtectedRoute><AdminProtectedRoute><DashboardLayout /></AdminProtectedRoute></ProtectedRoute>}
        >
          <Route index element={<SuspenseWrapper><AdminDoctorsValidationPage /></SuspenseWrapper>} />
        </Route>
        <Route
          path={ROUTES.ADMIN_DOCTOR_REVIEW}
          element={<ProtectedRoute><AdminProtectedRoute><DashboardLayout /></AdminProtectedRoute></ProtectedRoute>}
        >
          <Route index element={<SuspenseWrapper><AdminDoctorReviewDetailPage /></SuspenseWrapper>} />
        </Route>
        <Route
          path={ROUTES.ADMIN_USERS}
          element={<ProtectedRoute><AdminProtectedRoute><DashboardLayout /></AdminProtectedRoute></ProtectedRoute>}
        >
          <Route index element={<SuspenseWrapper><AdminUsersPage /></SuspenseWrapper>} />
        </Route>
        <Route
          path={ROUTES.ADMIN_USER_DETAIL}
          element={<ProtectedRoute><AdminProtectedRoute><DashboardLayout /></AdminProtectedRoute></ProtectedRoute>}
        >
          <Route index element={<SuspenseWrapper><AdminDoctorAccountDetailPage /></SuspenseWrapper>} />
        </Route>
        <Route
          path={ROUTES.ADMIN_ACCOUNT}
          element={<ProtectedRoute><AdminProtectedRoute><DashboardLayout /></AdminProtectedRoute></ProtectedRoute>}
        >
          <Route index element={<SuspenseWrapper><AdminAccountPage /></SuspenseWrapper>} />
        </Route>
        <Route
          path={ROUTES.PATIENTS}
          element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}
        >
          <Route index element={<SuspenseWrapper><PatientsListPage /></SuspenseWrapper>} />
          <Route path=":id" element={<SuspenseWrapper><PatientDetailPage /></SuspenseWrapper>} />
        </Route>
        <Route
          path="/consultation/:id"
          element={<ProtectedRoute><SuspenseWrapper><ConsultationPage /></SuspenseWrapper></ProtectedRoute>}
        />
        <Route
          path="/teleconsultation/join/:roomId"
          element={<SuspenseWrapper><PublicTeleconsultationJoinPage /></SuspenseWrapper>}
        />
        <Route
          path={ROUTES.CONSULTATIONS}
          element={<ProtectedRoute><Navigate to={ROUTES.PATIENTS} replace /></ProtectedRoute>}
        />
        <Route
          path={ROUTES.EMERGENCY}
          element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}
        >
          <Route index element={<SuspenseWrapper><EmergencyDashboard /></SuspenseWrapper>} />
        </Route>
        <Route
          path={ROUTES.HISTORY}
          element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}
        >
          <Route index element={<SuspenseWrapper><ConsultationHistoryPage /></SuspenseWrapper>} />
        </Route>
        <Route
          path={ROUTES.SCHEDULE}
          element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}
        >
          <Route index element={<SuspenseWrapper><SchedulePage /></SuspenseWrapper>} />
        </Route>
        <Route
          path={ROUTES.MESSAGES}
          element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}
        >
          <Route index element={<SuspenseWrapper><MessagesPage /></SuspenseWrapper>} />
        </Route>
        <Route
          path={ROUTES.SETTINGS}
          element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}
        >
          <Route index element={<SuspenseWrapper><SettingsPage /></SuspenseWrapper>} />
        </Route>
        <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
