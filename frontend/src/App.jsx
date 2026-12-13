// EDU-53: page routing for the whole frontend.
import { Navigate, Route, Routes } from 'react-router';
import AppLayout from './layout/AppLayout.jsx';
import RequireRole from './routes/RequireRole.jsx';
import LoginPage from './pages/LoginPage.jsx';
import StudentDashboard from './pages/StudentDashboard.jsx';
import CoordinatorDashboard from './pages/CoordinatorDashboard.jsx';
import ArchiveSearchPage from './pages/ArchiveSearchPage.jsx';
import AddRecordPage from './pages/AddRecordPage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';
import AiSuggestionsPage from './pages/AiSuggestionsPage.jsx';
import MyRequestPage from './pages/MyRequestPage.jsx';
import PendingRequestsPage from './pages/PendingRequestsPage.jsx';
import RequestReviewPage from './pages/RequestReviewPage.jsx';
import { useRole } from './auth/RoleContext.jsx';

function HomeRedirect() {
  const { role } = useRole();
  if (role === 'student') return <Navigate to="/student" replace />;
  if (role === 'coordinator') return <Navigate to="/coordinator" replace />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<AppLayout />}>
        {/* Pages both roles can open */}
        <Route element={<RequireRole roles={['student', 'coordinator']} />}>
          <Route path="/archive" element={<ArchiveSearchPage />} />
        </Route>

        {/* Student pages */}
        <Route element={<RequireRole roles={['student']} />}>
          <Route path="/student" element={<StudentDashboard />} />
          {/* EDU-64 (Şevval) builds the real page here */}
          <Route path="/student/ai" element={<AiSuggestionsPage />} />
          {/* EDU-26: student request form (EDU-69, EDU-70) */}
          <Route path="/student/request" element={<MyRequestPage />} />
        </Route>

        {/* Coordinator pages */}
        <Route element={<RequireRole roles={['coordinator']} />}>
          <Route path="/coordinator" element={<CoordinatorDashboard />} />
          <Route path="/coordinator/records/new" element={<AddRecordPage />} />
          {/* EDU-27: pending requests and review screen (EDU-72) */}
          <Route path="/coordinator/requests" element={<PendingRequestsPage />} />
          <Route path="/coordinator/requests/:id" element={<RequestReviewPage />} />
        </Route>
      </Route>

      <Route path="/" element={<HomeRedirect />} />
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
