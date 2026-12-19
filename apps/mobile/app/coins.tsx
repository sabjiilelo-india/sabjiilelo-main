import { useState } from 'react';
import { Share, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '@sabjiilelo/api-client';
import { COIN_EXPIRY_DAYS, COIN_MAX_REDEEM_PERCENT, STREAK_CYCLE_DAYS, STREAK_DAY_COINS, STREAK_WEEK_COINS, type CoinTxn } from '@sabjiilelo/shared';
import { api } from '../lib/api';
import { Button, Card, CoinIcon, Empty, Input, Row, Screen, Skeleton, T, colors, font } from '../components/ui';
import { toast } from '../components/toast';
import { LinearGradientFallback } from '../components/Hero';

const TYPE: Record<CoinTxn['type'], { label: string; icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  EARN: { label: 'Earned', icon: 'add-circle', color: colors.primary },
  SPEND: { label: 'Used', icon: 'remove-circle', color: colors.accent },
  REFUND: { label: 'Returned', icon: 'refresh-circle', color: '#1d6fa5' },
  BONUS: { label: 'Bonus', icon: 'sparkles', color: '#c98a00' },
  EXPIRE: { label: 'Expired', icon: 'time', color: colors.danger },
};

export default function Coins() {
  const q = useQuery({ queryKey: qk.coins, queryFn: () => api.me.coins() });
  const d = q.data;
  const qc = useQueryClient();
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
  const share = () =>
    d &&
    Share.share({ message: `Join Sabjii Le Lo for fresh vegetables at your door! Use my code ${d.referral.code} and get ${d.referral.friendCoins} coins on your first order.` }).catch(() => undefined);
  const lvl = d?.level;
  const worth = d ? (d.balance / 10).toFixed(d.balance % 10 ? 1 : 0) : '0';

  return (
    <Screen edges={[]} refreshing={q.isRefetching} onRefresh={() => q.refetch()}>
      <LinearGradientFallback style={{ borderRadius: 26, padding: 20, alignItems: 'center' }}>
        {lvl && (
          <View style={{ position: 'absolute', top: 14, right: 14, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
            <T v="tiny" style={{ color: '#fff', fontFamily: font.semibold }}>{lvl.emoji} {lvl.name} member</T>
          </View>
        )}
        <CoinIcon size={72} />
        {q.isLoading ? (
          <Skeleton width={120} height={56} style={{ marginVertical: 6 }} />
        ) : (
          <T style={{ fontFamily: font.bold, fontSize: 56, lineHeight: 64, color: '#fff' }}>{(d?.balance ?? 0).toLocaleString('en-IN')}</T>
        )}
        <T style={{ color: 'rgba(255,255,255,0.9)' }}>Sabjii Coins · worth ₹{worth} · 10 coins = ₹1</T>
      </LinearGradientFallback>

      {d?.expiresInDays != null && (
        <Card style={{ marginTop: 14, backgroundColor: '#fdecec', borderColor: '#f3c5c5' }}>
          <Row style={{ gap: 10 }}>
            <Ionicons name="time-outline" size={22} color={colors.danger} />
            <T style={{ flex: 1, color: '#8a1f1f' }}>
              Your {d.balance} coins expire {d.expiresInDays === 0 ? 'today' : `in ${d.expiresInDays} day${d.expiresInDays === 1 ? '' : 's'}`}. Use them on your next order, or earn more to extend them.
            </T>
          </Row>
        </Card>
      )}

      {d && (
        <Card style={{ marginTop: 14 }}>
          <Row style={{ justifyContent: 'space-between', marginBottom: 10 }}>
            <T v="h3">🔥 Daily streak</T>
            <T style={{ fontFamily: font.bold, color: colors.accent }}>{d.streak.count} day{d.streak.count === 1 ? '' : 's'}</T>
          </Row>
          <Row style={{ gap: 6, marginBottom: 12 }}>
            {Array.from({ length: STREAK_CYCLE_DAYS }, (_, i) => {
              const day = i + 1;
              const done = d.streak.dayInCycle >= day;
              const big = day === STREAK_CYCLE_DAYS;
              return (
                <View
                  key={day}
                  style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 12, backgroundColor: done ? '#f5b021' : big ? '#fff3d6' : colors.cream, borderWidth: big && !done ? 1 : 0, borderColor: '#f5b021' }}
                >
                  {done ? <Ionicons name="checkmark" size={16} color="#fff" /> : big ? <Ionicons name="gift" size={16} color="#8a5a00" /> : <CoinIcon size={18} />}
                  <T v="tiny" style={{ color: done ? '#fff' : big ? '#8a5a00' : colors.muted, fontFamily: font.semibold }}>
                    {big ? STREAK_WEEK_COINS : `+${STREAK_DAY_COINS}`}
                  </T>
                </View>
              );
            })}
          </Row>
          <Button
            title={d.streak.checkedInToday ? `Collected! Tomorrow: +${d.streak.nextReward} coins` : `Collect +${d.streak.todayReward} coins today`}
            disabled={d.streak.checkedInToday}
            loading={checkin.isPending}
            onPress={() => checkin.mutate()}
          />
          <T v="tiny" style={{ textAlign: 'center', marginTop: 8 }}>
            Come back every day. Miss a day and the streak starts over. Day {STREAK_CYCLE_DAYS} pays {STREAK_WEEK_COINS} coins!
          </T>
        </Card>
      )}

      {d && lvl && (
        <Card style={{ marginTop: 14 }}>
          <T v="h3">{lvl.emoji} {lvl.name} level · {lvl.earnPercent}% back</T>
          {lvl.next ? (
            <>
              <T style={{ marginTop: 4, color: colors.ink }}>
                {lvl.next.ordersToGo} more order{lvl.next.ordersToGo === 1 ? '' : 's'} to reach {lvl.next.emoji} {lvl.next.name} and earn {lvl.next.earnPercent}% back.
              </T>
              <View style={{ height: 10, borderRadius: 999, backgroundColor: colors.cream, marginTop: 10, overflow: 'hidden' }}>
                <View style={{ height: 10, borderRadius: 999, backgroundColor: '#f5b021', width: `${Math.min(100, Math.max(6, Math.round((lvl.deliveredOrders / (lvl.deliveredOrders + lvl.next.ordersToGo)) * 100)))}%` }} />
              </View>
            </>
          ) : (
            <T style={{ marginTop: 4 }}>You're at the top level. Enjoy the best coin rate on every order.</T>
          )}
        </Card>
      )}

      {d && (
        <Card style={{ marginTop: 14 }}>
          <T v="h3">🎁 Refer & earn {d.referral.referrerCoins} coins</T>
          <T style={{ marginTop: 4, color: colors.ink }}>
            When your friend's first order is delivered, they get {d.referral.friendCoins} coins and you get {d.referral.referrerCoins} coins.
            {d.referral.referredCount > 0 ? ` You've invited ${d.referral.referredCount} friend${d.referral.referredCount === 1 ? '' : 's'}.` : ''}
          </T>
          <View style={{ marginVertical: 12, paddingVertical: 12, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: '#f5b021', backgroundColor: '#fff8e6', alignItems: 'center' }}>
            <T style={{ fontFamily: font.bold, fontSize: 22, letterSpacing: 4, color: '#8a5a00' }} selectable>
              {d.referral.code}
            </T>
          </View>
          <Button title="Share with friends" icon="share-social" onPress={share} />
          {d.referral.canApply && (
            <View style={{ marginTop: 14 }}>
              <T style={{ fontFamily: font.medium, color: colors.ink, marginBottom: 6 }}>Got a friend's code?</T>
              <Input placeholder="Enter code" autoCapitalize="characters" maxLength={20} value={code} onChangeText={(t) => setCode(t.toUpperCase())} />
              <Button title="Apply code" variant="secondary" loading={apply.isPending} disabled={code.trim().length < 3} onPress={() => apply.mutate()} />
            </View>
          )}
        </Card>
      )}

      <Card style={{ marginTop: 14 }}>
        <T v="h3" style={{ marginBottom: 8 }}>
          How it works
        </T>
        {[
          { icon: 'bag-check-outline' as const, text: 'Earn 2% to 4% back as coins on every delivered order. The more you order, the higher your level.' },
          { icon: 'pricetag-outline' as const, text: `Use coins at checkout to pay up to ${COIN_MAX_REDEEM_PERCENT}% of a bill.` },
          { icon: 'cash-outline' as const, text: '10 coins = ₹1 off.' },
          { icon: 'time-outline' as const, text: `Coins last ${COIN_EXPIRY_DAYS} days after you last earn some. Every check-in or order keeps them alive.` },
          { icon: 'refresh-outline' as const, text: 'Coins you use come back if you cancel the order.' },
        ].map((r) => (
          <Row key={r.text} style={{ gap: 10, paddingVertical: 6 }}>
            <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: '#fff3d6', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={r.icon} size={18} color="#8a5a00" />
            </View>
            <T style={{ flex: 1, color: colors.ink }}>{r.text}</T>
          </Row>
        ))}
      </Card>

      <T v="h3" style={{ marginTop: 18, marginBottom: 8 }}>
        History
      </T>
      {q.isLoading ? (
        <View style={{ gap: 10 }}>
          <Skeleton height={60} radius={16} />
          <Skeleton height={60} radius={16} />
        </View>
      ) : !d?.history.length ? (
        <Empty
          title="No coins yet"
          text="Get your first order delivered to start earning."
          action={<Button title="Start shopping" onPress={() => router.navigate('/(customer)')} />}
        />
      ) : (
        <Card style={{ padding: 0 }}>
          {d.history.map((h, i) => {
            const t = TYPE[h.type];
            return (
              <Row key={h.id} style={{ padding: 12, gap: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
                <Ionicons name={t.icon} size={26} color={t.color} />
                <View style={{ flex: 1 }}>
                  <T style={{ fontFamily: font.medium, color: colors.ink }} numberOfLines={1}>
                    {h.note ?? t.label}
                  </T>
                  <T v="tiny">
                    {new Date(h.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    {h.orderNo ? ` · #${h.orderNo}` : ''}
                  </T>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T style={{ fontFamily: font.bold, color: h.coins >= 0 ? colors.primary : colors.accent }}>
                    {h.coins >= 0 ? '+' : ''}
                    {h.coins}
                  </T>
                  <T v="tiny">Balance {h.balanceAfter}</T>
                </View>
              </Row>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}
