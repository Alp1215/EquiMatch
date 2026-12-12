// Sends users without the right role back to the login page.
// Note: this only hides pages in the browser. The backend must still return
// "access denied" for coordinator endpoints (EDU-12, Alperen).
import { Navigate, Outlet, useLocation } from 'react-router';
import { useRole } from '../auth/RoleContext.jsx';

export default function RequireRole({ roles }) {
  const { role } = useRole();
  const location = useLocation();
  if (!role) {
    // Remember the page so the login page can open it after the role is chosen
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (!roles.includes(role)) return <Navigate to="/" replace />;
  return <Outlet />;
}
