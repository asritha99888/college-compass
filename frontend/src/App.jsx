

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Authentication pages
import Login from './pages/auth/login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

// Student pages
import StudentProfile from './pages/StudentProfile';

// Explore pages
import ExploreOptions from './pages/explore/ExploreOptions';
import BranchExplorer from './pages/explore/BranchExplorer';
import CollegeExplorer from './pages/explore/CollegeExplorer';
import SelectedOptions from './pages/explore/SelectedOptions';
import JosaaCutoffs from './pages/explore/JosaaCutoffs';

// Recommendation pages
import MyRecommendations from './pages/recommendations/MyRecommendations';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default route */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Authentication */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Student pages */}
        <Route path="/student-profile" element={<StudentProfile />} />

        {/* Explore pages */}
        <Route path="/explore" element={<ExploreOptions />} />
        <Route path="/explore/branches" element={<BranchExplorer />} />
        <Route path="/explore/colleges" element={<CollegeExplorer />} />
        <Route path="/selected-options" element={<SelectedOptions />} />
        <Route path="/josaa-cutoffs" element={<JosaaCutoffs />} />

        {/* Recommendations */}
        <Route path="/recommendations" element={<MyRecommendations />} />

        {/* Unknown URLs */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

