import crypto from "crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { apiKeys } from "@/lib/db/schema";

export interface CreatedApiKey {
  raw: string;
  prefix: string;
  id: string;
};

const hashApiKey = (raw: string) => {
  return crypto.createHash("sha256").update(raw).digest("hex");
};

export const createApiKey = async (
  organizationId: string,
  actorUserId: string,
  name: string,
  scopes: ("read" | "write" | "admin")[]
) => {
  const raw = crypto.randomBytes(32).toString("hex");
  const prefix = `sk_${raw.slice(0, 8)}`;
  const [created] = await db
    .insert(apiKeys)
    .values({
      organizationId,
      userId: actorUserId,
      name,
      keyPrefix: prefix,
      keyHash: hashApiKey(raw),
      scopes
    })
    .returning({ id: apiKeys.id, keyPrefix: apiKeys.keyPrefix });

  if (!created) throw new Error("API_KEY_CREATE_FAILED");
  return { id: created.id, raw: `${prefix}.${raw}`, prefix: created.keyPrefix } satisfies CreatedApiKey;
};

export const verifyApiKey = async (organizationId: string, keyWithPrefix: string) => {
  const parts = keyWithPrefix.split(".");
  if (parts.length !== 2) return null;
  const [prefix, token] = parts;
  if (!prefix || !token) return null;
  const hash = hashApiKey(token);
  const found = await db.query.apiKeys.findFirst({
    where: and(eq(apiKeys.keyPrefix, prefix), eq(apiKeys.keyHash, hash), eq(apiKeys.organizationId, organizationId), isNull(apiKeys.revokedAt), isNull(apiKeys.deletedAt))
  });
  if (!found) return null;
  await db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, found.id));
  return found;
};

export const revokeApiKey = async (organizationId: string, actorUserId: string, keyId: string) => {
  await db
    .update(apiKeys)
    .set({ revokedAt: new Date() })
    .where(and(eq(apiKeys.id, keyId), eq(apiKeys.organizationId, organizationId)));
};

export const listApiKeys = async (organizationId: string) => {
  return db.query.apiKeys.findMany({
    where: and(eq(apiKeys.organizationId, organizationId), isNull(apiKeys.revokedAt), isNull(apiKeys.deletedAt)),
    orderBy: (keys, { desc }) => [desc(keys.createdAt)]
  });
};
