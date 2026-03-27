import React, { useRef, useState, useCallback } from 'react';
import {
  View, StyleSheet, PanResponder,
  TouchableOpacity, Text, ViewStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Colors, Radius, Spacing } from '@/constants/theme';

interface Point      { x: number; y: number; }
interface StrokePath { d: string; }

interface SignaturePadProps {
  onSigned:    (hasSignature: boolean) => void;
  onGetPaths?: (fn: () => StrokePath[]) => void;
  height?:     number;
  strokeColor?: string;
  strokeWidth?: number;
  style?:      ViewStyle;
}

function pointsToPath(pts: Point[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) {
    // Single tap — draw a small dot
    return `M ${pts[0].x} ${pts[0].y} l 0.1 0.1`;
  }
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1];
    const c = pts[i];
    const mx = ((p.x + c.x) / 2).toFixed(1);
    const my = ((p.y + c.y) / 2).toFixed(1);
    d += ` Q ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${mx} ${my}`;
  }
  return d;
}

export default function SignaturePad({
  onSigned, onGetPaths,
  height = 200, strokeColor = Colors.charcoal, strokeWidth = 2.8, style,
}: SignaturePadProps) {
  // ALL drawing state in refs — no setState during touch events
  const strokesRef    = useRef<StrokePath[]>([]);
  const currentPtsRef = useRef<Point[]>([]);
  const canvasY       = useRef(0);   // absolute Y of canvas on screen
  const canvasX       = useRef(0);   // absolute X of canvas on screen
  const hasActualStrokes = useRef(false);

  // Only two state values — toggled only from event handlers
  const [tick,         setTick]         = useState(0);  // forces SVG repaint
  const [hasSignature, setHasSignature] = useState(false);

  const containerRef = useRef<View>(null);

  // Expose path getter to parent
  const pathsExposed = useRef(false);
  if (!pathsExposed.current && onGetPaths) {
    onGetPaths(() => strokesRef.current);
    pathsExposed.current = true;
  }

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder:        () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder:         () => true,
      onMoveShouldSetPanResponderCapture:  () => true,

      onPanResponderGrant: (evt) => {
        // Use locationX/locationY — relative to the View, unaffected by scroll
        const { locationX, locationY } = evt.nativeEvent;
        currentPtsRef.current = [{ x: locationX, y: locationY }];
        // Repaint immediately so dot appears on tap
        setTick((t) => t + 1);
      },

      onPanResponderMove: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        currentPtsRef.current.push({ x: locationX, y: locationY });
        // Repaint every point for smooth live drawing
        setTick((t) => t + 1);
      },

      onPanResponderRelease: () => {
        const pts = currentPtsRef.current;
        if (pts.length > 0) {
          strokesRef.current = [...strokesRef.current, { d: pointsToPath(pts) }];
          hasActualStrokes.current = true;
          // Notify parent — safe here, we are in a native event handler
          if (!hasSignature) {
            setHasSignature(true);
            onSigned(true);
          }
        }
        currentPtsRef.current = [];
        setTick((t) => t + 1);
      },
    })
  ).current;

  const handleClear = useCallback(() => {
    strokesRef.current      = [];
    currentPtsRef.current   = [];
    hasActualStrokes.current = false;
    setHasSignature(false);
    setTick((t) => t + 1);
    onSigned(false);
  }, [onSigned]);

  const livePath = pointsToPath(currentPtsRef.current);

  return (
    <View style={[styles.wrapper, style]}>
      <View
        ref={containerRef}
        style={[styles.canvas, { height }, hasSignature && styles.canvasSigned]}
        {...panResponder.panHandlers}
      >
        <Svg width="100%" height={height} style={StyleSheet.absoluteFill}>
          {/* Committed strokes */}
          {strokesRef.current.map((stroke, i) => (
            <Path
              key={i}
              d={stroke.d}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ))}
          {/* Live stroke being drawn */}
          {livePath ? (
            <Path
              d={livePath}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ) : null}
        </Svg>

        {/* Placeholder */}
        {!hasSignature && currentPtsRef.current.length === 0 && (
          <View style={styles.hint} pointerEvents="none">
            <Text style={styles.hintText}>✍  Sign here</Text>
          </View>
        )}
      </View>

      {/* Status row */}
      <View style={styles.actions}>
        <Text style={[styles.statusText, hasSignature && styles.statusSigned]}>
          {hasSignature ? '✓ Signature captured' : 'Draw your signature in the box'}
        </Text>
        {hasSignature && (
          <TouchableOpacity onPress={handleClear} style={styles.clearBtn} activeOpacity={0.75}>
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { width: '100%' },
  canvas: {
    borderWidth:     2,
    borderColor:     Colors.border,
    borderStyle:     'dashed',
    borderRadius:    Radius.lg,
    backgroundColor: '#FAFAFA',
    overflow:        'hidden',
  },
  canvasSigned: {
    borderStyle: 'solid',
    borderColor: Colors.primary,
    backgroundColor: Colors.white,
  },
  hint: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center', justifyContent: 'center',
  },
  hintText:     { fontSize: 15, color: Colors.textMuted, fontStyle: 'italic' },
  actions:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.sm },
  statusText:   { fontSize: 12, color: Colors.textMuted },
  statusSigned: { color: Colors.confirmed, fontWeight: '600' },
  clearBtn: {
    paddingVertical: Spacing.xs, paddingHorizontal: Spacing.md,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border,
  },
  clearText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
});
