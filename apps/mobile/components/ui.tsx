import { forwardRef, useEffect, useRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '@sabjiilelo/theme';
import { ORDER_STATUS_LABEL, produceEmoji, produceTile, type OrderStatus } from '@sabjiilelo/shared';

export { colors };

export const font = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
  script: 'Caveat_700Bold',
};

type Variant = 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'tiny' | 'script' | 'label';
const textStyles: Record<Variant, TextStyle> = {
  h1: { fontFamily: font.bold, fontSize: 24, color: colors.ink },
  h2: { fontFamily: font.semibold, fontSize: 19, color: colors.ink },
  h3: { fontFamily: font.semibold, fontSize: 16, color: colors.ink },
  body: { fontFamily: font.regular, fontSize: 14, color: colors.body },
  small: { fontFamily: font.regular, fontSize: 12.5, color: colors.muted },
  tiny: { fontFamily: font.medium, fontSize: 11, color: colors.muted },
  script: { fontFamily: font.script, fontSize: 26, color: colors.primary },
  label: { fontFamily: font.medium, fontSize: 12, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
};

export function T({ v = 'body', style, ...rest }: TextProps & { v?: Variant }) {
  return <Text style={[textStyles[v], style]} {...rest} />;
}

export function Screen({
  children,
  scroll = true,
  refreshing,
  onRefresh,
  style,
  padded = true,
  edges = ['top'],
}: {
  children: ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  edges?: ('top' | 'bottom')[];
}) {
  const inner = padded ? { padding: 16, paddingBottom: 32 } : undefined;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cream }} edges={edges}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[inner, style]}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, inner, style]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

type BtnVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'accent';
const btn: Record<BtnVariant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.primary, fg: '#fff' },
  accent: { bg: colors.accent, fg: '#fff' },
  secondary: { bg: colors['light-green'], fg: colors.primary },
  outline: { bg: '#fff', fg: colors.ink, border: colors.line },
  ghost: { bg: 'transparent', fg: colors.body },
  danger: { bg: colors.danger, fg: '#fff' },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  icon,
  size = 'md',
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: BtnVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
}) {
  const c = btn[variant];
  const h = size === 'sm' ? 36 : size === 'lg' ? 54 : 46;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          height: h,
          paddingHorizontal: size === 'sm' ? 12 : 18,
          borderRadius: radius.md,
          backgroundColor: c.bg,
          borderWidth: c.border ? 1 : 0,
          borderColor: c.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={c.fg} /> : icon ? <Ionicons name={icon} size={size === 'sm' ? 16 : 18} color={c.fg} /> : null}
      <Text style={{ color: c.fg, fontFamily: font.semibold, fontSize: size === 'sm' ? 13 : size === 'lg' ? 16 : 15 }}>{title}</Text>
    </Pressable>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const base = [s.card, style];
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [...base, pressed && { opacity: 0.9 }]}>
        {children}
      </Pressable>
    );
  }
  return <View style={base}>{children}</View>;
}

export const Input = forwardRef<TextInputInstance, TextInputProps & { label?: string; error?: string | null }>(function Input({ label, error, style, ...rest }, ref) {
  return (
    <View style={{ marginBottom: 12 }}>
      {label && <T v="label" style={{ marginBottom: 6 }}>{label}</T>}
      <TextInput ref={ref} placeholderTextColor={colors.muted} style={[s.input, style]} {...rest} />
      {error ? <T v="small" style={{ color: colors.danger, marginTop: 4 }}>{error}</T> : null}
    </View>
  );
});

type Tone = 'green' | 'orange' | 'red' | 'gray' | 'blue' | 'yellow';
const tones: Record<Tone, [string, string]> = {
  green: [colors['light-green'], colors.primary],
  orange: ['#ffe9d9', '#c25a14'],
  red: ['#fbe3e3', colors.danger],
  gray: [colors.beige, colors.muted],
  blue: ['#e0f0fb', '#1d6fa5'],
  yellow: ['#fdf1d0', '#a5750a'],
};

