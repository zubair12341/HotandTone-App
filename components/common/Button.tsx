import React from 'react';
import {
  TouchableOpacity, Text, ActivityIndicator,
  StyleSheet, ViewStyle, TextStyle,
} from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/theme';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type Size    = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title:      string;
  onPress:    () => void;
  variant?:   Variant;
  size?:      Size;
  loading?:   boolean;
  disabled?:  boolean;
  fullWidth?: boolean;
  style?:     ViewStyle;
  textStyle?: TextStyle;
}

export default function Button({
  title, onPress,
  variant   = 'primary',
  size      = 'md',
  loading   = false,
  disabled  = false,
  fullWidth = true,
  style, textStyle,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const containerStyles: ViewStyle[] = [s.base, s[variant], s[`sz_${size}`]];
  if (fullWidth) containerStyles.push(s.fullWidth);
  if (isDisabled) containerStyles.push(s.disabled);
  if (style) containerStyles.push(style);

  const textStyles: TextStyle[] = [s.text, s[`t_${variant}`], s[`ts_${size}`]];
  if (textStyle) textStyles.push(textStyle);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.82}
      disabled={isDisabled}
      style={containerStyles}
    >
      {loading
        ? <ActivityIndicator size="small" color={variant === 'outline' || variant === 'ghost' ? Colors.primary : Colors.white} />
        : <Text style={textStyles}>{title}</Text>
      }
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  base: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    borderRadius:   Radius.md,
    borderWidth:    1.5,
    borderColor:    Colors.transparent,
  },
  fullWidth: { width: '100%' },
  disabled:  { opacity: 0.48 },

  // Variants
  primary:   { backgroundColor: Colors.primary,   borderColor: Colors.primary },
  secondary: { backgroundColor: Colors.charcoal,  borderColor: Colors.charcoal },
  outline:   { backgroundColor: Colors.transparent, borderColor: Colors.primary },
  ghost:     { backgroundColor: Colors.transparent, borderColor: Colors.transparent },
  danger:    { backgroundColor: Colors.error,     borderColor: Colors.error },

  // Sizes
  sz_sm: { paddingVertical: 8,  paddingHorizontal: 14 },
  sz_md: { paddingVertical: 12, paddingHorizontal: 20 },
  sz_lg: { paddingVertical: 15, paddingHorizontal: 24 },

  // Text base
  text: { fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },

  // Text by variant
  t_primary:   { color: Colors.white },
  t_secondary: { color: Colors.white },
  t_outline:   { color: Colors.primary },
  t_ghost:     { color: Colors.primary },
  t_danger:    { color: Colors.white },

  // Text by size
  ts_sm: { fontSize: 11 },
  ts_md: { fontSize: 13 },
  ts_lg: { fontSize: 14 },
});
