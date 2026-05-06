import 'styled-components';

declare module 'styled-components' {
  export interface DefaultTheme {
    colors: {
      income: string;
      expense: string;
      surface: string;
      card: string;
      accent: string;
      border: string;
      textMuted: string;
    };
  }
}
