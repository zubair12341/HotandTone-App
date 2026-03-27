import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import { Colors, Radius, Shadows, Spacing } from '@/constants/theme';
import { authApi } from '@/services/api';
import { useAuthStore } from '@/store/authStore';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Image,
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

interface LoginForm {
  email:    string;
  password: string;
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const login  = useAuthStore((s) => s.login);
  const [loading, setLoading] = useState(false);

  const { control, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      const res  = await authApi.login(data.email.trim().toLowerCase(), data.password);
      const body = res.data;
      await login(body.token, body.user);
      if (!body.user.waiver_signed) {
        router.replace('/waiver');
      } else {
        router.replace('/(tabs)/home');
      }
    } catch (err: any) {
      Toast.show({ type: 'error', text1: 'Login Failed', text2: err?.message ?? 'Invalid email or password.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={s.flex}
        contentContainerStyle={[s.container, { paddingTop: insets.top + Spacing.xl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={s.header}>
          <Image
            source={require('../../assets/images/icon.png')}
            style={s.logo}
            resizeMode="contain"
          />
          <Text style={s.brandName}>Hot & Toned</Text>
          <Text style={s.brandSub}>PILATES STUDIO</Text>
        </View>

        {/* ── Divider ── */}
        <View style={s.dividerRow}>
          <View style={s.dividerLine} />
          <Text style={s.dividerDot}>✦</Text>
          <View style={s.dividerLine} />
        </View>

        {/* ── Card ── */}
        <View style={s.card}>
          <Text style={s.cardTitle}>Welcome Back</Text>
          <Text style={s.cardSubtitle}>Sign in to book your classes</Text>

          <Controller
            control={control}
            name="email"
            rules={{
              required: 'Email is required.',
              pattern:  { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email.' },
            }}
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Email"
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.email?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            rules={{ required: 'Password is required.' }}
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Password"
                placeholder="Your password"
                isPassword
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.password?.message}
              />
            )}
          />

          <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')} style={s.forgotBtn}>
            <Text style={s.forgotText}>Forgot password?</Text>
          </TouchableOpacity>

          <Button title="Sign In" onPress={handleSubmit(onSubmit)} loading={loading} size="lg" style={s.submitBtn} />
        </View>

        {/* ── Footer ── */}
        <View style={s.footer}>
          <Text style={s.footerText}>New to Hot & Toned? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
            <Text style={s.footerLink}>Create Account</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: insets.bottom + Spacing.xl }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex:      { flex: 1, backgroundColor: Colors.background },
  container: { paddingHorizontal: Spacing['2xl'], alignItems: 'center' },

  // Header
  header:    { alignItems: 'center', marginBottom: Spacing.lg },
  logo:      { width: 160, height: 126, marginBottom: Spacing.md },
  brandName: { fontFamily: 'Georgia', fontSize: 26, fontWeight: '700', color: Colors.charcoal, letterSpacing: -0.5 },
  brandSub:  { fontSize: 11, fontWeight: '600', color: Colors.primary, letterSpacing: 2, marginTop: 3 },

  // Divider
  dividerRow:  { flexDirection: 'row', alignItems: 'center', width: '100%', marginBottom: Spacing['2xl'] },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerDot:  { fontSize: 10, color: Colors.primary, marginHorizontal: Spacing.sm },

  // Card
  card: {
    width: '100%', backgroundColor: Colors.surface,
    borderRadius: Radius.xl, padding: Spacing['2xl'],
    ...Shadows.lg, borderWidth: 1, borderColor: Colors.borderLight,
  },
  cardTitle:    { fontFamily: 'Georgia', fontSize: 26, fontWeight: '600', color: Colors.charcoal, letterSpacing: -0.5, marginBottom: Spacing.xs },
  cardSubtitle: { fontSize: 13, color: Colors.textSecondary, marginBottom: Spacing['2xl'] },

  forgotBtn:  { alignSelf: 'flex-end', marginTop: -Spacing.sm, marginBottom: Spacing.lg },
  forgotText: { fontSize: 13, fontWeight: '500', color: Colors.primary },
  submitBtn:  { marginTop: Spacing.xs },

  // Footer
  footer:     { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.xl },
  footerText: { fontSize: 13, color: Colors.textSecondary },
  footerLink: { fontSize: 13, fontWeight: '700', color: Colors.primary, textDecorationLine: 'underline' },
});
