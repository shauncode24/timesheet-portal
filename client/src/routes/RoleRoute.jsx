import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';

// Hides pages only: the API checks the role on every request.
export default function RoleRoute({ roles }) {
  const { user } = useAuth();
  return roles.includes(user.role) ? <Outlet /> : <Navigate to="/" replace />;
}
