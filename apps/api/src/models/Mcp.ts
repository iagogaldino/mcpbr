import mongoose from 'mongoose';

const toolCacheSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String },
    inputSchema: { type: mongoose.Schema.Types.Mixed },
  },
  { _id: false }
);

const mcpSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '' },
    tags: [{ type: String }],
    serverUrl: { type: String, required: true },
    transport: { type: String, enum: ['http', 'sse'], required: true },
    authType: { type: String, enum: ['none', 'bearer', 'apiKey'], required: true },
    upstreamBearerToken: { type: String, select: false },
    upstreamApiKeyHeader: { type: String },
    upstreamApiKeyValue: { type: String, select: false },
    visibility: { type: String, enum: ['public', 'private'], default: 'private' },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    version: { type: String, default: '1.0.0' },
    toolsCache: { type: [toolCacheSchema], default: [] },
  },
  { timestamps: true }
);

export type McpDoc = mongoose.InferSchemaType<typeof mcpSchema> & { _id: mongoose.Types.ObjectId };
export const Mcp = mongoose.model('Mcp', mcpSchema);
