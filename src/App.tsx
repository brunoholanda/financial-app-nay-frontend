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

  html {
    -webkit-text-size-adjust: 100%;
  }

  body {
    margin: 0;
    background: ${(p) => p.theme.colors.surface};
    color: ${(p) => p.theme.colors.text};
    overflow-x: hidden;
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

  /* ===== Mobile (< 768px) ===== */
  @media (max-width: 767px) {
    /* Tabelas remanescentes rolam em vez de esticar a página */
    .ant-table-wrapper,
    .ant-table-content {
      max-width: 100%;
    }

    /* Modais ocupam quase toda a largura, sem vazar */
    .ant-modal {
      max-width: calc(100vw - 16px) !important;
      margin: 8px auto !important;
      top: 8px !important;
      padding-bottom: 8px;
    }

    .ant-modal-content {
      padding: 16px !important;
    }

    .ant-modal-body {
      max-height: calc(100vh - 180px);
      overflow-y: auto;
    }

    /* Menus flutuantes e painéis nunca maiores que a viewport */
    .ant-dropdown,
    .ant-popover,
    .ant-picker-dropdown,
    .ant-select-dropdown {
      max-width: calc(100vw - 16px) !important;
    }

    .ant-popover-inner {
      max-width: calc(100vw - 24px);
    }

    /* Filtros segmentados rolam horizontalmente */
    .ant-segmented {
      max-width: 100%;
      overflow-x: auto;
      scrollbar-width: none;
    }

    .ant-segmented::-webkit-scrollbar {
      display: none;
    }

    /* Datas: painel duplo não cabe em telas estreitas */
    .ant-picker-panels {
      flex-direction: column;
    }

    /* Números longos e e-mails não empurram o layout */
    .ant-statistic-content {
      font-size: 18px;
    }

    .ant-descriptions-item-label,
    .ant-descriptions-item-content {
      word-break: break-word;
    }

    .ant-card-head-title,
    .ant-card-extra {
      white-space: normal;
    }

    /* Alvos de toque mais confortáveis */
    .ant-btn:not(.ant-btn-sm):not(.ant-btn-link) {
      min-height: 36px;
    }

    .ant-tabs-tab {
      padding: 8px 12px;
    }
  }

  /* ===== Telas estreitas (< 576px) ===== */
  @media (max-width: 575px) {
    .ant-modal-title {
      font-size: 16px;
    }

    /* Rodapé de modal com botões em largura total e empilhados */
    .ant-modal-footer {
      display: flex;
      flex-direction: column-reverse;
      gap: 8px;
    }

    .ant-modal-footer > .ant-space {
      display: flex;
      flex-direction: column-reverse;
      width: 100%;
      gap: 8px !important;
    }

    .ant-modal-footer .ant-space-item {
      width: 100%;
    }

    .ant-modal-footer .ant-btn {
      width: 100%;
      margin-inline-start: 0 !important;
    }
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