export function Badge({ label, tone = 'gray' }: { label: string; tone?: Tone }) {
  const [bg, fg] = tones[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text style={{ color: fg, fontFamily: font.medium, fontSize: 11 }}>{label}</Text>
    </View>
  );
}

const STATUS_TONE: Record<OrderStatus, Tone> = {
  PAYMENT_PENDING: 'yellow',
  PLACED: 'blue',
  CONFIRMED: 'blue',
  PACKING: 'orange',
  PACKED: 'orange',
  ASSIGNED: 'orange',
  OUT_FOR_DELIVERY: 'orange',
  ARRIVED: 'orange',
  DELIVERED: 'green',
  PARTIALLY_DELIVERED: 'green',
  CANCELLED: 'red',
};
export const StatusBadge = ({ status }: { status: OrderStatus }) => <Badge label={ORDER_STATUS_LABEL[status]} tone={STATUS_TONE[status]} />;

/** Soft pulsing placeholder shown while content loads. */
export function Skeleton({ width, height, radius: r = 12, style }: { width?: number | `${number}%`; height: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const opacity = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.55, duration: 750, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View style={[{ width: width ?? '100%', height, borderRadius: r, backgroundColor: colors.beige, opacity }, style]} />;
}

/** Placeholder for a two-column product grid. */
export function SkeletonGrid({ width, rows = 2 }: { width: number; rows?: number }) {
  const cardW = (width - 16 * 2 - 12) / 2;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {Array.from({ length: rows * 2 }).map((_, i) => (
        <View key={i} style={[s.card, { width: cardW, padding: 8 }]}>
          <Skeleton height={(cardW - 16) * 0.78} radius={14} />
          <Skeleton height={12} width="60%" style={{ marginTop: 10 }} />
          <Skeleton height={14} style={{ marginTop: 8 }} />
          <Skeleton height={34} width="50%" style={{ marginTop: 12 }} />
        </View>
      ))}
    </View>
  );
}

/** Placeholder rows for a list of cards (orders, notifications). */
export function SkeletonList({ count = 4, height = 76 }: { count?: number; height?: number }) {
  return (
    <View style={{ gap: 10 }}>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} height={height} radius={radius.lg} />
      ))}
    </View>
  );
}

/** The Sabjii coin artwork. */
export function CoinIcon({ size = 24 }: { size?: number }) {
  return <Image source={require('../assets/coin.webp')} style={{ width: size, height: size }} contentFit="contain" />;
}

/** A number with a solid dark outline (copies offset in 8 directions under the white text), so it stays readable on any artwork. */
function OutlinedCount({ children, outline }: { children: string | number; outline: string }) {
  const base = { fontFamily: font.bold, fontSize: 13, lineHeight: 16, textAlign: 'center' as const };
  const d = 1.2;
  const offsets = [[-d, 0], [d, 0], [0, -d], [0, d], [-d, -d], [d, -d], [-d, d], [d, d]];
  return (
    <View style={{ position: 'absolute', bottom: -3, left: -8, right: -8, alignItems: 'center' }} pointerEvents="none">
      {offsets.map(([x, y], i) => (
        <Text key={i} style={[base, { position: 'absolute', color: outline, transform: [{ translateX: x! }, { translateY: y! }] }]}>
          {children}
        </Text>
      ))}
      <Text style={[base, { color: '#fff' }]}>{children}</Text>
    </View>
  );
}

/** The notification bell artwork. */
export function BellIcon({ size = 26 }: { size?: number }) {
  return <Image source={require('../assets/bell.webp')} style={{ width: size, height: size }} contentFit="contain" />;
}

/** The streak flame artwork. */
export function StreakIcon({ size = 24 }: { size?: number }) {
  return <Image source={require('../assets/streak.webp')} style={{ width: size, height: size }} contentFit="contain" />;
}

