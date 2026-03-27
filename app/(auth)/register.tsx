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

interface RegisterForm {
  name:                  string;
  email:                 string;
  phone:                 string;
  password:              string;
  password_confirmation: string;
}

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const login  = useAuthStore((s) => s.login);
  const [loading, setLoading] = useState(false);

  const { control, handleSubmit, watch, formState: { errors } } = useForm<RegisterForm>({
    defaultValues: { name: '', email: '', phone: '', password: '', password_confirmation: '' },
  });

  const passwordValue = watch('password');

  const onSubmit = async (data: RegisterForm) => {
    setLoading(true);
    try {
      const res  = await authApi.register({
        name:                  data.name.trim(),
        email:                 data.email.trim().toLowerCase(),
        phone:                 data.phone.trim(),
        password:              data.password,
        password_confirmation: data.password_confirmation,
      });
      const body = res.data;
      await login(body.token, body.user);
      Toast.show({ type: 'success', text1: 'Account Created!', text2: 'Please sign the waiver to start booking.' });
      router.replace('/waiver');
    } catch (err: any) {
      const firstError = err?.errors ? Object.values(err.errors)[0]?.[0] : null;
      Toast.show({ type: 'error', text1: 'Registration Failed', text2: firstError ?? err?.message ?? 'Please try again.' });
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
        {/* ── Back ── */}
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Text style={s.backText}>← Back</Text>
        </TouchableOpacity>

        {/* ── Header ── */}
        <View style={s.header}>
          <Image
            source={require('../../assets/images/icon.png')}
            style={s.logo}
            resizeMode="contain"
          />
          <Text style={s.title}>Create Account</Text>
          <Text style={s.subtitle}>Join Hot & Toned Pilates Studio</Text>
        </View>

        {/* ── Form Card ── */}
        <View style={s.card}>
          <Controller
            control={control}
            name="name"
            rules={{ required: 'Full name is required.' }}
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Full Name" placeholder="Jane Smith" autoCapitalize="words"
                value={value} onChangeText={onChange} onBlur={onBlur} error={errors.name?.message} />
            )}
          />
          <Controller
            control={control}
            name="email"
            rules={{ required: 'Email is required.', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email.' } }}
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Email" placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none"
                value={value} onChangeText={onChange} onBlur={onBlur} error={errors.email?.message} />
            )}
          />
          <Controller
            control={control}
            name="phone"
            rules={{ required: 'Phone number is required.' }}
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Phone Number" placeholder="+1 234 567 8900" keyboardType="phone-pad"
                value={value} onChangeText={onChange} onBlur={onBlur} error={errors.phone?.message} />
            )}
          />
          <Controller
            control={control}
            name="password"
            rules={{ required: 'Password is required.', minLength: { value: 8, message: 'Min 8 characters.' } }}
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Password" placeholder="At least 8 characters" isPassword
                value={value} onChangeText={onChange} onBlur={onBlur} error={errors.password?.message} />
            )}
          />
          <Controller
            control={control}
            name="password_confirmation"
            rules={{ required: 'Please confirm your password.', validate: (v) => v === passwordValue || 'Passwords do not match.' }}
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Confirm Password" placeholder="Repeat your password" isPassword
                value={value} onChangeText={onChange} onBlur={onBlur} error={errors.password_confirmation?.message} />
            )}
          />

          <View style={s.notice}>
            <Text style={s.noticeIcon}>📋</Text>
            <Text style={s.noticeText}>After creating your account you'll sign our Liability Waiver — a one-time step before booking.</Text>
          </View>

          <Button title="Create Account" onPress={handleSubmit(onSubmit)} loading={loading} size="lg" style={s.submitBtn} />
        </View>

        {/* ── Footer ── */}
        <View style={s.footer}>
          <Text style={s.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <Text style={s.footerLink}>Sign In</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: insets.bottom + Spacing.xl }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex:      { flex: 1, backgroundColor: Colors.background },
  container: { paddingHorizontal: Spacing['2xl'] },

  backBtn:  { marginBottom: Spacing.lg },
  backText: { fontSize: 13, fontWeight: '500', color: Colors.primary },

  header:   { alignItems: 'center', marginBottom: Spacing.xl },
  logo:     { width: 140, height: 110, marginBottom: Spacing.md },
  title:    { fontFamily: 'Georgia', fontSize: 24, fontWeight: '600', color: Colors.charcoal, letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: Colors.textSecondary, marginTop: Spacing.xs },

  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl,
    padding: Spacing['2xl'], ...Shadows.lg,
    borderWidth: 1, borderColor: Colors.borderLight,
  },

  notice: {
    flexDirection: 'row', backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md, padding: Spacing.md,
    marginBottom: Spacing.lg, borderWidth: 1, borderColor: Colors.border, gap: Spacing.sm,
  },
  noticeIcon: { fontSize: 15 },
  noticeText: { flex: 1, fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },
  submitBtn:  { marginTop: Spacing.xs },

  footer:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: Spacing.xl },
  footerText: { fontSize: 13, color: Colors.textSecondary },
  footerLink: { fontSize: 13, fontWeight: '700', color: Colors.primary, textDecorationLine: 'underline' },
});
