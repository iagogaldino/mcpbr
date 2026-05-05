import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { api } from '../lib/api';

interface CatalogMcp {
  id: string;
  name: string;
  slug: string;
  description: string;
  tags: string[];
  version: string;
  toolsCache: Array<{ name: string }>;
}

export function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [tag, setTag] = useState(params.get('tag') ?? '');

  const { data, isLoading, error } = useQuery({
    queryKey: ['catalog', q, tag],
    queryFn: () => {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set('q', q.trim());
      if (tag.trim()) sp.set('tag', tag.trim());
      const qs = sp.toString();
      return api<{ mcps: CatalogMcp[] }>(`/catalog/mcps${qs ? `?${qs}` : ''}`);
    },
  });

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (q.trim()) sp.set('q', q.trim());
    if (tag.trim()) sp.set('tag', tag.trim());
    setParams(sp);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Catálogo público</h1>
      <form onSubmit={applyFilters} className="flex flex-wrap gap-2">
        <input
          placeholder="Buscar…"
          className="rounded bg-zinc-900 border border-zinc-800 px-3 py-2 flex-1 min-w-[160px]"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <input
          placeholder="Tag"
          className="rounded bg-zinc-900 border border-zinc-800 px-3 py-2 w-32"
          value={tag}
          onChange={(e) => setTag(e.target.value)}
        />
        <button type="submit" className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500">
          Filtrar
        </button>
      </form>
      {isLoading && <p className="text-zinc-500">Carregando…</p>}
      {error && <p className="text-rose-400">{(error as Error).message}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {data?.mcps.map((m) => (
          <Link
            key={m.id}
            to={`/catalog/${m.slug}`}
            className="block border border-zinc-800 rounded-lg p-4 hover:border-zinc-600 transition"
          >
            <div className="font-semibold text-emerald-400">{m.name}</div>
            <div className="text-xs font-mono text-zinc-500 mt-1">{m.slug}</div>
            <p className="text-sm text-zinc-400 mt-2 line-clamp-3">{m.description}</p>
            <div className="flex gap-2 mt-3 flex-wrap">
              <span className="text-xs text-zinc-500">v{m.version}</span>
              <span className="text-xs text-zinc-500">
                {m.toolsCache?.length ?? 0} tools
              </span>
              {m.tags?.map((t) => (
                <span key={t} className="text-xs bg-zinc-800 px-2 py-0.5 rounded">
                  {t}
                </span>
              ))}
            </div>
          </Link>
        ))}
      </div>
      {data?.mcps.length === 0 && !isLoading && (
        <p className="text-zinc-500">Nenhum MCP público encontrado.</p>
      )}
    </div>
  );
}
