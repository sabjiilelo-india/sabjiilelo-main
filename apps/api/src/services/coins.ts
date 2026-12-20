import crypto from 'node:crypto';
import {
  COIN_EXPIRY_DAYS,
  COIN_EXPIRY_WARN_DAYS,
  REFERRAL_FRIEND_COINS,
  REFERRAL_REFERRER_COINS,
  STREAK_CYCLE_DAYS,
  addDays,
  coinLevel,
  streakReward,
  todayIST,
  type CheckinResult,
  type CoinSummary,
} from '@sabjiilelo/shared';
import { prisma, type Tx } from '../lib/prisma';
import { badRequest } from '../lib/errors';
import { PLACED_ORDERS } from '../lib/orderFilters';

const DAY_MS = 24 * 60 * 60 * 1000;
const expiryFromNow = () => new Date(Date.now() + COIN_EXPIRY_DAYS * DAY_MS);

/** Add coins to a customer's balance (inside a transaction) and write the ledger line. Earning pushes the expiry date out. */
export async function grantCoins(
  tx: Tx,
  userId: string,
  coins: number,
  type: 'EARN' | 'BONUS',
  note: string,
  orderId?: string,
): Promise<number> {
  const after = await tx.user.update({
    where: { id: userId },
    data: { coinBalance: { increment: coins }, coinsExpireAt: expiryFromNow() },
    select: { coinBalance: true },
  });
  await tx.coinTxn.create({ data: { userId, orderId: orderId ?? null, type, coins, balanceAfter: after.coinBalance, note } });
  return after.coinBalance;
}

/** If the customer's coins have lapsed, zero the balance and record it. Cheap when there is nothing to do. */
export async function expireCoinsIfDue(userId: string): Promise<void> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { coinBalance: true, coinsExpireAt: true } });
  if (!u || u.coinBalance <= 0 || !u.coinsExpireAt || u.coinsExpireAt > new Date()) return;
  await prisma.$transaction(async (tx) => {
    // Re-read inside the transaction so two requests cannot expire the same coins twice.
    const cur = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { coinBalance: true, coinsExpireAt: true } });
    if (cur.coinBalance <= 0 || !cur.coinsExpireAt || cur.coinsExpireAt > new Date()) return;
    await tx.user.update({ where: { id: userId }, data: { coinBalance: 0, coinsExpireAt: null } });
    await tx.coinTxn.create({ data: { userId, type: 'EXPIRE', coins: -cur.coinBalance, balanceAfter: 0, note: `${COIN_EXPIRY_DAYS} days without earning: coins expired` } });
  });
}

export async function deliveredOrderCount(userId: string): Promise<number> {
  return prisma.order.count({ where: { customerId: userId, status: { in: ['DELIVERED', 'PARTIALLY_DELIVERED'] } } });
}

/** The percent of an order's value this customer earns back as coins, by member level. */
export async function earnPercentFor(userId: string): Promise<number> {
  return coinLevel(await deliveredOrderCount(userId)).earnPercent;
}

function newReferralCode(): string {
  // No 0/O/1/I so a code read aloud or typed from a screenshot is not mistyped.
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  return 'SABJI' + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('').slice(0, 4);
}

async function ensureReferralCode(userId: string, current: string | null): Promise<string> {
  if (current) return current;
  for (let i = 0; i < 6; i++) {
    const code = newReferralCode();
    try {
      await prisma.user.update({ where: { id: userId }, data: { referralCode: code } });
      return code;
    } catch {
      /* code already taken: try another */
    }
  }
  throw badRequest('Could not create your referral code. Please try again.');
}

