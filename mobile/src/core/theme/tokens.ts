/**
 * MyVault UI/UX Design Tokens (04_UI_UX_Design_Specification.md §3)
 */
export const colors = {
  primary: '#173B70',
  primaryLight: '#EAF1FA',
  background: '#F7F9FC',
  surface: '#FFFFFF',
  textPrimary: '#172033',
  textSecondary: '#687386',
  success: '#16845B',
  warning: '#B7791F',
  danger: '#C43D45',
  border: '#E3E8EF',
} as const;

export const typography = {
  scale: {
    display: 28,
    titleLarge: 24,
    title: 20,
    body: 16,
    caption: 14,
    small: 12,
  },
} as const;
