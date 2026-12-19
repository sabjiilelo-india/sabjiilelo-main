import { useQuery } from '@tanstack/react-query';
import { qk } from '@sabjiilelo/api-client';
import { api } from './api';
import { useAuth } from './auth';

/** The signed-in customer's Sabjii Coins balance and daily streak (0 while loading or for staff). */
export function useCoins() {
  const { user } = useAuth();
  const q = useQuery({ queryKey: qk.coins, queryFn: () => api.me.coins(), enabled: user?.role === 'CUSTOMER', staleTime: 60_000 });
  return {
    balance: q.data?.balance ?? 0,
    streak: q.data?.streak.count ?? 0,
    /** False until today's check-in is collected, so the flame can look unlit. */
    streakLit: q.data?.streak.checkedInToday ?? false,
    isLoading: q.isLoading,
  };
}
