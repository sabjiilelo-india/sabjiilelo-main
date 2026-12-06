import { prisma } from './prisma';

/**
 * Short-lived cache of "is this user blocked?" so a blocked or removed user is cut off within seconds,
 * not when their 15-minute access token expires, without a database read on every request.
 */
const TTL_MS = 10_000;
const cache = new Map<string, { blocked: boolean; at: number }>();

export function forgetUserStatus(userId: string) {
  cache.delete(userId);
}

export async function isUserBlocked(userId: string): Promise<boolean> {
  const hit = cache.get(userId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.blocked;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { status: true, deletedAt: true } });
  const blocked = !user || user.status === 'BLOCKED' || !!user.deletedAt;
  cache.set(userId, { blocked, at: Date.now() });
  if (cache.size > 5000) cache.clear();
  return blocked;
}
