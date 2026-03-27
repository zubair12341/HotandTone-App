import Button from '@/components/common/Button';
import SignaturePad from '@/components/common/SignaturePad';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { waiverApi } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { router } from 'expo-router';
import React, { useState, useRef, useCallback } from 'react';
import {
  ScrollView, StyleSheet, Text,
  TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

const SECTIONS = [
  {
    heading: 'ASSUMPTION OF RISK',
    body: 'You agree that if you engage in any training, physical exercise, class, instruction, or activity, you do so at your own risk and assume the risk of any and all injury or damage you may suffer. Your assumption of risk includes injuries or damages arising out of the active or passive negligence of Hot & Toned Pilates LLC.',
  },
  {
    heading: 'MEDICAL DISCLOSURE',
    body: 'You warrant that you are in good physical health and have consulted a physician regarding your ability to safely participate in Training. You are solely responsible for any medical expenses incurred in connection with Training.',
  },
  {
    heading: 'RELEASE OF LIABILITY',
    body: 'You hereby release and discharge Hot & Toned Pilates LLC, its owner Leonor Perez, instructors, employees, and contractors from any and all claims arising out of your participation in Training, use of the premises, or use of equipment, whether or not arising from negligence.',
  },
  {
    heading: 'INDEMNIFICATION',
    body: 'You agree to defend, indemnify, and hold harmless Hot & Toned Pilates Studio LLC against any losses, costs, damages, liabilities, and expenses arising out of your participation in Training or use of the premises.',
  },
  {
    heading: 'ACKNOWLEDGMENTS',
    body: 'By signing below, you acknowledge that you have carefully read and fully understand this Agreement, and voluntarily give up your right to bring a legal action against Hot & Toned Pilates Studio LLC for negligence.',
  },
  {
    heading: 'MEDIA RELEASE',
    body: 'You grant Hot & Toned Pilates Studio LLC the unrestricted right to photograph, film, or record you while participating in classes or activities at the studio for promotional or educational purposes.',
  },
];

export default function WaiverScreen() {
  const insets     = useSafeAreaInsets();
  const updateUser = useAuthStore((s) => s.updateUser);

  const [agreed,       setAgreed]       = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [hasSig,       setHasSig]       = useState(false);

  // Ref to get current paths from SignaturePad on submit
  const getPathsRef = useRef<() => { d: string }[]>(() => []);

  const handleGetPaths = useCallback((fn: () => { d: string }[]) => {
    getPathsRef.current = fn;
  }, []);

  const handleSigned = useCallback((signed: boolean) => {
    setHasSig(signed);
  }, []);

  const handleSubmit = async () => {
    if (!agreed) {
      Toast.show({ type: 'error', text1: 'Please check the agreement box first.' });
      return;
    }
    if (!hasSig) {
      Toast.show({ type: 'error', text1: 'Please draw your signature.' });
      return;
    }

    setLoading(true);
    try {
      // Build a simple SVG from the captured paths
      const paths   = getPathsRef.current();
      const svgBody = paths.map((p) =>
        `<path d="${p.d}" stroke="#000" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
      ).join('');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200">${svgBody}</svg>`;

      // Use encodeURIComponent for safe encoding (btoa not reliable in RN)
      const sigData = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

      await waiverApi.sign(sigData);
      updateUser({ waiver_signed: true });
      Toast.show({ type: 'success', text1: 'Waiver Signed!', text2: 'Welcome to Hot & Toned!' });
      router.replace('/(tabs)/home');
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Submission Failed', text2: err?.message ?? 'Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      {/* Warning banner */}
      <View style={s.banner}>
        <Text style={s.bannerIcon}>⚠️</Text>
        <Text style={s.bannerText}>Sign this waiver once to unlock class booking</Text>
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Title */}
        <Text style={s.title}>Liability Waiver{'\n'}& Release</Text>
        <Text style={s.titleSub}>Hot & Toned Pilates Studio — Please read carefully before signing</Text>

        {/* Intro */}
        <View style={s.introCard}>
          <Text style={s.introText}>
            This document is a legally binding agreement between you and{' '}
            <Text style={s.bold}>Hot & Toned Pilates Studio LLC</Text>, its owner{' '}
            <Text style={s.bold}>Leonor Perez</Text>, instructors, employees, independent
            contractors, agents, representatives, successors, and assigns. This Agreement covers
            all services provided including use of premises, facilities, classes, events, and equipment.
          </Text>
        </View>

        {/* Waiver sections */}
        {SECTIONS.map((sec, i) => (
          <View key={i} style={s.section}>
            <Text style={s.sectionHeading}>{sec.heading}</Text>
            <Text style={s.sectionBody}>{sec.body}</Text>
          </View>
        ))}

        {/* Agreement checkbox */}
        <TouchableOpacity
          style={[s.checkRow, agreed && s.checkRowActive]}
          onPress={() => setAgreed((v) => !v)}
          activeOpacity={0.85}
        >
          <View style={[s.checkbox, agreed && s.checkboxActive]}>
            {agreed && <Text style={s.checkmark}>✓</Text>}
          </View>
          <Text style={s.checkLabel}>
            I have read, understand, and agree to the terms of this Liability Waiver and Release. I am signing voluntarily.
          </Text>
        </TouchableOpacity>

        {/* Signature pad */}
        <View style={s.sigSection}>
          <Text style={s.sigLabel}>Your Signature <Text style={s.required}>*</Text></Text>
          <Text style={s.sigHint}>Use your finger to draw your signature below</Text>
          <SignaturePad
            onSigned={handleSigned}
            onGetPaths={handleGetPaths}
            height={200}
            strokeColor={Colors.charcoal}
            strokeWidth={2.8}
          />
        </View>

        {/* Submit */}
        <Button
          title="Sign & Continue"
          onPress={handleSubmit}
          loading={loading}
          disabled={!agreed || !hasSig}
          size="lg"
          style={s.submitBtn}
        />

        <Text style={s.legalNote}>
          By drawing your signature and tapping "Sign & Continue" you agree to all terms stated above.
        </Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },

  banner: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.warningLight,
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm,
    gap: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  bannerIcon: { fontSize: 14 },
  bannerText: { flex: 1, fontSize: 13, fontWeight: '600', color: Colors.warning },

  scroll:  { flex: 1 },
  content: { paddingHorizontal: Spacing.base, paddingTop: Spacing.xl },

  title:    { fontFamily: 'Georgia', fontSize: 32, fontWeight: '600', color: Colors.charcoal, lineHeight: 40, marginBottom: Spacing.sm },
  titleSub: { fontSize: 13, color: Colors.textSecondary, marginBottom: Spacing.xl },

  introCard: {
    backgroundColor: Colors.surfaceAlt, borderRadius: Radius.lg,
    padding: Spacing.base, borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.xl,
  },
  introText: { fontSize: 13, color: Colors.textSecondary, lineHeight: 20 },
  bold:      { fontWeight: '700', color: Colors.text },

  section: {
    marginBottom: Spacing.lg, paddingBottom: Spacing.lg,
    borderBottomWidth: 1, borderBottomColor: Colors.divider,
  },
  sectionHeading: {
    fontSize: 11, fontWeight: '700', color: Colors.primary,
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: Spacing.sm,
  },
  sectionBody: { fontSize: 13, color: Colors.textSecondary, lineHeight: 20 },

  checkRow: {
    flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md,
    backgroundColor: Colors.surfaceAlt, borderRadius: Radius.lg,
    padding: Spacing.md, borderWidth: 1.5, borderColor: Colors.border, marginBottom: Spacing.xl,
  },
  checkRowActive:  { backgroundColor: Colors.confirmedBg, borderColor: Colors.confirmed },
  checkbox: {
    width: 22, height: 22, borderRadius: 5,
    borderWidth: 2, borderColor: Colors.border,
    backgroundColor: Colors.white,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1,
  },
  checkboxActive: { backgroundColor: Colors.confirmed, borderColor: Colors.confirmed },
  checkmark:      { fontSize: 13, color: Colors.white, fontWeight: '700' },
  checkLabel:     { flex: 1, fontSize: 13, color: Colors.text, lineHeight: 20 },

  sigSection:  { marginBottom: Spacing.xl },
  sigLabel:    { fontSize: 11, fontWeight: '700', color: Colors.text, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 4 },
  sigHint:     { fontSize: 12, color: Colors.textMuted, marginBottom: Spacing.md, fontStyle: 'italic' },
  required:    { color: Colors.error },

  submitBtn:   { marginBottom: Spacing.md },
  legalNote:   { fontSize: 11, color: Colors.textMuted, textAlign: 'center', lineHeight: 17, marginBottom: Spacing.lg },
});
