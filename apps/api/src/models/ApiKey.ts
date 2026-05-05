import mongoose from 'mongoose';

const apiKeySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true },
    keyHash: { type: String, required: true, index: true },
    prefix: { type: String, required: true },
    lastUsedAt: { type: Date },
    revokedAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export type ApiKeyDoc = mongoose.InferSchemaType<typeof apiKeySchema> & {
  _id: mongoose.Types.ObjectId;
};
export const ApiKey = mongoose.model('ApiKey', apiKeySchema);
