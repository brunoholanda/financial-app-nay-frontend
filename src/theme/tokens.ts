export type ThemeMode = 'light' | 'dark';

export type AppThemeColors = {
  income: string;
  expense: string;
  surface: string;
  card: string;
  accent: string;
  border: string;
  textMuted: string;
  text: string;
  sidebarBg: string;
  sidebarBgDeep: string;
  sidebarText: string;
  sidebarMuted: string;
  sidebarActive: string;
  headerBg: string;
  champagne: string;
};

export type AppTheme = {
  mode: ThemeMode;
  colors: AppThemeColors;
};

export const lightTheme: AppTheme = {
  mode: 'light',
  colors: {
    income: '#1a936f',
    expense: '#c73e1d',
    surface: '#f6f8fb',
    card: '#ffffff',
    accent: '#0f274d',
    border: '#e8ecf2',
    textMuted: '#64748b',
    text: '#0f274d',
    sidebarBg: '#0f274d',
    sidebarBgDeep: '#0a1b36',
    sidebarText: '#ffffff',
    sidebarMuted: 'rgba(255,255,255,0.5)',
    sidebarActive: '#1a936f',
    headerBg: '#ffffff',
    champagne: '#c4a574',
  },
};

/** Private-banking dark: carvão + champagne. */
export const darkTheme: AppTheme = {
  mode: 'dark',
  colors: {
    income: '#3dba8c',
    expense: '#e07a5f',
    surface: '#0b0c0f',
    card: '#181b22',
    accent: '#c4a574',
    border: 'rgba(196,165,116,0.18)',
    textMuted: '#9a9488',
    text: '#ebe6dc',
    sidebarBg: '#101218',
    sidebarBgDeep: '#0b0c0f',
    sidebarText: '#ebe6dc',
    sidebarMuted: 'rgba(235,230,220,0.48)',
    sidebarActive: '#c4a574',
    headerBg: '#12141a',
    champagne: '#c4a574',
  },
};

export function themeForMode(mode: ThemeMode): AppTheme {
  return mode === 'dark' ? darkTheme : lightTheme;
}
