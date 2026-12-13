import { useEffect, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { rememberAuthRedirect, useAuthStore, homeForRole } from '@/store/authStore';
import { ROUTES } from '@/constants/routes';
import { APP_CONFIG } from '@/constants/config';
import { ToastContainer } from '@/components/ui/toast';
import { RouteFallback } from '@/components/common/RouteFallback';
import { DashboardLayout } from '@/components/layout';
import { lazyPage, preloadWhenIdle } from '@/lib/lazyPage';

/* Pages chargées à la demande (code splitting) et préchargées en tâche de fond */
const LandingPage = lazyPage(() => import('@/pages/landing/LandingPage'), 'LandingPage');
const LoginPage = lazyPage(() => import('@/pages/auth/LoginPage'), 'LoginPage');
const RegisterPage = lazyPage(() => import('@/pages/auth/RegisterPage'), 'RegisterPage');
const DoctorRegisterApplyPage = lazyPage(() => import('@/pages/auth/DoctorRegisterApplyPage'), 'DoctorRegisterApplyPage');
const DoctorRegisterSuccessPage = lazyPage(() => import('@/pages/auth/DoctorRegisterSuccessPage'), 'DoctorRegisterSuccessPage');
const ForgotPasswordPage = lazyPage(() => import('@/pages/auth/ForgotPasswordPage'), 'ForgotPasswordPage');
const ResetPasswordPage = lazyPage(() => import('@/pages/auth/ResetPasswordPage'), 'ResetPasswordPage');
const DoctorForcePasswordPage = lazyPage(() => import('@/pages/auth/DoctorForcePasswordPage'), 'DoctorForcePasswordPage');
const DoctorContractPage = lazyPage(() => import('@/pages/auth/DoctorContractPage'), 'DoctorContractPage');
const DashboardPage = lazyPage(() => import('@/pages/dashboard/DashboardPage'), 'DashboardPage');
const PatientsListPage = lazyPage(() => import('@/pages/patients/PatientsListPage'), 'PatientsListPage');
const PatientDetailPage = lazyPage(() => import('@/pages/patients/PatientDetailPage'), 'PatientDetailPage');
const ConsultationPage = lazyPage(() => import('@/pages/consultation/ConsultationPage'), 'ConsultationPage');
const PublicTeleconsultationJoinPage = lazyPage(
  () => import('@/pages/consultation/PublicTeleconsultationJoinPage'),
  'PublicTeleconsultationJoinPage'
);
const EmergencyDashboard = lazyPage(() => import('@/pages/emergency/EmergencyDashboard'), 'EmergencyDashboard');
const IncomingRequestsPage = lazyPage(() => import('@/pages/requests/IncomingRequestsPage'), 'IncomingRequestsPage');
const ConsultationHistoryPage = lazyPage(() => import('@/pages/history/ConsultationHistoryPage'), 'ConsultationHistoryPage');
const SchedulePage = lazyPage(() => import('@/pages/schedule/SchedulePage'), 'SchedulePage');
const MessagesPage = lazyPage(() => import('@/pages/messages/MessagesPage'), 'MessagesPage');
const SettingsPage = lazyPage(() => import('@/pages/settings/SettingsPage'), 'SettingsPage');
const PaymentsPage = lazyPage(() => import('@/pages/payments/PaymentsPage'), 'default');
const AdminDashboardPage = lazyPage(() => import('@/pages/admin/AdminDashboardPage'), 'AdminDashboardPage');
const AdminStatsPage = lazyPage(() => import('@/pages/admin/AdminStatsPage'), 'AdminStatsPage');
const AdminDoctorsValidationPage = lazyPage(() => import('@/pages/admin/AdminDoctorsValidationPage'), 'AdminDoctorsValidationPage');
const AdminDoctorReviewDetailPage = lazyPage(() => import('@/pages/admin/AdminDoctorReviewDetailPage'), 'AdminDoctorReviewDetailPage');
const AdminUsersPage = lazyPage(() => import('@/pages/admin/AdminUsersPage'), 'AdminUsersPage');
const AdminDoctorAccountDetailPage = lazyPage(() => import('@/pages/admin/AdminDoctorAccountDetailPage'), 'AdminDoctorAccountDetailPage');
const AdminAccountPage = lazyPage(() => import('@/pages/admin/AdminAccountPage'), 'AdminAccountPage');

const DOCTOR_PAGES = [
  DashboardPage,
  IncomingRequestsPage,
  SchedulePage,
  PatientsListPage,
  PaymentsPage,
  MessagesPage,
  SettingsPage,
  ConsultationHistoryPage,
  PatientDetailPage,
  ConsultationPage,
];
const ADMIN_PAGES = [AdminDashboardPage, AdminDoctorsValidationPage, AdminUsersPage, AdminStatsPage, AdminAccountPage];

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, checkAuth, user } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  if (!isAuthenticated) {
    rememberAuthRedirect(`${location.pathname}${location.search}`);
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (user?.role === 'doctor' && user.mustChangePassword && location.pathname !== ROUTES.DOCTOR_FORCE_PASSWORD) {
    return <Navigate to={ROUTES.DOCTOR_FORCE_PASSWORD} replace />;
  }

  if (user?.role === 'doctor' && !user.mustChangePassword && location.pathname === ROUTES.DOCTOR_FORCE_PASSWORD) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  // Accueil d'un médecin validé : contrat signé à déposer avant d'accéder à l'espace.
  const contractMissing = user?.contractStatus === 'none' || user?.contractStatus === 'rejected';
  if (user?.role === 'doctor' && !user.mustChangePassword && contractMissing && location.pathname !== ROUTES.DOCTOR_CONTRACT) {
    return <Navigate to={ROUTES.DOCTOR_CONTRACT} replace />;
  }

  return <>{children}</>;
}