/** Daily streak: a flame the size of the bell icon, with the day count over its lower edge. Dim until today's coins are collected. */
export function StreakChip({ days, lit, onPress }: { days: number; lit?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityLabel={`${days} day streak`}
      style={({ pressed }) => ({ alignSelf: 'flex-start', alignItems: 'center', width: 30, height: 34, opacity: pressed ? 0.8 : 1 })}
    >
      <View style={{ opacity: lit ? 1 : 0.55 }}>
        <StreakIcon size={24} />
      </View>
      <OutlinedCount outline="#7a1f00">{days}</OutlinedCount>
    </Pressable>
  );
}

/** Sabjii Coins balance: a coin the size of the bell icon, with its count over the coin's lower edge. */
export function CoinChip({ coins, onPress, light }: { coins: number; onPress?: () => void; light?: boolean }) {
  const label = coins > 9999 ? `${Math.floor(coins / 1000)}k` : String(coins);
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityLabel={`${coins} Sabjii Coins`}
      style={({ pressed }) => ({ alignSelf: 'flex-start', alignItems: 'center', width: 30, height: 34, opacity: pressed ? 0.8 : 1 })}
    >
      <CoinIcon size={24} />
      <OutlinedCount outline="#5a3a00">{label}</OutlinedCount>
    </Pressable>
  );
}

export function Loader() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

export function Empty({ title, text, image = require('../assets/leaf.webp'), action }: { title: string; text?: string; image?: number; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', padding: 32 }}>
      <Image source={image} style={{ width: 90, height: 90, marginBottom: 12 }} contentFit="contain" />
      <T v="h3" style={{ textAlign: 'center' }}>{title}</T>
      {text && <T v="small" style={{ textAlign: 'center', marginTop: 4 }}>{text}</T>}
      {action && <View style={{ marginTop: 16 }}>{action}</View>}
    </View>
  );
}

export function ProduceImage({ uri, name, size, style }: { uri?: string | null; name: string; size: number; style?: StyleProp<ViewStyle> }) {
  if (uri) return <Image source={{ uri }} style={[{ width: size, height: size, borderRadius: radius.md }, style as object]} contentFit="cover" transition={150} />;
  return (
    <View style={[{ width: size, height: size, borderRadius: radius.md, backgroundColor: produceTile(name), alignItems: 'center', justifyContent: 'center' }, style]}>
      <Text style={{ fontSize: size * 0.5 }}>{produceEmoji(name)}</Text>
    </View>
  );
}

export function Stepper({ qty, onChange, max = 50, small, mini }: { qty: number; onChange: (q: number) => void; max?: number; small?: boolean; mini?: boolean }) {
  const h = mini ? 26 : small ? 32 : 40;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: radius.md, height: h, width: mini ? 56 : small ? 84 : 112, justifyContent: 'space-between' }}>
      <Pressable hitSlop={8} onPress={() => onChange(qty - 1)} style={{ width: mini ? 18 : 28, alignItems: 'center' }}>
        <Ionicons name="remove" size={mini ? 15 : 18} color="#fff" />
      </Pressable>
      <Text style={{ color: '#fff', fontFamily: font.semibold }}>{qty}</Text>
      <Pressable hitSlop={8} disabled={qty >= max} onPress={() => onChange(qty + 1)} style={{ width: mini ? 18 : 28, alignItems: 'center', opacity: qty >= max ? 0.4 : 1 }}>
        <Ionicons name="add" size={mini ? 15 : 18} color="#fff" />
      </Pressable>
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>{children}</View>;
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 10 }} />;
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: radius.sm,
        borderWidth: 1.5,
        borderColor: active ? colors.primary : colors.line,
        backgroundColor: active ? colors['light-green'] : '#fff',
      }}
    >
      <Text style={{ fontFamily: font.medium, fontSize: 12, color: active ? colors.primary : colors.muted }}>{label}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: '#efe8d8',
    shadowColor: '#0b1a10',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    height: 48,
    fontFamily: font.regular,
    fontSize: 15,
    color: colors.ink,
  },
});
