// ─────────────────────────────────────────────────────────────────────────────
// Hot & Toned Pilates Studio — Final Brand Theme
// Matched to hotandtonedpilatesstudio.com visual design
//
// Website uses: light blue-grey alternating sections, dark navy nav/footer,
// white content cards, with warm gold CTA ("Book Now")
// ─────────────────────────────────────────────────────────────────────────────

export const Colors = {
  // ── Primary brand gold (CTA "Book Now" button) ────────────────────────────
  primary:        '#BF9B30',   // Warm antique gold
  primaryLight:   '#D4AF55',   // Lighter gold
  primaryDark:    '#9A7820',   // Deep gold
  primaryBg:      '#FBF6E9',   // Ultra-light gold tint

  // ── Website section backgrounds ───────────────────────────────────────────
  background:     '#FFFFFF',   // Pure white — main screen bg
  surface:        '#FFFFFF',   // Card backgrounds
  surfaceAlt:     '#EEF3F8',   // Light blue-grey — alternating sections (matches website)
  surfaceBlue:    '#E2EBF3',   // Slightly deeper blue-grey for emphasis sections

  // ── Dark navy (header, nav, footer — matches website dark sections) ───────
  charcoal:       '#0D1B2A',   // Deep navy — headers
  charcoalMid:    '#1A2C3D',   // Mid navy
  charcoalLight:  '#243447',   // Lighter navy

  // ── Text ──────────────────────────────────────────────────────────────────
  text:           '#1A1F2E',   // Near black with blue tint
  textSecondary:  '#4B5A6B',   // Mid blue-grey text
  textMuted:      '#8A9BB0',   // Muted blue-grey
  textOnDark:     '#F0F4F8',   // Off-white on dark backgrounds
  textGold:       '#BF9B30',

  // ── Borders ───────────────────────────────────────────────────────────────
  border:         '#D0DCE8',   // Blue-grey border
  borderLight:    '#E8EEF4',   // Light blue-grey border
  borderStrong:   '#B0C4D8',   // Stronger border
  divider:        '#E2EBF3',

  // ── Class type colors ─────────────────────────────────────────────────────
  hot:            '#C94A2D',   // Deep warm red — Hot Mat
  hotBg:          '#FCEEE9',
  hotDark:        '#A03520',
  hotLight:       '#EFA08A',

  reformer:       '#2A6E8A',   // Steel blue-teal — Reformer (matches website cool tone)
  reformerBg:     '#E5F1F7',
  reformerDark:   '#1E5068',
  reformerLight:  '#7BB8CC',

  cadillac:       '#5C4A8A',   // Muted purple — Cadillac
  cadillacBg:     '#EEE9F7',
  cadillacDark:   '#42336A',
  cadillacLight:  '#A898CC',

  // ── Status ────────────────────────────────────────────────────────────────
  success:        '#2A6E8A',
  successLight:   '#E5F1F7',
  warning:        '#C47A20',
  warningLight:   '#FEF0DC',
  error:          '#C53030',
  errorLight:     '#FDE8E8',
  info:           '#2A5FA0',
  infoLight:      '#E2ECF8',

  // ── Booking status ────────────────────────────────────────────────────────
  confirmed:      '#2A6E5A',
  confirmedBg:    '#E2F3EE',
  waitlisted:     '#C47A20',
  waitlistedBg:   '#FEF0DC',
  cancelled:      '#C53030',
  cancelledBg:    '#FDE8E8',

  // ── UI ────────────────────────────────────────────────────────────────────
  shadow:         'rgba(13, 27, 42, 0.10)',
  shadowStrong:   'rgba(13, 27, 42, 0.18)',
  overlay:        'rgba(13, 27, 42, 0.60)',
  white:          '#FFFFFF',
  black:          '#000000',
  transparent:    'transparent',
};

// ─── Typography ───────────────────────────────────────────────────────────────
export const Typography = {
  fontDisplay: 'Georgia',
  size: {
    xs:   11, sm: 13, base: 15, md: 17,
    lg:   20, xl: 24, '2xl': 30, '3xl': 36,
  },
  weight: {
    regular:  '400' as const,
    medium:   '500' as const,
    semibold: '600' as const,
    bold:     '700' as const,
  },
};

// ─── Spacing (8pt grid) ───────────────────────────────────────────────────────
export const Spacing = {
  xs: 4, sm: 8, md: 12, base: 16, lg: 20, xl: 24,
  '2xl': 32, '3xl': 40, '4xl': 56, '5xl': 72,
};

// ─── Border Radius ────────────────────────────────────────────────────────────
export const Radius = {
  xs: 4, sm: 6, md: 10, lg: 14, xl: 18, '2xl': 24, full: 999,
};

// ─── Shadows ──────────────────────────────────────────────────────────────────
export const Shadows = {
  xs: { shadowColor: '#0D1B2A14', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 2, elevation: 1 },
  sm: { shadowColor: '#0D1B2A18', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 4, elevation: 2 },
  md: { shadowColor: '#0D1B2A20', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 10, elevation: 4 },
  lg: { shadowColor: '#0D1B2A28', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 1, shadowRadius: 20, elevation: 8 },
};

// ─── Layout ───────────────────────────────────────────────────────────────────
export const Layout = {
  screenPadding: 20, cardPadding: 16,
  headerHeight: 60, tabBarHeight: 60, maxWidth: 480,
};
