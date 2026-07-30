import { App as AntApp, ConfigProvider, theme as antTheme } from 'antd';
import ptBR from 'antd/locale/pt_BR';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from 'styled-components';
import { AppRoutes } from './routes/AppRoutes';
import { SearchConsoleMeta } from './components/SearchConsoleMeta';

const styledTheme = {
  colors: {
    income: '#1a936f',
    expense: '#c73e1d',
    surface: '#f6f8fb',
    card: '#ffffff',
    accent: '#0f274d',
    border: '#e8ecf2',
    textMuted: '#64748b',
  },
};

export default function App() {
  return (
    <ThemeProvider theme={styledTheme}>
      <ConfigProvider
        locale={ptBR}
        theme={{
          algorithm: antTheme.defaultAlgorithm,
          token: {
            colorPrimary: '#0f274d',
            borderRadius: 10,
          },
        }}
      >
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
