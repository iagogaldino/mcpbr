import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

export function McpsNewPage() {
  const nav = useNavigate();
  const [err, setErr] = useState('');
  const [form, setForm] = useState({
    name: '',
    slug: '',
    description: '',
    serverUrl: '',
    transport: 'http' as 'http' | 'sse',
    authType: 'none' as 'none' | 'bearer' | 'apiKey',
    upstreamBearerToken: '',
    upstreamApiKeyHeader: '',
    upstreamApiKeyValue: '',
    tags: '',
    visibility: 'private' as 'public' | 'private',
    version: '1.0.0',
  });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    try {
      const tags = form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const body: Record<string, unknown> = {
        name: form.name,
        slug: form.slug,
        description: form.description || '',
        serverUrl: form.serverUrl,
        transport: form.transport,
        authType: form.authType,
        tags,
        visibility: form.visibility,
        version: form.version,
      };
      if (form.authType === 'bearer') body.upstreamBearerToken = form.upstreamBearerToken;
      if (form.authType === 'apiKey') {
        body.upstreamApiKeyHeader = form.upstreamApiKeyHeader;
        body.upstreamApiKeyValue = form.upstreamApiKeyValue;
      }
      const res = await api<{ mcp: { id: string } }>('/mcps', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      nav(`/mcps/${res.mcp.id}/edit`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Erro ao criar');
    }
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold">Novo MCP</h1>
      <form onSubmit={onSubmit} className="space-y-4">
        {err && (
          <p className="text-sm text-rose-400 bg-rose-950/50 border border-rose-900 rounded p-2">
            {err}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="text-sm text-zinc-400">Nome</span>
            <input
              required
              className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </label>
          <label className="block">
            <span className="text-sm text-zinc-400">Slug (único)</span>
            <input
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              placeholder="meu-servidor"
              className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2 font-mono text-sm"
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
            />
          </label>
          <label className="block">
            <span className="text-sm text-zinc-400">Versão</span>
            <input
              className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
              value={form.version}
              onChange={(e) => setForm((f) => ({ ...f, version: e.target.value }))}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-sm text-zinc-400">URL do servidor MCP</span>
            <input
              required
              type="url"
              placeholder="https://api.exemplo.com/mcp"
              className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm"
              value={form.serverUrl}
              onChange={(e) => setForm((f) => ({ ...f, serverUrl: e.target.value }))}
            />
          </label>
          <label className="block">
            <span className="text-sm text-zinc-400">Transporte</span>
            <select
              className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
              value={form.transport}
              onChange={(e) =>
                setForm((f) => ({ ...f, transport: e.target.value as 'http' | 'sse' }))
              }
            >
              <option value="http">HTTP (Streamable)</option>
              <option value="sse">SSE (legado)</option>
            </select>
          </label>
          <label className="block">
            <span className="text-sm text-zinc-400">Auth upstream</span>
            <select
              className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
              value={form.authType}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  authType: e.target.value as 'none' | 'bearer' | 'apiKey',
                }))
              }
            >
              <option value="none">Nenhum</option>
              <option value="bearer">Bearer</option>
              <option value="apiKey">API Key (header custom)</option>
            </select>
          </label>
          {form.authType === 'bearer' && (
            <label className="block sm:col-span-2">
              <span className="text-sm text-zinc-400">Token Bearer</span>
              <input
                required
                className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2 font-mono text-sm"
                value={form.upstreamBearerToken}
                onChange={(e) =>
                  setForm((f) => ({ ...f, upstreamBearerToken: e.target.value }))
                }
              />
            </label>
          )}
          {form.authType === 'apiKey' && (
            <>
              <label className="block">
                <span className="text-sm text-zinc-400">Nome do header</span>
                <input
                  required
                  placeholder="X-Api-Key"
                  className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2 font-mono text-sm"
                  value={form.upstreamApiKeyHeader}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, upstreamApiKeyHeader: e.target.value }))
                  }
                />
              </label>
              <label className="block">
                <span className="text-sm text-zinc-400">Valor</span>
                <input
                  required
                  type="password"
                  className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2 font-mono text-sm"
                  value={form.upstreamApiKeyValue}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, upstreamApiKeyValue: e.target.value }))
                  }
                />
              </label>
            </>
          )}
          <label className="block">
            <span className="text-sm text-zinc-400">Visibilidade</span>
            <select
              className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
              value={form.visibility}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  visibility: e.target.value as 'public' | 'private',
                }))
              }
            >
              <option value="private">Privado</option>
              <option value="public">Público (catálogo após publish)</option>
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="text-sm text-zinc-400">Tags (separadas por vírgula)</span>
            <input
              className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
              value={form.tags}
              onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-sm text-zinc-400">Descrição</span>
            <textarea
              rows={3}
              className="mt-1 w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </label>
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-medium"
        >
          Criar MCP
        </button>
      </form>
    </div>
  );
}
