import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert, SectionList,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { bookingApi } from '@/services/api';
import { Colors, Spacing, Radius, Shadows, Layout } from '@/constants/theme';
import type { Booking, BookingStatus } from '@/types/index';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function classColor(type: string) {
  switch (type?.toLowerCase()) {
    case 'hot':      return { text: Colors.hot,      bg: Colors.hotBg,      label: 'Hot Pilates' };
    case 'reformer': return { text: Colors.reformer, bg: Colors.reformerBg, label: 'Reformer' };
    case 'cadillac': return { text: Colors.cadillac, bg: Colors.cadillacBg, label: 'Cadillac' };
    default:         return { text: Colors.textSecondary, bg: Colors.surfaceAlt, label: type ?? 'Class' };
  }
}

function statusStyle(status: BookingStatus) {
  switch (status) {
    case 'confirmed':  return { bg: Colors.confirmedBg,  text: Colors.confirmed,  label: 'Confirmed' };
    case 'waitlisted': return { bg: Colors.waitlistedBg, text: Colors.waitlisted, label: 'Waitlisted' };
    case 'cancelled':  return { bg: Colors.cancelledBg,  text: Colors.cancelled,  label: 'Cancelled' };
    default:           return { bg: Colors.surfaceAlt,   text: Colors.textMuted,  label: status };
  }
}

