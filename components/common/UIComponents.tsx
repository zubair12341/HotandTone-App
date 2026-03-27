import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, ActivityIndicator,
} from 'react-native';
import { Colors, Spacing, Radius, Shadows, Typography, Layout } from '@/constants/theme';

// ─────────────────────────────────────────────────────────────────────────────
// SKELETON — shimmer loading placeholder
// ─────────────────────────────────────────────────────────────────────────────
interface SkeletonProps { width?: number | string; height?: number; radius?: number; style?: any; }

export function Skeleton({ width = '100%', height = 16, radius = Radius.sm, style }: SkeletonProps) {
  const anim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1,   duration: 750, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.4, duration: 750, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        { width: width as any, height, borderRadius: radius, backgroundColor: Colors.borderLight, opacity: anim },
        style,
      ]}
    />
  );
}

// Pre-built skeleton layouts for common screens
export function SkeletonCard() {
  return (
    <View style={sk.card}>
      <View style={sk.row}>
        <Skeleton width={40} height={40} radius={Radius.md} />
        <View style={{ flex: 1, gap: 8 }}>
          <Skeleton width="70%" height={14} />
          <Skeleton width="45%" height={11} />
        </View>
      </View>
      <Skeleton width="100%" height={8} radius={Radius.full} style={{ marginTop: 12 }} />
    </View>
  );
}

export function SkeletonSlotCard() {
  return (
    <View style={sk.slotCard}>
      <View style={sk.slotStrip} />
      <View style={{ flex: 1, gap: 8, padding: Spacing.md }}>
        <Skeleton width="50%" height={16} />
        <Skeleton width="35%" height={12} />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
          <Skeleton width={60} height={20} radius={Radius.full} />
          <Skeleton width={80} height={20} radius={Radius.full} />
        </View>
      </View>
      <View style={{ padding: Spacing.md }}>
        <Skeleton width={56} height={34} radius={Radius.md} />
      </View>
    </View>
  );
}

export function SkeletonDashboard() {
  return (
    <View style={{ padding: Spacing.base, gap: Spacing.md }}>
      {/* Stats */}
      <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
        {[1,2,3].map((i) => (
          <View key={i} style={[sk.statCard]}>
            <Skeleton width="60%" height={28} radius={Radius.sm} />
            <Skeleton width="80%" height={11} radius={Radius.xs} style={{ marginTop: 6 }} />
          </View>
        ))}
      </View>
      {/* Section title */}
      <Skeleton width="40%" height={22} radius={Radius.sm} style={{ marginTop: 8 }} />
      {/* Cards */}
      {[1,2,3].map((i) => <SkeletonCard key={i} />)}
    </View>
  );
}

export function SkeletonList({ count = 4 }: { count?: number }) {
  return (
    <View style={{ padding: Spacing.base, gap: Spacing.sm }}>
      {Array.from({ length: count }).map((_, i) => <SkeletonSlotCard key={i} />)}
    </View>
  );
}

const sk = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.borderLight,
    gap: Spacing.md,
  },
  row:      { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  slotCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    overflow: 'hidden', marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.borderLight,
  },
  slotStrip: { width: 4, alignSelf: 'stretch', backgroundColor: Colors.borderLight },
  statCard:  {
    flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: Spacing.md, alignItems: 'center',
    borderWidth: 1, borderColor: Colors.borderLight, gap: 6,
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// FULL-SCREEN LOADING
// ─────────────────────────────────────────────────────────────────────────────
export function FullScreenLoading({ message = 'Loading…' }: { message?: string }) {
  return (
    <View style={fl.wrap}>
      <View style={fl.card}>
        <View style={fl.logoMark}>
          <Text style={fl.logoLetter}>H</Text>
        </View>
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: Spacing.lg }} />
        <Text style={fl.message}>{message}</Text>
      </View>
    </View>
  );
}

const fl = StyleSheet.create({
  wrap: {
    flex: 1, backgroundColor: Colors.background,
    alignItems: 'center', justifyContent: 'center',
  },
  card: {
    alignItems: 'center', padding: Spacing['3xl'],
    backgroundColor: Colors.surface, borderRadius: Radius['2xl'],
    borderWidth: 1, borderColor: Colors.borderLight,
    ...Shadows.md,
    minWidth: 200,
  },
  logoMark: {
    width: 56, height: 56, borderRadius: Radius.xl,
    backgroundColor: Colors.charcoal,
    alignItems: 'center', justifyContent: 'center',
  },
  logoLetter: { fontFamily: 'Georgia', fontSize: 22, fontWeight: '700', color: Colors.primaryLight },
  message: { marginTop: Spacing.md, fontSize: 14, color: Colors.textMuted, fontWeight: '500' },
});

