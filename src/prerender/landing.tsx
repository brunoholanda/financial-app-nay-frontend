import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { ServerStyleSheet } from 'styled-components';
import { MarketingLandingPage } from '../pages/MarketingLandingPage';

/**
 * Gera o HTML e o CSS da home no build, para o `dist/index.html` sair com o
 * conteúdo pronto em vez de um `<div id="root">` vazio — buscadores leem a
 * página sem depender de executar o JavaScript. Chamado por
 * `scripts/prerender.mjs`; nada disso entra no bundle do navegador.
 */
export function renderLanding(): { html: string; css: string } {
  const sheet = new ServerStyleSheet();
  try {
    const html = renderToString(
      sheet.collectStyles(
        <StaticRouter location="/">
          <MarketingLandingPage />
        </StaticRouter>,
      ),
    );
    return { html, css: sheet.getStyleTags() };
  } finally {
    sheet.seal();
  }
}
