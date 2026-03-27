import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator, Modal, FlatList,
  Alert, Dimensions, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { bookingApi, subscriptionApi } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { Colors, Spacing, Radius, Shadows, Typography, Layout } from '@/constants/theme';
import type { WeekSlots, DaySlots, ClassSlot, UserSubscription } from '@/types/index';
import { router } from 'expo-router';

const { width: SCREEN_W } = Dimensions.get('window');

// ─── Helpers ──────────────────────────────────────────────────────────────────
function classColor(type: string) {
  switch (type?.toLowerCase()) {
    case 'hot':      return { bg: Colors.hotBg,      text: Colors.hot,      dark: Colors.hotDark,      label: 'Hot Pilates' };
    case 'reformer': return { bg: Colors.reformerBg, text: Colors.reformer, dark: Colors.reformerDark, label: 'Reformer' };
    case 'cadillac': return { bg: Colors.cadillacBg, text: Colors.cadillac, dark: Colors.cadillacDark, label: 'Cadillac' };
    default:          return { bg: '#F3F4F6',         text: '#4B5563',      dark: '#1F2937',           label: type ?? 'Class' };
  }
}

function formatTime(t: string | null): string {
  if (!t) return '';
  try {
    const [h, m] = t.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 || 12;
    return `${hour}:${String(m).padStart(2, '0')} ${ampm}`;
  } catch { return t; }
}

function spotsLabel(slot: ClassSlot): string {
  if (slot.is_cancelled) return 'Cancelled';
  if (slot.user_status === 'confirmed') return 'Booked ✓';
  if (slot.user_status === 'waitlisted') return 'Waitlisted';
  if (slot.is_full) return 'Waitlist available';
  const n = slot.available_spots;
  if (n <= 3) return `${n} spot${n !== 1 ? 's' : ''} left`;
  return `${n} spots`;
}

function spotsColor(slot: ClassSlot): string {
  if (slot.is_cancelled)              return Colors.textMuted;
  if (slot.user_status === 'confirmed') return Colors.confirmed;
  if (slot.user_status === 'waitlisted') return Colors.waitlisted;
  if (slot.is_full)                   return Colors.waitlisted;
  if (slot.available_spots <= 3)      return Colors.warning;
  return Colors.success;
}

// ─── Pass Selector Modal ──────────────────────────────────────────────────────
interface PassModalProps {
  visible:     boolean;
  slot:        ClassSlot | null;
  passes:      UserSubscription[];
  onSelect:    (pass: UserSubscription) => void;
  onClose:     () => void;
  loading:     boolean;
}