// ─────────────────────────────────────────────────────────────────────────────
// ERROR STATE
// ─────────────────────────────────────────────────────────────────────────────
interface ErrorStateProps {
  title?:     string;
  message?:   string;
  onRetry?:   () => void;
  compact?:   boolean;
}

export function ErrorState({
  title   = 'Something went wrong',
  message = 'We couldn\'t load this content. Please try again.',
  onRetry,
  compact = false,
}: ErrorStateProps) {
  return (
    <View style={[er.wrap, compact && er.wrapCompact]}>
      <View style={er.iconWrap}>
        <Text style={er.icon}>⚠</Text>
      </View>
      <Text style={er.title}>{title}</Text>
      <Text style={er.message}>{message}</Text>
      {onRetry && (
        <TouchableOpacity style={er.retryBtn} onPress={onRetry} activeOpacity={0.8}>
          <Text style={er.retryText}>Try Again</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const er = StyleSheet.create({
  wrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    padding: Spacing['2xl'],
  },
  wrapCompact: { flex: 0, paddingVertical: Spacing['2xl'] },
  iconWrap: {
    width: 56, height: 56, borderRadius: Radius.full,
    backgroundColor: Colors.errorLight,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  icon:    { fontSize: 24 },
  title:   { fontFamily: 'Georgia', fontSize: 18, fontWeight: '600', color: Colors.text, marginBottom: Spacing.sm, textAlign: 'center' },
  message: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.xl },
  retryBtn: {
    backgroundColor: Colors.charcoal, borderRadius: Radius.md,
    paddingVertical: Spacing.sm, paddingHorizontal: Spacing['2xl'],
  },
  retryText: { fontWeight: '700', fontSize: 14, color: Colors.white },
});

// ─────────────────────────────────────────────────────────────────────────────
// EMPTY STATE
// ─────────────────────────────────────────────────────────────────────────────
interface EmptyStateProps {
  emoji:    string;
  title:    string;
  body?:    string;
  action?:  { label: string; onPress: () => void };
  compact?: boolean;
}

export function EmptyState({ emoji, title, body, action, compact = false }: EmptyStateProps) {
  return (
    <View style={[emp.wrap, compact && emp.wrapCompact]}>
      <Text style={emp.emoji}>{emoji}</Text>
      <Text style={emp.title}>{title}</Text>
      {body && <Text style={emp.body}>{body}</Text>}
      {action && (
        <TouchableOpacity style={emp.btn} onPress={action.onPress} activeOpacity={0.8}>
          <Text style={emp.btnText}>{action.label}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const emp = StyleSheet.create({
  wrap: {
    alignItems: 'center', justifyContent: 'center',
    padding: Spacing['2xl'], paddingVertical: Spacing['4xl'],
  },
  wrapCompact: { paddingVertical: Spacing['2xl'] },
  emoji:  { fontSize: 44, marginBottom: Spacing.lg },
  title:  { fontFamily: 'Georgia', fontSize: 20, fontWeight: '600', color: Colors.text, marginBottom: Spacing.sm, textAlign: 'center' },
  body:   { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.xl, maxWidth: 280 },
  btn: {
    backgroundColor: Colors.primary, borderRadius: Radius.md,
    paddingVertical: Spacing.sm + 2, paddingHorizontal: Spacing['2xl'],
  },
  btnText: { fontWeight: '700', fontSize: 14, color: Colors.white },
});

// ─────────────────────────────────────────────────────────────────────────────
// SECTION HEADER — consistent across all screens
// ─────────────────────────────────────────────────────────────────────────────
interface SectionTitleProps {
  title:    string;
  action?:  { label: string; onPress: () => void };
  subtitle?: string;
}

export function SectionTitle({ title, action, subtitle }: SectionTitleProps) {
  return (
    <View style={st.row}>
      <View style={{ flex: 1 }}>
        <Text style={st.title}>{title}</Text>
        {subtitle && <Text style={st.subtitle}>{subtitle}</Text>}
      </View>
      {action && (
        <TouchableOpacity onPress={action.onPress} activeOpacity={0.7}>
          <Text style={st.action}>{action.label} →</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  row:      { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: Spacing.md },
  title:    { fontFamily: 'Georgia', fontSize: 20, fontWeight: '600', color: Colors.charcoal, letterSpacing: -0.3 },
  subtitle: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  action:   { fontSize: 13, fontWeight: '600', color: Colors.primary, paddingBottom: 2 },
});

// ─────────────────────────────────────────────────────────────────────────────
// SCREEN HEADER — standard dark header used on all main screens
// ─────────────────────────────────────────────────────────────────────────────
interface ScreenHeaderProps {
  title:    string;
  subtitle?: string;
  right?:   React.ReactNode;
}

export function ScreenHeader({ title, subtitle, right }: ScreenHeaderProps) {
  return (
    <View style={hdr.wrap}>
      <View style={{ flex: 1 }}>
        <Text style={hdr.title}>{title}</Text>
        {subtitle && <Text style={hdr.subtitle}>{subtitle}</Text>}
      </View>
      {right && <View>{right}</View>}
    </View>
  );
}

const hdr = StyleSheet.create({
  wrap: {
    backgroundColor: Colors.charcoal,
    paddingHorizontal: Layout.screenPadding,
    paddingBottom: Spacing.lg,
    paddingTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  title:    { fontFamily: 'Georgia', fontSize: 24, fontWeight: '600', color: Colors.white, letterSpacing: -0.5 },
  subtitle: { fontSize: 11, color: Colors.primaryLight, marginTop: 3, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: '600' },
});

// ─────────────────────────────────────────────────────────────────────────────
// STATUS BADGE
// ─────────────────────────────────────────────────────────────────────────────
type BadgeVariant = 'confirmed' | 'waitlisted' | 'cancelled' | 'active' | 'expired' | 'used' | 'gold' | 'dark';

const BADGE_STYLES: Record<BadgeVariant, { bg: string; text: string; label: string }> = {
  confirmed:  { bg: Colors.confirmedBg,  text: Colors.confirmed,  label: 'Confirmed' },
  waitlisted: { bg: Colors.waitlistedBg, text: Colors.waitlisted, label: 'Waitlisted' },
  cancelled:  { bg: Colors.cancelledBg,  text: Colors.cancelled,  label: 'Cancelled' },
  active:     { bg: Colors.confirmedBg,  text: Colors.confirmed,  label: 'Active' },
  expired:    { bg: Colors.surfaceAlt,   text: Colors.textMuted,  label: 'Expired' },
  used:       { bg: Colors.surfaceAlt,   text: Colors.textMuted,  label: 'Used' },
  gold:       { bg: Colors.primaryBg,    text: Colors.primaryDark,label: '' },
  dark:       { bg: Colors.charcoal,     text: Colors.white,      label: '' },
};

export function StatusBadge({ variant, label }: { variant: BadgeVariant; label?: string }) {
  const bs = BADGE_STYLES[variant];
  return (
    <View style={[bdg.wrap, { backgroundColor: bs.bg }]}>
      <Text style={[bdg.text, { color: bs.text }]}>
        {label ?? bs.label}
      </Text>
    </View>
  );
}

const bdg = StyleSheet.create({
  wrap: { borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 3 },
  text: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
});

// ─────────────────────────────────────────────────────────────────────────────
// CLASS TYPE PILL
// ─────────────────────────────────────────────────────────────────────────────
export function ClassTypePill({ type }: { type: string }) {
  const colors = {
    hot:      { bg: Colors.hotBg,      text: Colors.hot },
    reformer: { bg: Colors.reformerBg, text: Colors.reformer },
    cadillac: { bg: Colors.cadillacBg, text: Colors.cadillac },
  };
  const labels = { hot: 'Hot', reformer: 'Reformer', cadillac: 'Cadillac' };
  const key = type?.toLowerCase() as keyof typeof colors;
  const c = colors[key] ?? { bg: Colors.surfaceAlt, text: Colors.textSecondary };
  const l = labels[key] ?? type;

  return (
    <View style={[ctp.pill, { backgroundColor: c.bg }]}>
      <Text style={[ctp.text, { color: c.text }]}>{l}</Text>
    </View>
  );
}

const ctp = StyleSheet.create({
  pill: { borderRadius: Radius.full, paddingVertical: 3, paddingHorizontal: Spacing.sm },
  text: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
});

// ─────────────────────────────────────────────────────────────────────────────
// GOLD DIVIDER — brand accent divider used between sections
// ─────────────────────────────────────────────────────────────────────────────
export function GoldDivider({ style }: { style?: any }) {
  return (
    <View style={[gd.wrap, style]}>
      <View style={gd.line} />
      <Text style={gd.dot}>✦</Text>
      <View style={gd.line} />
    </View>
  );
}

const gd = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', marginVertical: Spacing.lg },
  line: { flex: 1, height: 1, backgroundColor: Colors.borderLight },
  dot:  { fontSize: 10, color: Colors.primary, marginHorizontal: Spacing.sm },
});
