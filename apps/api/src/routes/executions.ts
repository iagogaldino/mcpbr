import type { FastifyPluginAsync } from 'fastify';
import { Execution } from '../models/Execution.js';
import { authenticate } from '../plugins/auth-plugin.js';

export const executionsRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', authenticate);

  app.get('/executions', async (request, reply) => {
    const q = request.query as { limit?: string };
    const limit = Math.min(Number(q.limit) || 50, 200);
    const list = await Execution.find({ consumerUserId: request.userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    return reply.send({
      executions: list.map((e) => ({
        id: e._id.toString(),
        mcpId: e.mcpId.toString(),
        toolName: e.toolName,
        status: e.status,
        durationMs: e.durationMs,
        errorMessage: e.errorMessage,
        inputSize: e.inputSize,
        outputSize: e.outputSize,
        createdAt: e.createdAt?.toISOString?.(),
      })),
    });
  });
};
