import {
  Colors,
  Layout,
  Radius,
  Shadows,
  Spacing,
  Typography,
} from '@/constants/theme';
import { dashboardApi } from '@/services/api';
import { FullScreenLoading, SkeletonDashboard, EmptyState, SectionTitle, GoldDivider } from '@/components/common/UIComponents';
import { useAuthStore } from '@/store/authStore';
import type { Booking, DashboardStats, PassSummary } from '@/types/index';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ─── Types ────────────────────────────────────────────────────────────────────
interface MembershipCard {
  id: number;
  name: string;
  status: string;
  renews_at: string | null;
  cancels_at: string | null;
  cancel_request: { status: string } | null;
}

interface DashboardData {
  user: {
    id: number;
    name: string;
    first_name: string;
    waiver_signed: boolean;
  };
  stats: DashboardStats;
  membership: MembershipCard | null;
  passes: PassSummary[];
  upcoming_classes: Booking[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function classTypeColor(type: string) {
  switch (type?.toLowerCase()) {
    case 'hot':
      return { bg: Colors.hotBg, text: Colors.hot, label: 'Hot Pilates' };
    case 'reformer':
      return {
        bg: Colors.reformerBg,
        text: Colors.reformer,
        label: 'Reformer',
      };
    case 'cadillac':
      return {
        bg: Colors.cadillacBg,
        text: Colors.cadillac,
        label: 'Cadillac',
      };
    default:
      return {
        bg: Colors.surfaceAlt,
        text: Colors.textSecondary,
        label: type ?? 'Class',
      };
  }
}

function greetingText(firstName: string): string {
  const h = new Date().getHours();
  if (h < 12) return `Good morning, ${firstName}`;
  if (h < 17) return `Good afternoon, ${firstName}`;
  return `Good evening, ${firstName}`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function StatCard({
  value,
  label,
  accent,
}: {
  value: number;
  label: string;
  accent?: boolean;
}) {
  return (
    <View style={[styles.statCard, accent && styles.statCardAccent]}>
      <Text style={[styles.statValue, accent && styles.statValueAccent]}>
        {value}
      </Text>
      <Text style={[styles.statLabel, accent && styles.statLabelAccent]}>
        {label}
      </Text>
    </View>
  );
}

function PassBar({ pass }: { pass: PassSummary }) {
  const pct =
    pass.is_unlimited || pass.total === null || pass.total === 0
      ? 1
      : Math.max(0, Math.min(1, (pass.remaining ?? 0) / pass.total));

  return (
    <View style={styles.passBarRow}>
      <View style={styles.passBarInfo}>
        <Text style={styles.passBarLabel} numberOfLines={1}>
          {pass.label}
        </Text>
        <Text style={styles.passBarMeta}>
          {pass.is_unlimited
            ? 'Unlimited'
            : `${pass.remaining ?? 0} / ${pass.total ?? 0} classes`}
          {pass.expires_at ? `  ·  Exp. ${pass.expires_at}` : ''}
        </Text>
      </View>
      {!pass.is_unlimited && (
        <View style={styles.progressTrack}>
          <View
            style={[styles.progressFill, { width: `${pct * 100}%` as any }]}
          />
        </View>
      )}
      {pass.is_unlimited && (
        <View style={styles.unlimitedBadge}>
          <Text style={styles.unlimitedText}>∞ Unlimited</Text>
        </View>
      )}
    </View>
  );
}

function UpcomingCard({ booking }: { booking: Booking }) {
  const ct = classTypeColor(booking.class_type);
  const isWL = booking.status === 'waitlisted';

  return (
    <TouchableOpacity
      style={styles.upcomingCard}
      activeOpacity={0.85}
      onPress={() => router.push('/(tabs)/classes')}
    >
      <View style={[styles.cardStrip, { backgroundColor: ct.text }]} />
      <View style={styles.upcomingCardBody}>
        <View style={styles.upcomingTopRow}>
          <Text style={styles.upcomingDateLabel}>
            {booking.class_date_label ?? booking.class_date}
          </Text>
          {isWL && (
            <View style={styles.waitlistBadge}>
              <Text style={styles.waitlistText}>
                Waitlist #{booking.waitlist_position}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.upcomingMidRow}>
          <View style={[styles.typePill, { backgroundColor: ct.bg }]}>
            <Text style={[styles.typePillText, { color: ct.text }]}>
              {ct.label}
            </Text>
          </View>
          <Text style={styles.upcomingTime}>
            {booking.slot?.time_range ?? '—'}
          </Text>
        </View>
        <Text style={styles.upcomingTrainer}>
          with {booking.slot?.trainer?.name ?? 'TBA'}
        </Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboard = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await dashboardApi.get();
      setData(res.data.data);
    } catch (err: any) {
      if (err?.status === 401) {
        await logout();
        router.replace('/(auth)/login');
      } else {
        Toast.show({
          type: 'error',
          text1: 'Could not load dashboard',
          text2: err?.message,
        });
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboard(true);
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size='large' color={Colors.primary} />
        <Text style={styles.loadingText}>Loading your studio…</Text>
      </View>
    );
  }

  const firstName =
    data?.user.first_name ?? user?.name?.split(' ')[0] ?? 'there';
  const stats = data?.stats;
  const passes = data?.passes ?? [];
  const upcoming = data?.upcoming_classes ?? [];
  const membership = data?.membership;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: insets.bottom + 90 }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={Colors.primary}
          colors={[Colors.primary]}
        />
      }
    >
      {/* ── Hero Header ── */}
      <View style={[styles.hero, { paddingTop: insets.top + Spacing.lg }]}>
        <View style={styles.brandRow}>
          <View style={styles.brandDot} />
          <Text style={styles.brandTag}>HOT & TONED PILATES</Text>
        </View>
        <Text style={styles.greeting}>{greetingText(firstName)}</Text>

        {data && !data.user.waiver_signed && (
          <TouchableOpacity
            style={styles.waiverBanner}
            onPress={() => router.push('/waiver')}
            activeOpacity={0.85}
          >
            <Text style={styles.waiverBannerIcon}>⚠️</Text>
            <Text style={styles.waiverBannerText}>
              Sign your waiver to start booking
            </Text>
            <Text style={styles.waiverBannerArrow}>→</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.bookCta}
          onPress={() => router.push('/(tabs)/book')}
          activeOpacity={0.88}
        >
          <Text style={styles.bookCtaLabel}>Book a Class</Text>
          <Text style={styles.bookCtaArrow}>→</Text>
        </TouchableOpacity>
      </View>

      {/* ── Stats ── */}
      <View style={styles.sectionPad}>
        <Text style={styles.sectionTitle}>Your Activity</Text>
        <View style={styles.statsRow}>
          <StatCard value={stats?.upcoming ?? 0} label='Upcoming' accent />
          <StatCard value={stats?.total_bookings ?? 0} label='Total Booked' />
          <StatCard value={stats?.active_passes ?? 0} label='Active Passes' />
        </View>
      </View>

      {/* ── Membership ── */}
      {membership && (
        <View style={styles.sectionPad}>
          <Text style={styles.sectionTitle}>Membership</Text>
          <View style={styles.membershipCard}>
            <View style={styles.membershipHeader}>
              <View>
                <Text style={styles.membershipName}>{membership.name}</Text>
                <Text style={styles.membershipSub}>Active Membership</Text>
              </View>
              <View style={styles.membershipBadge}>
                <Text style={styles.membershipBadgeText}>✦ ACTIVE</Text>
              </View>
            </View>
            <View style={styles.membershipFooter}>
              {membership.renews_at && (
                <View style={styles.membershipMeta}>
                  <Text style={styles.membershipMetaLabel}>Renews</Text>
                  <Text style={styles.membershipMetaValue}>
                    {membership.renews_at}
                  </Text>
                </View>
              )}
              {membership.cancels_at && (
                <View style={styles.membershipMeta}>
                  <Text style={styles.membershipMetaLabel}>
                    Commitment ends
                  </Text>
                  <Text style={styles.membershipMetaValue}>
                    {membership.cancels_at}
                  </Text>
                </View>
              )}
              {membership.cancel_request && (
                <View style={styles.cancelRequestTag}>
                  <Text style={styles.cancelRequestText}>
                    Cancel request: {membership.cancel_request.status}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      )}

      {/* ── Passes ── */}
      {passes.length > 0 && (
        <View style={styles.sectionPad}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Your Passes</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/profile')}>
              <Text style={styles.seeAll}>See all →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.passesCard}>
            {passes.map((pass, i) => (
              <View key={pass.id}>
                <PassBar pass={pass} />
                {i < passes.length - 1 && <View style={styles.passDivider} />}
              </View>
            ))}
          </View>
        </View>
      )}

      {/* ── No passes CTA ── */}
      {passes.length === 0 && !membership && (
        <View style={styles.sectionPad}>
          <View style={styles.noPassCard}>
            <Text style={styles.noPassEmoji}>🎽</Text>
            <Text style={styles.noPassTitle}>No Active Passes</Text>
            <Text style={styles.noPassBody}>
              Purchase a class pack or membership to start booking.
            </Text>
            <TouchableOpacity
              style={styles.noPassBtn}
              onPress={() => router.push('/(tabs)/profile')}
            >
              <Text style={styles.noPassBtnText}>View Plans →</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── Upcoming Classes ── */}
      <View style={styles.sectionPad}>
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Upcoming Classes</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/classes')}>
            <Text style={styles.seeAll}>See all →</Text>
          </TouchableOpacity>
        </View>

        {upcoming.length === 0 ? (
          <View style={styles.emptyUpcoming}>
            <Text style={styles.emptyEmoji}>📅</Text>
            <Text style={styles.emptyTitle}>No upcoming classes</Text>
            <Text style={styles.emptyBody}>
              Ready to sweat? Book your next class now.
            </Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => router.push('/(tabs)/book')}
            >
              <Text style={styles.emptyBtnText}>Book a Class</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.upcomingList}>
            {upcoming.map((b) => (
              <UpcomingCard key={b.id} booking={b} />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  loadingText: {
    fontFamily: undefined,
    fontSize: 13,
    color: Colors.textMuted,
  },

  // Hero
  hero: {
    backgroundColor: Colors.charcoal,
    paddingHorizontal: Layout.screenPadding,
    paddingBottom: Spacing['3xl'],
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  brandDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  brandTag: {
    fontFamily: undefined,
    fontWeight: '500',
    fontSize: 11,
    color: Colors.primaryLight,
    letterSpacing: 1.0,
  },
  greeting: {
    fontFamily: 'Georgia',
    fontSize: 36,
    color: Colors.white,
    letterSpacing: -0.8,
    lineHeight: 44,
    marginBottom: Spacing.lg,
  },

  waiverBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.warningLight,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  waiverBannerIcon: { fontSize: 14 },
  waiverBannerText: {
    flex: 1,
    fontFamily: undefined,
    fontWeight: '500',
    fontSize: 13,
    color: Colors.warning,
  },
  waiverBannerArrow: {
    fontFamily: undefined,
    fontWeight: '700',
    color: Colors.warning,
    fontSize: 15,
  },

  bookCta: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  bookCtaLabel: {
    fontFamily: undefined,
    fontWeight: '700',
    fontSize: 15,
    color: Colors.white,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  bookCtaArrow: {
    fontFamily: undefined,
    fontWeight: '700',
    fontSize: 24,
    color: Colors.white,
    lineHeight: 26,
  },

  // Sections
  sectionPad: {
    paddingHorizontal: Layout.screenPadding,
    marginTop: Spacing['2xl'],
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontFamily: 'Georgia',
    fontSize: 24,
    color: Colors.charcoal,
    letterSpacing: -0.8,
    marginBottom: Spacing.md,
  },
  seeAll: {
    fontFamily: undefined,
    fontWeight: '500',
    fontSize: 13,
    color: Colors.primary,
    marginBottom: Spacing.md,
  },

  // Stats
  statsRow: { flexDirection: 'row', gap: Spacing.sm },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadows.sm,
  },
  statCardAccent: {
    backgroundColor: Colors.charcoal,
    borderColor: Colors.charcoal,
  },
  statValue: {
    fontFamily: 'Georgia',
    fontSize: 30,
    color: Colors.charcoal,
    letterSpacing: -0.8,
  },
  statValueAccent: { color: Colors.white },
  statLabel: {
    fontFamily: undefined,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    textAlign: 'center',
  },
  statLabelAccent: { color: Colors.primaryLight },

  // Membership
  membershipCard: {
    backgroundColor: Colors.charcoal,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    ...Shadows.lg,
  },
  membershipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  membershipName: {
    fontFamily: 'Georgia',
    fontSize: 24,
    color: Colors.white,
    letterSpacing: -0.8,
  },
  membershipSub: {
    fontFamily: undefined,
    fontSize: 11,
    color: Colors.primaryLight,
    marginTop: 2,
  },
  membershipBadge: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Radius.full,
    paddingVertical: 4,
    paddingHorizontal: Spacing.sm,
  },
  membershipBadgeText: {
    fontFamily: undefined,
    fontWeight: '700',
    fontSize: 9,
    color: Colors.primaryLight,
    letterSpacing: 1.0,
  },
  membershipFooter: {
    flexDirection: 'row',
    padding: Spacing.lg,
    gap: Spacing.xl,
    flexWrap: 'wrap',
  },
  membershipMeta: { gap: 2 },
  membershipMetaLabel: {
    fontFamily: undefined,
    fontSize: 11,
    color: 'rgba(255,255,255,0.4)',
  },
  membershipMetaValue: {
    fontFamily: undefined,
    fontWeight: '500',
    fontSize: 13,
    color: Colors.white,
  },
  cancelRequestTag: {
    backgroundColor: Colors.warningLight,
    borderRadius: Radius.sm,
    paddingVertical: 2,
    paddingHorizontal: Spacing.sm,
    alignSelf: 'flex-start',
    marginTop: Spacing.xs,
  },
  cancelRequestText: {
    fontFamily: undefined,
    fontWeight: '500',
    fontSize: 11,
    color: Colors.warning,
  },

  // Passes
  passesCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadows.sm,
  },
  passBarRow: { paddingVertical: Spacing.sm, gap: Spacing.xs },
  passBarInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: Spacing.sm,
  },
  passBarLabel: {
    flex: 1,
    fontFamily: undefined,
    fontWeight: '500',
    fontSize: 13,
    color: Colors.text,
    marginRight: Spacing.sm,
  },
  passBarMeta: {
    fontFamily: undefined,
    fontSize: 11,
    color: Colors.textMuted,
  },
  progressTrack: {
    height: 6,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
  },
  unlimitedBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  unlimitedText: {
    fontFamily: undefined,
    fontWeight: '700',
    fontSize: 11,
    color: Colors.primaryDark,
  },
  passDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginVertical: Spacing.xs,
  },

  // No pass
  noPassCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing['2xl'],
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderStyle: 'dashed',
    ...Shadows.sm,
  },
  noPassEmoji: { fontSize: 36, marginBottom: Spacing.md },
  noPassTitle: {
    fontFamily: 'Georgia',
    fontSize: 20,
    color: Colors.charcoal,
    marginBottom: Spacing.xs,
  },
  noPassBody: {
    fontFamily: undefined,
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  noPassBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  noPassBtnText: {
    fontFamily: undefined,
    fontWeight: '700',
    fontSize: 13,
    color: Colors.white,
    letterSpacing: 0.5,
  },

  // Upcoming
  upcomingList: { gap: Spacing.sm },
  upcomingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadows.sm,
  },
  cardStrip: { width: 4, alignSelf: 'stretch' },
  upcomingCardBody: { flex: 1, padding: Spacing.md, gap: Spacing.xs },
  upcomingTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  upcomingDateLabel: {
    fontFamily: undefined,
    fontWeight: '500',
    fontSize: 13,
    color: Colors.text,
  },
  waitlistBadge: {
    backgroundColor: Colors.waitlistedBg,
    borderRadius: Radius.full,
    paddingVertical: 2,
    paddingHorizontal: Spacing.sm,
  },
  waitlistText: {
    fontFamily: undefined,
    fontWeight: '500',
    fontSize: 9,
    color: Colors.waitlisted,
    letterSpacing: 0.3,
  },
  upcomingMidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  typePill: {
    borderRadius: Radius.full,
    paddingVertical: 2,
    paddingHorizontal: Spacing.sm,
  },
  typePillText: {
    fontFamily: undefined,
    fontWeight: '700',
    fontSize: 9,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  upcomingTime: {
    fontFamily: undefined,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  upcomingTrainer: {
    fontFamily: undefined,
    fontSize: 11,
    color: Colors.textMuted,
  },
  chevron: {
    fontSize: 24,
    color: Colors.border,
    paddingRight: Spacing.md,
    lineHeight: 28,
  },

  // Empty upcoming
  emptyUpcoming: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing['2xl'],
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadows.sm,
  },
  emptyEmoji: { fontSize: 36, marginBottom: Spacing.md },
  emptyTitle: {
    fontFamily: 'Georgia',
    fontSize: 20,
    color: Colors.charcoal,
    marginBottom: Spacing.xs,
  },
  emptyBody: {
    fontFamily: undefined,
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  emptyBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xl,
  },
  emptyBtnText: {
    fontFamily: undefined,
    fontWeight: '700',
    fontSize: 13,
    color: Colors.white,
    letterSpacing: 0.5,
  },
});
