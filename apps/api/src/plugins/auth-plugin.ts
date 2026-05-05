import type { FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../lib/errors.js';
import { verifyToken } from './jwt.js';

export async function authenticate(
  request: FastifyRequest,
  _reply: FastifyReply
): Promise<void> {
  const auth = request.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    throw new AppError('Unauthorized', 401);
  }
  try {
    const decoded = verifyToken(auth.slice(7));
    request.userId = decoded.sub;
  } catch {
    throw new AppError('Unauthorized', 401);
  }
}
