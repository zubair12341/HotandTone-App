import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert, TextInput,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { useForm, Controller } from 'react-hook-form';
import { profileApi, subscriptionApi, authApi } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { Colors, Spacing, Radius, Shadows, Layout } from '@/constants/theme';
import type { UserSubscription } from '@/types/index';

// ─── Types ────────────────────────────────────────────────────────────────────
interface ProfileForm  { name: string; email: string; phone: string; }
interface PasswordForm { current_password: string; password: string; password_confirmation: string; }

// ─── Section types ────────────────────────────────────────────────────────────
type SectionKey = 'info' | 'password' | 'passes';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function classColor(type: string) {
  switch (type?.toLowerCase()) {
    case 'hot':      return { text: Colors.hot,      bg: Colors.hotBg };
    case 'reformer': return { text: Colors.reformer, bg: Colors.reformerBg };
    case 'cadillac': return { text: Colors.cadillac, bg: Colors.cadillacBg };
    default:         return { text: Colors.textSecondary, bg: Colors.surfaceAlt };
  }
}

// ─── Field Row ────────────────────────────────────────────────────────────────
function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={fr.row}>
      <Text style={fr.label}>{label}</Text>
      {children}
    </View>
  );
}
const fr = StyleSheet.create({
  row:   { marginBottom: Spacing.md },
  label: { fontSize: 11, fontWeight: '600', color: Colors.textMuted, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: Spacing.xs },
});

// ─── Inline Input ─────────────────────────────────────────────────────────────
function InlineInput({ value, onChange, onBlur, placeholder, keyboard, error, secure }: any) {
  const [focused, setFocused] = useState(false);
  return (
    <>
      <TextInput
        value={value}
        onChangeText={onChange}
        onBlur={() => { onBlur?.(); setFocused(false); }}
        onFocus={() => setFocused(true)}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        keyboardType={keyboard ?? 'default'}
        secureTextEntry={secure}
        autoCapitalize="none"
        style={[ii.input, focused && ii.focused, !!error && ii.error]}
      />
      {error ? <Text style={ii.errorText}>{error}</Text> : null}
    </>
  );
}
const ii = StyleSheet.create({
  input: {
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.md,
    fontSize: 15, color: Colors.text, backgroundColor: Colors.surfaceAlt,
  },
  focused: { borderColor: Colors.primary, backgroundColor: Colors.surface },
  error:   { borderColor: Colors.error },
  errorText: { fontSize: 11, color: Colors.error, marginTop: 4 },
});

// ─── Pass Card ────────────────────────────────────────────────────────────────
function PassCard({ pass }: { pass: UserSubscription }) {
  const pct = pass.is_unlimited || !pass.classes_total
    ? 1
    : Math.max(0, Math.min(1, (pass.classes_remaining ?? 0) / pass.classes_total));

  const statusColor = pass.status === 'active' ? Colors.success : Colors.textMuted;

  return (
    <View style={pc.card}>
      <View style={pc.topRow}>
        <Text style={pc.name} numberOfLines={1}>{pass.label}</Text>
        <View style={[pc.statusBadge, { backgroundColor: pass.status === 'active' ? Colors.confirmedBg : Colors.surfaceAlt }]}>
          <Text style={[pc.statusText, { color: statusColor }]}>
            {pass.status.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Credits bar */}
      {!pass.is_unlimited && pass.classes_total ? (
        <View style={pc.barWrap}>
          <View style={pc.barTrack}>
            <View style={[pc.barFill, { width: `${pct * 100}%` as any }]} />
          </View>
          <Text style={pc.barLabel}>
            {pass.classes_remaining ?? 0} / {pass.classes_total} classes
          </Text>
        </View>
      ) : pass.is_unlimited ? (
        <View style={pc.unlimitedRow}>
          <Text style={pc.unlimitedText}>∞  Unlimited classes</Text>
        </View>
      ) : null}

      {/* Meta row */}
      <View style={pc.metaRow}>
        {pass.end_date && (
          <Text style={pc.meta}>Expires {pass.end_date}</Text>
        )}
        {pass.renews_at && (
          <Text style={pc.meta}>Renews {pass.renews_at}</Text>
        )}
        {pass.amount_paid > 0 && (
          <Text style={pc.meta}>${pass.amount_paid.toFixed(2)} {pass.currency}</Text>
        )}
      </View>
    </View>
  );
}
const pc = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: Spacing.md, borderWidth: 1, borderColor: Colors.borderLight,
    marginBottom: Spacing.sm, ...Shadows.sm,
  },
  topRow:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.sm },
  name:        { flex: 1, fontWeight: '700', fontSize: 14, color: Colors.text, marginRight: Spacing.sm },
  statusBadge: { borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 2 },
  statusText:  { fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  barWrap:     { marginBottom: Spacing.sm },
  barTrack:    { height: 6, backgroundColor: Colors.surfaceAlt, borderRadius: Radius.full, overflow: 'hidden', marginBottom: 4 },
  barFill:     { height: 6, backgroundColor: Colors.primary, borderRadius: Radius.full },
  barLabel:    { fontSize: 11, color: Colors.textSecondary },
  unlimitedRow:{ marginBottom: Spacing.sm },
  unlimitedText:{ fontSize: 12, fontWeight: '600', color: Colors.primary },
  metaRow:     { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  meta:        { fontSize: 11, color: Colors.textMuted },
});

