/** Design tokens. Every screen takes colours, spacing, corner radius and type from here. */
export const colors = {
  surface: '#f4f7fa',
  card: '#ffffff',
  text: '#0b1f33',
  muted: '#46586c',
  subtle: '#5f6f82',
  border: '#dce3ea',
  accent: '#0b6e99',
  accentDark: '#0b3d5c',
  accentSoft: '#e1eff7',
  onAccent: '#ffffff',
  highlight: '#f2a541',
  highlightSoft: '#fff3e0',
  success: '#1f7a52',
  successSoft: '#e3f4ea',
  errorSurface: '#fcebea',
  errorText: '#b3261e',
  scrim: 'rgba(8, 20, 32, 0.72)',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 };

/** Smallest height of anything that can be tapped, in dp. */
export const touchTarget = 48;

export const radius = { sm: 12, md: 16, lg: 24, pill: 999 };

export const type = {
  display: { fontSize: 30, fontWeight: '700' as const, lineHeight: 36 },
  title: { fontSize: 22, fontWeight: '700' as const, lineHeight: 28 },
  headline: { fontSize: 18, fontWeight: '600' as const, lineHeight: 24 },
  body: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 14, fontWeight: '600' as const, lineHeight: 20 },
  caption: { fontSize: 12, lineHeight: 16 },
};
