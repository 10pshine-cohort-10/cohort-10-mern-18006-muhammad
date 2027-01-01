import { Navigate, Route, Routes } from 'react-router-dom';
import { GuestRoute, ProtectedRoute } from '../components/ProtectedRoute';
import Dashboard from '../pages/Dashboard';
import Home from '../pages/Home';
import Login from '../pages/Login';
import NoteEditor from '../pages/NoteEditor';
import Profile from '../pages/Profile';
import Register from '../pages/Register';
import TaskBoard from '../pages/TaskBoard';

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
  PROFILE: '/profile',
  TASKS: '/tasks',
  NOTE_NEW: '/notes/new',
  NOTE_EDIT: '/notes/:id',
};

export const noteEditPath = (id) => `/notes/${id}`;

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public home route */}
      <Route path={ROUTES.HOME} element={<Home />} />

      {/* Guest-only authentication routes */}
      <Route element={<GuestRoute />}>
        <Route path={ROUTES.LOGIN} element={<Login />} />
        <Route path={ROUTES.REGISTER} element={<Register />} />
      </Route>

      {/* Authenticated routes */}
      <Route element={<ProtectedRoute />}>
        <Route path={ROUTES.DASHBOARD} element={<Dashboard />} />
        <Route path={ROUTES.PROFILE} element={<Profile />} />
        <Route path={ROUTES.TASKS} element={<TaskBoard />} />
        <Route path={ROUTES.NOTE_NEW} element={<NoteEditor />} />
        <Route path={ROUTES.NOTE_EDIT} element={<NoteEditor />} />
      </Route>

      {/* Fallback route */}
      <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
    </Routes>
  );
}
