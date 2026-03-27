import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius } from '@/constants/theme';

interface Props {
  name:    keyof typeof Ionicons.glyphMap;
  color:   string;
  focused: boolean;
  size?:   number;
}

export default function TabBarIcon({ name, color, focused, size = 22 }: Props) {
  return (
    <View style={[styles.container, focused && styles.focused]}>
      <Ionicons name={name} size={size} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width:          36,
    height:         28,
    alignItems:     'center',
    justifyContent: 'center',
    borderRadius:   Radius.md,
  },
  focused: {
    backgroundColor: Colors.surfaceAlt,
  },
});