// ─── Section Header ───────────────────────────────────────────────────────────
function SectionHeader({
  title, icon, expanded, onToggle,
}: { title: string; icon: string; expanded: boolean; onToggle: () => void }) {
  return (
    <TouchableOpacity style={sh.row} onPress={onToggle} activeOpacity={0.8}>
      <View style={sh.iconWrap}>
        <Text style={sh.icon}>{icon}</Text>
      </View>
      <Text style={sh.title}>{title}</Text>
      <Text style={sh.arrow}>{expanded ? '∧' : '∨'}</Text>
    </TouchableOpacity>
  );
}
const sh = StyleSheet.create({
  row:     { flexDirection: 'row', alignItems: 'center', padding: Spacing.base, gap: Spacing.md },
  iconWrap:{ width: 36, height: 36, borderRadius: 10, backgroundColor: Colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  icon:    { fontSize: 16 },
  title:   { flex: 1, fontWeight: '600', fontSize: 15, color: Colors.text },
  arrow:   { fontSize: 13, color: Colors.textMuted, fontWeight: '700' },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const insets     = useSafeAreaInsets();
  const user       = useAuthStore((s) => s.user);
  const logout     = useAuthStore((s) => s.logout);
  const updateUser = useAuthStore((s) => s.updateUser);

  const [passes,        setPasses]        = useState<UserSubscription[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [refreshing,    setRefreshing]    = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [passSaving,    setPassSaving]    = useState(false);

  // Expanded sections
  const [expanded, setExpanded] = useState<Record<SectionKey, boolean>>({
    info: true, password: false, passes: true,
  });

  const toggleSection = (key: SectionKey) =>
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

  // ── Profile form ────────────────────────────────────────────────────────────
  const {
    control: profileControl,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    formState: { errors: profileErrors, isDirty: profileDirty },
  } = useForm<ProfileForm>({
    defaultValues: { name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '' },
  });

  // ── Password form ───────────────────────────────────────────────────────────
  const {
    control: passControl,
    handleSubmit: handlePassSubmit,
    reset: resetPass,
    watch: watchPass,
    formState: { errors: passErrors },
  } = useForm<PasswordForm>({
    defaultValues: { current_password: '', password: '', password_confirmation: '' },
  });
  const newPassword = watchPass('password');

  // ── Fetch passes ─────────────────────────────────────────────────────────────
  const fetchPasses = useCallback(async () => {
    try {
      const res  = await subscriptionApi.mySubscriptions();
      const data = res.data.data;
      setPasses([...(data.active ?? []), ...(data.inactive ?? [])]);
    } catch { /* silent */ }
  }, []);

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    await fetchPasses();
    setLoading(false);
    setRefreshing(false);
  }, [fetchPasses]);

  useEffect(() => { loadAll(); }, []);

  const onRefresh = () => { setRefreshing(true); loadAll(true); };

  // ── Save profile ─────────────────────────────────────────────────────────────
  const onSaveProfile = async (data: ProfileForm) => {
    setProfileSaving(true);
    try {
      await profileApi.update(data);
      updateUser({ name: data.name, email: data.email, phone: data.phone });
      resetProfile(data);
      Toast.show({ type: 'success', text1: 'Profile updated!' });
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Update failed', text2: err?.message });
    } finally {
      setProfileSaving(false);
    }
  };

  // ── Save password ─────────────────────────────────────────────────────────────
  const onSavePassword = async (data: PasswordForm) => {
    setPassSaving(true);
    try {
      await profileApi.updatePassword(data);
      resetPass();
      Toast.show({ type: 'success', text1: 'Password changed!', text2: 'You may need to log in again on other devices.' });
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Failed', text2: err?.message });
    } finally {
      setPassSaving(false);
    }
  };

  // ── Logout ───────────────────────────────────────────────────────────────────
  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          try { await authApi.logout(); } catch { /* ignore */ }
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[s.screen, { paddingTop: insets.top }]}>

        {/* ── Header ── */}
        <View style={s.header}>
          <View style={s.avatarCircle}>
            <Text style={s.avatarLetter}>
              {(user?.name ?? 'U')[0].toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.headerName}>{user?.name ?? '—'}</Text>
            <Text style={s.headerEmail}>{user?.email ?? '—'}</Text>
          </View>
          {user?.waiver_signed && (
            <View style={s.waiverBadge}>
              <Text style={s.waiverBadgeText}>✓ Waiver</Text>
            </View>
          )}
        </View>

        {loading ? (
          <View style={s.loadingWrap}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <ScrollView
            style={s.scroll}
            contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} colors={[Colors.primary]} />
            }
          >

            {/* ── Edit Profile ── */}
            <View style={s.card}>
              <SectionHeader
                title="Personal Information"
                icon="👤"
                expanded={expanded.info}
                onToggle={() => toggleSection('info')}
              />
              {expanded.info && (
                <View style={s.cardBody}>
                  <FieldRow label="Full Name">
                    <Controller
                      control={profileControl}
                      name="name"
                      rules={{ required: 'Name is required.' }}
                      render={({ field: { onChange, onBlur, value } }) => (
                        <InlineInput value={value} onChange={onChange} onBlur={onBlur}
                          placeholder="Your full name" error={profileErrors.name?.message} />
                      )}
                    />
                  </FieldRow>
                  <FieldRow label="Email">
                    <Controller
                      control={profileControl}
                      name="email"
                      rules={{ required: 'Email is required.', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email.' } }}
                      render={({ field: { onChange, onBlur, value } }) => (
                        <InlineInput value={value} onChange={onChange} onBlur={onBlur}
                          placeholder="your@email.com" keyboard="email-address" error={profileErrors.email?.message} />
                      )}
                    />
                  </FieldRow>
                  <FieldRow label="Phone">
                    <Controller
                      control={profileControl}
                      name="phone"
                      rules={{ required: 'Phone is required.' }}
                      render={({ field: { onChange, onBlur, value } }) => (
                        <InlineInput value={value} onChange={onChange} onBlur={onBlur}
                          placeholder="+1 234 567 8900" keyboard="phone-pad" error={profileErrors.phone?.message} />
                      )}
                    />
                  </FieldRow>
                  <TouchableOpacity
                    style={[s.saveBtn, !profileDirty && s.saveBtnDisabled]}
                    onPress={handleProfileSubmit(onSaveProfile)}
                    disabled={!profileDirty || profileSaving}
                    activeOpacity={0.8}
                  >
                    {profileSaving
                      ? <ActivityIndicator size="small" color={Colors.white} />
                      : <Text style={s.saveBtnText}>Save Changes</Text>
                    }
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* ── Change Password ── */}
            <View style={s.card}>
              <SectionHeader
                title="Change Password"
                icon="🔒"
                expanded={expanded.password}
                onToggle={() => toggleSection('password')}
              />
              {expanded.password && (
                <View style={s.cardBody}>
                  <FieldRow label="Current Password">
                    <Controller
                      control={passControl}
                      name="current_password"
                      rules={{ required: 'Enter your current password.' }}
                      render={({ field: { onChange, onBlur, value } }) => (
                        <InlineInput value={value} onChange={onChange} onBlur={onBlur}
                          placeholder="Current password" secure error={passErrors.current_password?.message} />
                      )}
                    />
                  </FieldRow>
                  <FieldRow label="New Password">
                    <Controller
                      control={passControl}
                      name="password"
                      rules={{ required: 'Enter a new password.', minLength: { value: 8, message: 'Min 8 characters.' } }}
                      render={({ field: { onChange, onBlur, value } }) => (
                        <InlineInput value={value} onChange={onChange} onBlur={onBlur}
                          placeholder="Min 8 characters" secure error={passErrors.password?.message} />
                      )}
                    />
                  </FieldRow>
                  <FieldRow label="Confirm New Password">
                    <Controller
                      control={passControl}
                      name="password_confirmation"
                      rules={{
                        required: 'Please confirm your password.',
                        validate: (v) => v === newPassword || 'Passwords do not match.',
                      }}
                      render={({ field: { onChange, onBlur, value } }) => (
                        <InlineInput value={value} onChange={onChange} onBlur={onBlur}
                          placeholder="Repeat new password" secure error={passErrors.password_confirmation?.message} />
                      )}
                    />
                  </FieldRow>
                  <TouchableOpacity
                    style={s.saveBtn}
                    onPress={handlePassSubmit(onSavePassword)}
                    disabled={passSaving}
                    activeOpacity={0.8}
                  >
                    {passSaving
                      ? <ActivityIndicator size="small" color={Colors.white} />
                      : <Text style={s.saveBtnText}>Update Password</Text>
                    }
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* ── My Passes ── */}
            <View style={s.card}>
              <SectionHeader
                title="My Passes & Subscriptions"
                icon="🎟"
                expanded={expanded.passes}
                onToggle={() => toggleSection('passes')}
              />
              {expanded.passes && (
                <View style={s.cardBody}>
                  {passes.length === 0 ? (
                    <View style={s.emptyPasses}>
                      <Text style={s.emptyPassesEmoji}>🎽</Text>
                      <Text style={s.emptyPassesTitle}>No passes yet</Text>
                      <Text style={s.emptyPassesBody}>Purchase a class pack or membership to get started.</Text>
                    </View>
                  ) : (
                    passes.map((p) => <PassCard key={p.id} pass={p} />)
                  )}
                </View>
              )}
            </View>

            {/* ── Studio Info ── */}
            <View style={s.studioCard}>
              <Text style={s.studioTitle}>Hot & Toned Pilates Studio</Text>
              <View style={s.studioRow}>
                <Text style={s.studioIcon}>📍</Text>
                <Text style={s.studioText}>9603 Broadway St, Pearland, TX 77584</Text>
              </View>
              <View style={s.studioRow}>
                <Text style={s.studioIcon}>📞</Text>
                <Text style={s.studioText}>+281 912 8016</Text>
              </View>
              <View style={s.studioRow}>
                <Text style={s.studioIcon}>✉️</Text>
                <Text style={s.studioText}>info@hotandtonedpilatesstudio.com</Text>
              </View>
            </View>

            {/* ── Logout ── */}
            <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
              <Text style={s.logoutText}>Log Out</Text>
            </TouchableOpacity>

            {/* App version */}
            <Text style={s.version}>Hot & Toned v1.0.0</Text>

          </ScrollView>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  screen:      { flex: 1, backgroundColor: Colors.background },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Header
  header: {
    backgroundColor: Colors.charcoal,
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Layout.screenPadding,
    paddingBottom: Spacing.lg,
    paddingTop: Spacing.sm,
    gap: Spacing.md,
  },
  avatarCircle: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarLetter: { fontFamily: 'Georgia', fontSize: 20, fontWeight: '700', color: Colors.white },
  headerName:   { fontFamily: 'Georgia', fontSize: 18, fontWeight: '600', color: Colors.white, letterSpacing: -0.3 },
  headerEmail:  { fontSize: 12, color: Colors.primaryLight, marginTop: 2 },
  waiverBadge:  { backgroundColor: Colors.confirmedBg, borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 4 },
  waiverBadgeText: { fontSize: 10, fontWeight: '700', color: Colors.confirmed },

  scroll: { flex: 1 },

  // Cards
  card: {
    backgroundColor: Colors.surface,
    marginHorizontal: Layout.screenPadding,
    marginTop: Spacing.md,
    borderRadius: Radius.xl,
    borderWidth: 1, borderColor: Colors.borderLight,
    overflow: 'hidden', ...Shadows.sm,
  },
  cardBody: { paddingHorizontal: Spacing.base, paddingBottom: Spacing.base },

  // Save button
  saveBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.md,
    paddingVertical: Spacing.md, alignItems: 'center',
    marginTop: Spacing.sm,
  },
  saveBtnDisabled: { backgroundColor: Colors.border },
  saveBtnText: { color: Colors.white, fontWeight: '700', fontSize: 14, letterSpacing: 0.3 },

  // Empty passes
  emptyPasses: { alignItems: 'center', paddingVertical: Spacing['2xl'] },
  emptyPassesEmoji: { fontSize: 32, marginBottom: Spacing.sm },
  emptyPassesTitle: { fontWeight: '700', fontSize: 15, color: Colors.text, marginBottom: Spacing.xs },
  emptyPassesBody:  { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },

  // Studio info card
  studioCard: {
    backgroundColor: Colors.charcoal,
    marginHorizontal: Layout.screenPadding,
    marginTop: Spacing.md,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    gap: Spacing.sm,
  },
  studioTitle: { fontFamily: 'Georgia', fontSize: 15, fontWeight: '600', color: Colors.white, marginBottom: Spacing.xs },
  studioRow:   { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  studioIcon:  { fontSize: 13, marginTop: 1 },
  studioText:  { flex: 1, fontSize: 12, color: 'rgba(255,255,255,0.65)', lineHeight: 18 },

  // Logout
  logoutBtn: {
    marginHorizontal: Layout.screenPadding,
    marginTop: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.5, borderColor: Colors.error,
    paddingVertical: Spacing.md, alignItems: 'center',
  },
  logoutText: { fontWeight: '700', fontSize: 14, color: Colors.error },

  // Version
  version: { textAlign: 'center', fontSize: 11, color: Colors.textMuted, marginTop: Spacing.lg, marginBottom: Spacing.sm },
});
