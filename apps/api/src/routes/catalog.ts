import type { FastifyPluginAsync } from 'fastify';
import { mcpPublic } from '../lib/serialize.js';
import { Mcp } from '../models/Mcp.js';
import { AppError } from '../lib/errors.js';

export const catalogRoutes: FastifyPluginAsync = async (app) => {
  app.get('/catalog/mcps', async (request, reply) => {
    const q = request.query as { q?: string; tag?: string };
    const filter: Record<string, unknown> = {
      visibility: 'public',
      status: 'published',
    };
    if (q.q?.trim()) {
      const rx = new RegExp(q.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { slug: rx }, { description: rx }];
    }
    if (q.tag?.trim()) {
      filter.tags = q.tag.trim();
    }
    const list = await Mcp.find(filter).sort({ updatedAt: -1 }).limit(100).lean();
    return reply.send({ mcps: list.map((m) => mcpPublic(m)) });
  });

  app.get('/catalog/mcps/:slug', async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const mcp = await Mcp.findOne({
      slug,
      visibility: 'public',
      status: 'published',
    }).lean();
    if (!mcp) {
      throw new AppError('MCP not found', 404);
    }
    return reply.send({ mcp: mcpPublic(mcp) });
  });
};
