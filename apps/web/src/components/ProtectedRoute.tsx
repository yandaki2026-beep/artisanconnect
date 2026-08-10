import { Navigate, Outlet } from 'react-router-dom';
import { useAuth, UserRole } from '../context/AuthContext';

export function ProtectedRoute() {
  const { user, initializing } = useAuth();
  if (initializing) {
    return <div className="flex min-h-screen items-center justify-center">Loading…</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export function RoleRoute({ roles }: { roles: UserRole[] }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) {
    return <Navigate to={dashboardPath(user.role)} replace />;
  }
  return <Outlet />;
}

export function dashboardPath(role: UserRole): string {
  switch (role) {
    case 'ADMIN':
      return '/app/admin';
    case 'ARTISAN':
      return '/app/artisan';
    default:
      return '/app/customer';
  }
}