import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { subscriptionApi } from '@/services/api';
import { Colors, Spacing, Radius, Shadows, Layout } from '@/constants/theme';
import type { Plan, UserSubscription, GuestPass } from '@/types/index';

// ─── Types ────────────────────────────────────────────────────────────────────
type TabKey = 'plans' | 'my_passes' | 'guest_passes';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function classTypeColor(type: string) {
  switch (type?.toLowerCase()) {
    case 'hot':      return { bg: Colors.hotBg,       text: Colors.hot,       label: 'Hot' };
    case 'reformer': return { bg: Colors.reformerBg,  text: Colors.reformer,  label: 'Reformer' };
    case 'cadillac': return { bg: Colors.cadillacBg,  text: Colors.cadillac,  label: 'Cadillac' };
    default:         return { bg: Colors.surfaceAlt,  text: Colors.textMuted, label: type };
  }
}

function AllowedTypePills({ types }: { types: string[] }) {
  if (!types || types.length === 0) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
      {types.map((t) => {
        const ct = classTypeColor(t);
        return (
          <View key={t} style={[{ backgroundColor: ct.bg, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 2 }]}>
            <Text style={{ fontSize: 10, fontWeight: '700', color: ct.text, letterSpacing: 0.4 }}>
              {ct.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// ─── Plan Card ────────────────────────────────────────────────────────────────
function PlanCard({ plan, onSelect }: { plan: Plan; onSelect: (p: Plan) => void }) {
  const isMembership = plan.is_membership;

  return (
    <TouchableOpacity
      style={[pc.card, isMembership && pc.cardMembership]}
      onPress={() => onSelect(plan)}
      activeOpacity={0.85}
    >
      {isMembership && (
        <View style={pc.membershipTag}>
          <Text style={pc.membershipTagText}>MEMBERSHIP</Text>
        </View>
      )}
      {plan.is_intro_offer && (
        <View style={pc.introTag}>
          <Text style={pc.introTagText}>INTRO OFFER</Text>
        </View>
      )}

      <View style={pc.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={[pc.name, isMembership && pc.nameMembership]}>{plan.name}</Text>
          <AllowedTypePills types={plan.allowed_types} />
        </View>
        <View style={pc.priceBlock}>
          <Text style={[pc.price, isMembership && pc.priceMembership]}>
            ${plan.price.toFixed(0)}
          </Text>
          {isMembership && <Text style={pc.perMonth}>/mo</Text>}
        </View>
      </View>

      <View style={pc.metaRow}>
        {plan.class_count > 0 && (
          <View style={pc.metaChip}>
            <Text style={pc.metaChipText}>{plan.class_count} classes</Text>
          </View>
        )}
        {plan.is_membership && plan.class_count === 0 && (
          <View style={pc.metaChip}>
            <Text style={pc.metaChipText}>Unlimited</Text>
          </View>
        )}
        {plan.validity_days && (
          <View style={pc.metaChip}>
            <Text style={pc.metaChipText}>{plan.validity_days}d validity</Text>
          </View>
        )}
        {plan.guest_passes > 0 && (
          <View style={[pc.metaChip, pc.metaChipGold]}>
            <Text style={[pc.metaChipText, { color: Colors.primaryDark }]}>
              {plan.guest_passes} guest pass{plan.guest_passes > 1 ? 'es' : ''}
            </Text>
          </View>
        )}
      </View>

      {plan.notes ? <Text style={pc.notes}>{plan.notes}</Text> : null}

      <View style={[pc.cta, isMembership && pc.ctaMembership]}>
        <Text style={[pc.ctaText, isMembership && pc.ctaTextMembership]}>
          Purchase — ${plan.price.toFixed(2)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const pc = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl,
    padding: Spacing.base, marginBottom: Spacing.md,
    borderWidth: 1, borderColor: Colors.borderLight, ...Shadows.sm,
  },
  cardMembership: {
    borderColor: Colors.primary,
    borderWidth: 2,
    backgroundColor: '#FFFDF7',
  },
  membershipTag: {
    backgroundColor: Colors.primary, borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm, paddingVertical: 3,
    alignSelf: 'flex-start', marginBottom: Spacing.sm,
  },
  membershipTagText: { fontSize: 9, fontWeight: '700', color: Colors.white, letterSpacing: 1 },
  introTag: {
    backgroundColor: Colors.charcoal, borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm, paddingVertical: 3,
    alignSelf: 'flex-start', marginBottom: Spacing.sm,
  },
  introTagText: { fontSize: 9, fontWeight: '700', color: Colors.primaryLight, letterSpacing: 1 },
  topRow:    { flexDirection: 'row', alignItems: 'flex-start', marginBottom: Spacing.sm },
  name:      { fontFamily: 'Georgia', fontSize: 17, fontWeight: '600', color: Colors.text, lineHeight: 22 },
  nameMembership: { color: Colors.charcoal },
  priceBlock:{ alignItems: 'flex-end' },
  price:     { fontFamily: 'Georgia', fontSize: 28, fontWeight: '700', color: Colors.charcoal, lineHeight: 32 },
  priceMembership: { color: Colors.primary },
  perMonth:  { fontSize: 11, color: Colors.textMuted, marginTop: -2 },
  metaRow:   { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs, marginBottom: Spacing.sm },
  metaChip: {
    backgroundColor: Colors.surfaceAlt, borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm, paddingVertical: 3,
    borderWidth: 1, borderColor: Colors.borderLight,
  },
  metaChipGold: { backgroundColor: Colors.primaryLight + '30', borderColor: Colors.primaryLight },
  metaChipText:  { fontSize: 11, color: Colors.textSecondary, fontWeight: '500' },
  notes:     { fontSize: 12, color: Colors.textMuted, marginBottom: Spacing.sm, lineHeight: 18 },
  cta: {
    backgroundColor: Colors.charcoal, borderRadius: Radius.md,
    paddingVertical: Spacing.md, alignItems: 'center', marginTop: Spacing.xs,
  },
  ctaMembership: { backgroundColor: Colors.primary },
  ctaText:       { fontWeight: '700', fontSize: 14, color: Colors.white, letterSpacing: 0.3 },
  ctaTextMembership: { color: Colors.white },
});

// ─── My Pass Card ─────────────────────────────────────────────────────────────
function MyPassCard({ pass }: { pass: UserSubscription }) {
  const pct = pass.is_unlimited || !pass.classes_total
    ? 1
    : Math.max(0, Math.min(1, (pass.classes_remaining ?? 0) / (pass.classes_total ?? 1)));

  const statusColors: Record<string, { bg: string; text: string }> = {
    active:    { bg: Colors.confirmedBg, text: Colors.confirmed },
    expired:   { bg: Colors.surfaceAlt,  text: Colors.textMuted },
    cancelled: { bg: Colors.cancelledBg, text: Colors.cancelled },
  };
  const ss = statusColors[pass.status] ?? statusColors.expired;

  return (
    <View style={mp.card}>
      <View style={mp.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={mp.name} numberOfLines={2}>{pass.label}</Text>
          {pass.is_free_credit && (
            <View style={mp.freeTag}>
              <Text style={mp.freeTagText}>🎁 FREE CREDIT</Text>
            </View>
          )}
        </View>
        <View style={[mp.statusBadge, { backgroundColor: ss.bg }]}>
          <Text style={[mp.statusText, { color: ss.text }]}>{pass.status.toUpperCase()}</Text>
        </View>
      </View>

      {/* Credits bar */}
      {!pass.is_unlimited && pass.classes_total ? (
        <View style={mp.barSection}>
          <View style={mp.barRow}>
            <Text style={mp.barUsed}>
              {pass.classes_remaining ?? 0} remaining
            </Text>
            <Text style={mp.barTotal}>of {pass.classes_total}</Text>
          </View>
          <View style={mp.barTrack}>
            <View style={[
              mp.barFill,
              { width: `${pct * 100}%` as any },
              pass.status !== 'active' && mp.barFillInactive,
            ]} />
          </View>
        </View>
      ) : pass.is_unlimited ? (
        <View style={mp.unlimitedRow}>
          <Text style={mp.unlimitedText}>∞  Unlimited</Text>
        </View>
      ) : null}

      {/* Dates */}
      <View style={mp.datesRow}>
        {pass.start_date && (
          <Text style={mp.dateMeta}>Started {pass.start_date}</Text>
        )}
        {pass.end_date && (
          <Text style={mp.dateMeta}>
            {pass.status === 'active' ? 'Expires' : 'Expired'} {pass.end_date}
          </Text>
        )}
        {pass.renews_at && pass.status === 'active' && (
          <Text style={mp.dateMeta}>Renews {pass.renews_at}</Text>
        )}
      </View>

      {/* Cancel request notice */}
      {pass.cancel_request && (
        <View style={mp.cancelReqRow}>
          <Text style={mp.cancelReqText}>
            ⏳ Cancel request {pass.cancel_request.status}
          </Text>
        </View>
      )}

      {/* Amount paid */}
      {pass.amount_paid > 0 && (
        <Text style={mp.amountPaid}>
          Paid: ${pass.amount_paid.toFixed(2)} {pass.currency}
        </Text>
      )}
    </View>
  );
}

const mp = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl,
    padding: Spacing.base, marginBottom: Spacing.md,
    borderWidth: 1, borderColor: Colors.borderLight, ...Shadows.sm,
  },
  topRow:      { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, marginBottom: Spacing.sm },
  name:        { fontFamily: 'Georgia', fontSize: 15, fontWeight: '600', color: Colors.text, lineHeight: 20, flex: 1 },
  freeTag:     { marginTop: 4 },
  freeTagText: { fontSize: 10, fontWeight: '700', color: Colors.primary },
  statusBadge: { borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 3, alignSelf: 'flex-start' },
  statusText:  { fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  barSection:  { marginBottom: Spacing.sm },
  barRow:      { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  barUsed:     { fontSize: 13, fontWeight: '700', color: Colors.text },
  barTotal:    { fontSize: 12, color: Colors.textMuted },
  barTrack:    { height: 8, backgroundColor: Colors.surfaceAlt, borderRadius: Radius.full, overflow: 'hidden' },
  barFill:     { height: 8, backgroundColor: Colors.primary, borderRadius: Radius.full },
  barFillInactive: { backgroundColor: Colors.border },
  unlimitedRow:{ marginBottom: Spacing.sm },
  unlimitedText: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  datesRow:    { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: 4 },
  dateMeta:    { fontSize: 11, color: Colors.textMuted },
  cancelReqRow:{ backgroundColor: Colors.warningLight, borderRadius: Radius.sm, padding: Spacing.sm, marginTop: Spacing.xs },
  cancelReqText: { fontSize: 12, color: Colors.warning, fontWeight: '600' },
  amountPaid:  { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
});

// ─── Guest Pass Card ──────────────────────────────────────────────────────────
function GuestPassCard({ pass }: { pass: GuestPass }) {
  const isOwned    = pass.relation === 'owned';
  const isUsed     = pass.is_used;
  const isExpired  = pass.is_expired;
  const isActive   = !isUsed && !isExpired;
  const ct         = pass.class_type ? classTypeColor(pass.class_type) : null;

  function classTypeColor(t: string) {
    switch (t?.toLowerCase()) {
      case 'hot':      return { bg: Colors.hotBg,      text: Colors.hot };
      case 'reformer': return { bg: Colors.reformerBg, text: Colors.reformer };
      case 'cadillac': return { bg: Colors.cadillacBg, text: Colors.cadillac };
      default:         return { bg: Colors.surfaceAlt, text: Colors.textMuted };
    }
  }

  return (
    <View style={[gp.card, !isActive && gp.cardInactive]}>
      <View style={gp.topRow}>
        {/* Direction badge */}
        <View style={[gp.dirBadge, isOwned ? gp.dirOwned : gp.dirReceived]}>
          <Text style={[gp.dirText, isOwned ? gp.dirTextOwned : gp.dirTextReceived]}>
            {isOwned ? 'SENT' : 'RECEIVED'}
          </Text>
        </View>

        {/* Status badge */}
        <View style={[
          gp.statusBadge,
          isUsed ? gp.statusUsed : isExpired ? gp.statusExpired : gp.statusActive,
        ]}>
          <Text style={[
            gp.statusText,
            isUsed ? gp.statusTextUsed : isExpired ? gp.statusTextExpired : gp.statusTextActive,
          ]}>
            {isUsed ? 'USED' : isExpired ? 'EXPIRED' : 'ACTIVE'}
          </Text>
        </View>
      </View>

      {/* Guest / Owner info */}
      <Text style={gp.mainText}>
        {isOwned
          ? `To: ${pass.guest_name ?? pass.guest_email}`
          : `From: ${pass.owner?.name ?? 'Studio'}`
        }
      </Text>
      <Text style={gp.emailText}>
        {isOwned ? pass.guest_email : pass.owner?.email ?? ''}
      </Text>

      {/* Class type + valid until */}
      <View style={gp.metaRow}>
        {ct && pass.class_type && (
          <View style={[gp.typePill, { backgroundColor: ct.bg }]}>
            <Text style={[gp.typePillText, { color: ct.text }]}>
              {pass.class_type_label}
            </Text>
          </View>
        )}
        {pass.valid_until && (
          <Text style={gp.validText}>
            {isExpired ? 'Expired' : 'Valid until'} {pass.valid_until}
          </Text>
        )}
      </View>

      {/* Admin note */}
      {pass.admin_note && (
        <View style={gp.noteRow}>
          <Text style={gp.noteText}>Note: {pass.admin_note}</Text>
        </View>
      )}
    </View>
  );
}

const gp = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl,
    padding: Spacing.base, marginBottom: Spacing.md,
    borderWidth: 1, borderColor: Colors.borderLight, ...Shadows.sm,
  },
  cardInactive: { opacity: 0.65 },
  topRow:       { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.sm, alignItems: 'center' },
  dirBadge:     { borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 3 },
  dirOwned:     { backgroundColor: Colors.charcoal },
  dirReceived:  { backgroundColor: Colors.primaryLight + '50' },
  dirText:      { fontSize: 9, fontWeight: '700', letterSpacing: 0.8 },
  dirTextOwned: { color: Colors.primaryLight },
  dirTextReceived: { color: Colors.primaryDark },
  statusBadge:  { borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 3 },
  statusActive: { backgroundColor: Colors.confirmedBg },
  statusUsed:   { backgroundColor: Colors.surfaceAlt },
  statusExpired:{ backgroundColor: Colors.cancelledBg },
  statusText:   { fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  statusTextActive:  { color: Colors.confirmed },
  statusTextUsed:    { color: Colors.textMuted },
  statusTextExpired: { color: Colors.cancelled },
  mainText:  { fontWeight: '700', fontSize: 14, color: Colors.text, marginBottom: 2 },
  emailText: { fontSize: 12, color: Colors.textSecondary, marginBottom: Spacing.sm },
  metaRow:   { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' },
  typePill:  { borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 2 },
  typePillText: { fontSize: 10, fontWeight: '700' },
  validText: { fontSize: 12, color: Colors.textMuted },
  noteRow:   { backgroundColor: Colors.surfaceAlt, borderRadius: Radius.sm, padding: Spacing.sm, marginTop: Spacing.sm },
  noteText:  { fontSize: 11, color: Colors.textSecondary },
});

// ─── Plans grouped by category ────────────────────────────────────────────────
function PlansTab({
  plans, onSelect,
}: { plans: Plan[]; onSelect: (p: Plan) => void }) {
  // Group by category
  const grouped: Record<string, Plan[]> = {};
  plans.forEach((p) => {
    const cat = p.category?.trim() || 'Other';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(p);
  });

  if (plans.length === 0) {
    return (
      <View style={pt.empty}>
        <Text style={pt.emptyEmoji}>📋</Text>
        <Text style={pt.emptyTitle}>No plans available</Text>
        <Text style={pt.emptyBody}>Check back soon for available class packs and memberships.</Text>
      </View>
    );
  }

  return (
    <>
      {/* Stripe note */}
      <View style={pt.stripeNote}>
        <Text style={pt.stripeNoteIcon}>💳</Text>
        <Text style={pt.stripeNoteText}>
          Purchases are processed securely via Stripe. You'll need your card details ready.
        </Text>
      </View>

      {Object.entries(grouped).map(([category, catPlans]) => (
        <View key={category}>
          <Text style={pt.categoryLabel}>{category}</Text>
          {catPlans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} onSelect={onSelect} />
          ))}
        </View>
      ))}
    </>
  );
}

const pt = StyleSheet.create({
  empty:     { alignItems: 'center', paddingVertical: Spacing['4xl'] },
  emptyEmoji:{ fontSize: 36, marginBottom: Spacing.md },
  emptyTitle:{ fontFamily: 'Georgia', fontSize: 18, fontWeight: '600', color: Colors.text, marginBottom: Spacing.xs },
  emptyBody: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
  stripeNote: {
    flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm,
    backgroundColor: Colors.infoLight ?? '#DBEAFE', borderRadius: Radius.lg,
    padding: Spacing.md, marginBottom: Spacing.lg,
    borderWidth: 1, borderColor: Colors.info + '30',
  },
  stripeNoteIcon: { fontSize: 16 },
  stripeNoteText: { flex: 1, fontSize: 12, color: Colors.info, lineHeight: 18 },
  categoryLabel: {
    fontFamily: 'Georgia', fontSize: 16, fontWeight: '700',
    color: Colors.charcoal, marginBottom: Spacing.sm,
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
  },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function SubscriptionsScreen() {
  const insets = useSafeAreaInsets();

  const [activeTab,   setActiveTab]   = useState<TabKey>('plans');
  const [plans,       setPlans]       = useState<Plan[]>([]);
  const [myPasses,    setMyPasses]    = useState<{ active: UserSubscription[]; inactive: UserSubscription[] }>({ active: [], inactive: [] });
  const [guestPasses, setGuestPasses] = useState<{ my_passes: GuestPass[]; received_passes: GuestPass[] }>({ my_passes: [], received_passes: [] });
  const [loading,     setLoading]     = useState(true);
  const [refreshing,  setRefreshing]  = useState(false);
  const [showInactive, setShowInactive] = useState(false);

  const fetchAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [plansRes, myRes, guestRes] = await Promise.all([
        subscriptionApi.plans(),
        subscriptionApi.mySubscriptions(),
        subscriptionApi.guestPasses(),
      ]);
      setPlans(plansRes.data.data.all ?? []);
      setMyPasses(myRes.data.data ?? { active: [], inactive: [] });
      setGuestPasses(guestRes.data.data ?? { my_passes: [], received_passes: [] });
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Could not load subscriptions', text2: err?.message });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, []);

  const onRefresh = () => { setRefreshing(true); fetchAll(true); };

  const handleSelectPlan = (plan: Plan) => {
    Alert.alert(
      plan.name,
      `Price: $${plan.price.toFixed(2)}${plan.is_membership ? '/month' : ''}\n` +
      `${plan.class_count > 0 ? `Classes: ${plan.class_count}\n` : plan.is_membership ? 'Unlimited classes\n' : ''}` +
      `${plan.validity_days ? `Valid for: ${plan.validity_days} days\n` : ''}` +
      `\nPayment is processed via Stripe. This feature requires the Stripe payment integration (Phase 4).`,
      [{ text: 'OK' }]
    );
  };

  // ─── Counts for tab badges ────────────────────────────────────────────────────
  const activePassCount    = myPasses.active?.length ?? 0;
  const allGuestPassCount  = (guestPasses.my_passes?.length ?? 0) + (guestPasses.received_passes?.length ?? 0);
  const activeGuestCount   = (guestPasses.received_passes ?? []).filter((g) => !g.is_used && !g.is_expired).length;

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>

      {/* ── Header ── */}
      <View style={s.header}>
        <Text style={s.headerTitle}>Plans & Passes</Text>
        <Text style={s.headerSub}>Memberships, class packs & guest passes</Text>
      </View>

      {/* ── Tabs ── */}
      <View style={s.tabRow}>
        {([
          ['plans',       'Plans',        plans.length],
          ['my_passes',   'My Passes',    activePassCount],
          ['guest_passes','Guest Passes', activeGuestCount],
        ] as [TabKey, string, number][]).map(([key, label, badge]) => (
          <TouchableOpacity
            key={key}
            style={[s.tab, activeTab === key && s.tabActive]}
            onPress={() => setActiveTab(key)}
            activeOpacity={0.8}
          >
            <Text style={[s.tabText, activeTab === key && s.tabTextActive]} numberOfLines={1}>
              {label}
            </Text>
            {badge > 0 && (
              <View style={[s.tabBadge, activeTab === key && s.tabBadgeActive]}>
                <Text style={[s.tabBadgeText, activeTab === key && s.tabBadgeTextActive]}>
                  {badge}
                </Text>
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
          {/* ── Plans tab ── */}
          {activeTab === 'plans' && (
            <PlansTab plans={plans} onSelect={handleSelectPlan} />
          )}

          {/* ── My Passes tab ── */}
          {activeTab === 'my_passes' && (
            <>
              {myPasses.active?.length === 0 && myPasses.inactive?.length === 0 ? (
                <View style={s.empty}>
                  <Text style={s.emptyEmoji}>🎟</Text>
                  <Text style={s.emptyTitle}>No passes yet</Text>
                  <Text style={s.emptyBody}>
                    Purchase a class pack or membership from the Plans tab to get started.
                  </Text>
                  <TouchableOpacity style={s.emptyBtn} onPress={() => setActiveTab('plans')}>
                    <Text style={s.emptyBtnText}>View Plans →</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  {/* Active passes */}
                  {myPasses.active?.length > 0 && (
                    <>
                      <View style={s.groupHeader}>
                        <Text style={s.groupLabel}>Active</Text>
                        <View style={s.groupBadge}>
                          <Text style={s.groupBadgeText}>{myPasses.active.length}</Text>
                        </View>
                      </View>
                      {myPasses.active.map((p) => <MyPassCard key={p.id} pass={p} />)}
                    </>
                  )}

                  {/* Inactive / expired passes */}
                  {myPasses.inactive?.length > 0 && (
                    <>
                      <TouchableOpacity
                        style={s.toggleInactive}
                        onPress={() => setShowInactive((v) => !v)}
                        activeOpacity={0.8}
                      >
                        <Text style={s.toggleInactiveText}>
                          {showInactive ? '∧' : '∨'}  {myPasses.inactive.length} expired / cancelled pass{myPasses.inactive.length !== 1 ? 'es' : ''}
                        </Text>
                      </TouchableOpacity>
                      {showInactive && myPasses.inactive.map((p) => <MyPassCard key={p.id} pass={p} />)}
                    </>
                  )}
                </>
              )}
            </>
          )}

          {/* ── Guest Passes tab ── */}
          {activeTab === 'guest_passes' && (
            <>
              {allGuestPassCount === 0 ? (
                <View style={s.empty}>
                  <Text style={s.emptyEmoji}>🤝</Text>
                  <Text style={s.emptyTitle}>No guest passes</Text>
                  <Text style={s.emptyBody}>
                    Guest passes let you invite someone to join a class. They're included with some plans.
                  </Text>
                </View>
              ) : (
                <>
                  {/* Received guest passes (usable by this user) */}
                  {(guestPasses.received_passes ?? []).length > 0 && (
                    <>
                      <View style={s.groupHeader}>
                        <Text style={s.groupLabel}>Received for You</Text>
                      </View>
                      {guestPasses.received_passes.map((g) => <GuestPassCard key={g.id} pass={g} />)}
                    </>
                  )}

                  {/* Passes this user sent to guests */}
                  {(guestPasses.my_passes ?? []).length > 0 && (
                    <>
                      <View style={s.groupHeader}>
                        <Text style={s.groupLabel}>Sent to Guests</Text>
                      </View>
                      {guestPasses.my_passes.map((g) => <GuestPassCard key={g.id} pass={g} />)}
                    </>
                  )}
                </>
              )}
            </>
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
    paddingVertical: Spacing.md, gap: 4,
    borderBottomWidth: 2.5, borderBottomColor: 'transparent',
    paddingHorizontal: 4,
  },
  tabActive:     { borderBottomColor: Colors.primary },
  tabText:       { fontSize: 12, fontWeight: '600', color: Colors.textMuted },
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

  // Group headers
  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.sm },
  groupLabel:  { fontFamily: 'Georgia', fontSize: 16, fontWeight: '600', color: Colors.charcoal },
  groupBadge: {
    backgroundColor: Colors.primary, borderRadius: Radius.full,
    width: 22, height: 22, alignItems: 'center', justifyContent: 'center',
  },
  groupBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.white },

  // Toggle inactive
  toggleInactive: {
    paddingVertical: Spacing.md,
    borderTopWidth: 1, borderTopColor: Colors.borderLight,
    marginVertical: Spacing.sm,
  },
  toggleInactiveText: { fontSize: 13, color: Colors.textMuted, fontWeight: '600' },

  // Empty states
  empty:     { alignItems: 'center', paddingVertical: Spacing['4xl'] },
  emptyEmoji:{ fontSize: 40, marginBottom: Spacing.md },
  emptyTitle:{ fontFamily: 'Georgia', fontSize: 18, fontWeight: '600', color: Colors.text, marginBottom: Spacing.sm },
  emptyBody: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: Spacing.lg },
  emptyBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.md,
    paddingVertical: Spacing.sm, paddingHorizontal: Spacing.xl,
  },
  emptyBtnText: { fontWeight: '700', fontSize: 14, color: Colors.white },
});
