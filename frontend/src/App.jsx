
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Authentication pages
import Login from './pages/auth/login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import StudentProfile from './pages/StudentProfile';
import ExploreOptions from './pages/explore/ExploreOptions';
function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Default route: Open Login page */}
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        {/* Student Login */}
        <Route
          path="/login"
          element={<Login />}
        />

        {/* Student Registration */}
        <Route
          path="/register"
          element={<Register />}
        />

        {/* Redirect unknown URLs to Login */}
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />
        <Route path="/student-profile" element={<StudentProfile />} />
        <Route path="/explore" element={<ExploreOptions />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;