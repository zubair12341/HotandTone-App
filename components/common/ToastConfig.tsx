import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/theme';

interface ToastProps { text1?: string; text2?: string; }

const SuccessToast = ({ text1, text2 }: ToastProps) => (
  <View style={[s.base, s.success]}>
    <View style={[s.strip, s.stripSuccess]} />
    <View style={s.content}>
      {text1 ? <Text style={s.title}>{text1}</Text> : null}
      {text2 ? <Text style={s.body}>{text2}</Text>  : null}
    </View>
  </View>
);

const ErrorToast = ({ text1, text2 }: ToastProps) => (
  <View style={[s.base, s.error]}>
    <View style={[s.strip, s.stripError]} />
    <View style={s.content}>
      {text1 ? <Text style={[s.title, s.titleError]}>{text1}</Text> : null}
      {text2 ? <Text style={s.body}>{text2}</Text> : null}
    </View>
  </View>
);

const InfoToast = ({ text1, text2 }: ToastProps) => (
  <View style={[s.base, s.info]}>
    <View style={[s.strip, s.stripInfo]} />
    <View style={s.content}>
      {text1 ? <Text style={s.title}>{text1}</Text> : null}
      {text2 ? <Text style={s.body}>{text2}</Text>  : null}
    </View>
  </View>
);

export const toastConfig = {
  success: (props: any) => <SuccessToast {...props} />,
  error:   (props: any) => <ErrorToast  {...props} />,
  info:    (props: any) => <InfoToast   {...props} />,
};

const s = StyleSheet.create({
  base: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: Spacing.base, borderRadius: Radius.lg,
    backgroundColor: Colors.surface, minHeight: 56,
    shadowColor: '#00000018', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1, shadowRadius: 6, elevation: 4, overflow: 'hidden',
  },
  success: {}, error: {}, info: {},
  strip:        { width: 4, alignSelf: 'stretch' },
  stripSuccess: { backgroundColor: Colors.success },
  stripError:   { backgroundColor: Colors.error },
  stripInfo:    { backgroundColor: Colors.info },
  content:    { flex: 1, padding: Spacing.md },
  title:      { fontSize: 14, fontWeight: '700', color: Colors.text, marginBottom: 2 },
  titleError: { color: Colors.error },
  body:       { fontSize: 13, color: Colors.textSecondary },
});
