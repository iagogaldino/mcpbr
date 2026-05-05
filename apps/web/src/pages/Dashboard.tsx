import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

interface McpRow {
  id: string;
  name: string;
  slug: string;
  status: string;
  visibility: string;
  updatedAt: string;
}

export function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['mcps', 'my'],
    queryFn: () => api<{ mcps: McpRow[] }>('/mcps/my'),
  });

  if (isLoading) return <p className="text-zinc-500">Carregando…</p>;
  if (error) return <p className="text-rose-400">{(error as Error).message}</p>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <h1 className="text-2xl font-bold">Meus MCPs</h1>
        <Link
          to="/mcps/new"
          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-medium"
        >
          Novo MCP
        </Link>
      </div>
      <div className="border border-zinc-800 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-zinc-900 text-zinc-400 text-left">
            <tr>
              <th className="p-3">Nome</th>
              <th className="p-3">Slug</th>
              <th className="p-3">Status</th>
              <th className="p-3">Visibilidade</th>
              <th className="p-3">Atualizado</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {data?.mcps.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-zinc-500 text-center">
                  Nenhum MCP ainda.{' '}
                  <Link to="/mcps/new" className="text-emerald-400">
                    Criar o primeiro
                  </Link>
                </td>
              </tr>
            )}
            {data?.mcps.map((m) => (
              <tr key={m.id} className="border-t border-zinc-800">
                <td className="p-3">{m.name}</td>
                <td className="p-3 font-mono text-zinc-400">{m.slug}</td>
                <td className="p-3">
                  <span
                    className={
                      m.status === 'published' ? 'text-emerald-400' : 'text-amber-400'
                    }
                  >
                    {m.status}
                  </span>
                </td>
                <td className="p-3">{m.visibility}</td>
                <td className="p-3 text-zinc-500">
                  {new Date(m.updatedAt).toLocaleString()}
                </td>
                <td className="p-3">
                  <Link to={`/mcps/${m.id}/edit`} className="text-emerald-400 hover:underline">
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
