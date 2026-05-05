import { Client } from '@modelcontextprotocol/sdk/client';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type { Transport } from '@modelcontextprotocol/sdk/shared/transport.js';
import type { Tool } from '@modelcontextprotocol/sdk/types.js';

export interface McpUpstreamConfig {
  serverUrl: string;
  transport: 'http' | 'sse';
  authType: 'none' | 'bearer' | 'apiKey';
  upstreamBearerToken?: string | null;
  upstreamApiKeyHeader?: string | null;
  upstreamApiKeyValue?: string | null;
}

function buildHeaders(cfg: McpUpstreamConfig): Record<string, string> {
  const headers: Record<string, string> = {};
  if (cfg.authType === 'bearer' && cfg.upstreamBearerToken) {
    headers.Authorization = `Bearer ${cfg.upstreamBearerToken}`;
  }
  if (
    cfg.authType === 'apiKey' &&
    cfg.upstreamApiKeyHeader &&
    cfg.upstreamApiKeyValue
  ) {
    headers[cfg.upstreamApiKeyHeader] = cfg.upstreamApiKeyValue;
  }
  return headers;
}

export function createMcpTransport(cfg: McpUpstreamConfig): Transport {
  const url = new URL(cfg.serverUrl);
  const headers = buildHeaders(cfg);
  const requestInit: RequestInit =
    Object.keys(headers).length > 0 ? { headers } : {};

  if (cfg.transport === 'sse') {
    return new SSEClientTransport(url, {
      requestInit,
      // EventSource typing omits headers in some TS setups; upstream MCP may require auth on SSE.
      ...(Object.keys(headers).length > 0
        ? { eventSourceInit: { headers } as Record<string, unknown> }
        : {}),
    });
  }

  return new StreamableHTTPClientTransport(url, { requestInit });
}

export async function listAllTools(client: Client): Promise<Tool[]> {
  const allTools: Tool[] = [];
  let cursor: string | undefined;
  do {
    const { tools, nextCursor } = await client.listTools({ cursor });
    allTools.push(...tools);
    cursor = nextCursor;
  } while (cursor);
  return allTools;
}

export async function withMcpClient<T>(
  cfg: McpUpstreamConfig,
  fn: (client: Client) => Promise<T>
): Promise<T> {
  const client = new Client({ name: 'mcpbr-gateway', version: '1.0.0' });
  const transport = createMcpTransport(cfg);
  await client.connect(transport);
  try {
    return await fn(client);
  } finally {
    await client.close();
  }
}
