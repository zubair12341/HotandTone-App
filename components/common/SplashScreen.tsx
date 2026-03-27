import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, Animated,
  Dimensions, Image,
} from 'react-native';

const { width: W } = Dimensions.get('window');

export default function SplashScreen({ onFinish }: { onFinish: () => void }) {
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale   = useRef(new Animated.Value(0.85)).current;
  const lineWidth   = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const tagOpacity  = useRef(new Animated.Value(0)).current;
  const exitOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      // 1. Logo fades in + springs up
      Animated.parallel([
        Animated.timing(logoOpacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.spring(logoScale,   { toValue: 1, friction: 7, tension: 40, useNativeDriver: true }),
      ]),
      // 2. Gold divider expands
      Animated.timing(lineWidth, { toValue: 1, duration: 400, useNativeDriver: true }),
      // 3. HOT & TONED text
      Animated.timing(textOpacity, { toValue: 1, duration: 450, useNativeDriver: true }),
      // 4. Tagline
      Animated.timing(tagOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      // 5. Hold
      Animated.delay(950),
      // 6. Fade out
      Animated.timing(exitOpacity, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start(() => onFinish());
  }, []);

  return (
    <Animated.View style={[s.screen, { opacity: exitOpacity }]}>

      {/* Decorative corner brackets */}
      <View style={[s.corner, s.tl]} />
      <View style={[s.corner, s.tr]} />
      <View style={[s.corner, s.bl]} />
      <View style={[s.corner, s.br]} />

      <View style={s.center}>

        {/* Logo — white version on dark bg, NO tintColor */}
        <Animated.View style={[
          s.logoWrap,
          { opacity: logoOpacity, transform: [{ scale: logoScale }] },
        ]}>
          <Image
            source={require('../../assets/images/splash-icon.png')}
            style={s.logo}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Gold divider */}
        <Animated.View style={[s.lineWrap, { transform: [{ scaleX: lineWidth }] }]}>
          <View style={s.lineSide} />
          <View style={s.lineDot} />
          <View style={s.lineSide} />
        </Animated.View>

        {/* Studio name */}
        <Animated.View style={{ opacity: textOpacity, alignItems: 'center' }}>
          <Text style={s.name}>HOT & TONED</Text>
          <Text style={s.subtitle}>PILATES STUDIO</Text>
        </Animated.View>

        {/* Tagline */}
        <Animated.Text style={[s.tagline, { opacity: tagOpacity }]}>
          where movement meets meaning
        </Animated.Text>
      </View>

      {/* Bottom progress dots */}
      <Animated.View style={[s.dots, { opacity: tagOpacity }]}>
        <View style={[s.dot, s.dotActive]} />
        <View style={s.dot} />
        <View style={s.dot} />
      </Animated.View>
    </Animated.View>
  );
}

const GOLD     = '#BF9B30';
const DARK     = '#0D1117';
const GOLD_DIM = 'rgba(191,155,48,0.30)';

const s = StyleSheet.create({
  screen: {
    ...StyleSheet.absoluteFillObject,
    zIndex:          999,
    backgroundColor: DARK,
    alignItems:      'center',
    justifyContent:  'center',
  },

  // Corner brackets
  corner:  { position: 'absolute', width: 22, height: 22 },
  tl: { top: 44,   left: 28,  borderTopWidth: 1.5,    borderLeftWidth: 1.5,  borderColor: GOLD_DIM },
  tr: { top: 44,   right: 28, borderTopWidth: 1.5,    borderRightWidth: 1.5, borderColor: GOLD_DIM },
  bl: { bottom: 56, left: 28,  borderBottomWidth: 1.5, borderLeftWidth: 1.5,  borderColor: GOLD_DIM },
  br: { bottom: 56, right: 28, borderBottomWidth: 1.5, borderRightWidth: 1.5, borderColor: GOLD_DIM },

  center:   { alignItems: 'center', paddingHorizontal: 32 },

  // Logo — no tintColor, uses the pre-processed white-on-dark image
  logoWrap: { marginBottom: 28 },
  logo: {
    width:  W * 0.60,
    height: W * 0.60 * (290 / 370),  // original aspect ratio 370:290
  },

  // Gold divider
  lineWrap: {
    flexDirection:   'row',
    alignItems:      'center',
    width:           170,
    marginBottom:    22,
  },
  lineSide: { flex: 1, height: 1, backgroundColor: GOLD, opacity: 0.55 },
  lineDot:  { width: 6, height: 6, borderRadius: 3, backgroundColor: GOLD, marginHorizontal: 10 },

  // Text
  name: {
    fontFamily:    'Georgia',
    fontSize:      30,
    fontWeight:    '700',
    color:         '#FFFFFF',
    letterSpacing: 5,
    textAlign:     'center',
  },
  subtitle: {
    fontFamily:    'Georgia',
    fontSize:      12,
    color:         GOLD,
    letterSpacing: 5,
    textAlign:     'center',
    marginTop:     6,
  },
  tagline: {
    fontSize:   13,
    color:      'rgba(255,255,255,0.40)',
    letterSpacing: 1.5,
    fontStyle:  'italic',
    textAlign:  'center',
    marginTop:  22,
  },

  // Bottom dots
  dots: {
    position:       'absolute',
    bottom:         52,
    flexDirection:  'row',
    alignItems:     'center',
    gap:            8,
  },
  dot:       { width: 5, height: 5, borderRadius: 3, backgroundColor: 'rgba(191,155,48,0.28)' },
  dotActive: { width: 20, height: 5, borderRadius: 3, backgroundColor: GOLD },
});
