import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { AppProvider } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import ProtectedRoute from './components/ProtectedRoute';
import InstallPWA from './components/InstallPWA';
import MaintenancePage from './pages/MaintenancePage';
import { updateMetaTags } from './utils/seo';

const HostelListingPage = lazy(() => import('./pages/HostelListingPage'));
const HostelDetailsPage = lazy(() => import('./pages/HostelDetailsPage'));
const RoomDetailsPage = lazy(() => import('./pages/RoomDetailsPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const StudentDashboard = lazy(() => import('./pages/StudentDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const ManagerDashboard = lazy(() => import('./pages/ManagerDashboard'));
const ManagerSetupPage = lazy(() => import('./pages/ManagerSetupPage'));
const DebugPage = lazy(() => import('./pages/DebugPage'));
const MessagesPage = lazy(() => import('./pages/MessagesPage'));
const AddHostelPage = lazy(() => import('./pages/AddHostelPage'));
const AddRoomPage = lazy(() => import('./pages/AddRoomPage'));
const RoommateFinderPage = lazy(() => import('./pages/RoommateFinderPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

// 🚧 Set to true for live under-development / maintenance mode
const MAINTENANCE_MODE = false;

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function NotFoundPage() {
  useEffect(() => {
    updateMetaTags({
      title: 'Page Not Found | UniHive Ghana',
      robots: 'noindex, nofollow',
    });
  }, []);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gray-200 p-8 text-center shadow-sm space-y-4">
        <p className="text-sm font-extrabold uppercase tracking-widest text-amber-600">404</p>
        <h1 className="text-2xl font-extrabold text-gray-900">Page Not Found</h1>
        <p className="text-sm text-gray-500">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <a href="/" className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm transition-colors">
            Go Home
          </a>
          <a href="/hostels?university=all" className="flex-1 py-2.5 px-4 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-sm transition-colors">
            Browse Hostels
          </a>
        </div>
      </div>
    </div>
  );
}

// 🔥 Role-based dashboard selector
function DashboardRouter() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" />;

  if (user.role === 'admin') {
    return <AdminDashboard />;
  }

  if (user.role === 'manager' || user.role === 'hostel_manager') {
    return <ManagerDashboard />;
  }

  return <StudentDashboard />;
}

function RoleProtectedRoute({ children, allowedRoles, fallbackPath }: { children: ReactNode; allowedRoles: string[]; fallbackPath: string; }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={fallbackPath} replace />;
  }

  return children;
}

function AppLayout() {
  const { pathname, search } = useLocation();

  // Allow secret bypass via '?bypass=true' if you ever need to preview full app
  const searchParams = new URLSearchParams(search);
  const bypassParam = searchParams.get('bypass');
  if (bypassParam === 'true') {
    localStorage.setItem('bypass_maintenance', 'true');
  } else if (bypassParam === 'false') {
    localStorage.removeItem('bypass_maintenance');
  }

  const isBypassed = localStorage.getItem('bypass_maintenance') === 'true';

  if (MAINTENANCE_MODE && !isBypassed) {
    return <MaintenancePage />;
  }

  const hideNavbar = pathname === '/login' || pathname === '/register' || pathname === '/forgot-password';

  return (
    <div className="min-h-screen bg-gray-50">
      {!hideNavbar && <Navbar />}
      <ScrollToTop />
      <InstallPWA />

      <Suspense fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/homepage" element={<Navigate to="/" replace />} />

        <Route path="/hostels" element={<HostelListingPage />} />
        <Route path="/hostels/:id" element={<HostelDetailsPage />} />
        <Route path="/rooms/:id" element={<RoomDetailsPage />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/manager-setup" element={<ManagerSetupPage />} />

        {/* ✅ FIXED DASHBOARD ROUTE */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardRouter />
            </ProtectedRoute>
          }
        />

        {/* ✅ OPTIONAL: redirect old route */}
        <Route path="/studentdashboard" element={<Navigate to="/dashboard" />} />

        {/* ✅ USER PROFILE ROUTE */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        {/* Inactive verification route - redirects to dashboard */}
        <Route path="/verify-identity" element={<Navigate to="/dashboard" replace />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <RoleProtectedRoute allowedRoles={['admin']} fallbackPath="/manager">
                <AdminDashboard />
              </RoleProtectedRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/debug"
          element={
            <ProtectedRoute>
              <RoleProtectedRoute allowedRoles={['admin']} fallbackPath="/dashboard">
                <DebugPage />
              </RoleProtectedRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/manager"
          element={
            <ProtectedRoute>
              <RoleProtectedRoute allowedRoles={['manager', 'hostel_manager']} fallbackPath="/dashboard">
                <ManagerDashboard />
              </RoleProtectedRoute>
            </ProtectedRoute>
          }
        />

        <Route
          path="/messages"
          element={
            <ProtectedRoute>
              <MessagesPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/roommate-finder"
          element={
            <ProtectedRoute>
              <RoommateFinderPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/admin/add-hostel"
          element={
            <ProtectedRoute>
              <RoleProtectedRoute allowedRoles={['admin']} fallbackPath="/dashboard">
                <AddHostelPage />
              </RoleProtectedRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/add-room"
          element={
            <ProtectedRoute>
              <RoleProtectedRoute allowedRoles={['admin', 'manager', 'hostel_manager']} fallbackPath="/dashboard">
                <AddRoomPage />
              </RoleProtectedRoute>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AppProvider>
          <AppLayout />
        </AppProvider>
      </AuthProvider>
    </Router>
  );
}