// Sends users without the right role back to the login page.
// Note: this only hides pages in the browser. The backend must still return
// "access denied" for coordinator endpoints (EDU-12, Alperen).
import { Navigate, Outlet } from 'react-router';
import { useRole } from '../auth/RoleContext.jsx';

export default function RequireRole({ roles }) {
  const { role } = useRole();
  if (!role) return <Navigate to="/login" replace />;
  if (!roles.includes(role)) return <Navigate to="/" replace />;
  return <Outlet />;
}
