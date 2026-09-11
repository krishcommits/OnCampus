/**
 * OnCampus Design Tokens
 * Source of Truth: docs/ui-ux-design.md
 */

export const BRAND_TOKENS = {
  name: 'OnCampus',
  logoPath: '/brand/oncampus-logo.png',
  colors: {
    light: {
      primary: '#2563EB',
      secondary: '#1D4ED8',
      subtle: '#EFF6FF',
      canvas: '#F8FAFC',
      card: '#FFFFFF',
      glass: 'rgba(255, 255, 255, 0.75)',
      borderSubtle: 'rgba(226, 232, 240, 0.8)',
      borderGlass: 'rgba(255, 255, 255, 0.9)',
      textPrimary: '#0F172A',
      textSecondary: '#475569',
      textMuted: '#94A3B8',
    },
    dark: {
      primary: '#3B82F6',
      secondary: '#60A5FA',
      subtle: '#1E293B',
      canvas: '#0B0F19',
      card: '#111827',
      glass: 'rgba(17, 24, 39, 0.75)',
      borderSubtle: 'rgba(255, 255, 255, 0.08)',
      borderGlass: 'rgba(255, 255, 255, 0.15)',
      textPrimary: '#F8FAFC',
      textSecondary: '#94A3B8',
      textMuted: '#64748B',
    },
  },
  semantic: {
    light: {
      success: '#16A34A',
      successBg: '#DCFCE7',
      warning: '#D97706',
      warningBg: '#FEF3C7',
      danger: '#DC2626',
      dangerBg: '#FEE2E2',
      emergency: '#E11D48',
      emergencyBg: '#FFE4E6',
    },
    dark: {
      success: '#22C55E',
      successBg: '#064E3B',
      warning: '#F59E0B',
      warningBg: '#78350F',
      danger: '#EF4444',
      dangerBg: '#7F1D1D',
      emergency: '#F43F5E',
      emergencyBg: '#881337',
    },
  },
} as const;

export const SPACING_SCALE = {
  space1: '4px',
  space2: '8px',
  space3: '12px',
  space4: '16px',
  space6: '24px',
  space8: '32px',
  space12: '48px',
  space16: '64px',
} as const;

export const RADIUS_SCALE = {
  sm: '6px',
  md: '10px',
  lg: '16px',
  xl: '24px',
  full: '9999px',
} as const;

export const TYPOGRAPHY_SCALE = {
  displayHero: { size: '2.75rem', lineHeight: '3.25rem', weight: '700', letterSpacing: '-0.03em' },
  pageTitle: { size: '2.00rem', lineHeight: '2.50rem', weight: '600', letterSpacing: '-0.02em' },
  sectionHeading: {
    size: '1.50rem',
    lineHeight: '2.00rem',
    weight: '600',
    letterSpacing: '-0.015em',
  },
  subheading: { size: '1.125rem', lineHeight: '1.625rem', weight: '500', letterSpacing: '-0.01em' },
  bodyPrimary: { size: '0.9375rem', lineHeight: '1.50rem', weight: '400', letterSpacing: '0.00em' },
  bodySecondary: {
    size: '0.8125rem',
    lineHeight: '1.25rem',
    weight: '400',
    letterSpacing: '+0.005em',
  },
  overline: { size: '0.6875rem', lineHeight: '1.00rem', weight: '500', letterSpacing: '+0.05em' },
  numeric: { size: '1.75rem', lineHeight: '2.25rem', weight: '700', letterSpacing: '-0.02em' },
  code: { size: '0.8125rem', lineHeight: '1.25rem', weight: '500', letterSpacing: '0.00em' },
} as const;

export const GLASS_ELEVATION = {
  canvas: { blur: '0px', opacityLight: 1.0, opacityDark: 1.0, shadow: 'none' },
  cardFlat: {
    blur: '0px',
    opacityLight: 1.0,
    opacityDark: 1.0,
    shadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  },
  nav: {
    blur: '16px',
    opacityLight: 0.75,
    opacityDark: 0.7,
    shadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
  },
  panel: {
    blur: '20px',
    opacityLight: 0.8,
    opacityDark: 0.75,
    shadow: '0 8px 30px rgba(0, 0, 0, 0.08)',
  },
  modal: {
    blur: '24px',
    opacityLight: 0.9,
    opacityDark: 0.85,
    shadow: '0 20px 50px rgba(0, 0, 0, 0.18)',
  },
} as const;

export const MOTION_TOKENS = {
  easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
  durationFast: '100ms',
  durationNormal: '200ms',
  durationSlow: '300ms',
} as const;
