import type { ApiKeyDoc } from '../models/ApiKey.js';

declare module 'fastify' {
  interface FastifyRequest {
    userId?: string;
    apiKeyDoc?: ApiKeyDoc & { _id: import('mongoose').Types.ObjectId };
  }
}
