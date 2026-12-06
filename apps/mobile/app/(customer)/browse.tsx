import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, useWindowDimensions, View, type TextInputInstance } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { qk } from '@sabjiilelo/api-client';
import { api } from '../../lib/api';
import { useShop } from '../../lib/shop';
import { CartBar } from '../../components/CartBar';
import { ProductGrid } from '../../components/ProductCard';
import { Chip, Empty, Screen, SkeletonGrid, T, colors, font } from '../../components/ui';

export default function Browse() {
  const { width } = useWindowDimensions();
  const { area } = useShop();
  const [q, setQ] = useState('');
  // Opened from the home search box: put the cursor in the field right away so suggestions appear as you type.
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const inputRef = useRef<TextInputInstance>(null);
  useEffect(() => {
    if (focus) setTimeout(() => inputRef.current?.focus(), 150);
  }, [focus]);
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const home = useQuery({ queryKey: qk.catalogHome(area?.id ?? ''), queryFn: () => api.catalog.home(area!.id), enabled: !!area });
  const params = { q: q.trim() || undefined, categoryId };
  const items = useQuery({ queryKey: qk.catalogItems(area?.id ?? '', params), queryFn: () => api.catalog.items(area!.id, params), enabled: !!area });

  // Type-ahead suggestions: wait ~200 ms after the last keystroke, then ask the server.
  const [focused, setFocused] = useState(false);
  const [typed, setTyped] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setTyped(q.trim()), 200);
    return () => clearTimeout(t);
  }, [q]);
  const suggest = useQuery({
    queryKey: ['catalog', 'suggest', area?.id ?? '', typed],
    queryFn: () => api.catalog.suggest(area!.id, typed),
    enabled: !!area && typed.length >= 1,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
  const suggestions = focused && q.trim() ? suggest.data?.suggestions ?? [] : [];

  return (
    <View style={{ flex: 1 }}>
      <Screen edges={[]} refreshing={items.isRefetching} onRefresh={() => items.refetch()} style={{ paddingBottom: 100 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 16, height: 46, borderWidth: 1, borderColor: colors.line }}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            ref={inputRef}
            value={q}
            onChangeText={setQ}
            placeholder="Search vegetables & fruits"
            placeholderTextColor={colors.muted}
            style={{ flex: 1, fontFamily: font.regular, fontSize: 15, color: colors.ink }}
            returnKeyType="search"
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            onSubmitEditing={() => setFocused(false)}
            autoCorrect={false}
          />
          {!!q && (
            <Pressable hitSlop={8} onPress={() => setQ('')}>
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          )}
        </View>
        {suggestions.length > 0 && (
          <View style={{ backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: colors.line, marginTop: 6, overflow: 'hidden' }}>
            {suggestions.map((s, i) => (
              <Pressable
                key={s.id}
                onPress={() => {
                  setFocused(false);
                  router.push(`/item/${s.id}`);
                }}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line, backgroundColor: pressed ? colors.cream : '#fff' })}
              >
                <Ionicons name="search" size={15} color={colors.muted} />
                <T style={{ flex: 1, color: colors.ink }} numberOfLines={1}>
                  {s.name}
                </T>
                <Ionicons name="arrow-up-outline" size={15} color={colors.muted} style={{ transform: [{ rotate: '-45deg' }] }} />
              </Pressable>
            ))}
          </View>
        )}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 12 }}>
          <Chip label="All" active={!categoryId} onPress={() => setCategoryId(undefined)} />
          {home.data?.categories.map((c) => (
            <Chip key={c.id} label={c.name} active={categoryId === c.id} onPress={() => setCategoryId(c.id)} />
          ))}
        </ScrollView>
        {items.isLoading ? (
          <SkeletonGrid width={width} rows={2} />
        ) : items.data?.items.length ? (
          <ProductGrid items={items.data.items} width={width} />
        ) : (
          <Empty image={require('../../assets/basket.webp')} title="No matches" text="Try 'aloo', 'tamatar' or 'seb'." />
        )}
      </Screen>
      <CartBar />
    </View>
  );
}
