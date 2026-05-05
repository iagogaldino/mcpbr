import type { McpDoc } from '../models/Mcp.js';

export function userPublic(user: {
  _id: { toString(): string };
  name: string;
  email: string;
  bio?: string | null;
  avatarUrl?: string | null;
  createdAt?: Date;
}) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt?.toISOString?.() ?? new Date().toISOString(),
  };
}

export function mcpPublic(mcp: McpDoc & { _id: { toString(): string }; createdAt?: Date; updatedAt?: Date }) {
  return {
    id: mcp._id.toString(),
    ownerId: mcp.ownerId.toString(),
    name: mcp.name,
    slug: mcp.slug,
    description: mcp.description,
    tags: mcp.tags ?? [],
    serverUrl: mcp.serverUrl,
    transport: mcp.transport,
    authType: mcp.authType,
    visibility: mcp.visibility,
    status: mcp.status,
    version: mcp.version,
    toolsCache: (
      (mcp.toolsCache as
        | Array<{
            name: string;
            description?: string | null;
            inputSchema?: unknown;
          }>
        | undefined) ?? []
    ).map((t) => ({
      name: t.name,
      description: t.description ?? undefined,
      inputSchema: t.inputSchema as Record<string, unknown> | undefined,
    })),
    createdAt: mcp.createdAt?.toISOString?.() ?? new Date().toISOString(),
    updatedAt: mcp.updatedAt?.toISOString?.() ?? new Date().toISOString(),
  };
}

export function mcpOwnerView(
  mcp: McpDoc & {
    _id: { toString(): string };
    createdAt?: Date;
    updatedAt?: Date;
    upstreamBearerToken?: string | null;
    upstreamApiKeyValue?: string | null;
  }
) {
  const base = mcpPublic(mcp);
  return {
    ...base,
    upstreamBearerToken: mcp.upstreamBearerToken ?? undefined,
    upstreamApiKeyHeader: mcp.upstreamApiKeyHeader,
    upstreamApiKeyValue: mcp.upstreamApiKeyValue ?? undefined,
  };
}
