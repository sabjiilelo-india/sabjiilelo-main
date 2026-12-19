import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight, Check, Clock, Copy, Flame, Gift, RotateCcw, Share2, Sparkles, Timer } from 'lucide-react';
import { qk } from '@sabjiilelo/api-client';
import { COIN_EXPIRY_DAYS, COIN_LEVELS, COIN_MAX_REDEEM_PERCENT, STREAK_CYCLE_DAYS, STREAK_DAY_COINS, STREAK_WEEK_COINS } from '@sabjiilelo/shared';
import { api } from '../../lib/api';
import { Button, Card, EmptyState, ErrorState, Input, Skeleton } from '../../components/ui';
import { toast } from '../../components/toast';
import { CoinIcon } from '../../components/CoinIcon';
import { AccountShell } from './Account';

const TYPE_UI = {
  EARN: { icon: ArrowDownLeft, label: 'Earned', tone: 'bg-light-green text-primary' },
  BONUS: { icon: Sparkles, label: 'Bonus', tone: 'bg-amber-100 text-amber-700' },
  SPEND: { icon: ArrowUpRight, label: 'Used', tone: 'bg-accent/15 text-[#c25a14]' },
  REFUND: { icon: RotateCcw, label: 'Returned', tone: 'bg-sky-100 text-sky-700' },
  EXPIRE: { icon: Timer, label: 'Expired', tone: 'bg-red-100 text-red-700' },
} as const;

