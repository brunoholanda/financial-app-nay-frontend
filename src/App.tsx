import { App as AntApp, ConfigProvider, theme as antTheme } from 'antd';
import ptBR from 'antd/locale/pt_BR';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider, createGlobalStyle } from 'styled-components';
import { AppRoutes } from './routes/AppRoutes';
import { SearchConsoleMeta } from './components/SearchConsoleMeta';
import { useThemeStore } from './store/themeStore';
import { themeForMode } from './theme/tokens';

const GlobalAppStyles = createGlobalStyle`
  html,
  body,
  #root {
    min-height: 100%;
  }

  body {
    margin: 0;
    background: ${(p) => p.theme.colors.surface};
    color: ${(p) => p.theme.colors.text};
  }

  .ant-btn {
    box-shadow: none !important;
  }

  .ant-btn-default,
  .ant-btn-dashed {
    border-color: ${(p) => p.theme.colors.border} !important;
  }

  .ant-btn-default:not(:disabled):hover,
  .ant-btn-dashed:not(:disabled):hover {
    border-color: ${(p) =>
      p.theme.mode === 'dark' ? p.theme.colors.champagne : '#cbd5e1'} !important;
  }

  .ant-btn-primary:not(.ant-btn-dangerous) {
    border-color: transparent !important;
  }

  .ant-btn-primary:not(.ant-btn-dangerous):not(:disabled):hover,
  .ant-btn-primary:not(.ant-btn-dangerous):not(:disabled):active {
    border-color: transparent !important;
  }

  .ant-btn-background-ghost.ant-btn-primary {
    border-color: ${(p) =>
      p.theme.mode === 'dark'
        ? 'rgba(196,165,116,0.45)'
        : 'rgba(15, 39, 77, 0.35)'} !important;
  }

  .ant-btn-background-ghost.ant-btn-primary:not(:disabled):hover {
    border-color: ${(p) => p.theme.colors.accent} !important;
  }

  .ant-btn:focus-visible {
    outline: 2px solid
      ${(p) =>
        p.theme.mode === 'dark'
          ? 'rgba(196,165,116,0.35)'
          : 'rgba(15, 39, 77, 0.22)'};
    outline-offset: 1px;
  }
`;

export default function App() {
  const mode = useThemeStore((s) => s.mode);
  const appTheme = themeForMode(mode);
  const isDark = mode === 'dark';

  return (
    <ThemeProvider theme={appTheme}>
      <ConfigProvider
        locale={ptBR}
        theme={{
          algorithm: isDark
            ? antTheme.darkAlgorithm
            : antTheme.defaultAlgorithm,
          token: {
            colorPrimary: isDark ? '#c4a574' : '#0f274d',
            colorInfo: isDark ? '#c4a574' : '#0f274d',
            colorSuccess: appTheme.colors.income,
            colorError: appTheme.colors.expense,
            colorBgBase: isDark ? '#0b0c0f' : '#ffffff',
            colorBgContainer: appTheme.colors.card,
            colorBgElevated: isDark ? '#1c2029' : '#ffffff',
            colorBgLayout: appTheme.colors.surface,
            colorText: appTheme.colors.text,
            colorTextSecondary: appTheme.colors.textMuted,
            colorBorder: appTheme.colors.border,
            colorBorderSecondary: isDark
              ? 'rgba(196,165,116,0.12)'
              : '#eef2f6',
            borderRadius: 8,
            lineWidth: 1,
            controlOutlineWidth: 0,
            controlOutline: 'transparent',
            fontFamily:
              "Manrope, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
          },
          components: {
            Button: {
              borderColorDisabled: isDark
                ? 'rgba(196,165,116,0.1)'
                : '#eef2f6',
              defaultBorderColor: appTheme.colors.border,
              defaultHoverBorderColor: isDark
                ? 'rgba(196,165,116,0.4)'
                : '#cbd5e1',
              defaultActiveBorderColor: isDark
                ? '#c4a574'
                : '#94a3b8',
              defaultShadow: 'none',
              primaryShadow: 'none',
              dangerShadow: 'none',
              fontWeight: 500,
            },
            Layout: {
              headerBg: appTheme.colors.headerBg,
              bodyBg: appTheme.colors.surface,
              siderBg: appTheme.colors.sidebarBgDeep,
            },
          },
        }}
      >
        <GlobalAppStyles />
        <AntApp>
          <SearchConsoleMeta />
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AntApp>
      </ConfigProvider>
    </ThemeProvider>
  );
}
