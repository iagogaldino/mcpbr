import type { FastifyPluginAsync } from 'fastify';
import { createMcpSchema, updateMcpSchema } from '@mcpbr/shared';
import { AppError } from '../lib/errors.js';
import { formatZodError } from '../lib/zod-format.js';
import { listAllTools, withMcpClient } from '../lib/mcp-client.js';
import { mcpOwnerView, mcpPublic } from '../lib/serialize.js';
import { Mcp } from '../models/Mcp.js';
import { authenticate } from '../plugins/auth-plugin.js';

function toUpstreamConfig(mcp: {
  serverUrl: string;
  transport: 'http' | 'sse';
  authType: 'none' | 'bearer' | 'apiKey';
  upstreamBearerToken?: string | null;
  upstreamApiKeyHeader?: string | null;
  upstreamApiKeyValue?: string | null;
}) {
  return {
    serverUrl: mcp.serverUrl,
    transport: mcp.transport,
    authType: mcp.authType,
    upstreamBearerToken: mcp.upstreamBearerToken,
    upstreamApiKeyHeader: mcp.upstreamApiKeyHeader,
    upstreamApiKeyValue: mcp.upstreamApiKeyValue,
  };
}

async function syncToolsFromServer(mcpId: string): Promise<void> {
  const mcp = await Mcp.findById(mcpId)
    .select('+upstreamBearerToken +upstreamApiKeyValue')
    .lean();
  if (!mcp) throw new AppError('MCP not found', 404);
  try {
    const tools = await withMcpClient(toUpstreamConfig(mcp), async (client) =>
      listAllTools(client)
    );
    const toolsCache = tools.map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema as Record<string, unknown> | undefined,
    }));
    await Mcp.updateOne({ _id: mcpId }, { $set: { toolsCache } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    throw new AppError(`Could not reach MCP server: ${msg}`, 502);
  }
}

export const mcpsRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', authenticate);

  app.post('/mcps', async (request, reply) => {
    const parsed = createMcpSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError(formatZodError(parsed.error), 400);
    }
    const data = parsed.data;
    if (data.authType === 'bearer' && !data.upstreamBearerToken) {
      throw new AppError('upstreamBearerToken required for bearer auth', 400);
    }
    if (
      data.authType === 'apiKey' &&
      (!data.upstreamApiKeyHeader || !data.upstreamApiKeyValue)
    ) {
      throw new AppError(
        'upstreamApiKeyHeader and upstreamApiKeyValue required for apiKey auth',
        400
      );
    }
    const dup = await Mcp.findOne({ slug: data.slug });
    if (dup) {
      throw new AppError('Slug already taken', 409);
    }
    const mcp = await Mcp.create({
      ownerId: request.userId,
      name: data.name,
      slug: data.slug,
      description: data.description ?? '',
      serverUrl: data.serverUrl,
      transport: data.transport,
      authType: data.authType,
      upstreamBearerToken: data.upstreamBearerToken,
      upstreamApiKeyHeader: data.upstreamApiKeyHeader,
      upstreamApiKeyValue: data.upstreamApiKeyValue,
      tags: data.tags ?? [],
      visibility: data.visibility ?? 'private',
      version: data.version ?? '1.0.0',
      status: 'draft',
    });
    const full = await Mcp.findById(mcp._id)
      .select('+upstreamBearerToken +upstreamApiKeyValue')
      .lean();
    if (!full) throw new AppError('MCP not found', 500);
    return reply.status(201).send({ mcp: mcpOwnerView(full) });
  });

  app.get('/mcps/my', async (request, reply) => {
    const list = await Mcp.find({ ownerId: request.userId })
      .sort({ updatedAt: -1 })
      .lean();
    return reply.send({
      mcps: list.map((m) => mcpPublic(m)),
    });
  });

  app.get('/mcps/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const mcp = await Mcp.findOne({
      _id: id,
      ownerId: request.userId,
    })
      .select('+upstreamBearerToken +upstreamApiKeyValue')
      .lean();
    if (!mcp) {
      throw new AppError('MCP not found', 404);
    }
    return reply.send({ mcp: mcpOwnerView(mcp) });
  });

  app.patch('/mcps/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateMcpSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError(formatZodError(parsed.error), 400);
    }
    const patch = parsed.data;
    const mcp = await Mcp.findOne({ _id: id, ownerId: request.userId });
    if (!mcp) {
      throw new AppError('MCP not found', 404);
    }
    if (patch.slug && patch.slug !== mcp.slug) {
      const dup = await Mcp.findOne({ slug: patch.slug });
      if (dup) throw new AppError('Slug already taken', 409);
    }
    const updates = Object.fromEntries(
      Object.entries(patch).filter(([, v]) => v !== undefined)
    ) as Record<string, unknown>;
    Object.assign(mcp, updates);
    await mcp.save();
    const full = await Mcp.findById(mcp._id)
      .select('+upstreamBearerToken +upstreamApiKeyValue')
      .lean();
    if (!full) throw new AppError('MCP not found', 500);
    return reply.send({ mcp: mcpOwnerView(full) });
  });

  app.delete('/mcps/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const res = await Mcp.deleteOne({ _id: id, ownerId: request.userId });
    if (res.deletedCount === 0) {
      throw new AppError('MCP not found', 404);
    }
    return reply.status(204).send();
  });

  app.post('/mcps/:id/publish', async (request, reply) => {
    const { id } = request.params as { id: string };
    const mcp = await Mcp.findOne({ _id: id, ownerId: request.userId });
    if (!mcp) {
      throw new AppError('MCP not found', 404);
    }
    await syncToolsFromServer(id);
    mcp.status = 'published';
    await mcp.save();
    const full = await Mcp.findById(mcp._id)
      .select('+upstreamBearerToken +upstreamApiKeyValue')
      .lean();
    if (!full) throw new AppError('MCP not found', 500);
    return reply.send({ mcp: mcpOwnerView(full) });
  });

  app.post('/mcps/:id/refresh-tools', async (request, reply) => {
    const { id } = request.params as { id: string };
    const mcp = await Mcp.findOne({ _id: id, ownerId: request.userId });
    if (!mcp) {
      throw new AppError('MCP not found', 404);
    }
    await syncToolsFromServer(id);
    const full = await Mcp.findById(mcp._id)
      .select('+upstreamBearerToken +upstreamApiKeyValue')
      .lean();
    if (!full) throw new AppError('MCP not found', 500);
    return reply.send({ mcp: mcpOwnerView(full) });
  });
};
