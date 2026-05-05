import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../lib/api';

interface KeyRow {
  id: string;
  name: string;
  prefix: string;
  createdAt?: string;
  lastUsedAt?: string;
  revokedAt?: string;
}

export function ApiKeysPage() {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [once, setOnce] = useState<string | null>(null);
  const [err, setErr] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['api-keys'],
    queryFn: () => api<{ apiKeys: KeyRow[] }>('/api-keys'),
  });

  const create = useMutation({
    mutationFn: () =>
      api<{ key: string; prefix: string }>('/api-keys', {
        method: 'POST',
        body: JSON.stringify({ name }),
      }),
    onSuccess: (r) => {
      setOnce(r.key);
      setName('');
      void qc.invalidateQueries({ queryKey: ['api-keys'] });
    },
    onError: (e: Error) => setErr(e.message),
  });

  const revoke = useMutation({
    mutationFn: (id: string) =>
      api(`/api-keys/${id}`, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['api-keys'] }),
  });

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">API Keys</h1>
      <p className="text-sm text-zinc-500">
        Use no header <code className="text-emerald-300">X-API-Key</code> para chamar o gateway.
      </p>
      {once && (
        <div className="border border-amber-800 bg-amber-950/40 rounded p-3 text-sm">
          <p className="text-amber-200 font-medium">Guarde esta chave agora (não será exibida de novo):</p>
          <code className="block mt-2 break-all text-emerald-300">{once}</code>
          <button
            type="button"
            className="mt-2 text-xs text-zinc-400 underline"
            onClick={() => setOnce(null)}
          >
            Fechar
          </button>
        </div>
      )}
      <form
        className="flex gap-2 flex-wrap"
        onSubmit={(e) => {
          e.preventDefault();
          setErr('');
          if (!name.trim()) return;
          create.mutate();
        }}
      >
        {err && <span className="text-rose-400 text-sm w-full">{err}</span>}
        <input
          placeholder="Nome da chave"
          className="rounded bg-zinc-900 border border-zinc-800 px-3 py-2 flex-1 min-w-[200px]"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          type="submit"
          disabled={create.isPending}
          className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50"
        >
          Gerar
        </button>
      </form>
      {isLoading ? (
        <p className="text-zinc-500">Carregando…</p>
      ) : (
        <table className="w-full text-sm border border-zinc-800 rounded overflow-hidden">
          <thead className="bg-zinc-900 text-zinc-400 text-left">
            <tr>
              <th className="p-2">Nome</th>
              <th className="p-2">Prefix</th>
              <th className="p-2">Status</th>
              <th className="p-2" />
            </tr>
          </thead>
          <tbody>
            {data?.apiKeys.map((k) => (
              <tr key={k.id} className="border-t border-zinc-800">
                <td className="p-2">{k.name}</td>
                <td className="p-2 font-mono">{k.prefix}</td>
                <td className="p-2">
                  {k.revokedAt ? (
                    <span className="text-rose-400">revogada</span>
                  ) : (
                    <span className="text-emerald-400">ativa</span>
                  )}
                </td>
                <td className="p-2 text-right">
                  {!k.revokedAt && (
                    <button
                      type="button"
                      className="text-rose-400 hover:underline"
                      onClick={() => revoke.mutate(k.id)}
                    >
                      Revogar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
