import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { useState } from 'react';
import { api } from '../lib/api';

interface McpDetail {
  id: string;
  name: string;
  slug: string;
  description: string;
  serverUrl: string;
  transport: 'http' | 'sse';
  authType: 'none' | 'bearer' | 'apiKey';
  upstreamBearerToken?: string;
  upstreamApiKeyHeader?: string;
  upstreamApiKeyValue?: string;
  tags: string[];
  visibility: 'public' | 'private';
  status: 'draft' | 'published';
  version: string;
  toolsCache: Array<{ name: string; description?: string; inputSchema?: unknown }>;
  updatedAt: string;
}

export function McpsEditPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [msg, setMsg] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['mcp', id],
    queryFn: () => api<{ mcp: McpDetail }>(`/mcps/${id}`),
    enabled: !!id,
  });

  const save = useMutation({
    mutationFn: (body: Partial<McpDetail> & Record<string, unknown>) =>
      api<{ mcp: McpDetail }>(`/mcps/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['mcp', id] });
      void qc.invalidateQueries({ queryKey: ['mcps', 'my'] });
      setMsg('Salvo.');
    },
    onError: (e: Error) => setMsg(e.message),
  });

  const publish = useMutation({
    mutationFn: () =>
      api<{ mcp: McpDetail }>(`/mcps/${id}/publish`, { method: 'POST' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['mcp', id] });
      void qc.invalidateQueries({ queryKey: ['mcps', 'my'] });
      setMsg('Publicado — tools sincronizadas.');
    },
    onError: (e: Error) => setMsg(e.message),
  });

  const refreshTools = useMutation({
    mutationFn: () =>
      api<{ mcp: McpDetail }>(`/mcps/${id}/refresh-tools`, { method: 'POST' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['mcp', id] });
      setMsg('Tools atualizadas.');
    },
    onError: (e: Error) => setMsg(e.message),
  });

  if (!id) return null;
  if (isLoading) return <p className="text-zinc-500">Carregando…</p>;
  if (error || !data) return <p className="text-rose-400">{(error as Error)?.message}</p>;

  const m = data.mcp;

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex justify-between items-start gap-4 flex-wrap">
        <div>
          <Link to="/dashboard" className="text-sm text-zinc-500 hover:text-zinc-300">
            ← Voltar
          </Link>
          <h1 className="text-2xl font-bold mt-2">Editar MCP</h1>
          <p className="text-zinc-500 font-mono text-sm">{m.slug}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            disabled={publish.isPending}
            onClick={() => publish.mutate()}
            className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-sm"
          >
            Publicar
          </button>
          <button
            type="button"
            disabled={refreshTools.isPending}
            onClick={() => refreshTools.mutate()}
            className="px-3 py-1.5 rounded border border-zinc-700 hover:border-zinc-500 text-sm"
          >
            Atualizar tools
          </button>
        </div>
      </div>
      {msg && (
        <p className="text-sm border border-zinc-800 rounded p-2 bg-zinc-900">{msg}</p>
      )}
      <form
        className="space-y-4 grid sm:grid-cols-2 gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const authType = fd.get('authType') as 'none' | 'bearer' | 'apiKey';
          const body: Record<string, unknown> = {
            name: String(fd.get('name')),
            slug: String(fd.get('slug')),
            description: String(fd.get('description')),
            serverUrl: String(fd.get('serverUrl')),
            transport: fd.get('transport') as 'http' | 'sse',
            authType,
            visibility: fd.get('visibility') as 'public' | 'private',
            version: String(fd.get('version')),
            tags: String(fd.get('tags'))
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean),
          };
          const bt = String(fd.get('upstreamBearerToken') ?? '').trim();
          if (authType === 'bearer' && bt) body.upstreamBearerToken = bt;
          const hk = String(fd.get('upstreamApiKeyHeader') ?? '').trim();
          const hv = String(fd.get('upstreamApiKeyValue') ?? '').trim();
          if (authType === 'apiKey') {
            if (hk) body.upstreamApiKeyHeader = hk;
            if (hv) body.upstreamApiKeyValue = hv;
          }
          save.mutate(body);
        }}
      >
        <label className="block sm:col-span-2">
          <span className="text-sm text-zinc-400">Nome</span>
          <input
            name="name"
            defaultValue={m.name}
            className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
          />
        </label>
        <label className="block">
          <span className="text-sm text-zinc-400">Slug</span>
          <input
            name="slug"
            defaultValue={m.slug}
            className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2 font-mono text-sm"
          />
        </label>
        <label className="block">
          <span className="text-sm text-zinc-400">Versão</span>
          <input
            name="version"
            defaultValue={m.version}
            className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-sm text-zinc-400">serverUrl</span>
          <input
            name="serverUrl"
            defaultValue={m.serverUrl}
            className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm"
          />
        </label>
        <label className="block">
          <span className="text-sm text-zinc-400">Transporte</span>
          <select
            name="transport"
            defaultValue={m.transport}
            className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
          >
            <option value="http">http</option>
            <option value="sse">sse</option>
          </select>
        </label>
        <label className="block">
          <span className="text-sm text-zinc-400">Auth upstream</span>
          <select
            name="authType"
            defaultValue={m.authType}
            className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
          >
            <option value="none">none</option>
            <option value="bearer">bearer</option>
            <option value="apiKey">apiKey</option>
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="text-sm text-zinc-400">Bearer token (se aplicável)</span>
          <input
            name="upstreamBearerToken"
            type="password"
            placeholder={m.upstreamBearerToken ? '••••••••' : ''}
            className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2 font-mono text-sm"
          />
        </label>
        <label className="block">
          <span className="text-sm text-zinc-400">API key header</span>
          <input
            name="upstreamApiKeyHeader"
            defaultValue={m.upstreamApiKeyHeader ?? ''}
            className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2 font-mono text-sm"
          />
        </label>
        <label className="block">
          <span className="text-sm text-zinc-400">API key valor</span>
          <input
            name="upstreamApiKeyValue"
            type="password"
            placeholder={m.upstreamApiKeyValue ? '••••••••' : ''}
            className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2 font-mono text-sm"
          />
        </label>
        <label className="block">
          <span className="text-sm text-zinc-400">Visibilidade</span>
          <select
            name="visibility"
            defaultValue={m.visibility}
            className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
          >
            <option value="private">private</option>
            <option value="public">public</option>
          </select>
        </label>
        <label className="block">
          <span className="text-sm text-zinc-400">Status</span>
          <input
            readOnly
            value={m.status}
            className="mt-1 w-full rounded bg-zinc-950 border border-zinc-800 px-3 py-2 text-zinc-500"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-sm text-zinc-400">Tags</span>
          <input
            name="tags"
            defaultValue={m.tags.join(', ')}
            className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-sm text-zinc-400">Descrição</span>
          <textarea
            name="description"
            rows={3}
            defaultValue={m.description}
            className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
          />
        </label>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={save.isPending}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50"
          >
            Salvar alterações
          </button>
        </div>
      </form>
      <div>
        <h2 className="text-lg font-semibold mb-2">Tools em cache</h2>
        <ul className="border border-zinc-800 rounded divide-y divide-zinc-800">
          {m.toolsCache.length === 0 && (
            <li className="p-3 text-zinc-500 text-sm">Nenhuma — use Publicar ou Atualizar tools.</li>
          )}
          {m.toolsCache.map((t) => (
            <li key={t.name} className="p-3 text-sm">
              <span className="font-mono text-emerald-400">{t.name}</span>
              {t.description && (
                <span className="text-zinc-500 ml-2">— {t.description}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
