import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { AppError } from './lib/errors.js';
import { apiKeysRoutes } from './routes/api-keys.js';
import { authRoutes } from './routes/auth.js';
import { catalogRoutes } from './routes/catalog.js';
import { executionsRoutes } from './routes/executions.js';
import { gatewayRoutes } from './routes/gateway.js';
import { mcpsRoutes } from './routes/mcps.js';

async function main() {
  await mongoose.connect(env.mongoUri);

  const app = Fastify({ logger: true });

  await app.register(cors, {
    origin: env.corsOrigin,
    credentials: true,
  });

  app.setErrorHandler((err, request, reply) => {
    if (err instanceof AppError) {
      return reply.status(err.statusCode).send({
        error: err.message,
        code: err.code,
      });
    }
    request.log.error(err);
    return reply.status(500).send({ error: 'Internal Server Error' });
  });

  await app.register(authRoutes);
  await app.register(catalogRoutes);
  await app.register(mcpsRoutes);
  await app.register(apiKeysRoutes);
  await app.register(executionsRoutes);

  await app.register(async (scope) => {
    await scope.register(rateLimit, {
      max: 60,
      timeWindow: '1 minute',
      keyGenerator: (req) => {
        const raw = req.headers['x-api-key'];
        const k = Array.isArray(raw) ? raw[0] : raw;
        return k ?? req.ip;
      },
    });
    await scope.register(gatewayRoutes);
  });

  await app.listen({ port: env.port, host: '0.0.0.0' });
  console.log(`API listening on http://localhost:${env.port}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
