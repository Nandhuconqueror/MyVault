export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedColorScheme = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryForeground: string;
  primarySoft: string;
  success: string;
  warning: string;
  danger: string;
  tabBarBackground: string;
  tabBarBorder: string;
  tabIconDefault: string;
  tabIconSelected: string;
}

export interface AppTheme {
  scheme: ResolvedColorScheme;
  colors: ThemeColors;
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    pill: number;
  };
  typography: {
    title: { fontSize: number; fontWeight: '700'; lineHeight: number };
    heading: { fontSize: number; fontWeight: '600'; lineHeight: number };
    subheading: { fontSize: number; fontWeight: '600'; lineHeight: number };
    body: { fontSize: number; fontWeight: '400'; lineHeight: number };
    caption: { fontSize: number; fontWeight: '500'; lineHeight: number };
  };
}

const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

const typography = {
  title: { fontSize: 28, fontWeight: '700' as const, lineHeight: 34 },
  heading: { fontSize: 20, fontWeight: '600' as const, lineHeight: 26 },
  subheading: { fontSize: 16, fontWeight: '600' as const, lineHeight: 22 },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  caption: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
};

export const lightColors: ThemeColors = {
  background: '#F6F7FB',
  surface: '#FFFFFF',
  surfaceElevated: '#F0F3F9',
  border: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  primary: '#1D4ED8',
  primaryForeground: '#FFFFFF',
  primarySoft: '#DBEAFE',
  success: '#15803D',
  warning: '#B45309',
  danger: '#B91C1C',
  tabBarBackground: '#FFFFFF',
  tabBarBorder: '#E2E8F0',
  tabIconDefault: '#64748B',
  tabIconSelected: '#1D4ED8',
};

export const darkColors: ThemeColors = {
  background: '#0B1120',
  surface: '#111827',
  surfaceElevated: '#1E293B',
  border: '#263244',
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  primary: '#60A5FA',
  primaryForeground: '#0B1120',
  primarySoft: '#1E3A5F',
  success: '#4ADE80',
  warning: '#FBBF24',
  danger: '#F87171',
  tabBarBackground: '#111827',
  tabBarBorder: '#1F2937',
  tabIconDefault: '#94A3B8',
  tabIconSelected: '#60A5FA',
};

export function createTheme(scheme: ResolvedColorScheme): AppTheme {
  return {
    scheme,
    colors: scheme === 'dark' ? darkColors : lightColors,
    spacing,
    radius,
    typography,
  };
}
