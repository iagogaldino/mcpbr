import { z } from 'zod';

export const slugSchema = z
  .string()
  .min(2)
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens');

export const registerSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const transportSchema = z.enum(['http', 'sse']);
export const authTypeSchema = z.enum(['none', 'bearer', 'apiKey']);
export const visibilitySchema = z.enum(['public', 'private']);
export const mcpStatusSchema = z.enum(['draft', 'published']);

export const createMcpSchema = z.object({
  name: z.string().min(1).max(120),
  slug: slugSchema,
  description: z.string().max(4000).optional().default(''),
  serverUrl: z.string().url(),
  transport: transportSchema,
  authType: authTypeSchema,
  /** Bearer token for upstream MCP server */
  upstreamBearerToken: z.string().optional(),
  /** Custom API key header name + value for upstream */
  upstreamApiKeyHeader: z.string().optional(),
  upstreamApiKeyValue: z.string().optional(),
  tags: z.array(z.string().max(40)).max(20).optional().default([]),
  visibility: visibilitySchema.optional().default('private'),
  version: z.string().max(32).optional().default('1.0.0'),
});

export const updateMcpSchema = createMcpSchema.partial();

export const createApiKeySchema = z.object({
  name: z.string().min(1).max(120),
});

export const gatewayCallToolSchema = z.object({
  input: z.record(z.unknown()).optional().default({}),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateMcpInput = z.infer<typeof createMcpSchema>;
export type UpdateMcpInput = z.infer<typeof updateMcpSchema>;
export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
export type GatewayCallToolInput = z.infer<typeof gatewayCallToolSchema>;
