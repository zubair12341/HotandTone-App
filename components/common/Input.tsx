import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, TextInputProps, ViewStyle,
} from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/theme';

interface InputProps extends TextInputProps {
  label?:          string;
  error?:          string;
  hint?:           string;
  isPassword?:     boolean;
  containerStyle?: ViewStyle;
}

export default function Input({
  label, error, hint, isPassword = false,
  containerStyle, style, ...props
}: InputProps) {
  const [showPwd, setShowPwd] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <View style={[s.container, containerStyle]}>
      {label ? <Text style={s.label}>{label}</Text> : null}

      <View style={[s.wrap, focused && s.wrapFocused, !!error && s.wrapError]}>
        <TextInput
          style={[s.input, style]}
          placeholderTextColor={Colors.textMuted}
          secureTextEntry={isPassword && !showPwd}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize={isPassword ? 'none' : props.autoCapitalize}
          {...props}
        />
        {isPassword && (
          <TouchableOpacity onPress={() => setShowPwd(!showPwd)} style={s.eye}>
            <Text style={s.eyeText}>{showPwd ? '🙈' : '👁'}</Text>
          </TouchableOpacity>
        )}
      </View>

      {error ? <Text style={s.error}>{error}</Text> : null}
      {hint && !error ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  container:  { marginBottom: Spacing.base },
  label: {
    fontSize: 11, fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 0.8, textTransform: 'uppercase',
    marginBottom: Spacing.xs,
  },
  wrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
  },
  wrapFocused: { borderColor: Colors.primary, backgroundColor: Colors.surface },
  wrapError:   { borderColor: Colors.error },
  input: {
    flex: 1, fontSize: 15,
    color: Colors.text,
    paddingVertical: Spacing.md,
    minHeight: 50,
  },
  eye:     { padding: Spacing.sm },
  eyeText: { fontSize: 16 },
  error: { fontSize: 11, color: Colors.error, marginTop: 4 },
  hint:  { fontSize: 11, color: Colors.textMuted, marginTop: 4 },
});
