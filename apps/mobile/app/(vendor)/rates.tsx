import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '@sabjiilelo/api-client';
import { addDays, formatDateLabel, rateUnitLabel, todayIST } from '@sabjiilelo/shared';
import { api } from '../../lib/api';
import { Button, Card, Chip, Loader, Row, Screen, T, colors, font } from '../../components/ui';
import { toast } from '../../components/toast';

export default function Rates() {
  const today = todayIST();
  const [day, setDay] = useState<0 | 1>(0);
  const date = addDays(today, day);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: qk.vendorRates(date), queryFn: () => api.vendor.rates(date) });
  // Unsaved edits are kept per date, so switching Today/Tomorrow does not lose them.
  const [allEdits, setAllEdits] = useState<Record<string, Record<string, string>>>({});
  const edits = allEdits[date] ?? {};
  const setEdit = (itemId: string, value: string) => setAllEdits((s) => ({ ...s, [date]: { ...(s[date] ?? {}), [itemId]: value } }));
  const savedRate = (itemId: string) => q.data?.rates.find((r) => r.itemId === itemId)?.ratePaise ?? null;
  useEffect(() => {
    // Fresh data from the server after a save: drop that day's edits.
    setAllEdits((s) => ({ ...s, [date]: {} }));
  }, [q.dataUpdatedAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = useMutation({
    mutationFn: () =>
      api.vendor.saveRates({
        date,
        rates: Object.entries(edits).flatMap(([itemId, v]): { itemId: string; ratePaise: number | null }[] => {
          if (Number(v) > 0) return [{ itemId, ratePaise: Math.round(Number(v) * 100) }];
          // Emptied a rate that was already saved: clear it.
          return v.trim() === '' && savedRate(itemId) != null ? [{ itemId, ratePaise: null }] : [];
        }),
      }),
    onSuccess: (r) => {
      toast(`${r.saved} rates saved`);
      qc.invalidateQueries({ queryKey: qk.vendorRates(date) });
    },
    onError: (e) => toast((e as Error).message),
  });
  if (q.isLoading) return <Loader />;
  return (
    <View style={{ flex: 1 }}>
      <Screen edges={[]} refreshing={q.isRefetching} onRefresh={() => q.refetch()} style={{ paddingBottom: 100 }}>
        <Row style={{ gap: 8, marginBottom: 10 }}>
          <Chip label="Today" active={day === 0} onPress={() => setDay(0)} />
          <Chip label="Tomorrow" active={day === 1} onPress={() => setDay(1)} />
          <T v="small" style={{ marginLeft: 4 }}>
            {formatDateLabel(date)}
          </T>
        </Row>
        <T v="small" style={{ marginBottom: 12 }}>
          Quote your mandi price. The store picks the best rates when ordering.
        </T>
        <Card style={{ padding: 0 }}>
          {q.data?.rates.map((r, i) => (
            <Row key={r.itemId} style={{ paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line, gap: 10 }}>
              <T style={{ flex: 1, color: colors.ink, fontFamily: font.medium }}>{r.name}</T>
              <T v="small">₹</T>
              <TextInput
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={colors.muted}
                value={edits[r.itemId] ?? (r.ratePaise != null ? String(r.ratePaise / 100) : '')}
                onChangeText={(t) => setEdit(r.itemId, t)}
                style={{ width: 80, height: 40, borderWidth: 1, borderColor: edits[r.itemId] !== undefined ? colors.primary : colors.line, borderRadius: 10, paddingHorizontal: 10, fontFamily: font.semibold, color: colors.ink, backgroundColor: '#fff' }}
              />
              <T v="tiny" style={{ width: 44 }}>
                /{rateUnitLabel(r.unitType)}
              </T>
            </Row>
          ))}
        </Card>
      </Screen>
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 16 }}>
        <Button title={`Save ${Object.keys(edits).length || ''} rates`} size="lg" disabled={!Object.keys(edits).length} loading={save.isPending} onPress={() => save.mutate()} />
      </View>
    </View>
  );
}
