import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import { Colors, Radius, Shadows, Spacing } from '@/constants/theme';
import { authApi } from '@/services/api';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

interface ForgotForm { email: string; }

export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const [loading,    setLoading]    = useState(false);
  const [sent,       setSent]       = useState(false);
  const [sentEmail,  setSentEmail]  = useState('');

  const { control, handleSubmit, formState: { errors } } = useForm<ForgotForm>({
    defaultValues: { email: '' },
  });

  const onSubmit = async (data: ForgotForm) => {
    setLoading(true);
    try {
      await authApi.forgotPassword(data.email.trim().toLowerCase());
      setSentEmail(data.email.trim().toLowerCase());
      setSent(true);
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Request Failed', text2: err?.message ?? 'Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={s.flex}
        contentContainerStyle={[s.container, { paddingTop: insets.top + Spacing.lg }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Text style={s.backText}>← Back to Sign In</Text>
        </TouchableOpacity>

        {sent ? (
          <View style={s.successCard}>
            <Text style={s.successEmoji}>✉️</Text>
            <Text style={s.successTitle}>Check Your Email</Text>
            <Text style={s.successBody}>
              We sent a password reset link to{'\n'}
              <Text style={s.successEmail}>{sentEmail}</Text>
            </Text>
            <Text style={s.successHint}>Didn't receive it? Check your spam folder.</Text>
            <Button title="Back to Sign In" onPress={() => router.replace('/(auth)/login')} variant="outline" style={s.backToLoginBtn} />
            <TouchableOpacity onPress={() => setSent(false)} style={s.retryBtn}>
              <Text style={s.retryText}>Try a different email</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={s.header}>
              <View style={s.iconCircle}>
                <Text style={s.iconText}>🔑</Text>
              </View>
              <Text style={s.title}>Reset Password</Text>
              <Text style={s.subtitle}>Enter your email and we'll send you a reset link.</Text>
            </View>

            <View style={s.card}>
              <Controller
                control={control}
                name="email"
                rules={{ required: 'Email is required.', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email.' } }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input label="Email Address" placeholder="you@example.com"
                    keyboardType="email-address" autoCapitalize="none"
                    value={value} onChangeText={onChange} onBlur={onBlur} error={errors.email?.message} />
                )}
              />
              <Button title="Send Reset Link" onPress={handleSubmit(onSubmit)} loading={loading} size="lg" />
            </View>
          </>
        )}

        <View style={{ height: insets.bottom + Spacing.xl }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex:      { flex: 1, backgroundColor: Colors.background },
  container: { paddingHorizontal: Spacing['2xl'] },

  backBtn:  { marginBottom: Spacing.xl },
  backText: { fontSize: 13, fontWeight: '500', color: Colors.primary },

  header:     { alignItems: 'center', marginBottom: Spacing.xl },
  iconCircle: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md,
  },
  iconText: { fontSize: 28 },
  title:    { fontFamily: 'Georgia', fontSize: 24, fontWeight: '600', color: Colors.charcoal, letterSpacing: -0.5, marginBottom: Spacing.sm },
  subtitle: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },

  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl,
    padding: Spacing['2xl'], ...Shadows.lg,
    borderWidth: 1, borderColor: Colors.borderLight,
  },

  // Success state
  successCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl,
    padding: Spacing['2xl'], alignItems: 'center',
    ...Shadows.lg, borderWidth: 1, borderColor: Colors.borderLight,
  },
  successEmoji: { fontSize: 48, marginBottom: Spacing.lg },
  successTitle: { fontFamily: 'Georgia', fontSize: 20, fontWeight: '600', color: Colors.charcoal, marginBottom: Spacing.md },
  successBody:  { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.md },
  successEmail: { fontWeight: '700', color: Colors.primary },
  successHint:  { fontSize: 12, color: Colors.textMuted, textAlign: 'center', marginBottom: Spacing.xl },
  backToLoginBtn: { marginBottom: Spacing.md },
  retryBtn:     { paddingVertical: Spacing.sm },
  retryText:    { fontSize: 13, fontWeight: '500', color: Colors.primary, textDecorationLine: 'underline' },
});
