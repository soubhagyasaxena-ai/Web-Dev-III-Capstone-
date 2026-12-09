import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { GuestRoute, ProtectedRoute, RequirePermission, RequireWorkspace } from './routes/guards.jsx';
import { AppLayout } from './layouts/AppLayout.jsx';
import { Landing } from './pages/Landing.jsx';
import { ForgotPassword, Login, Register, ResetPassword } from './pages/auth.jsx';
import { WorkspaceSetup } from './pages/WorkspaceSetup.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Projects } from './pages/Projects.jsx';
import { ProjectFormPage } from './pages/ProjectForm.jsx';
import { ProjectDetail } from './pages/ProjectDetail.jsx';
import { Tasks } from './pages/Tasks.jsx';
import { TaskFormPage } from './pages/TaskForm.jsx';
import { TaskDetail } from './pages/TaskDetail.jsx';
import { Calendar } from './pages/Calendar.jsx';
import { Team } from './pages/Team.jsx';
import { Activity } from './pages/Activity.jsx';
import { Notifications } from './pages/Notifications.jsx';
import { Profile } from './pages/Profile.jsx';
import { WorkspaceSettings } from './pages/WorkspaceSettings.jsx';
import { NotFound } from './pages/NotFound.jsx';

// Invite links look like /join?code=XXXX and survive the login redirect.
function Join() {
  const { search } = useLocation();
  return <Navigate to={`/workspace-setup${search}`} replace />;
}

const guard = (permission, element) => <RequirePermission permission={permission}>{element}</RequirePermission>;

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/join" element={<Join />} />
        <Route path="/workspace-setup" element={<WorkspaceSetup />} />
        <Route element={<RequireWorkspace />}>
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="projects" element={<Projects />} />
            <Route path="projects/new" element={guard('project:create', <ProjectFormPage />)} />
            <Route path="projects/:projectId" element={<ProjectDetail />} />
            <Route path="projects/:projectId/edit" element={guard('project:edit', <ProjectFormPage />)} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="tasks/new" element={guard('task:create', <TaskFormPage />)} />
            <Route path="tasks/:taskId" element={<TaskDetail />} />
            <Route path="tasks/:taskId/edit" element={guard('task:edit', <TaskFormPage />)} />
            <Route path="calendar" element={<Calendar />} />
            <Route path="team" element={<Team />} />
            <Route path="activity" element={<Activity />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="profile" element={<Profile />} />
            <Route path="settings" element={guard('workspace:manage', <WorkspaceSettings />)} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
