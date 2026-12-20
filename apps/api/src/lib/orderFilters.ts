import type { Prisma } from '@prisma/client';

/**
 * Leaves out online orders that were abandoned before payment (auto-expired, gateway down, or dropped by the
 * customer). They were never placed, so they must not count as orders or as cancelled orders anywhere.
 * A payment that arrives late keeps the order visible, so its refund can be followed.
 */
export const PLACED_ORDERS: Prisma.OrderWhereInput = {
  OR: [
    { paymentMode: { not: 'RAZORPAY' } },
    { status: { not: 'CANCELLED' } },
    { placedAt: { not: null } },
    { paymentStatus: { in: ['PAID', 'PARTIALLY_REFUNDED', 'REFUNDED'] } },
  ],
};
