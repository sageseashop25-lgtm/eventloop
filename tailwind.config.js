/**
 * EventLoop — Industrial HUD design system.
 *
 * The component layer keeps its semantic class names (`text-navy`, `bg-teal`,
 * `text-safe`, `bg-card`, …). This file re-points those names at the HUD
 * palette from `eventloop_hud_design_system.md`, so every surface restyles
 * without touching component markup.
 *
 * Palette: pale bone substrate (#F9FAF6) + warm industrial greys +
 * hot magenta accent (#AC0054) reserved for active/urgent states.
 */
const HUD = {
  // Accent — hot magenta. Reserved for active slots + urgent actions.
  primary: '#AC0054',
  primaryContainer: '#C40060',
  onPrimary: '#FFFFFF',
  onPrimaryContainer: '#FFF0F1',

  // Substrate — warm bone / paper
  surface: '#F9FAF6',
  surfaceLowest: '#FFFFFF',
  surfaceLow: '#F3F4F0',
  surfaceContainer: '#EDEEEA',
  surfaceHigh: '#E7E8E5',
  surfaceHighest: '#E2E3DF',

  // Ink
  onSurface: '#1A1C1A',
  onSurfaceVariant: '#5A3F46',

  // Lines
  outline: '#757875',
  outlineVariant: '#C6C7C3',

  // Status
  error: '#B91D20',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000E',
  success: '#006D42',
  successContainer: '#93F7BB',
  onSuccessContainer: '#002110',
  warning: '#9B4500',
  warningContainer: '#FFDBCA',
  onWarningContainer: '#331200',
};

/** Warm industrial grey ramp, replacing Tailwind's cool `slate`. */
const SLATE = {
  50: '#F7F8F4',
  100: '#F1F2EE',
  200: '#E4E5E0',
  300: '#D3D4CE',
  400: '#9A9C96',
  500: '#757875',
  600: '#5A5C58',
  700: '#434542',
  800: '#2E312F',
  900: '#1A1C1A',
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    // --- Full replacement, not `extend`: kill every default shadow. ---
    boxShadow: {
      none: 'none',
      sm: 'none',
      DEFAULT: 'none',
      md: 'none',
      lg: 'none',
      xl: 'none',
      '2xl': 'none',
      inner: 'none',
    },
    // --- Precision-machined radii. 2/4/6/8 instead of 6/8/12/16. ---
    borderRadius: {
      none: '0px',
      sm: '2px',
      DEFAULT: '4px',
      md: '6px',
      lg: '6px',
      xl: '8px',
      '2xl': '8px',
      '3xl': '10px',
      full: '9999px',
    },
    extend: {
      colors: {
        // Semantic aliases used by components — pointed at the HUD palette.
        navy: { DEFAULT: HUD.onSurface, light: HUD.surfaceHighest },
        teal: {
          DEFAULT: HUD.primary,
          light: HUD.primaryContainer,
          dark: '#84003F',
        },
        safe: HUD.success,
        alert: HUD.error,
        uncertain: HUD.warning,
        surface: HUD.surface,
        card: HUD.surfaceLowest,

        // Full HUD token set, for new components.
        hud: {
          primary: HUD.primary,
          'on-primary': HUD.onPrimary,
          'primary-container': HUD.primaryContainer,
          'on-primary-container': HUD.onPrimaryContainer,
          secondary: '#A6335D',
          'on-secondary': '#FFFFFF',
          'secondary-container': '#FD77A1',
          'on-secondary-container': '#740638',
          tertiary: '#006521',
          'on-tertiary': '#FFFFFF',
          'tertiary-container': '#00812D',
          'on-tertiary-container': '#D4FFCF',
          surface: HUD.surface,
          'surface-dim': '#D9DAD7',
          'surface-bright': HUD.surfaceLowest,
          'surface-container-lowest': HUD.surfaceLowest,
          'surface-container-low': HUD.surfaceLow,
          'surface-container': HUD.surfaceContainer,
          'surface-container-high': HUD.surfaceHigh,
          'surface-container-highest': HUD.surfaceHighest,
          'on-surface': HUD.onSurface,
          'on-surface-variant': HUD.onSurfaceVariant,
          outline: HUD.outline,
          'outline-variant': HUD.outlineVariant,
          error: HUD.error,
          'on-error': '#FFFFFF',
          'error-container': HUD.errorContainer,
          'on-error-container': HUD.onErrorContainer,
          success: HUD.success,
          'on-success': '#FFFFFF',
          'success-container': HUD.successContainer,
          'on-success-container': HUD.onSuccessContainer,
          warning: HUD.warning,
          'on-warning': '#FFFFFF',
          'warning-container': HUD.warningContainer,
          'on-warning-container': HUD.onWarningContainer,
        },
        // Warm industrial greys in place of cool slate.
        slate: SLATE,
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        sans: ['Ubuntu', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['"Space Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      fontSize: {
        // Telemetry label scale — 11px floor for WCAG readability.
        'label-sm': ['11px', { lineHeight: '14px', letterSpacing: '0.8px', fontWeight: '500' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.6px', fontWeight: '600' }],
        'label-lg': ['13px', { lineHeight: '18px', letterSpacing: '0.5px', fontWeight: '700' }],
        'telemetry': ['12px', { lineHeight: '16px', letterSpacing: '0.6px', fontWeight: '600' }],
      },
      transitionDuration: {
        'state-change': '120ms',
        'panel-enter': '200ms',
        'scan-feedback': '180ms',
      },
      transitionTimingFunction: {
        hud: 'cubic-bezier(0.2, 0, 0, 1)',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(172,0,84,0.2)' },
          '50%': { boxShadow: '0 0 0 8px rgba(172,0,84,0)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        // Camera scan-line sweep across the detection viewport.
        scanSweep: {
          '0%': { transform: 'translateY(-4%)' },
          '100%': { transform: 'translateY(104%)' },
        },
        // Detection box draw-in.
        boxIn: {
          '0%': { opacity: '0', transform: 'scale(1.08)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        // Map node pulse when a transfer is dispatched.
        nodePulse: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(172,0,84,0.45)' },
          '50%': { boxShadow: '0 0 0 10px rgba(172,0,84,0)' },
        },
        // Asset status morph: warehouse -> in transit.
        statusMorph: {
          '0%': { backgroundColor: '#F3F4F0', borderColor: '#C6C7C3' },
          '100%': { backgroundColor: '#FFDBCA', borderColor: '#9B4500' },
        },
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s infinite',
        'slide-up': 'slideUp 0.3s ease-out',
        'fade-in': 'fadeIn 0.2s ease-out',
        'scan-sweep': 'scanSweep 2.2s cubic-bezier(0.2,0,0,1) infinite',
        'box-in': 'boxIn 0.25s cubic-bezier(0.2,0,0,1) forwards',
        'node-pulse': 'nodePulse 1.8s ease-in-out infinite',
        'status-morph': 'statusMorph 0.6s cubic-bezier(0.2,0,0,1) forwards',
      },
    },
  },
  plugins: [],
};