export function CoinsPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: qk.coins, queryFn: () => api.me.coins() });
  const d = q.data;
  const [code, setCode] = useState('');

  const checkin = useMutation({
    mutationFn: () => api.me.coinCheckin(),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: qk.coins });
      toast.success(r.weekBonus ? `+${r.coins} coins! Week bonus` : `+${r.coins} coins`, `${r.streak}-day streak. Come back tomorrow for more!`);
    },
    onError: (e) => toast.error("Couldn't collect coins", (e as Error).message),
  });
  const apply = useMutation({
    mutationFn: () => api.me.applyReferral(code),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.coins });
      setCode('');
      toast.success('Code applied', 'You and your friend get coins after your first delivered order.');
    },
    onError: (e) => toast.error('Could not use this code', (e as Error).message),
  });

  const shareText = d ? `Join Sabjii Le Lo for fresh vegetables at your door! Use my code ${d.referral.code} and get ${d.referral.friendCoins} coins on your first order.` : '';
  async function share() {
    if (!d) return;
    if (navigator.share) return navigator.share({ text: shareText }).catch(() => undefined);
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener');
  }

  const lvl = d?.level;
  const nextLvl = lvl?.next;
  const lvlStart = COIN_LEVELS.find((l) => l.name === lvl?.name)?.minOrders ?? 0;
  const lvlPct = nextLvl && lvl ? Math.min(100, Math.round(((lvl.deliveredOrders - lvlStart) / (lvl.deliveredOrders - lvlStart + nextLvl.ordersToGo)) * 100)) : 100;

  return (
    <AccountShell title="Sabjii Coins">
      <div className="max-w-xl space-y-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-400 to-accent p-6 text-white shadow-card">
          <CoinIcon size={150} className="absolute -right-6 -top-6 opacity-30" />
          <div className="relative">
            <div className="flex items-center justify-between text-sm font-medium text-white/90">
              <span>Your coins</span>
              {lvl && <span className="rounded-full bg-white/25 px-3 py-1 text-xs font-semibold">{lvl.emoji} {lvl.name} member</span>}
            </div>
            {q.isLoading ? <Skeleton className="mt-2 h-14 w-32 bg-white/30" /> : <div className="mt-1 text-6xl font-extrabold leading-none tracking-tight">{(d?.balance ?? 0).toLocaleString('en-IN')}</div>}
            <div className="mt-2 text-sm text-white/90">10 coins = ₹1 off your bill{d && d.balance > 0 ? ` · worth ₹${(d.balance / 10).toFixed(d.balance % 10 ? 1 : 0)}` : ''}</div>
          </div>
        </div>

        {d?.expiresInDays != null && (
          <div className="flex items-center gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-800 ring-1 ring-red-200">
            <Clock size={20} className="shrink-0" />
            <span>
              Your <b>{d.balance} coins</b> expire {d.expiresInDays === 0 ? 'today' : `in ${d.expiresInDays} day${d.expiresInDays === 1 ? '' : 's'}`}. Use them on your next order, or earn more to extend them.
            </span>
          </div>
        )}

        {d && (
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base">
                <Flame size={18} className="text-accent" /> Daily streak
              </h2>
              <span className="text-sm font-semibold text-accent">{d.streak.count} day{d.streak.count === 1 ? '' : 's'}</span>
            </div>
            <div className="mb-4 grid grid-cols-7 gap-1.5">
              {Array.from({ length: STREAK_CYCLE_DAYS }, (_, i) => {
                const day = i + 1;
                const done = d.streak.dayInCycle >= day;
                const big = day === STREAK_CYCLE_DAYS;
                return (
                  <div key={day} className={`flex flex-col items-center rounded-xl py-2 text-[11px] font-semibold ${done ? 'bg-amber-400 text-white' : big ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-300' : 'bg-cream text-muted'}`}>
                    {done ? <Check size={16} /> : big ? <Gift size={16} /> : <CoinIcon size={20} />}
                    <span className="mt-0.5">{big ? STREAK_WEEK_COINS : `+${STREAK_DAY_COINS}`}</span>
                  </div>
                );
              })}
            </div>
            <Button className="w-full" loading={checkin.isPending} disabled={d.streak.checkedInToday} onClick={() => checkin.mutate()}>
              {d.streak.checkedInToday ? `Collected! Tomorrow: +${d.streak.nextReward} coins` : `Collect +${d.streak.todayReward} coins today`}
            </Button>
            <p className="mt-2 text-center text-xs text-muted">Come back every day. Miss a day and the streak starts over. Day {STREAK_CYCLE_DAYS} pays {STREAK_WEEK_COINS} coins!</p>
          </Card>
        )}

        {d && lvl && (
          <Card className="p-5">
            <h2 className="mb-1 text-base">{lvl.emoji} {lvl.name} level · {lvl.earnPercent}% back</h2>
            {nextLvl ? (
              <>
                <p className="text-sm text-body">
                  <b>{nextLvl.ordersToGo} more order{nextLvl.ordersToGo === 1 ? '' : 's'}</b> to reach {nextLvl.emoji} {nextLvl.name} and earn <b>{nextLvl.earnPercent}% back</b>.
                </p>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-cream">
                  <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-accent transition-all" style={{ width: `${lvlPct}%` }} />
                </div>
              </>
            ) : (
              <p className="text-sm text-body">You're at the top level. Enjoy the best coin rate on every order.</p>
            )}
          </Card>
        )}

        {d && (
          <Card className="p-5">
            <h2 className="mb-1 flex items-center gap-2 text-base">
              <Gift size={18} className="text-primary" /> Refer & earn {d.referral.referrerCoins} coins
            </h2>
            <p className="text-sm text-body">
              Invite a friend. When their first order is delivered, <b>they get {d.referral.friendCoins} coins</b> and <b>you get {d.referral.referrerCoins} coins</b>.
              {d.referral.referredCount > 0 && <> You've invited {d.referral.referredCount} friend{d.referral.referredCount === 1 ? '' : 's'}.</>}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <div className="flex-1 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-lg font-bold tracking-widest text-amber-800">{d.referral.code}</div>
              <Button variant="secondary" icon={<Copy size={16} />} onClick={() => navigator.clipboard?.writeText(d.referral.code).then(() => toast.success('Code copied'))}>
                Copy
              </Button>
              <Button icon={<Share2 size={16} />} onClick={share}>
                Share
              </Button>
            </div>
            {d.referral.canApply && (
              <div className="mt-4 border-t border-line/70 pt-4">
                <div className="mb-1.5 text-sm font-medium text-ink">Got a friend's code?</div>
                <div className="flex gap-2">
                  <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Enter code" maxLength={20} />
                  <Button variant="secondary" loading={apply.isPending} disabled={code.trim().length < 3} onClick={() => apply.mutate()}>
                    Apply
                  </Button>
                </div>
              </div>
            )}
          </Card>
        )}

        <Card className="p-5">
          <h2 className="mb-3 text-base">How it works</h2>
          <ul className="space-y-2.5 text-sm text-body">
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-light-green text-xs font-bold text-primary">1</span>
              <span>
                Earn <b>2% to 4% back in coins</b> on every delivered order. The more you order, the higher your level.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-light-green text-xs font-bold text-primary">2</span>
              <span>
                Use coins at checkout to pay up to <b>{COIN_MAX_REDEEM_PERCENT}% of your bill</b>.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-light-green text-xs font-bold text-primary">3</span>
              <span>Coins last {COIN_EXPIRY_DAYS} days after you last earn some. Every check-in or order keeps them alive.</span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-light-green text-xs font-bold text-primary">4</span>
              <span>If you cancel an order, the coins you used come straight back.</span>
            </li>
          </ul>
        </Card>

        <Card className="p-5">
          <h2 className="mb-2 text-base">History</h2>
          {q.error ? (
            <ErrorState error={q.error} onRetry={() => q.refetch()} />
          ) : q.isLoading ? (
            <Skeleton className="h-24" />
          ) : !q.data?.history.length ? (
            <EmptyState
              icon="/icons/basket.webp"
              title="No coins yet"
              text="Place your first order and you will start earning Sabjii Coins."
              action={
                <Link to="/" className="text-sm font-semibold text-primary">
                  Start shopping
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-line/70">
              {q.data.history.map((h) => {
                const ui = TYPE_UI[h.type];
                const Icon = ui.icon;
                return (
                  <li key={h.id} className="flex items-center gap-3 py-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${ui.tone}`}>
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-ink">{h.note ?? ui.label}</span>
                      <span className="block text-xs text-muted">{new Date(h.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </span>
                    <span className="text-right">
                      <span className={`block text-sm font-bold ${h.coins > 0 ? 'text-primary' : 'text-[#c25a14]'}`}>{h.coins > 0 ? `+${h.coins}` : h.coins}</span>
                      <span className="block text-[11px] text-muted">Balance {h.balanceAfter}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </AccountShell>
  );
}
