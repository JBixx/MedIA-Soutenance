import { useEffect, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { rememberAuthRedirect, useAuthStore, homeForRole } from '@/store/authStore';
import { ROUTES } from '@/constants/routes';
import { HOSPITAL_BASENAME } from '@/constants/config';
import { ToastContainer } from '@/components/ui/toast';
import { RouteFallback } from '@/components/common/RouteFallback';
import { DashboardLayout } from '@/components/layout';
import { lazyPage, preloadWhenIdle } from '@/lib/lazyPage';

const HospitalLoginPage = lazyPage(() => import('@/pages/auth/HospitalLoginPage'), 'HospitalLoginPage');
const ForgotPasswordPage = lazyPage(() => import('@/pages/auth/ForgotPasswordPage'), 'ForgotPasswordPage');
const HospitalDashboardPage = lazyPage(() => import('@/pages/hospital/HospitalDashboardPage'), 'HospitalDashboardPage');
const HospitalPatientsPage = lazyPage(() => import('@/pages/hospital/HospitalPatientsPage'), 'HospitalPatientsPage');
const HospitalBookPage = lazyPage(() => import('@/pages/hospital/HospitalBookPage'), 'HospitalBookPage');
const HospitalRequestsPage = lazyPage(() => import('@/pages/hospital/HospitalRequestsPage'), 'HospitalRequestsPage');
const HospitalTeleconsultationPage = lazyPage(
  () => import('@/pages/hospital/HospitalTeleconsultationPage'),
  'HospitalTeleconsultationPage'
);
const MessagesPage = lazyPage(() => import('@/pages/messages/MessagesPage'), 'MessagesPage');
const SettingsPage = lazyPage(() => import('@/pages/settings/SettingsPage'), 'SettingsPage');
const PublicTeleconsultationJoinPage = lazyPage(
  () => import('@/pages/consultation/PublicTeleconsultationJoinPage'),
  'PublicTeleconsultationJoinPage'
);

const HOSPITAL_PAGES = [
  HospitalDashboardPage,
  HospitalRequestsPage,
  HospitalBookPage,
  HospitalPatientsPage,
  MessagesPage,
  SettingsPage,
  HospitalTeleconsultationPage,
];

function SuspenseWrapper({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<RouteFallback className="min-h-screen" />}>{children}</Suspense>;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, checkAuth, user } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  if (!isAuthenticated || user?.role !== 'hospital') {
    rememberAuthRedirect(`${location.pathname}${location.search}`);
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();

  if (isAuthenticated && user?.role === 'hospital' && location.pathname === '/') {
    return <Navigate to={homeForRole('hospital')} replace />;
  }

  return <>{children}</>;
}

function RoutePreloader() {
  const role = useAuthStore((s) => s.user?.role);
  useEffect(() => (role === 'hospital' ? preloadWhenIdle(HOSPITAL_PAGES) : undefined), [role]);
  return null;
}

export default function HospitalApp() {
  return (
    <BrowserRouter basename={HOSPITAL_BASENAME || undefined}>
      <ToastContainer />
      <RoutePreloader />
      <Routes>
        <Route path="/" element={<PublicRoute><SuspenseWrapper><HospitalLoginPage /></SuspenseWrapper></PublicRoute>} />
        <Route
          path={ROUTES.FORGOT_PASSWORD}
          element={<PublicRoute><SuspenseWrapper><ForgotPasswordPage /></SuspenseWrapper></PublicRoute>}
        />
        <Route
          path="/teleconsultation/join/:roomId"
          element={<SuspenseWrapper><PublicTeleconsultationJoinPage /></SuspenseWrapper>}
        />

        {/* Un seul layout pour tout l'espace établissement. */}
        <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route path={ROUTES.HOSPITAL_DASHBOARD} element={<HospitalDashboardPage />} />
          <Route path={ROUTES.HOSPITAL_PATIENTS} element={<HospitalPatientsPage />} />
          <Route path={ROUTES.HOSPITAL_BOOK} element={<HospitalBookPage />} />
          <Route path={ROUTES.HOSPITAL_REQUESTS} element={<HospitalRequestsPage />} />
          <Route path={ROUTES.HOSPITAL_TELECONSULTATION} element={<HospitalTeleconsultationPage />} />
          <Route path={ROUTES.HOSPITAL_MESSAGES} element={<MessagesPage />} />
          <Route path={ROUTES.SETTINGS} element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