function PassSelectorModal({ visible, slot, passes, onSelect, onClose, loading }: PassModalProps) {
  const insets = useSafeAreaInsets();
  if (!slot) return null;

  const ct = classColor(slot.class_type);

  // Filter passes that allow this class type
  const eligible = passes.filter((p) => {
    if (p.status !== 'active') return false;
    if (!p.is_unlimited && (p.classes_remaining ?? 0) <= 0) return false;
    // Check allowed types — if plan exists use its type string
    const planType = p.plan?.type?.toLowerCase() ?? '';
    if (!planType) return true; // no restriction
    const allowed = planType.split(/[\/,\s]+/).map((s: string) => s.trim()).filter(Boolean);
    if (allowed.length === 0) return true;
    return allowed.includes(slot.class_type.toLowerCase());
  });

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={pm.overlay}>
        <TouchableOpacity style={pm.backdrop} activeOpacity={1} onPress={onClose} />
        <View style={[pm.sheet, { paddingBottom: insets.bottom + Spacing.base }]}>
          {/* Handle */}
          <View style={pm.handle} />

          {/* Class info */}
          <View style={[pm.classHeader, { backgroundColor: ct.bg }]}>
            <View style={[pm.typeDot, { backgroundColor: ct.text }]} />
            <View style={{ flex: 1 }}>
              <Text style={[pm.classType, { color: ct.dark }]}>{ct.label}</Text>
              <Text style={pm.classTime}>{formatTime(slot.start_time)} – {formatTime(slot.end_time)}</Text>
            </View>
            <Text style={pm.classTrainer}>{slot.trainer?.name ?? 'TBA'}</Text>
          </View>

          <Text style={pm.title}>Select a Pass</Text>
          <Text style={pm.subtitle}>Choose which pass to use for this class</Text>

          {loading ? (
            <ActivityIndicator color={Colors.primary} style={{ marginVertical: Spacing.xl }} />
          ) : eligible.length === 0 ? (
            <View style={pm.emptyBox}>
              <Text style={pm.emptyIcon}>🎟</Text>
              <Text style={pm.emptyTitle}>No eligible passes</Text>
              <Text style={pm.emptyBody}>
                You don't have an active pass for {ct.label} classes.
                Purchase one from the Profile tab.
              </Text>
            </View>
          ) : (
            <ScrollView style={pm.list} showsVerticalScrollIndicator={false}>
              {eligible.map((pass) => (
                <TouchableOpacity
                  key={pass.id}
                  style={pm.passRow}
                  onPress={() => onSelect(pass)}
                  activeOpacity={0.8}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={pm.passName}>{pass.label}</Text>
                    <Text style={pm.passDetail}>
                      {pass.is_unlimited
                        ? 'Unlimited'
                        : `${pass.classes_remaining ?? 0} class${(pass.classes_remaining ?? 0) !== 1 ? 'es' : ''} remaining`}
                      {pass.end_date ? `  ·  Exp ${pass.end_date}` : ''}
                    </Text>
                  </View>
                  <View style={pm.selectArrow}>
                    <Text style={pm.selectArrowText}>→</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          <TouchableOpacity style={pm.cancelBtn} onPress={onClose}>
            <Text style={pm.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const pm = StyleSheet.create({
  overlay:       { flex: 1, justifyContent: 'flex-end' },
  backdrop:      { ...StyleSheet.absoluteFillObject, backgroundColor: Colors.overlay },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius:  Radius['2xl'],
    borderTopRightRadius: Radius['2xl'],
    maxHeight:            '80%',
    paddingTop:           Spacing.sm,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center', marginBottom: Spacing.md,
  },
  classHeader: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: Spacing.base, borderRadius: Radius.lg,
    padding: Spacing.md, gap: Spacing.md, marginBottom: Spacing.lg,
  },
  typeDot:   { width: 10, height: 10, borderRadius: 5 },
  classType: { fontWeight: '700', fontSize: 14 },
  classTime: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  classTrainer: { fontSize: 12, color: Colors.textSecondary },
  title:    { fontFamily: 'Georgia', fontSize: 20, fontWeight: '600', color: Colors.text, marginHorizontal: Spacing.base },
  subtitle: { fontSize: 13, color: Colors.textSecondary, marginHorizontal: Spacing.base, marginTop: 4, marginBottom: Spacing.lg },
  list:     { maxHeight: 320 },
  emptyBox: { alignItems: 'center', padding: Spacing['2xl'] },
  emptyIcon: { fontSize: 32, marginBottom: Spacing.md },
  emptyTitle: { fontWeight: '700', fontSize: 16, color: Colors.text, marginBottom: Spacing.xs },
  emptyBody:  { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  passRow: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: Spacing.base, marginBottom: Spacing.sm,
    backgroundColor: Colors.surfaceAlt, borderRadius: Radius.lg,
    padding: Spacing.md, borderWidth: 1, borderColor: Colors.borderLight,
  },
  passName:   { fontWeight: '600', fontSize: 14, color: Colors.text, marginBottom: 3 },
  passDetail: { fontSize: 12, color: Colors.textSecondary },
  selectArrow: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  selectArrowText: { color: Colors.white, fontWeight: '700', fontSize: 16 },
  cancelBtn: {
    marginHorizontal: Spacing.base, marginTop: Spacing.md,
    borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.border,
    paddingVertical: Spacing.md, alignItems: 'center',
  },
  cancelText: { fontWeight: '600', fontSize: 14, color: Colors.textSecondary },
});

// ─── Slot Card ────────────────────────────────────────────────────────────────
interface SlotCardProps {
  slot:       ClassSlot;
  onBook:     (slot: ClassSlot) => void;
  onCancel:   (slot: ClassSlot) => void;
  bookingLoading: number | null;
}

function SlotCard({ slot, onBook, onCancel, bookingLoading }: SlotCardProps) {
  const ct           = classColor(slot.class_type);
  const isBooked     = slot.user_status === 'confirmed';
  const isWaitlisted = slot.user_status === 'waitlisted';
  const isCancelled  = slot.is_cancelled;
  const isLoading    = bookingLoading === slot.id;
  const canAct       = !isCancelled && slot.user_status === 'none';
  const canCancelMe  = isBooked || isWaitlisted;

  return (
    <View style={[sc.card, isCancelled && sc.cardCancelled]}>
      {/* Left color strip */}
      <View style={[sc.strip, { backgroundColor: isCancelled ? Colors.border : ct.text }]} />

      <View style={sc.body}>
        {/* Top row: time + type badge */}
        <View style={sc.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={sc.time}>{formatTime(slot.start_time)} – {formatTime(slot.end_time)}</Text>
            <Text style={sc.trainer}>with {slot.trainer?.name ?? 'TBA'}</Text>
          </View>
          <View style={[sc.typeBadge, { backgroundColor: ct.bg }]}>
            <Text style={[sc.typeBadgeText, { color: ct.text }]}>{ct.label}</Text>
          </View>
        </View>

        {/* Spots + status row */}
        <View style={sc.bottomRow}>
          <Text style={[sc.spots, { color: spotsColor(slot) }]}>
            {spotsLabel(slot)}
          </Text>

          {/* Capacity dots */}
          {!isCancelled && !isBooked && !isWaitlisted && (
            <View style={sc.dots}>
              {Array.from({ length: Math.min(slot.capacity, 8) }).map((_, i) => (
                <View
                  key={i}
                  style={[
                    sc.dot,
                    i < (slot.capacity - slot.available_spots)
                      ? { backgroundColor: ct.text }
                      : { backgroundColor: Colors.borderLight },
                  ]}
                />
              ))}
              {slot.capacity > 8 && <Text style={sc.dotMore}>+{slot.capacity - 8}</Text>}
            </View>
          )}

          {/* Cancelled notice */}
          {isCancelled && (
            <View style={sc.cancelledTag}>
              <Text style={sc.cancelledTagText}>CANCELLED</Text>
            </View>
          )}
        </View>

        {/* Cancel reason */}
        {isCancelled && slot.cancel_reason ? (
          <Text style={sc.cancelReason}>{slot.cancel_reason}</Text>
        ) : null}
      </View>

      {/* Action button */}
      <View style={sc.actionCol}>
        {isLoading ? (
          <ActivityIndicator size="small" color={Colors.primary} />
        ) : canCancelMe ? (
          <TouchableOpacity style={sc.cancelBookBtn} onPress={() => onCancel(slot)} activeOpacity={0.8}>
            <Text style={sc.cancelBookBtnText}>Cancel</Text>
          </TouchableOpacity>
        ) : canAct ? (
          <TouchableOpacity
            style={[sc.bookBtn, slot.is_full && sc.bookBtnWaitlist]}
            onPress={() => onBook(slot)}
            activeOpacity={0.8}
          >
            <Text style={sc.bookBtnText}>{slot.is_full ? 'Waitlist' : 'Book'}</Text>
          </TouchableOpacity>
        ) : (
          <View style={sc.bookedBadge}>
            <Text style={sc.bookedBadgeText}>{isBooked ? '✓' : 'WL'}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const sc = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    overflow: 'hidden', marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.borderLight, ...Shadows.sm,
  },
  cardCancelled: { opacity: 0.6 },
  strip:         { width: 4, alignSelf: 'stretch' },
  body:          { flex: 1, padding: Spacing.md },
  topRow:        { flexDirection: 'row', alignItems: 'flex-start', marginBottom: Spacing.sm },
  time:          { fontWeight: '700', fontSize: 15, color: Colors.text },
  trainer:       { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  typeBadge: {
    borderRadius: Radius.full, paddingVertical: 3,
    paddingHorizontal: Spacing.sm, alignSelf: 'flex-start',
  },
  typeBadgeText: { fontWeight: '700', fontSize: 10, letterSpacing: 0.5, textTransform: 'uppercase' },
  bottomRow:     { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  spots:         { fontSize: 12, fontWeight: '600' },
  dots:          { flexDirection: 'row', gap: 3, alignItems: 'center' },
  dot:           { width: 7, height: 7, borderRadius: 4 },
  dotMore:       { fontSize: 10, color: Colors.textMuted },
  cancelledTag: {
    backgroundColor: Colors.errorLight, borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm, paddingVertical: 2,
  },
  cancelledTagText: { fontSize: 9, fontWeight: '700', color: Colors.error, letterSpacing: 0.5 },
  cancelReason:  { fontSize: 11, color: Colors.textMuted, marginTop: Spacing.xs },
  actionCol:     { paddingRight: Spacing.md, alignItems: 'center', minWidth: 64 },
  bookBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.md,
    paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md, minWidth: 56, alignItems: 'center',
  },
  bookBtnWaitlist: { backgroundColor: Colors.charcoal },
  bookBtnText:     { color: Colors.white, fontWeight: '700', fontSize: 12 },
  cancelBookBtn: {
    borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.border,
    paddingVertical: Spacing.sm, paddingHorizontal: Spacing.sm, minWidth: 56, alignItems: 'center',
  },
  cancelBookBtnText: { color: Colors.textSecondary, fontWeight: '600', fontSize: 12 },
  bookedBadge: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: Colors.confirmedBg, alignItems: 'center', justifyContent: 'center',
  },
  bookedBadgeText: { fontWeight: '700', fontSize: 13, color: Colors.confirmed },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function BookScreen() {
  const insets = useSafeAreaInsets();
  const user   = useAuthStore((s) => s.user);

  const [weekData,       setWeekData]       = useState<WeekSlots | null>(null);
  const [selectedDate,   setSelectedDate]   = useState<string>('');
  const [selectedDay,    setSelectedDay]    = useState<DaySlots | null>(null);
  const [loading,        setLoading]        = useState(true);
  const [refreshing,     setRefreshing]     = useState(false);
  const [bookingLoading, setBookingLoading] = useState<number | null>(null);

  // Pass modal
  const [passModalSlot,    setPassModalSlot]    = useState<ClassSlot | null>(null);
  const [passes,           setPasses]           = useState<UserSubscription[]>([]);
  const [passesLoading,    setPassesLoading]    = useState(false);
  const [passModalVisible, setPassModalVisible] = useState(false);

  // Week navigation
  const [currentWeek, setCurrentWeek] = useState<string | undefined>(undefined);

  const fetchWeek = useCallback(async (week?: string, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res  = await bookingApi.slotsByWeek(week);
      const data = res.data.data as WeekSlots;
      setWeekData(data);

      // Select today if in this week, else first day
      const today = new Date().toISOString().split('T')[0];
      const todayDay = data.days.find((d) => d.date === today);
      const target   = todayDay ?? data.days[0];
      setSelectedDate(target.date);
      setSelectedDay(target);
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Could not load schedule', text2: err?.message });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchWeek(); }, []);

  const onRefresh = () => { setRefreshing(true); fetchWeek(currentWeek, true); };

  const selectDay = (day: DaySlots) => {
    setSelectedDate(day.date);
    setSelectedDay(day);
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    if (!weekData) return;
    const target = direction === 'prev' ? weekData.prev_week : weekData.next_week;
    setCurrentWeek(target);
    setLoading(true);
    fetchWeek(target);
  };

  // ── Book a slot ─────────────────────────────────────────────────────────────
  const handleBook = async (slot: ClassSlot) => {
    // Fetch passes first, then show modal
    setPassModalSlot(slot);
    setPassesLoading(true);
    setPassModalVisible(true);
    try {
      const res = await subscriptionApi.mySubscriptions();
      setPasses(res.data.data.active ?? []);
    } catch {
      setPasses([]);
    } finally {
      setPassesLoading(false);
    }
  };

  const confirmBook = async (pass: UserSubscription) => {
    if (!passModalSlot) return;
    setPassModalVisible(false);
    setBookingLoading(passModalSlot.id);
    try {
      const isGuestPass = false; // guest passes handled differently
      await bookingApi.book(passModalSlot.id, pass.id, undefined);

      Toast.show({
        type:  'success',
        text1: 'Class Booked!',
        text2: `${classColor(passModalSlot.class_type).label} at ${formatTime(passModalSlot.start_time)}`,
      });

      // Refresh the day's slots
      fetchWeek(currentWeek, true);
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Booking Failed', text2: err?.message });
    } finally {
      setBookingLoading(null);
    }
  };

  // ── Cancel a booking ────────────────────────────────────────────────────────
  const handleCancel = (slot: ClassSlot) => {
    if (!slot.booking_id) return;

    Alert.alert(
      'Cancel Booking',
      `Cancel ${classColor(slot.class_type).label} at ${formatTime(slot.start_time)}?\n\nCancelling within 24 hours may incur a late fee.`,
      [
        { text: 'Keep Booking', style: 'cancel' },
        {
          text: 'Cancel Booking',
          style: 'destructive',
          onPress: async () => {
            setBookingLoading(slot.id);
            try {
              await bookingApi.cancel(slot.booking_id!);
              Toast.show({ type: 'success', text1: 'Booking Cancelled' });
              fetchWeek(currentWeek, true);
            } catch (err: any) {
              Toast.show({ type: 'error', text1: 'Cancel Failed', text2: err?.message });
            } finally {
              setBookingLoading(null);
            }
          },
        },
      ]
    );
  };

  // ─── Render ─────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={[s.loadingWrap, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={s.loadingText}>Loading schedule…</Text>
      </View>
    );
  }

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      {/* ── Header ── */}
      <View style={s.header}>
        <Text style={s.headerTitle}>Book a Class</Text>
        <Text style={s.headerSub}>Hot & Toned Pilates Studio</Text>
      </View>

      {/* ── Week navigator ── */}
      <View style={s.weekNav}>
        <TouchableOpacity style={s.weekArrow} onPress={() => navigateWeek('prev')} activeOpacity={0.7}>
          <Text style={s.weekArrowText}>‹</Text>
        </TouchableOpacity>
        <Text style={s.weekLabel}>
          {weekData
            ? `${formatDateShort(weekData.week_start)} – ${formatDateShort(weekData.week_end)}`
            : 'Loading…'}
        </Text>
        <TouchableOpacity style={s.weekArrow} onPress={() => navigateWeek('next')} activeOpacity={0.7}>
          <Text style={s.weekArrowText}>›</Text>
        </TouchableOpacity>
      </View>

      {/* ── Day selector tabs ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.dayTabsContent}
        style={s.dayTabsScroll}
      >
        {weekData?.days.map((day) => {
          const isSelected = day.date === selectedDate;
          const isToday    = day.is_today;
          const hasSlotsWithActivity = day.slots.some(
            (sl) => sl.user_status === 'confirmed' || sl.user_status === 'waitlisted'
          );
          return (
            <TouchableOpacity
              key={day.date}
              style={[
                s.dayTab,
                isSelected && s.dayTabSelected,
                day.is_past && s.dayTabPast,
              ]}
              onPress={() => selectDay(day)}
              activeOpacity={0.8}
            >
              <Text style={[s.dayTabLabel, isSelected && s.dayTabLabelSelected]}>
                {day.day_label}
              </Text>
              <Text style={[s.dayTabNum, isSelected && s.dayTabNumSelected, isToday && s.dayTabNumToday]}>
                {new Date(day.date + 'T12:00:00').getDate()}
              </Text>
              {hasSlotsWithActivity && (
                <View style={[s.dayDot, isSelected && s.dayDotSelected]} />
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* ── Class type legend ── */}
      <View style={s.legend}>
        {[
          { type: 'hot',      label: 'Hot' },
          { type: 'reformer', label: 'Reformer' },
          { type: 'cadillac', label: 'Cadillac' },
        ].map(({ type, label }) => {
          const ct = classColor(type);
          return (
            <View key={type} style={s.legendItem}>
              <View style={[s.legendDot, { backgroundColor: ct.text }]} />
              <Text style={s.legendLabel}>{label}</Text>
            </View>
          );
        })}
      </View>

      {/* ── Slots list ── */}
      <ScrollView
        style={s.slotsList}
        contentContainerStyle={[
          s.slotsContent,
          { paddingBottom: insets.bottom + 100 },
        ]}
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
        {/* Selected day heading */}
        {selectedDay && (
          <View style={s.dayHeading}>
            <Text style={s.dayHeadingText}>{selectedDay.full_label}</Text>
            {selectedDay.is_today && <View style={s.todayBadge}><Text style={s.todayBadgeText}>TODAY</Text></View>}
            {selectedDay.is_past  && <View style={s.pastBadge}><Text style={s.pastBadgeText}>PAST</Text></View>}
          </View>
        )}

        {!selectedDay || selectedDay.slots.length === 0 ? (
          <View style={s.emptyDay}>
            <Text style={s.emptyDayEmoji}>🧘</Text>
            <Text style={s.emptyDayTitle}>No classes today</Text>
            <Text style={s.emptyDayBody}>Check another day for available sessions.</Text>
          </View>
        ) : (
          selectedDay.slots.map((slot) => (
            <SlotCard
              key={slot.id}
              slot={slot}
              onBook={handleBook}
              onCancel={handleCancel}
              bookingLoading={bookingLoading}
            />
          ))
        )}
      </ScrollView>

      {/* ── Pass selector modal ── */}
      <PassSelectorModal
        visible={passModalVisible}
        slot={passModalSlot}
        passes={passes}
        onSelect={confirmBook}
        onClose={() => setPassModalVisible(false)}
        loading={passesLoading}
      />
    </View>
  );
}

function formatDateShort(dateStr: string): string {
  try {
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch { return dateStr; }
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  screen:      { flex: 1, backgroundColor: Colors.background },
  loadingWrap: { flex: 1, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center', gap: Spacing.md },
  loadingText: { fontSize: 14, color: Colors.textMuted },

  // Header
  header: {
    backgroundColor: Colors.charcoal,
    paddingHorizontal: Layout.screenPadding,
    paddingBottom: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  headerTitle: { fontFamily: 'Georgia', fontSize: 24, fontWeight: '600', color: Colors.white, letterSpacing: -0.5 },
  headerSub:   { fontSize: 12, color: Colors.primaryLight, marginTop: 2, letterSpacing: 0.8, textTransform: 'uppercase', fontWeight: '500' },

  // Week navigator
  weekNav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.charcoalMid,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
  },
  weekArrow:     { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  weekArrowText: { fontSize: 22, color: Colors.white, fontWeight: '300' },
  weekLabel:     { fontSize: 13, fontWeight: '600', color: Colors.textOnDark, letterSpacing: 0.3 },

  // Day tabs
  dayTabsScroll:   { backgroundColor: Colors.charcoalLight, maxHeight: 72 },
  dayTabsContent:  { paddingHorizontal: Spacing.sm, paddingVertical: Spacing.sm, gap: Spacing.xs },
  dayTab: {
    width: 48, height: 54, borderRadius: Radius.lg,
    alignItems: 'center', justifyContent: 'center', gap: 2,
    backgroundColor: 'transparent',
  },
  dayTabSelected:  { backgroundColor: Colors.primary },
  dayTabPast:      { opacity: 0.5 },
  dayTabLabel:     { fontSize: 10, fontWeight: '500', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' },
  dayTabLabelSelected: { color: Colors.white },
  dayTabNum:       { fontSize: 16, fontWeight: '700', color: 'rgba(255,255,255,0.9)' },
  dayTabNumSelected:   { color: Colors.white },
  dayTabNumToday:      { color: Colors.primaryLight },
  dayDot:   { width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.5)' },
  dayDotSelected: { backgroundColor: Colors.white },

  // Legend
  legend: {
    flexDirection: 'row', gap: Spacing.lg,
    paddingHorizontal: Layout.screenPadding,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  legendDot:  { width: 8, height: 8, borderRadius: 4 },
  legendLabel:{ fontSize: 11, color: Colors.textSecondary, fontWeight: '500' },

  // Slots
  slotsList:    { flex: 1 },
  slotsContent: { paddingHorizontal: Layout.screenPadding, paddingTop: Spacing.md },

  // Day heading
  dayHeading: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.md,
  },
  dayHeadingText: { fontFamily: 'Georgia', fontSize: 18, fontWeight: '600', color: Colors.text, flex: 1 },
  todayBadge: {
    backgroundColor: Colors.primary, borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm, paddingVertical: 2,
  },
  todayBadgeText: { fontSize: 9, fontWeight: '700', color: Colors.white, letterSpacing: 0.8 },
  pastBadge: {
    backgroundColor: Colors.surfaceAlt, borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm, paddingVertical: 2,
  },
  pastBadgeText: { fontSize: 9, fontWeight: '600', color: Colors.textMuted, letterSpacing: 0.8 },

  // Empty day
  emptyDay: {
    alignItems: 'center', paddingVertical: Spacing['4xl'],
    backgroundColor: Colors.surface, borderRadius: Radius.xl,
    borderWidth: 1, borderColor: Colors.borderLight, borderStyle: 'dashed',
  },
  emptyDayEmoji: { fontSize: 36, marginBottom: Spacing.md },
  emptyDayTitle: { fontWeight: '700', fontSize: 16, color: Colors.text, marginBottom: Spacing.xs },
  emptyDayBody:  { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
});
