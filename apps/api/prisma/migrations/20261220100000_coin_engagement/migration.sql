-- Coins are now 10x bigger numbers: 10 coins = Rs 1 (was 1 coin = Rs 1). Existing balances and history keep their rupee value.
-- Order.coinDiscountPaise is already in paise, so it does not change.
UPDATE "User" SET "coinBalance" = "coinBalance" * 10;
UPDATE "CoinTxn" SET "coins" = "coins" * 10, "balanceAfter" = "balanceAfter" * 10;
UPDATE "Order" SET "coinsUsed" = "coinsUsed" * 10, "coinsEarned" = "coinsEarned" * 10;

-- AlterEnum
ALTER TYPE "CoinTxnType" ADD VALUE 'BONUS';
ALTER TYPE "CoinTxnType" ADD VALUE 'EXPIRE';

-- AlterTable
ALTER TABLE "User" ADD COLUMN "coinsExpireAt" TIMESTAMP(3),
ADD COLUMN "streakCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "lastCheckinDate" TEXT,
ADD COLUMN "referralCode" TEXT,
ADD COLUMN "referredById" TEXT,
ADD COLUMN "referralRewarded" BOOLEAN NOT NULL DEFAULT false;

-- Customers who already hold coins get a fresh expiry window, so nobody loses coins on day one.
UPDATE "User" SET "coinsExpireAt" = NOW() + INTERVAL '30 days' WHERE "coinBalance" > 0;

-- CreateIndex
CREATE UNIQUE INDEX "User_referralCode_key" ON "User"("referralCode");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_referredById_fkey" FOREIGN KEY ("referredById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
