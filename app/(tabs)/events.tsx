import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator, Modal, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { eventApi } from '@/services/api';
import { Colors, Spacing, Radius, Shadows, Layout } from '@/constants/theme';
import type { StudioEvent } from '@/types/index';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatTime(t: string | null): string {
  if (!t) return '';
  try {
    const [h, m] = t.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${ampm}`;
  } catch { return t; }
}

function spotsText(event: StudioEvent): string {
  if (event.is_full)        return 'Fully Booked';
  if (!event.capacity)      return 'Open';
  if ((event.spots_left ?? 0) <= 5) return `${event.spots_left} spots left`;
  return `${event.spots_left} / ${event.capacity} spots`;
}

function spotsColor(event: StudioEvent): string {
  if (event.is_full)                    return Colors.error;
  if ((event.spots_left ?? 99) <= 5)    return Colors.warning;
  return Colors.success;
}

type TabKey = 'upcoming' | 'my';

// ─── Event Card ───────────────────────────────────────────────────────────────
function EventCard({
  event, onPress,
}: { event: StudioEvent; onPress: (e: StudioEvent) => void }) {
  const isPast    = event.is_past;
  const isBooked  = event.already_booked;
  const isFull    = event.is_full;

  return (
    <TouchableOpacity
      style={[ec.card, isPast && ec.cardPast]}
      onPress={() => onPress(event)}
      activeOpacity={0.85}
    >
      {/* Gold accent top bar */}
      <View style={[ec.topAccent, isBooked && ec.topAccentBooked]} />

      <View style={ec.body}>
        {/* Date badge + name */}
        <View style={ec.headRow}>
          <View style={ec.dateBadge}>
            <Text style={ec.dateMonth}>
              {new Date(event.event_date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}
            </Text>
            <Text style={ec.dateDay}>
              {new Date(event.event_date + 'T12:00:00').getDate()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={ec.name} numberOfLines={2}>{event.name}</Text>
            <Text style={ec.time}>
              {formatTime(event.start_time)}
              {event.end_time ? ` – ${formatTime(event.end_time)}` : ''}
            </Text>
          </View>
          <Text style={ec.price}>{event.price_formatted}</Text>
        </View>

        {/* Bottom row: spots + status */}
        <View style={ec.bottomRow}>
          {!isPast && (
            <Text style={[ec.spots, { color: spotsColor(event) }]}>
              {spotsText(event)}
            </Text>
          )}
          {isPast && <Text style={ec.pastLabel}>Event ended</Text>}

          {isBooked && (
            <View style={ec.bookedBadge}>
              <Text style={ec.bookedBadgeText}>✓ Booked</Text>
            </View>
          )}
          {!isBooked && !isPast && event.can_book && (
            <View style={ec.bookNowBadge}>
              <Text style={ec.bookNowText}>Book →</Text>
            </View>
          )}
          {!isBooked && !isPast && isFull && (
            <View style={ec.fullBadge}>
              <Text style={ec.fullBadgeText}>Full</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const ec = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    marginBottom: Spacing.md,
    borderWidth: 1, borderColor: Colors.borderLight,
    ...Shadows.md,
  },
  cardPast:         { opacity: 0.65 },
  topAccent:        { height: 4, backgroundColor: Colors.primary },
  topAccentBooked:  { backgroundColor: Colors.success },
  body:             { padding: Spacing.base },
  headRow:          { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, marginBottom: Spacing.md },
  dateBadge: {
    width: 48, borderRadius: Radius.lg,
    backgroundColor: Colors.charcoal,
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: Spacing.sm,
  },
  dateMonth:  { fontSize: 9, fontWeight: '700', color: Colors.primary, letterSpacing: 1, textTransform: 'uppercase' },
  dateDay:    { fontSize: 22, fontWeight: '700', color: Colors.white, lineHeight: 26 },
  name:       { fontFamily: 'Georgia', fontSize: 16, fontWeight: '600', color: Colors.text, lineHeight: 22, marginBottom: 2 },
  time:       { fontSize: 12, color: Colors.textSecondary },
  price:      { fontFamily: 'Georgia', fontSize: 20, fontWeight: '700', color: Colors.primary },
  bottomRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  spots:      { fontSize: 12, fontWeight: '600' },
  pastLabel:  { fontSize: 12, color: Colors.textMuted },
  bookedBadge:{ backgroundColor: Colors.confirmedBg, borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 3 },
  bookedBadgeText:{ fontSize: 11, fontWeight: '700', color: Colors.confirmed },
  bookNowBadge:{ backgroundColor: Colors.primary, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 3 },
  bookNowText: { fontSize: 11, fontWeight: '700', color: Colors.white },
  fullBadge:  { backgroundColor: Colors.errorLight, borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 3 },
  fullBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.error },
});

// ─── Event Detail Modal ───────────────────────────────────────────────────────
interface DetailModalProps {
  event:    StudioEvent | null;
  visible:  boolean;
  onClose:  () => void;
  onBook:   (event: StudioEvent) => void;
  booking:  boolean;
}

function EventDetailModal({ event, visible, onClose, onBook, booking }: DetailModalProps) {
  const insets = useSafeAreaInsets();
  if (!event) return null;

  const canBook = event.can_book && !event.already_booked && !event.is_past;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={dm.overlay}>
        <TouchableOpacity style={dm.backdrop} activeOpacity={1} onPress={onClose} />
        <View style={[dm.sheet, { paddingBottom: insets.bottom + Spacing.base }]}>
          <View style={dm.handle} />

          {/* Gold top bar */}
          <View style={[dm.topBar, event.already_booked && dm.topBarBooked]} />

          <ScrollView showsVerticalScrollIndicator={false} style={dm.scroll}>
            {/* Header */}
            <View style={dm.header}>
              <View style={dm.dateBadgeLg}>
                <Text style={dm.dateBadgeMonth}>
                  {new Date(event.event_date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}
                </Text>
                <Text style={dm.dateBadgeDay}>
                  {new Date(event.event_date + 'T12:00:00').getDate()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={dm.title}>{event.name}</Text>
                <Text style={dm.dateLabel}>{event.event_date_label}</Text>
              </View>
            </View>

            {/* Info rows */}
            <View style={dm.infoGrid}>
              <View style={dm.infoItem}>
                <Text style={dm.infoIcon}>🕐</Text>
                <View>
                  <Text style={dm.infoLabel}>Time</Text>
                  <Text style={dm.infoValue}>{event.time_range || formatTime(event.start_time)}</Text>
                </View>
              </View>
              <View style={dm.infoItem}>
                <Text style={dm.infoIcon}>💰</Text>
                <View>
                  <Text style={dm.infoLabel}>Price</Text>
                  <Text style={[dm.infoValue, { color: Colors.primary }]}>{event.price_formatted}</Text>
                </View>
              </View>
              <View style={dm.infoItem}>
                <Text style={dm.infoIcon}>👥</Text>
                <View>
                  <Text style={dm.infoLabel}>Availability</Text>
                  <Text style={[dm.infoValue, { color: spotsColor(event) }]}>{spotsText(event)}</Text>
                </View>
              </View>
              {event.confirmed_count > 0 && (
                <View style={dm.infoItem}>
                  <Text style={dm.infoIcon}>✓</Text>
                  <View>
                    <Text style={dm.infoLabel}>Registered</Text>
                    <Text style={dm.infoValue}>{event.confirmed_count} attendees</Text>
                  </View>
                </View>
              )}
            </View>

            {/* Status notice */}
            {event.already_booked && (
              <View style={dm.bookedNotice}>
                <Text style={dm.bookedNoticeIcon}>✓</Text>
                <Text style={dm.bookedNoticeText}>You're registered for this event!</Text>
              </View>
            )}
            {event.cannot_book_reason && !event.already_booked && (
              <View style={dm.reasonNotice}>
                <Text style={dm.reasonNoticeText}>{event.cannot_book_reason}</Text>
              </View>
            )}

            {/* Cancellation policy note */}
            <View style={dm.policyNote}>
              <Text style={dm.policyText}>
                All sales are final and non-refundable. Please review our studio policies before booking.
              </Text>
            </View>
          </ScrollView>

          {/* CTA */}
          {canBook && (
            <View style={dm.ctaWrap}>
              <TouchableOpacity
                style={dm.ctaBtn}
                onPress={() => onBook(event)}
                disabled={booking}
                activeOpacity={0.85}
              >
                {booking
                  ? <ActivityIndicator size="small" color={Colors.white} />
                  : <Text style={dm.ctaBtnText}>Book Now — {event.price_formatted}</Text>
                }
              </TouchableOpacity>
            </View>
          )}
          {event.already_booked && (
            <View style={dm.ctaWrap}>
              <View style={[dm.ctaBtn, dm.ctaBtnBooked]}>
                <Text style={[dm.ctaBtnText, { color: Colors.confirmed }]}>✓ You're Registered</Text>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const dm = StyleSheet.create({
  overlay:    { flex: 1, justifyContent: 'flex-end' },
  backdrop:   { ...StyleSheet.absoluteFillObject, backgroundColor: Colors.overlay },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius['2xl'],
    borderTopRightRadius: Radius['2xl'],
    maxHeight: '88%',
  },
  handle:      { width: 36, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginVertical: Spacing.sm },
  topBar:      { height: 4, backgroundColor: Colors.primary, marginHorizontal: Spacing.base, borderRadius: Radius.full, marginBottom: Spacing.md },
  topBarBooked:{ backgroundColor: Colors.success },
  scroll:      { paddingHorizontal: Spacing.base },
  header:      { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, marginBottom: Spacing.lg },
  dateBadgeLg: {
    width: 56, borderRadius: Radius.lg, backgroundColor: Colors.charcoal,
    alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.sm,
  },
  dateBadgeMonth: { fontSize: 10, fontWeight: '700', color: Colors.primary, letterSpacing: 1 },
  dateBadgeDay:   { fontSize: 28, fontWeight: '700', color: Colors.white },
  title:       { fontFamily: 'Georgia', fontSize: 20, fontWeight: '700', color: Colors.text, lineHeight: 26, marginBottom: 4 },
  dateLabel:   { fontSize: 13, color: Colors.textSecondary },
  infoGrid:    { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md, marginBottom: Spacing.lg },
  infoItem:    { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, width: '45%' },
  infoIcon:    { fontSize: 18 },
  infoLabel:   { fontSize: 10, color: Colors.textMuted, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  infoValue:   { fontSize: 14, fontWeight: '700', color: Colors.text },
  bookedNotice: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.confirmedBg, borderRadius: Radius.lg,
    padding: Spacing.md, marginBottom: Spacing.md,
  },
  bookedNoticeIcon: { fontSize: 18, color: Colors.confirmed },
  bookedNoticeText: { fontWeight: '600', fontSize: 14, color: Colors.confirmed },
  reasonNotice: {
    backgroundColor: Colors.warningLight, borderRadius: Radius.lg,
    padding: Spacing.md, marginBottom: Spacing.md,
  },
  reasonNoticeText: { fontSize: 13, color: Colors.warning, fontWeight: '600' },
  policyNote: {
    backgroundColor: Colors.surfaceAlt, borderRadius: Radius.md,
    padding: Spacing.md, marginBottom: Spacing.xl,
  },
  policyText: { fontSize: 11, color: Colors.textMuted, lineHeight: 18 },
  ctaWrap:    { paddingHorizontal: Spacing.base, paddingTop: Spacing.sm },
  ctaBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.lg,
    paddingVertical: Spacing.md, alignItems: 'center',
  },
  ctaBtnBooked: { backgroundColor: Colors.confirmedBg },
  ctaBtnText:   { fontWeight: '700', fontSize: 16, color: Colors.white },
});

// ─── My Event Row ─────────────────────────────────────────────────────────────
function MyEventRow({ item }: { item: any }) {
  const event = item.event;
  if (!event) return null;
  const isPast = event.is_past;

  return (
    <View style={[mer.row, isPast && mer.rowPast]}>
      <View style={mer.dateBadge}>
        <Text style={mer.month}>
          {new Date(event.event_date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}
        </Text>
        <Text style={mer.day}>
          {new Date(event.event_date + 'T12:00:00').getDate()}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={mer.name} numberOfLines={1}>{event.name}</Text>
        <Text style={mer.meta}>{event.time_range}  ·  {event.price_formatted}</Text>
        {item.payment_status === 'paid' && (
          <Text style={mer.paid}>✓ Paid</Text>
        )}
      </View>
      <View style={[mer.statusBadge, isPast ? mer.statusPast : mer.statusUpcoming]}>
        <Text style={[mer.statusText, isPast ? mer.statusTextPast : mer.statusTextUpcoming]}>
          {isPast ? 'Past' : 'Upcoming'}
        </Text>
      </View>
    </View>
  );
}

const mer = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.borderLight, ...Shadows.sm,
  },
  rowPast:   { opacity: 0.7 },
  dateBadge: {
    width: 40, borderRadius: Radius.md, backgroundColor: Colors.charcoal,
    alignItems: 'center', justifyContent: 'center', paddingVertical: 6,
  },
  month: { fontSize: 8, fontWeight: '700', color: Colors.primary, letterSpacing: 0.8 },
  day:   { fontSize: 18, fontWeight: '700', color: Colors.white, lineHeight: 22 },
  name:  { fontWeight: '700', fontSize: 14, color: Colors.text, marginBottom: 2 },
  meta:  { fontSize: 12, color: Colors.textSecondary },
  paid:  { fontSize: 11, color: Colors.success, fontWeight: '600', marginTop: 2 },
  statusBadge:        { borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 3 },
  statusUpcoming:     { backgroundColor: Colors.primaryLight + '40' },
  statusPast:         { backgroundColor: Colors.surfaceAlt },
  statusText:         { fontSize: 10, fontWeight: '700' },
  statusTextUpcoming: { color: Colors.primaryDark },
  statusTextPast:     { color: Colors.textMuted },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function EventsScreen() {
  const insets = useSafeAreaInsets();

  const [activeTab,   setActiveTab]   = useState<TabKey>('upcoming');
  const [events,      setEvents]      = useState<StudioEvent[]>([]);
  const [myEvents,    setMyEvents]    = useState<{ upcoming: any[]; past: any[] }>({ upcoming: [], past: [] });
  const [loading,     setLoading]     = useState(true);
  const [refreshing,  setRefreshing]  = useState(false);
  const [booking,     setBooking]     = useState(false);

  // Modal
  const [detailEvent,   setDetailEvent]   = useState<StudioEvent | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);

  const fetchAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [evRes, myRes] = await Promise.all([
        eventApi.list('upcoming'),
        eventApi.myEvents(),
      ]);
      setEvents(evRes.data.data.events ?? []);
      setMyEvents(myRes.data.data ?? { upcoming: [], past: [] });
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Could not load events', text2: err?.message });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, []);

  const onRefresh = () => { setRefreshing(true); fetchAll(true); };

  const openDetail = (event: StudioEvent) => {
    setDetailEvent(event);
    setDetailVisible(true);
  };

  // ── Book event ───────────────────────────────────────────────────────────────
  // NOTE: Event booking requires Stripe payment on your Laravel backend.
  // The mobile app needs Stripe React Native SDK for this to work.
  // For now this shows the intent — full Stripe integration is Phase 4.
  const handleBookEvent = async (event: StudioEvent) => {
    setDetailVisible(false);
    Alert.alert(
      'Book Event',
      `${event.name}\n\nPrice: ${event.price_formatted}\n\nEvent booking requires card payment. This feature requires the Stripe payment integration (Phase 4).`,
      [
        { text: 'OK', style: 'default' },
      ]
    );
  };

  // ─── Render ──────────────────────────────────────────────────────────────────
  const allMyEvents = [...(myEvents.upcoming ?? []), ...(myEvents.past ?? [])];

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>

      {/* ── Header ── */}
      <View style={s.header}>
        <Text style={s.headerTitle}>Events</Text>
        <Text style={s.headerSub}>Special workshops & classes</Text>
      </View>

      {/* ── Tabs ── */}
      <View style={s.tabRow}>
        {([
          ['upcoming', 'Upcoming Events', events.length],
          ['my',       'My Bookings',     allMyEvents.length],
        ] as [TabKey, string, number][]).map(([key, label, count]) => (
          <TouchableOpacity
            key={key}
            style={[s.tab, activeTab === key && s.tabActive]}
            onPress={() => setActiveTab(key)}
            activeOpacity={0.8}
          >
            <Text style={[s.tabText, activeTab === key && s.tabTextActive]}>{label}</Text>
            {count > 0 && (
              <View style={[s.tabBadge, activeTab === key && s.tabBadgeActive]}>
                <Text style={[s.tabBadgeText, activeTab === key && s.tabBadgeTextActive]}>{count}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Content ── */}
      {loading ? (
        <View style={s.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <ScrollView
          style={s.scroll}
          contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 100 }]}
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
          {activeTab === 'upcoming' ? (
            events.length === 0 ? (
              <View style={s.empty}>
                <Text style={s.emptyEmoji}>🎉</Text>
                <Text style={s.emptyTitle}>No upcoming events</Text>
                <Text style={s.emptyBody}>Check back soon for special workshops and events.</Text>
              </View>
            ) : (
              events.map((event) => (
                <EventCard key={event.id} event={event} onPress={openDetail} />
              ))
            )
          ) : (
            allMyEvents.length === 0 ? (
              <View style={s.empty}>
                <Text style={s.emptyEmoji}>📋</Text>
                <Text style={s.emptyTitle}>No event bookings yet</Text>
                <Text style={s.emptyBody}>Events you book will appear here.</Text>
              </View>
            ) : (
              <>
                {(myEvents.upcoming ?? []).length > 0 && (
                  <>
                    <Text style={s.groupLabel}>Upcoming</Text>
                    {(myEvents.upcoming ?? []).map((item: any) => (
                      <MyEventRow key={item.booking_id} item={item} />
                    ))}
                  </>
                )}
                {(myEvents.past ?? []).length > 0 && (
                  <>
                    <Text style={s.groupLabel}>Past Events</Text>
                    {(myEvents.past ?? []).map((item: any) => (
                      <MyEventRow key={item.booking_id} item={item} />
                    ))}
                  </>
                )}
              </>
            )
          )}
        </ScrollView>
      )}

      {/* ── Detail Modal ── */}
      <EventDetailModal
        event={detailEvent}
        visible={detailVisible}
        onClose={() => setDetailVisible(false)}
        onBook={handleBookEvent}
        booking={booking}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  screen:      { flex: 1, backgroundColor: Colors.background },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header: {
    backgroundColor: Colors.charcoal,
    paddingHorizontal: Layout.screenPadding,
    paddingBottom: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  headerTitle: { fontFamily: 'Georgia', fontSize: 24, fontWeight: '600', color: Colors.white, letterSpacing: -0.5 },
  headerSub:   { fontSize: 12, color: Colors.primaryLight, marginTop: 2, letterSpacing: 0.8, textTransform: 'uppercase', fontWeight: '500' },

  tabRow: { flexDirection: 'row', backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  tab: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: Spacing.md, gap: Spacing.xs,
    borderBottomWidth: 2.5, borderBottomColor: 'transparent',
  },
  tabActive:     { borderBottomColor: Colors.primary },
  tabText:       { fontSize: 13, fontWeight: '600', color: Colors.textMuted },
  tabTextActive: { color: Colors.primary },
  tabBadge: {
    minWidth: 18, height: 18, borderRadius: 9,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  tabBadgeActive:    { backgroundColor: Colors.primary },
  tabBadgeText:      { fontSize: 10, fontWeight: '700', color: Colors.textMuted },
  tabBadgeTextActive:{ color: Colors.white },

  scroll:        { flex: 1 },
  scrollContent: { paddingHorizontal: Layout.screenPadding, paddingTop: Spacing.lg },

  empty:       { alignItems: 'center', paddingVertical: Spacing['4xl'] },
  emptyEmoji:  { fontSize: 40, marginBottom: Spacing.md },
  emptyTitle:  { fontFamily: 'Georgia', fontSize: 18, fontWeight: '600', color: Colors.text, marginBottom: Spacing.sm },
  emptyBody:   { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },

  groupLabel: {
    fontFamily: 'Georgia', fontSize: 16, fontWeight: '600',
    color: Colors.text, marginBottom: Spacing.sm, marginTop: Spacing.sm,
  },
});
