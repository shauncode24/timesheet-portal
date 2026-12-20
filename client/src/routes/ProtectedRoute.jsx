import { Navigate, Outlet, useLocation } from 'react-router';
import { ErrorState, Loading } from '../components/PageState.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function ProtectedRoute() {
  const { user, isLoading, error, retry, logout } = useAuth();
  const { pathname } = useLocation();

  if (isLoading) return <Loading />;
  if (error) {
    return (
      <>
        <ErrorState error={error} onRetry={retry} />
        <button type="button" className="btn ml-4" onClick={logout}>
          Log out
        </button>
      </>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: pathname }} />;
  if (user.mustChangePassword && pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }
  return <Outlet />;
}
