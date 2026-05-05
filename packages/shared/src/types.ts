export type McpTransport = 'http' | 'sse';
export type McpAuthType = 'none' | 'bearer' | 'apiKey';
export type McpVisibility = 'public' | 'private';
export type McpStatus = 'draft' | 'published';

export interface ToolCacheEntry {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
}

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  bio?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface McpPublic {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string;
  tags: string[];
  serverUrl: string;
  transport: McpTransport;
  authType: McpAuthType;
  visibility: McpVisibility;
  status: McpStatus;
  version: string;
  toolsCache: ToolCacheEntry[];
  createdAt: string;
  updatedAt: string;
}
