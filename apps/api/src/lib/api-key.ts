import crypto from 'node:crypto';

const PREFIX_LEN = 8;

export function generateApiKey(): { fullKey: string; prefix: string; keyHash: string } {
  const randomPart = crypto.randomBytes(24).toString('hex');
  const prefix = randomPart.slice(0, PREFIX_LEN);
  const secret = crypto.randomBytes(18).toString('hex');
  const fullKey = `mcpbr_${prefix}_${secret}`;
  const keyHash = crypto.createHash('sha256').update(fullKey).digest('hex');
  return { fullKey, prefix, keyHash };
}

export function hashApiKey(fullKey: string): string {
  return crypto.createHash('sha256').update(fullKey).digest('hex');
}
