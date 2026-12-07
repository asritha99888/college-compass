
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Authentication pages
import Login from './pages/auth/login';
import Register from './pages/auth/Register';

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

      </Routes>
    </BrowserRouter>
  );
}

export default App;