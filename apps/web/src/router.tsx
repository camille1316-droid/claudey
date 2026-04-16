import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { RequireAuth } from './App';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { BusinessProfilePage } from './pages/BusinessProfilePage';
import { GeneratePage } from './pages/GeneratePage';
import { QueuePage } from './pages/QueuePage';
import { PostDetailPage } from './pages/PostDetailPage';
import { ConnectPlatformsPage } from './pages/ConnectPlatformsPage';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/', element: <Navigate to="/dashboard" replace /> },
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/generate', element: <GeneratePage /> },
          { path: '/queue', element: <QueuePage /> },
          { path: '/posts/:id', element: <PostDetailPage /> },
          { path: '/business', element: <BusinessProfilePage /> },
          { path: '/connect-platforms', element: <ConnectPlatformsPage /> },
        ],
      },
    ],
  },
]);
