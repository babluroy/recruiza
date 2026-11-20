import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppLayout } from './components/layouts/AppLayout';
import { AuthLayout } from './components/layouts/AuthLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { JobListPage } from './pages/jobs/JobListPage';
import { CreateJobPage } from './pages/jobs/CreateJobPage';
import { EditJobPage } from './pages/jobs/EditJobPage';
import { JobDetailPage } from './pages/jobs/JobDetailPage';
import { ApplicationPipelinePage } from './pages/applications/ApplicationPipelinePage';
import { InterviewersPage } from './pages/interviewers/InterviewersPage';
import { InterviewsPage } from './pages/interviews/InterviewsPage';
import { OrgSettingsPage } from './pages/organization/OrgSettingsPage';
import { ProfilePage } from './pages/profile/ProfilePage';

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

          {/* Authenticated Dashboard Routes */}
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/jobs" element={<JobListPage />} />
            <Route path="/jobs/create" element={<CreateJobPage />} />
            <Route path="/jobs/new" element={<Navigate to="/jobs/create" replace />} />
            <Route path="/jobs/:id/edit" element={<EditJobPage />} />
            <Route path="/jobs/edit/:id" element={<EditJobPage />} />
            <Route path="/jobs/:id" element={<JobDetailPage />} />
            <Route path="/applications" element={<ApplicationPipelinePage />} />
            <Route path="/interviewers" element={<InterviewersPage />} />
            <Route path="/interviews" element={<InterviewsPage />} />
            <Route path="/organization" element={<OrgSettingsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* Root redirect */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
