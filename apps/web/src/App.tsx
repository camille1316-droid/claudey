import { useQuery } from '@tanstack/react-query';
import { Navigate, Outlet } from 'react-router-dom';
import { api } from './lib/api';

export function RequireAuth() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['me'],
    queryFn: api.auth.me,
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-sm text-gray-400">Loading…</div>
      </div>
    );
  }

  if (error || !data?.user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
