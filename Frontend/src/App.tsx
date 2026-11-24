import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppLayout } from './components/layouts/AppLayout';
import { AuthLayout } from './components/layouts/AuthLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { OAuthCallbackPage } from './pages/auth/OAuthCallbackPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { JobListPage } from './pages/jobs/JobListPage';
import { CreateJobPage } from './pages/jobs/CreateJobPage';
import { EditJobPage } from './pages/jobs/EditJobPage';
import { JobDetailPage } from './pages/jobs/JobDetailPage';
import { PublicJobApplyPage } from './pages/jobs/PublicJobApplyPage';
import { ApplicationPipelinePage } from './pages/applications/ApplicationPipelinePage';
import { InterviewersPage } from './pages/interviewers/InterviewersPage';
import { InterviewsPage } from './pages/interviews/InterviewsPage';
import { OrgSettingsPage } from './pages/organization/OrgSettingsPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { useOrgStore } from './store/orgStore';

const AdminOnlyRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { currentOrg } = useOrgStore();
  if (currentOrg?.role === 'member') {
    return <Navigate to="/interviews" replace />;
  }
  return children;
};

const RootRedirect: React.FC = () => {
  const { currentOrg } = useOrgStore();
  if (currentOrg?.role === 'member') {
    return <Navigate to="/interviews" replace />;
  }
  return <Navigate to="/dashboard" replace />;
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public Auth Routes */}
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* OAuth & Magic Link Callbacks */}
          <Route path="/oauth/callback" element={<OAuthCallbackPage />} />
          <Route path="/auth/callback" element={<OAuthCallbackPage />} />
          <Route path="/auth/verify-magic-link" element={<OAuthCallbackPage />} />

          {/* Public Job Application Routes for Candidates */}
          <Route path="/apply/:id" element={<PublicJobApplyPage />} />
          <Route path="/jobs/:id/apply" element={<PublicJobApplyPage />} />

          {/* Authenticated Dashboard Routes */}
          <Route element={<AppLayout />}>
            <Route
              path="/dashboard"
              element={
                <AdminOnlyRoute>
                  <DashboardPage />
                </AdminOnlyRoute>
              }
            />
            <Route
              path="/jobs"
              element={
                <AdminOnlyRoute>
                  <JobListPage />
                </AdminOnlyRoute>
              }
            />
            <Route
              path="/jobs/create"
              element={
                <AdminOnlyRoute>
                  <CreateJobPage />
                </AdminOnlyRoute>
              }
            />
            <Route path="/jobs/new" element={<Navigate to="/jobs/create" replace />} />
            <Route
              path="/jobs/:id/edit"
              element={
                <AdminOnlyRoute>
                  <EditJobPage />
                </AdminOnlyRoute>
              }
            />
            <Route
              path="/jobs/edit/:id"
              element={
                <AdminOnlyRoute>
                  <EditJobPage />
                </AdminOnlyRoute>
              }
            />
            <Route
              path="/jobs/:id"
              element={
                <AdminOnlyRoute>
                  <JobDetailPage />
                </AdminOnlyRoute>
              }
            />
            <Route
              path="/applications"
              element={
                <AdminOnlyRoute>
                  <ApplicationPipelinePage />
                </AdminOnlyRoute>
              }
            />
            <Route
              path="/interviewers"
              element={
                <AdminOnlyRoute>
                  <InterviewersPage />
                </AdminOnlyRoute>
              }
            />
            <Route path="/interviews" element={<InterviewsPage />} />
            <Route
              path="/organization"
              element={
                <AdminOnlyRoute>
                  <OrgSettingsPage />
                </AdminOnlyRoute>
              }
            />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* Root redirect */}
          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
