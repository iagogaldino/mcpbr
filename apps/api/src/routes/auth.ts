import bcrypt from 'bcryptjs';
import type { FastifyPluginAsync } from 'fastify';
import {
  loginSchema,
  registerSchema,
} from '@mcpbr/shared';
import { AppError } from '../lib/errors.js';
import { formatZodError } from '../lib/zod-format.js';
import { userPublic } from '../lib/serialize.js';
import { User } from '../models/User.js';
import { authenticate } from '../plugins/auth-plugin.js';
import { signToken } from '../plugins/jwt.js';

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post('/auth/register', async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError(formatZodError(parsed.error), 400);
    }
    const { name, email, password } = parsed.data;
    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError('Email already registered', 409);
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });
    const token = signToken(user._id.toString());
    const u = await User.findById(user._id).lean();
    if (!u) throw new AppError('User creation failed', 500);
    return reply.status(201).send({ user: userPublic(u), token });
  });

  app.post('/auth/login', async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new AppError(formatZodError(parsed.error), 400);
    }
    const { email, password } = parsed.data;
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      throw new AppError('Invalid credentials', 401);
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw new AppError('Invalid credentials', 401);
    }
    const token = signToken(user._id.toString());
    const u = await User.findById(user._id).lean();
    if (!u) throw new AppError('User not found', 500);
    return reply.send({ user: userPublic(u), token });
  });

  app.get(
    '/me',
    { preHandler: authenticate },
    async (request, reply) => {
      const user = await User.findById(request.userId).lean();
      if (!user) {
        throw new AppError('User not found', 404);
      }
      return reply.send({ user: userPublic(user) });
    }
  );
};