function formatTime(t: string | null): string {
  if (!t) return '';
  try {
    const [h, m] = t.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${ampm}`;
  } catch { return t; }
}

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
    });
  } catch { return dateStr; }
}

// ─── Tab types ────────────────────────────────────────────────────────────────
type TabKey = 'upcoming' | 'history';

// ─── Booking Card ──────────────────────────────────────────────────────────────
interface BookingCardProps {
  booking:       Booking;
  onCancel?:     (booking: Booking) => void;
  cancelLoading: number | null;
}

function BookingCard({ booking, onCancel, cancelLoading }: BookingCardProps) {
  const ct        = classColor(booking.class_type);
  const ss        = statusStyle(booking.status);
  const slot      = booking.slot;
  const isPast    = new Date(booking.class_date + 'T23:59:59') < new Date();
  const isLoading = cancelLoading === booking.id;
  const canCancel = !isPast && (booking.status === 'confirmed' || booking.status === 'waitlisted');

  return (
    <View style={bc.card}>
      {/* Left colour strip */}
      <View style={[bc.strip, { backgroundColor: ct.text }]} />

      <View style={bc.body}>
        {/* Date row */}
        <View style={bc.dateRow}>
          <Text style={bc.date}>{formatDate(booking.class_date)}</Text>
          <View style={[bc.statusBadge, { backgroundColor: ss.bg }]}>
            <Text style={[bc.statusText, { color: ss.text }]}>{ss.label}</Text>
          </View>
        </View>

        {/* Class info row */}
        <View style={bc.infoRow}>
          <View style={[bc.typePill, { backgroundColor: ct.bg }]}>
            <Text style={[bc.typePillText, { color: ct.text }]}>{ct.label}</Text>
          </View>
          {slot && (
            <Text style={bc.time}>{formatTime(slot.start_time)} – {formatTime(slot.end_time)}</Text>
          )}
        </View>

        {/* Trainer */}
        {slot?.trainer?.name && (
          <Text style={bc.trainer}>with {slot.trainer.name}</Text>
        )}

        {/* Waitlist position */}
        {booking.status === 'waitlisted' && booking.waitlist_position && (
          <View style={bc.waitlistRow}>
            <Text style={bc.waitlistText}>
              Position #{booking.waitlist_position} on waitlist
            </Text>
          </View>
        )}

        {/* Cancelled at */}
        {booking.status === 'cancelled' && booking.cancelled_at && (
          <Text style={bc.cancelledAt}>
            Cancelled on {new Date(booking.cancelled_at).toLocaleDateString()}
          </Text>
        )}
      </View>

      {/* Cancel button */}
      {canCancel && (
        <View style={bc.actionCol}>
          {isLoading ? (
            <ActivityIndicator size="small" color={Colors.textMuted} />
          ) : (
            <TouchableOpacity
              style={bc.cancelBtn}
              onPress={() => onCancel?.(booking)}
              activeOpacity={0.8}
            >
              <Text style={bc.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const bc = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'stretch',
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    overflow: 'hidden', marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.borderLight, ...Shadows.sm,
  },
  strip:    { width: 4 },
  body:     { flex: 1, padding: Spacing.md, gap: Spacing.xs },
  dateRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  date:     { fontWeight: '700', fontSize: 14, color: Colors.text },
  statusBadge: {
    borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 2,
  },
  statusText:  { fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  infoRow:  { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: 2 },
  typePill: { borderRadius: Radius.full, paddingVertical: 2, paddingHorizontal: Spacing.sm },
  typePillText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  time:     { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' },
  trainer:  { fontSize: 12, color: Colors.textMuted },
  waitlistRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.waitlistedBg, borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm, paddingVertical: 3,
    alignSelf: 'flex-start', marginTop: 2,
  },
  waitlistText: { fontSize: 11, fontWeight: '600', color: Colors.waitlisted },
  cancelledAt:  { fontSize: 11, color: Colors.textMuted },
  actionCol:    { justifyContent: 'center', paddingRight: Spacing.md, paddingLeft: Spacing.xs },
  cancelBtn: {
    borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.border,
    paddingVertical: Spacing.sm, paddingHorizontal: Spacing.sm, minWidth: 60, alignItems: 'center',
  },
  cancelBtnText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
});

// ─── Empty State ──────────────────────────────────────────────────────────────
function EmptyState({ tab }: { tab: TabKey }) {
  return (
    <View style={es.wrap}>
      <Text style={es.emoji}>{tab === 'upcoming' ? '📅' : '📋'}</Text>
      <Text style={es.title}>
        {tab === 'upcoming' ? 'No upcoming classes' : 'No class history yet'}
      </Text>
      <Text style={es.body}>
        {tab === 'upcoming'
          ? 'Book your next session from the Book tab.'
          : 'Your completed and cancelled classes will appear here.'}
      </Text>
    </View>
  );
}

const es = StyleSheet.create({
  wrap:  { alignItems: 'center', paddingVertical: Spacing['4xl'], paddingHorizontal: Spacing['2xl'] },
  emoji: { fontSize: 40, marginBottom: Spacing.md },
  title: { fontFamily: 'Georgia', fontSize: 18, fontWeight: '600', color: Colors.text, marginBottom: Spacing.sm },
  body:  { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});

// ─── Stats Bar ────────────────────────────────────────────────────────────────
function StatsBar({ upcoming, total }: { upcoming: number; total: number }) {
  return (
    <View style={sb.row}>
      <View style={sb.item}>
        <Text style={sb.value}>{upcoming}</Text>
        <Text style={sb.label}>Upcoming</Text>
      </View>
      <View style={sb.divider} />
      <View style={sb.item}>
        <Text style={sb.value}>{total}</Text>
        <Text style={sb.label}>Total Booked</Text>
      </View>
      <View style={sb.divider} />
      <View style={sb.item}>
        <Text style={[sb.value, { color: Colors.success }]}>{upcoming}</Text>
        <Text style={sb.label}>Active</Text>
      </View>
    </View>
  );
}

const sb = StyleSheet.create({
  row:     { flexDirection: 'row', backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  item:    { flex: 1, alignItems: 'center', paddingVertical: Spacing.md },
  value:   { fontFamily: 'Georgia', fontSize: 22, fontWeight: '700', color: Colors.charcoal },
  label:   { fontSize: 11, color: Colors.textMuted, fontWeight: '500', marginTop: 2 },
  divider: { width: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing.sm },
});

// ─── Filter Bar ───────────────────────────────────────────────────────────────
const STATUS_FILTERS = [
  { key: '',            label: 'All' },
  { key: 'confirmed',   label: 'Confirmed' },
  { key: 'waitlisted',  label: 'Waitlisted' },
  { key: 'cancelled',   label: 'Cancelled' },
];

function FilterBar({ active, onChange }: { active: string; onChange: (k: string) => void }) {
  return (
    <View style={fb.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={fb.content}
        style={fb.scroll}
      >
        {STATUS_FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[fb.chip, active === f.key && fb.chipActive]}
            onPress={() => onChange(f.key)}
            activeOpacity={0.8}
          >
            <Text style={[fb.chipText, active === f.key && fb.chipTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const fb = StyleSheet.create({
  wrapper: {
    height: 52,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    justifyContent: 'center',
  },
  scroll: { flexGrow: 0 },
  content: {
    paddingHorizontal: Spacing.base,
    paddingVertical: 10,
    gap: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    height: 32,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  chipActive:    { backgroundColor: Colors.charcoal, borderColor: Colors.charcoal },
  chipText:      { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, lineHeight: 16 },
  chipTextActive:{ color: Colors.white },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function ClassesScreen() {
  const insets = useSafeAreaInsets();

  const [activeTab,     setActiveTab]     = useState<TabKey>('upcoming');
  const [statusFilter,  setStatusFilter]  = useState('');
  const [upcomingList,  setUpcomingList]  = useState<Booking[]>([]);
  const [historyList,   setHistoryList]   = useState<Booking[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [refreshing,    setRefreshing]    = useState(false);
  const [loadingMore,   setLoadingMore]   = useState(false);
  const [cancelLoading, setCancelLoading] = useState<number | null>(null);
  const [historyPage,   setHistoryPage]   = useState(1);
  const [historyTotal,  setHistoryTotal]  = useState(0);
  const [historyPages,  setHistoryPages]  = useState(1);

  // ── Fetch upcoming ──────────────────────────────────────────────────────────
  const fetchUpcoming = useCallback(async () => {
    try {
      const res = await bookingApi.upcoming();
      setUpcomingList(res.data.data.bookings ?? []);
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Could not load classes', text2: err?.message });
    }
  }, []);

  // ── Fetch history ───────────────────────────────────────────────────────────
  const fetchHistory = useCallback(async (page = 1, filter = '', append = false) => {
    if (page === 1 && !append) setLoading(true);
    else setLoadingMore(true);
    try {
      const res  = await bookingApi.history({ page, status: filter || undefined });
      const data = res.data.data;
      const items: Booking[] = data.bookings ?? [];
      setHistoryList((prev) => (append ? [...prev, ...items] : items));
      setHistoryPage(data.current_page);
      setHistoryPages(data.last_page);
      setHistoryTotal(data.total);
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Could not load history', text2: err?.message });
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    await Promise.all([fetchUpcoming(), fetchHistory(1, statusFilter)]);
    if (!silent) setLoading(false);
    setRefreshing(false);
  }, [statusFilter]);

  useEffect(() => { loadAll(); }, []);

  const onRefresh = () => { setRefreshing(true); loadAll(true); };

  // ── Filter change ───────────────────────────────────────────────────────────
  const handleFilterChange = (key: string) => {
    setStatusFilter(key);
    setHistoryList([]);
    fetchHistory(1, key);
  };

  // ── Load more history ────────────────────────────────────────────────────────
  const loadMoreHistory = () => {
    if (loadingMore || historyPage >= historyPages) return;
    fetchHistory(historyPage + 1, statusFilter, true);
  };

  // ── Cancel booking ──────────────────────────────────────────────────────────
  const handleCancel = (booking: Booking) => {
    const ct   = classColor(booking.class_type);
    const time = booking.slot ? formatTime(booking.slot.start_time) : '';

    Alert.alert(
      'Cancel Booking',
      `Cancel ${ct.label} on ${formatDate(booking.class_date)}${time ? ' at ' + time : ''}?\n\nCancelling within 24 hours may incur a late cancellation fee.`,
      [
        { text: 'Keep Booking', style: 'cancel' },
        {
          text: 'Cancel Booking',
          style: 'destructive',
          onPress: async () => {
            setCancelLoading(booking.id);
            try {
              await bookingApi.cancel(booking.id);
              Toast.show({ type: 'success', text1: 'Booking Cancelled' });
              loadAll(true);
            } catch (err: any) {
              Toast.show({ type: 'error', text1: 'Cancel Failed', text2: err?.message });
            } finally {
              setCancelLoading(null);
            }
          },
        },
      ]
    );
  };

  // ─── Render ──────────────────────────────────────────────────────────────────
  const currentList = activeTab === 'upcoming' ? upcomingList : historyList;
  const filtered    = activeTab === 'upcoming' && statusFilter
    ? upcomingList.filter((b) => b.status === statusFilter)
    : currentList;

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>

      {/* ── Header ── */}
      <View style={s.header}>
        <Text style={s.headerTitle}>My Classes</Text>
        <Text style={s.headerSub}>Your bookings & history</Text>
      </View>

      {/* ── Stats bar ── */}
      <StatsBar upcoming={upcomingList.length} total={upcomingList.length + historyTotal} />

      {/* ── Tabs ── */}
      <View style={s.tabRow}>
        {([['upcoming', 'Upcoming'], ['history', 'History']] as [TabKey, string][]).map(([key, label]) => (
          <TouchableOpacity
            key={key}
            style={[s.tab, activeTab === key && s.tabActive]}
            onPress={() => setActiveTab(key)}
            activeOpacity={0.8}
          >
            <Text style={[s.tabText, activeTab === key && s.tabTextActive]}>{label}</Text>
            {key === 'upcoming' && upcomingList.length > 0 && (
              <View style={[s.tabBadge, activeTab === key && s.tabBadgeActive]}>
                <Text style={[s.tabBadgeText, activeTab === key && s.tabBadgeTextActive]}>
                  {upcomingList.length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Filter chips ── */}
      <FilterBar active={statusFilter} onChange={handleFilterChange} />

      {/* ── Content ── */}
      {loading ? (
        <View style={s.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <ScrollView
          style={s.list}
          contentContainerStyle={[s.listContent, { paddingBottom: insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
              colors={[Colors.primary]}
            />
          }
          onScrollEndDrag={({ nativeEvent }) => {
            const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
            const isBottom = contentOffset.y + layoutMeasurement.height >= contentSize.height - 80;
            if (isBottom && activeTab === 'history') loadMoreHistory();
          }}
        >
          {filtered.length === 0 ? (
            <EmptyState tab={activeTab} />
          ) : (
            filtered.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onCancel={handleCancel}
                cancelLoading={cancelLoading}
              />
            ))
          )}

          {/* Load more indicator */}
          {loadingMore && (
            <View style={s.loadMoreWrap}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={s.loadMoreText}>Loading more…</Text>
            </View>
          )}

          {/* End of history message */}
          {activeTab === 'history' && !loadingMore && historyPage >= historyPages && historyList.length > 0 && (
            <View style={s.endWrap}>
              <View style={s.endLine} />
              <Text style={s.endText}>All {historyTotal} classes shown</Text>
              <View style={s.endLine} />
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  screen:      { flex: 1, backgroundColor: Colors.background },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Header
  header: {
    backgroundColor: Colors.charcoal,
    paddingHorizontal: Layout.screenPadding,
    paddingBottom: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  headerTitle: { fontFamily: 'Georgia', fontSize: 24, fontWeight: '600', color: Colors.white, letterSpacing: -0.5 },
  headerSub:   { fontSize: 12, color: Colors.primaryLight, marginTop: 2, letterSpacing: 0.8, textTransform: 'uppercase', fontWeight: '500' },

  // Tabs
  tabRow:    { flexDirection: 'row', backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  tab: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: Spacing.md, gap: Spacing.xs,
    borderBottomWidth: 2.5, borderBottomColor: 'transparent',
  },
  tabActive:     { borderBottomColor: Colors.primary },
  tabText:       { fontSize: 14, fontWeight: '600', color: Colors.textMuted },
  tabTextActive: { color: Colors.primary },
  tabBadge: {
    minWidth: 18, height: 18, borderRadius: 9,
    backgroundColor: Colors.surfaceAlt, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabBadgeActive:    { backgroundColor: Colors.primary },
  tabBadgeText:      { fontSize: 10, fontWeight: '700', color: Colors.textMuted },
  tabBadgeTextActive:{ color: Colors.white },

  // List
  list:        { flex: 1 },
  listContent: { paddingHorizontal: Layout.screenPadding, paddingTop: Spacing.md },

  // Load more / end
  loadMoreWrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, paddingVertical: Spacing.md },
  loadMoreText: { fontSize: 13, color: Colors.textMuted },
  endWrap:      { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginVertical: Spacing.xl },
  endLine:      { flex: 1, height: 1, backgroundColor: Colors.borderLight },
  endText:      { fontSize: 12, color: Colors.textMuted, fontWeight: '500' },
});
