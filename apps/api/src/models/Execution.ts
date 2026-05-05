import mongoose from 'mongoose';

const executionSchema = new mongoose.Schema(
  {
    apiKeyId: { type: mongoose.Schema.Types.ObjectId, ref: 'ApiKey', required: true, index: true },
    consumerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mcpId: { type: mongoose.Schema.Types.ObjectId, ref: 'Mcp', required: true, index: true },
    toolName: { type: String, required: true },
    status: { type: String, enum: ['success', 'error'], required: true },
    durationMs: { type: Number, required: true },
    errorMessage: { type: String },
    inputSize: { type: Number, required: true },
    outputSize: { type: Number, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export type ExecutionDoc = mongoose.InferSchemaType<typeof executionSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const Execution = mongoose.model('Execution', executionSchema);
