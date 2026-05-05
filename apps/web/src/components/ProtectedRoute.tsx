import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="text-zinc-500 text-center py-16">Carregando…</div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