/** Everything the Coins screen shows. */
export async function coinSummary(userId: string): Promise<CoinSummary> {
  await expireCoinsIfDue(userId);
  const [user, rows, delivered, referredCount, anyOrder] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { coinBalance: true, coinsExpireAt: true, streakCount: true, lastCheckinDate: true, referralCode: true, referredById: true },
    }),
    prisma.coinTxn.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50, include: { order: { select: { orderNo: true } } } }),
    deliveredOrderCount(userId),
    prisma.user.count({ where: { referredById: userId } }),
    prisma.order.count({ where: { customerId: userId, ...PLACED_ORDERS } }),
  ]);
  const code = await ensureReferralCode(userId, user.referralCode);

  const today = todayIST();
  const checkedInToday = user.lastCheckinDate === today;
  // A streak survives if the last check-in was today or yesterday; otherwise it has already lapsed.
  const alive = user.lastCheckinDate === today || user.lastCheckinDate === addDays(today, -1);
  const count = alive ? user.streakCount : 0;
  const level = coinLevel(delivered);

  let expiresInDays: number | null = null;
  if (user.coinBalance > 0 && user.coinsExpireAt) {
    const days = Math.ceil((user.coinsExpireAt.getTime() - Date.now()) / DAY_MS);
    if (days <= COIN_EXPIRY_WARN_DAYS) expiresInDays = Math.max(0, days);
  }

  return {
    balance: user.coinBalance,
    expiresAt: user.coinBalance > 0 && user.coinsExpireAt ? user.coinsExpireAt.toISOString() : null,
    expiresInDays,
    level: { name: level.name, emoji: level.emoji, earnPercent: level.earnPercent, deliveredOrders: delivered, next: level.next },
    streak: {
      count,
      checkedInToday,
      todayReward: streakReward(checkedInToday ? count : count + 1),
      nextReward: streakReward(count + 1),
      dayInCycle: count === 0 ? 0 : ((count - 1) % STREAK_CYCLE_DAYS) + 1,
    },
    referral: {
      code,
      friendCoins: REFERRAL_FRIEND_COINS,
      referrerCoins: REFERRAL_REFERRER_COINS,
      referredCount,
      // A code can be applied once, and only before the first order.
      canApply: !user.referredById && anyOrder === 0,
    },
    history: rows.map((r) => ({
      id: r.id,
      type: r.type,
      coins: r.coins,
      balanceAfter: r.balanceAfter,
      note: r.note,
      orderNo: r.order?.orderNo ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

/** Daily check-in: coins for today, and the streak grows by one (or restarts at 1 after a missed day). */
export async function dailyCheckin(userId: string): Promise<CheckinResult> {
  await expireCoinsIfDue(userId);
  const today = todayIST();
  return prisma.$transaction(async (tx) => {
    const u = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { streakCount: true, lastCheckinDate: true } });
    if (u.lastCheckinDate === today) throw badRequest("You've already collected today's coins. Come back tomorrow!");
    const streak = u.lastCheckinDate === addDays(today, -1) ? u.streakCount + 1 : 1;
    const coins = streakReward(streak);
    // Claim the day first (conditional update) so a double tap cannot pay twice.
    const claimed = await tx.user.updateMany({ where: { id: userId, OR: [{ lastCheckinDate: null }, { lastCheckinDate: { not: today } }] }, data: { streakCount: streak, lastCheckinDate: today } });
    if (claimed.count === 0) throw badRequest("You've already collected today's coins. Come back tomorrow!");
    const weekBonus = coins > streakReward(1);
    const balance = await grantCoins(tx, userId, coins, 'BONUS', weekBonus ? `Day ${STREAK_CYCLE_DAYS} streak bonus` : `Daily check-in · day ${((streak - 1) % STREAK_CYCLE_DAYS) + 1}`);
    return { coins, streak, balance, weekBonus };
  });
}

/** Use a friend's referral code. Only once, only before the customer's first order, never your own. */
export async function applyReferral(userId: string, rawCode: string): Promise<void> {
  const code = rawCode.trim().toUpperCase();
  if (!code) throw badRequest('Enter a referral code');
  const [me, orders, referrer] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { referredById: true } }),
    prisma.order.count({ where: { customerId: userId, ...PLACED_ORDERS } }),
    prisma.user.findUnique({ where: { referralCode: code }, select: { id: true } }),
  ]);
  if (me.referredById) throw badRequest('You have already used a referral code');
  if (orders > 0) throw badRequest('Referral codes can only be used before your first order');
  if (!referrer) throw badRequest('This referral code is not valid');
  if (referrer.id === userId) throw badRequest("You can't use your own referral code");
  await prisma.user.update({ where: { id: userId }, data: { referredById: referrer.id } });
}

/** After a customer's first delivered order, pay both sides of a referral (once). */
export async function rewardReferralIfFirstDelivery(tx: Tx, customerId: string, orderId: string): Promise<void> {
  const u = await tx.user.findUnique({ where: { id: customerId }, select: { referredById: true, referralRewarded: true } });
  if (!u?.referredById || u.referralRewarded) return;
  const delivered = await tx.order.count({ where: { customerId, status: { in: ['DELIVERED', 'PARTIALLY_DELIVERED'] }, id: { not: orderId } } });
  if (delivered > 0) return;
  const claimed = await tx.user.updateMany({ where: { id: customerId, referralRewarded: false }, data: { referralRewarded: true } });
  if (claimed.count === 0) return;
  await grantCoins(tx, customerId, REFERRAL_FRIEND_COINS, 'BONUS', 'Welcome bonus: you joined with a friend\'s code', orderId);
  await grantCoins(tx, u.referredById, REFERRAL_REFERRER_COINS, 'BONUS', 'Referral bonus: your friend got their first order', orderId);
}