function AdminProtectedRoute() {
  const { user } = useAuthStore();
  if (user?.role !== 'admin') {
    return <Navigate to={user ? homeForRole(user.role) : ROUTES.DASHBOARD} replace />;
  }
  return <Outlet />;
}

function DoctorProtectedRoute() {
  const { user } = useAuthStore();
  if (user?.role === 'hospital') {
    window.location.href = APP_CONFIG.HOSPITAL_APP_URL;
    return null;
  }
  if (user?.role === 'admin') {
    return <Navigate to={ROUTES.ADMIN_DASHBOARD} replace />;
  }
  return <Outlet />;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuthStore();

  if (isAuthenticated && user) {
    if (user.role === 'hospital') {
      window.location.href = APP_CONFIG.HOSPITAL_APP_URL;
      return null;
    }
    return <Navigate to={homeForRole(user.role)} replace />;
  }

  return <>{children}</>;
}

function SuspenseWrapper({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<RouteFallback className="min-h-screen" />}>
      {children}
    </Suspense>
  );
}

/** Précharge les pages de l'espace de l'utilisateur connecté pendant les temps morts. */
function RoutePreloader() {
  const role = useAuthStore((s) => s.user?.role);
  useEffect(() => {
    if (!role) return preloadWhenIdle([LoginPage]);
    return preloadWhenIdle(role === 'admin' ? ADMIN_PAGES : DOCTOR_PAGES);
  }, [role]);
  return null;
}

function App() {
  return (
    <BrowserRouter>
      <ToastContainer />
      <RoutePreloader />
      <Routes>
        <Route path={ROUTES.HOME} element={<SuspenseWrapper><LandingPage /></SuspenseWrapper>} />
        <Route path={ROUTES.LOGIN} element={<PublicRoute><SuspenseWrapper><LoginPage /></SuspenseWrapper></PublicRoute>} />
        <Route path={ROUTES.REGISTER} element={<PublicRoute><SuspenseWrapper><RegisterPage /></SuspenseWrapper></PublicRoute>} />
        <Route path={ROUTES.REGISTER_APPLY} element={<PublicRoute><SuspenseWrapper><DoctorRegisterApplyPage /></SuspenseWrapper></PublicRoute>} />
        <Route path={ROUTES.REGISTER_SUCCESS} element={<PublicRoute><SuspenseWrapper><DoctorRegisterSuccessPage /></SuspenseWrapper></PublicRoute>} />
        <Route path={ROUTES.FORGOT_PASSWORD} element={<PublicRoute><SuspenseWrapper><ForgotPasswordPage /></SuspenseWrapper></PublicRoute>} />
        <Route path={ROUTES.RESET_PASSWORD} element={<PublicRoute><SuspenseWrapper><ResetPasswordPage /></SuspenseWrapper></PublicRoute>} />
        <Route
          path={ROUTES.DOCTOR_FORCE_PASSWORD}
          element={<ProtectedRoute><SuspenseWrapper><DoctorForcePasswordPage /></SuspenseWrapper></ProtectedRoute>}
        />
        <Route
          path={ROUTES.DOCTOR_CONTRACT}
          element={<ProtectedRoute><SuspenseWrapper><DoctorContractPage /></SuspenseWrapper></ProtectedRoute>}
        />
        <Route
          path="/consultation/:id"
          element={<ProtectedRoute><SuspenseWrapper><ConsultationPage /></SuspenseWrapper></ProtectedRoute>}
        />
        <Route
          path="/teleconsultation/join/:roomId"
          element={<SuspenseWrapper><PublicTeleconsultationJoinPage /></SuspenseWrapper>}
        />

        {/* Un seul layout pour tout le tableau de bord : il n'est plus recréé à chaque navigation. */}
        <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route element={<DoctorProtectedRoute />}>
            <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
            <Route path={ROUTES.PATIENTS} element={<PatientsListPage />} />
            <Route path={ROUTES.PATIENT_DETAIL} element={<PatientDetailPage />} />
            <Route path={ROUTES.REQUESTS} element={<IncomingRequestsPage />} />
            <Route path={ROUTES.EMERGENCY} element={<EmergencyDashboard />} />
            <Route path={ROUTES.HISTORY} element={<ConsultationHistoryPage />} />
            <Route path={ROUTES.SCHEDULE} element={<SchedulePage />} />
            <Route path={ROUTES.MESSAGES} element={<MessagesPage />} />
            <Route path={ROUTES.PAYMENTS} element={<PaymentsPage />} />
            <Route path={ROUTES.CONSULTATIONS} element={<Navigate to={ROUTES.PATIENTS} replace />} />
          </Route>
          <Route element={<AdminProtectedRoute />}>
            <Route path={ROUTES.ADMIN_DASHBOARD} element={<AdminDashboardPage />} />
            <Route path={ROUTES.ADMIN_STATS} element={<AdminStatsPage />} />
            <Route path={ROUTES.ADMIN_DOCTORS} element={<AdminDoctorsValidationPage />} />
            <Route path={ROUTES.ADMIN_DOCTOR_REVIEW} element={<AdminDoctorReviewDetailPage />} />
            <Route path={ROUTES.ADMIN_USERS} element={<AdminUsersPage />} />
            <Route path={ROUTES.ADMIN_USER_DETAIL} element={<AdminDoctorAccountDetailPage />} />
            <Route path={ROUTES.ADMIN_ACCOUNT} element={<AdminAccountPage />} />
          </Route>
          <Route path={ROUTES.SETTINGS} element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
