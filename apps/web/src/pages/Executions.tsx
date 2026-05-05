import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

interface ExecRow {
  id: string;
  mcpId: string;
  toolName: string;
  status: string;
  durationMs: number;
  errorMessage?: string;
  inputSize: number;
  outputSize: number;
  createdAt?: string;
}

export function ExecutionsPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['executions'],
    queryFn: () => api<{ executions: ExecRow[] }>('/executions'),
  });

  if (isLoading) return <p className="text-zinc-500">Carregando…</p>;
  if (error) return <p className="text-rose-400">{(error as Error).message}</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Logs de execução</h1>
      <p className="text-sm text-zinc-500">Chamadas ao gateway registradas para sua conta.</p>
      <div className="border border-zinc-800 rounded overflow-x-auto">
        <table className="w-full text-sm whitespace-nowrap">
          <thead className="bg-zinc-900 text-zinc-400 text-left">
            <tr>
              <th className="p-2">Quando</th>
              <th className="p-2">Tool</th>
              <th className="p-2">Status</th>
              <th className="p-2">ms</th>
              <th className="p-2">in/out</th>
              <th className="p-2">Erro</th>
            </tr>
          </thead>
          <tbody>
            {data?.executions.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-zinc-500">
                  Nenhuma execução ainda.
                </td>
              </tr>
            )}
            {data?.executions.map((e) => (
              <tr key={e.id} className="border-t border-zinc-800">
                <td className="p-2 text-zinc-500">
                  {e.createdAt ? new Date(e.createdAt).toLocaleString() : '—'}
                </td>
                <td className="p-2 font-mono">{e.toolName}</td>
                <td className="p-2">
                  {e.status === 'success' ? (
                    <span className="text-emerald-400">ok</span>
                  ) : (
                    <span className="text-rose-400">erro</span>
                  )}
                </td>
                <td className="p-2">{e.durationMs}</td>
                <td className="p-2 text-zinc-500">
                  {e.inputSize}/{e.outputSize}
                </td>
                <td className="p-2 text-rose-300 max-w-[200px] truncate" title={e.errorMessage}>
                  {e.errorMessage ?? ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
