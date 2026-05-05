import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { api, apiUrl } from '../lib/api';

interface CatalogMcp {
  name: string;
  slug: string;
  description: string;
  toolsCache: Array<{ name: string; description?: string }>;
  version: string;
}

export function CatalogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading, error } = useQuery({
    queryKey: ['catalog', 'mcp', slug],
    queryFn: () => api<{ mcp: CatalogMcp }>(`/catalog/mcps/${slug}`),
    enabled: !!slug,
  });

  if (!slug) return null;
  if (isLoading) return <p className="text-zinc-500">Carregando…</p>;
  if (error || !data) return <p className="text-rose-400">{(error as Error)?.message}</p>;

  const m = data.mcp;
  const base = apiUrl(`/gateway/v1/mcps/${m.slug}`);

  return (
    <div className="space-y-6 max-w-2xl">
      <Link to="/catalog" className="text-sm text-zinc-500 hover:text-zinc-300">
        ← Catálogo
      </Link>
      <div>
        <h1 className="text-2xl font-bold">{m.name}</h1>
        <p className="text-zinc-500 font-mono text-sm">{m.slug}</p>
        <p className="text-zinc-400 mt-2">{m.description}</p>
        <p className="text-sm text-zinc-500 mt-2">Versão {m.version}</p>
      </div>
      <div>
        <h2 className="font-semibold mb-2">Tools</h2>
        <ul className="border border-zinc-800 rounded divide-y divide-zinc-800">
          {m.toolsCache.map((t) => (
            <li key={t.name} className="p-3 text-sm font-mono text-emerald-400">
              {t.name}
              {t.description && (
                <span className="text-zinc-500 ml-2 font-sans">{t.description}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-2">
        <h2 className="font-semibold">Consumo via gateway</h2>
        <p className="text-sm text-zinc-500">
          Crie uma <Link to="/api-keys" className="text-emerald-400">API Key</Link> e envie{' '}
          <code className="text-emerald-300">X-API-Key</code>.
        </p>
        <pre className="text-xs bg-zinc-900 border border-zinc-800 rounded p-3 overflow-x-auto">
          {`curl "${base}/tools" \\
  -H "X-API-Key: YOUR_KEY"`}
        </pre>
        <pre className="text-xs bg-zinc-900 border border-zinc-800 rounded p-3 overflow-x-auto">
          {[
            `curl -X POST "${base}/tools/TOOL_NAME" \\`,
            `  -H "X-API-Key: YOUR_KEY" \\`,
            `  -H "Content-Type: application/json" \\`,
            `  -d '${JSON.stringify({ input: {} })}'`,
          ].join('\n')}
        </pre>
      </div>
    </div>
  );
}
