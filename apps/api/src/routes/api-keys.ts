import type { FastifyPluginAsync } from 'fastify';
import { createApiKeySchema } from '@mcpbr/shared';
import { generateApiKey } from '../lib/api-key.js';
import { AppError } from '../lib/errors.js';
import { formatZodError } from '../lib/zod-format.js';
import { ApiKey } from '../models/ApiKey.js';
import { authenticate } from '../plugins/auth-plugin.js';

export const apiKeysRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', authenticate);

  app.post('/api-keys', async (request, reply) => {
    const parsed = createApiKeySchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError(formatZodError(parsed.error), 400);
    }
    const { fullKey, prefix, keyHash } = generateApiKey();
    await ApiKey.create({
      userId: request.userId,
      name: parsed.data.name,
      keyHash,
      prefix,
    });
    return reply.status(201).send({
      key: fullKey,
      prefix,
      message: 'Store this key securely; it will not be shown again.',
    });
  });

  app.get('/api-keys', async (request, reply) => {
    const keys = await ApiKey.find({ userId: request.userId })
      .sort({ createdAt: -1 })
      .lean();
    return reply.send({
      apiKeys: keys.map((k) => ({
        id: k._id.toString(),
        name: k.name,
        prefix: k.prefix,
        createdAt: k.createdAt?.toISOString?.(),
        lastUsedAt: k.lastUsedAt?.toISOString?.(),
        revokedAt: k.revokedAt?.toISOString?.(),
      })),
    });
  });

  app.delete('/api-keys/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const key = await ApiKey.findOne({ _id: id, userId: request.userId });
    if (!key) {
      throw new AppError('API key not found', 404);
    }
    key.revokedAt = new Date();
    await key.save();
    return reply.status(204).send();
  });
};
