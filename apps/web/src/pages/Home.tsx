import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Registry MCP + Gateway</h1>
        <p className="text-zinc-400 mt-2 max-w-xl">
          Publique servidores MCP (HTTP/SSE), descubra tools no catálogo e exponha uso seguro para
          terceiros com API Keys e logs de execução.
        </p>
      </div>
      <div className="flex gap-3">
        <Link
          to="/catalog"
          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-medium"
        >
          Ver catálogo
        </Link>
        <Link
          to="/register"
          className="px-4 py-2 rounded-lg border border-zinc-700 hover:border-zinc-500"
        >
          Publicar um MCP
        </Link>
      </div>
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 max-w-2xl text-sm">
        <p className="text-zinc-300 font-medium">Exemplo pronto para teste local</p>
        <p className="text-zinc-500 mt-1">
          Use o servidor MCP de loja feminina em <code>http://127.0.0.1:7071/mcp</code> e
          publique no dashboard para testar atendimento com IA.
        </p>
      </div>
    </div>
  );
}
