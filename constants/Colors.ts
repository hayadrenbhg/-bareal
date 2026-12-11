/** Be Reach カラーパレット — 黒地 + シアンのカード / タブ */
const accent = '#20D0DE';
const accentMuted = '#7AE7EF';
const onAccent = '#062428';

export default {
  light: {
    text: '#1A1A1A',
    textSecondary: '#666666',
    background: '#F5F5F5',
    surface: '#FFFFFF',
    border: '#E0E0E0',
    tint: accent,
    tabIconDefault: '#999999',
    tabIconSelected: accent,
    error: '#E53935',
    success: '#43A047',
  },
  dark: {
    text: '#FFFFFF',
    textSecondary: '#AAAAAA',
    background: '#000000',
    surface: '#111111',
    border: '#2A2A2A',
    tint: accent,
    tabIconDefault: '#666666',
    tabIconSelected: accentMuted,
    error: '#EF5350',
    success: '#66BB6A',
  },
};

export const Brand = {
  accent,
  accentMuted,
  onAccent,
  name: 'Forme',
} as const;
