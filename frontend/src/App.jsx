import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StudentProvider } from './context/StudentContext';
import Layout from './components/layout/Layout';
import LoadingSpinner from './components/common/LoadingSpinner';
import ToastContainer from './components/common/ToastContainer';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import RegisterStudentPage from './pages/RegisterStudentPage';
import ManageStudentsPage from './pages/ManageStudentsPage';
import StudentDetailsPage from './pages/StudentDetailsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SettingsPage from './pages/SettingsPage';
import ResumeBuilderPage from './pages/ResumeBuilderPage';
import SkillAssessmentPage from './pages/SkillAssessmentPage';
import CourseRecommendationsPage from './pages/CourseRecommendationsPage';
import AlumniNetworkPage from './pages/AlumniNetworkPage';
import EventCertificatesPage from './pages/EventCertificatesPage';
import DigitalPortfolioPage from './pages/DigitalPortfolioPage';
import PublicPortfolioPage from './pages/PublicPortfolioPage';
import PlacementTrackingPage from './pages/PlacementTrackingPage';
import DocumentVerificationPage from './pages/DocumentVerificationPage';
import SmartReminderPage from './pages/SmartReminderPage';

function ProtectedRoute({ children }) {
  const { isAuthenticated, authLoading } = useAuth();
  if (authLoading) {
    return (
      <div className="bg-mesh-light flex min-h-screen items-center justify-center p-6">
        <LoadingSpinner label="Verifying CourseFlow session..." />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function PublicOnlyLoginRoute({ children }) {
  const { isAuthenticated, authLoading } = useAuth();
  if (authLoading) {
    return (
      <div className="bg-mesh-light flex min-h-screen items-center justify-center p-6">
        <LoadingSpinner label="Loading CourseFlow..." />
      </div>
    );
  }
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <StudentProvider>
            <BrowserRouter>
              <Routes>
                <Route
                  path="/login"
                  element={
                    <PublicOnlyLoginRoute>
                      <LoginPage />
                    </PublicOnlyLoginRoute>
                  }
                />

                {/* Shareable Public Portfolio Route */}
                <Route path="/portfolio/:slug" element={<PublicPortfolioPage />} />

                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <Layout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<DashboardPage />} />
                  <Route path="register" element={<RegisterStudentPage />} />
                  <Route path="students" element={<ManageStudentsPage />} />
                  <Route path="students/:id" element={<StudentDetailsPage />} />
                  <Route path="analytics" element={<AnalyticsPage />} />
                  <Route path="resume-builder" element={<ResumeBuilderPage />} />
                  <Route path="assessments" element={<SkillAssessmentPage />} />
                  <Route path="courses" element={<CourseRecommendationsPage />} />
                  <Route path="alumni" element={<AlumniNetworkPage />} />
                  <Route path="certificates" element={<EventCertificatesPage />} />
                  <Route path="portfolio-builder" element={<DigitalPortfolioPage />} />
                  <Route path="placements" element={<PlacementTrackingPage />} />
                  <Route path="verification" element={<DocumentVerificationPage />} />
                  <Route path="reminders" element={<SmartReminderPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
              <ToastContainer />
            </BrowserRouter>
          </StudentProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
