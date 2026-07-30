import 'styled-components';
import type { AppThemeColors, ThemeMode } from '../theme/tokens';

declare module 'styled-components' {
  export interface DefaultTheme {
    mode: ThemeMode;
    colors: AppThemeColors;
  }
}
