import type { FastifyPluginAsync } from 'fastify';
import { gatewayCallToolSchema } from '@mcpbr/shared';
import { hashApiKey } from '../lib/api-key.js';
import { AppError } from '../lib/errors.js';
import { formatZodError } from '../lib/zod-format.js';
import { listAllTools, withMcpClient } from '../lib/mcp-client.js';
import { ApiKey } from '../models/ApiKey.js';
import { Execution } from '../models/Execution.js';
import { Mcp } from '../models/Mcp.js';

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

async function validateApiKey(request: import('fastify').FastifyRequest): Promise<void> {
  const raw = request.headers['x-api-key'];
  const keyStr = Array.isArray(raw) ? raw[0] : raw;
  if (!keyStr) {
    throw new AppError('Missing X-API-Key header', 401);
  }
  const keyHash = hashApiKey(keyStr);
  const doc = await ApiKey.findOne({ keyHash }).exec();
  if (!doc || doc.revokedAt) {
    throw new AppError('Invalid or revoked API key', 401);
  }
  request.apiKeyDoc = doc;
  await ApiKey.updateOne({ _id: doc._id }, { $set: { lastUsedAt: new Date() } });
}

export const gatewayRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', validateApiKey);

  app.get('/gateway/v1/mcps/:slug/tools', async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const mcp = await Mcp.findOne({
      slug,
      visibility: 'public',
      status: 'published',
    })
      .select('+upstreamBearerToken +upstreamApiKeyValue')
      .lean();
    if (!mcp) {
      throw new AppError('MCP not found', 404);
    }
    const tools = await withMcpClient(toUpstreamConfig(mcp), async (client) =>
      listAllTools(client)
    );
    return reply.send({
      tools: tools.map((t) => ({
        name: t.name,
        description: t.description,
        inputSchema: t.inputSchema,
      })),
    });
  });

  app.post('/gateway/v1/mcps/:slug/tools/:toolName', async (request, reply) => {
    const { slug, toolName } = request.params as { slug: string; toolName: string };
    const parsed = gatewayCallToolSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError(formatZodError(parsed.error), 400);
    }
    const input = parsed.data.input ?? {};
    const keyDoc = request.apiKeyDoc!;
    const mcp = await Mcp.findOne({
      slug,
      visibility: 'public',
      status: 'published',
    })
      .select('+upstreamBearerToken +upstreamApiKeyValue')
      .lean();
    if (!mcp) {
      throw new AppError('MCP not found', 404);
    }

    const inputJson = JSON.stringify(input);
    const started = Date.now();
    try {
      const result = await withMcpClient(toUpstreamConfig(mcp), async (client) =>
        client.callTool({ name: toolName, arguments: input })
      );
      const durationMs = Date.now() - started;
      const outJson = JSON.stringify(result);
      await Execution.create({
        apiKeyId: keyDoc._id,
        consumerUserId: keyDoc.userId,
        mcpId: mcp._id,
        toolName,
        status: 'success',
        durationMs,
        inputSize: Buffer.byteLength(inputJson, 'utf8'),
        outputSize: Buffer.byteLength(outJson, 'utf8'),
      });
      return reply.send({ result });
    } catch (e) {
      const durationMs = Date.now() - started;
      const msg = e instanceof Error ? e.message : 'Unknown error';
      await Execution.create({
        apiKeyId: keyDoc._id,
        consumerUserId: keyDoc.userId,
        mcpId: mcp._id,
        toolName,
        status: 'error',
        durationMs,
        errorMessage: msg,
        inputSize: Buffer.byteLength(inputJson, 'utf8'),
        outputSize: 0,
      });
      throw new AppError(`Tool execution failed: ${msg}`, 502);
    }
  });
};
