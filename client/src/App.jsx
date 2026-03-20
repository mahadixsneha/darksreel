import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider, useSocket } from './context/SocketContext';
import Layout from './components/Layout/Layout';
import Splash from './components/common/Splash';
import toast from 'react-hot-toast';

import Login          from './pages/Login';
import Register       from './pages/Register';
import ForgotPwd      from './pages/ForgotPassword';
import ResetPwd       from './pages/ResetPassword';
import VerifyEmail    from './pages/VerifyEmail';
import Home           from './pages/Home';
import Explore        from './pages/Explore';
import Reels          from './pages/Reels';
import Messages       from './pages/Messages';
import Notifications  from './pages/Notifications';
import Profile        from './pages/Profile';
import PostDetail     from './pages/PostDetail';
import EditProfile    from './pages/EditProfile';
import Saved          from './pages/Saved';
import Settings       from './pages/Settings';
import AdminDashboard from './pages/Admin/Dashboard';
import AdminUsers     from './pages/Admin/Users';
import AdminPosts     from './pages/Admin/Posts';
import AdminReports   from './pages/Admin/Reports';
import AdminAds       from './pages/Admin/Ads';
import AdminScripts   from './pages/Admin/Scripts';
import AdminLogs      from './pages/Admin/Logs';
import NotFound       from './pages/NotFound';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  return user ? children : <Navigate to="/login" replace />;
};

const AdminRoute = ({ children, minRole = 'moderator' }) => {
  const { user, loading } = useAuth();
  const hierarchy = { user: 0, moderator: 1, admin: 2, super_admin: 3 };
  if (loading) return <Splash />;
  if (!user) return <Navigate to="/login" replace />;
  if ((hierarchy[user.role] ?? 0) < (hierarchy[minRole] ?? 1)) return <Navigate to="/" replace />;
  return children;
};

const GuestRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  return !user ? children : <Navigate to="/" replace />;
};

// Tab title + toast for real-time notifications
function NotificationWatcher() {
  const { unreadCount, newNotif } = useSocket();

  useEffect(() => {
    document.title = unreadCount > 0 ? `(${unreadCount}) MrDevilEx Social` : 'MrDevilEx Social';
  }, [unreadCount]);

  useEffect(() => {
    if (!newNotif) return;
    const typeText = {
      like:           'liked your post',
      comment:        'commented on your post',
      follow:         'started following you',
      follow_request: 'wants to follow you',
      reel_like:      'liked your reel',
    };
    const text = typeText[newNotif.type] || newNotif.message;
    if (text && newNotif.sender?.username) {
      toast(`${newNotif.sender.username} ${text}`, {
        icon: '🔔',
        duration: 4000,
      });
    }
  }, [newNotif]);

  return null;
}

function AppRoutes() {
  return (
    <>
      <NotificationWatcher />
      <Routes>
        <Route path="/login"                 element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register"              element={<GuestRoute><Register /></GuestRoute>} />
        <Route path="/forgot-password"       element={<GuestRoute><ForgotPwd /></GuestRoute>} />
        <Route path="/reset-password/:token" element={<GuestRoute><ResetPwd /></GuestRoute>} />
        <Route path="/verify-email"          element={<PrivateRoute><VerifyEmail /></PrivateRoute>} />

        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index                         element={<Home />} />
          <Route path="explore"                element={<Explore />} />
          <Route path="reels"                  element={<Reels />} />
          <Route path="messages"               element={<Messages />} />
          <Route path="messages/:id"           element={<Messages />} />
          <Route path="notifications"          element={<Notifications />} />
          <Route path="profile/:username"      element={<Profile />} />
          <Route path="post/:id"               element={<PostDetail />} />
          <Route path="edit-profile"           element={<EditProfile />} />
          <Route path="saved"                  element={<Saved />} />
          <Route path="settings"               element={<Settings />} />
        </Route>

        <Route path="/admin" element={<AdminRoute minRole="moderator"><Layout isAdmin /></AdminRoute>}>
          <Route index                         element={<AdminDashboard />} />
          <Route path="users"                  element={<AdminUsers />} />
          <Route path="posts"                  element={<AdminPosts />} />
          <Route path="reports"                element={<AdminReports />} />
          <Route path="ads"                    element={<AdminRoute minRole="admin"><AdminAds /></AdminRoute>} />
          <Route path="scripts"                element={<AdminRoute minRole="super_admin"><AdminScripts /></AdminRoute>} />
          <Route path="logs"                   element={<AdminRoute minRole="admin"><AdminLogs /></AdminRoute>} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <AppRoutes />
      </SocketProvider>
    </AuthProvider>
  );
}
