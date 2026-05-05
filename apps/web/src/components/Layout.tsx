import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-zinc-800 bg-zinc-900/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <Link to="/" className="font-semibold text-emerald-400">
            MCPBR
          </Link>
          <nav className="flex items-center gap-3 text-sm flex-wrap justify-end">
            <Link to="/catalog" className="text-zinc-400 hover:text-white">
              Catálogo
            </Link>
            {user ? (
              <>
                <Link to="/dashboard" className="text-zinc-400 hover:text-white">
                  Meus MCPs
                </Link>
                <Link to="/api-keys" className="text-zinc-400 hover:text-white">
                  API Keys
                </Link>
                <Link to="/executions" className="text-zinc-400 hover:text-white">
                  Logs
                </Link>
                <span className="text-zinc-500 hidden sm:inline">{user.email}</span>
                <button
                  type="button"
                  className="text-rose-400 hover:text-rose-300"
                  onClick={() => {
                    logout();
                    nav('/login');
                  }}
                >
                  Sair
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-zinc-400 hover:text-white">
                  Entrar
                </Link>
                <Link
                  to="/register"
                  className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white"
                >
                  Criar conta
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
