/**
 * AnganConnect — Dual Theme Token System
 * 
 * Two complete token sets: darkTokens and lightTokens.
 * ThemeContext selects the active set based on user preference.
 * Static `colors` export remains for backward compat (defaults to dark).
 */

import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';
import { DefaultTheme as NavDefaultTheme, DarkTheme as NavDarkTheme } from '@react-navigation/native';

// ═══════════════════════════════════════════════════════════
//  DARK TOKENS
// ═══════════════════════════════════════════════════════════

const darkBg = {
  screen:   '#0F1923',
  card:     '#1C2B3A',
  elevated: '#243447',
  overlay:  'rgba(0, 0, 0, 0.6)',
};
const darkAccent = {
  primary:   '#4ADE80',
  secondary: '#22C55E',
  muted:     '#166534',
  header:    '#1B3A2C', 
};
const darkText = {
  primary:   '#F0F4F8',
  secondary: '#94A3B8',
  disabled:  '#475569',
  accent:    '#4ADE80',
  inverse:   '#0F1923',
};
const darkStatus = {
  normal:  { fg: '#4ADE80', bg: '#14532D' },
  mam:     { fg: '#FBBF24', bg: '#78350F' },
  sam:     { fg: '#F87171', bg: '#7F1D1D' },
  pending: { fg: '#FB923C', bg: '#7C2D12' },
  info:    { fg: '#60A5FA', bg: '#1E3A5F' },
};
const darkBorder = {
  default: '#1E3A5F',
  input:   '#2D4A6A',
  focus:   '#4ADE80',
};

export const darkTokens = buildColorExports(darkBg, darkAccent, darkText, darkStatus, darkBorder);

// ═══════════════════════════════════════════════════════════
//  LIGHT TOKENS
// ═══════════════════════════════════════════════════════════

const lightBg = {
  screen:   '#F8FAFC',
  card:     '#FFFFFF',
  elevated: '#F1F5F9',
  overlay:  'rgba(0, 0, 0, 0.3)',
};
const lightAccent = {
  primary:   '#16A34A',
  secondary: '#15803D',
  muted:     '#DCFCE7',
  header:    '#16A34A', 
};
const lightText = {
  primary:   '#1E293B',
  secondary: '#64748B',
  disabled:  '#94A3B8',
  accent:    '#16A34A',
  inverse:   '#FFFFFF',
};
const lightStatus = {
  normal:  { fg: '#16A34A', bg: '#DCFCE7' },
  mam:     { fg: '#D97706', bg: '#FEF3C7' },
  sam:     { fg: '#DC2626', bg: '#FEE2E2' },
  pending: { fg: '#EA580C', bg: '#FFF7ED' },
  info:    { fg: '#2563EB', bg: '#DBEAFE' },
};
const lightBorder = {
  default: '#E2E8F0',
  input:   '#CBD5E1',
  focus:   '#16A34A',
};

export const lightTokens = buildColorExports(lightBg, lightAccent, lightText, lightStatus, lightBorder);

// ═══════════════════════════════════════════════════════════
//  BUILD FUNCTION — creates flat + structured color exports
// ═══════════════════════════════════════════════════════════

function buildColorExports(bg, accent, text, status, border) {
  return {
    // Structured tokens (preferred for new code)
    bg,
    accent,
    text,
    status,
    border,
    borderStruct: { subtle: border.default },

    // Legacy flat aliases (backward compat)
    primary:        accent.primary,
    primaryDark:    accent.secondary,
    primaryLight:   accent.muted,
    primarySurface: accent.header,
    secondary:      '#FB923C',
    secondaryDark:  '#EA580C',
    background:     bg.screen,
    surface:        bg.card,
    surfaceVariant: bg.elevated,
    textPrimary:    text.primary,
    textSecondary:  text.secondary,
    textOnPrimary:  text.inverse,
    textDisabled:   text.disabled,
    danger:         status.sam.fg,
    dangerLight:    status.sam.bg,
    warning:        status.mam.fg,
    warningLight:   status.mam.bg,
    success:        accent.primary,
    successLight:   status.normal.bg,
    info:           status.info.fg,
    infoLight:      status.info.bg,
    error:          status.sam.fg,
    disabled:       text.disabled,
    divider:        border.default,
    backdrop:       bg.overlay,
    shadow:         'rgba(0,0,0,0.5)',

    // Structured shorthand aliases
    backgroundPrimary:  bg.screen,
    backgroundCard:     bg.card,
    backgroundElevated: bg.elevated,
    accentPrimary:      accent.primary,
    accentMuted:        accent.muted,
    borderSubtle:       border.default,
  };
}

// ═══════════════════════════════════════════════════════════
//  STATIC EXPORT (backward compat — defaults to dark)
// ═══════════════════════════════════════════════════════════

export const colors = darkTokens;

// ═══════════════════════════════════════════════════════════
//  NON-THEME DESIGN TOKENS (shared across both themes)
// ═══════════════════════════════════════════════════════════

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
};

export const typography = {
  h1: { fontSize: 28, fontWeight: '700', color: darkTokens.text.primary },
  h2: { fontSize: 22, fontWeight: '700', color: darkTokens.text.primary },
  h3: { fontSize: 18, fontWeight: '600', color: darkTokens.text.primary },
  body: { fontSize: 15, fontWeight: '400', color: darkTokens.text.primary },
  bodySmall: { fontSize: 13, fontWeight: '400', color: darkTokens.text.secondary },
  caption: { fontSize: 11, fontWeight: '400', color: darkTokens.text.secondary },
  label: { fontSize: 12, fontWeight: '600', color: darkTokens.text.secondary, textTransform: 'uppercase', letterSpacing: 0.5 },
};

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.4,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 6,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.8,
    shadowRadius: 12,
    elevation: 12,
  },
};

// ═══════════════════════════════════════════════════════════
//  PAPER THEME BUILDER
// ═══════════════════════════════════════════════════════════

export const getPaperTheme = (tokenColors, isDark = true) => {
  const base = isDark ? MD3DarkTheme : MD3LightTheme;
  const c = tokenColors || colors;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: c.accent.primary,
      primaryContainer: c.accent.muted,
      secondary: c.secondary,
      secondaryContainer: c.status.pending.bg,
      background: c.bg.screen,
      surface: c.bg.card,
      surfaceVariant: c.bg.elevated,
      error: c.danger,
      onPrimary: c.text.inverse,
      onBackground: c.text.primary,
      onSurface: c.text.primary,
      onSurfaceVariant: c.text.secondary,
      outline: c.border.input,
      elevation: {
        level0: 'transparent',
        level1: c.bg.card,
        level2: c.bg.card,
        level3: c.bg.elevated,
        level4: c.bg.elevated,
        level5: c.bg.elevated,
      },
    },
    roundness: borderRadius.md,
  };
};

// ═══════════════════════════════════════════════════════════
//  NAVIGATION THEME BUILDER
// ═══════════════════════════════════════════════════════════

export const getNavigationTheme = (tokenColors, isDark = true) => {
  const baseNav = isDark ? NavDarkTheme : NavDefaultTheme;
  const c = tokenColors || colors;
  return {
    ...baseNav,
    dark: isDark,
    colors: {
      ...baseNav.colors,
      primary: c.accent.primary,
      background: c.bg.screen,
      card: c.accent.header,
      text: c.text.primary,
      border: c.border.default,
      notification: c.status.sam.fg,
    },
  };
};
