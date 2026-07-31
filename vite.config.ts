import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_SITE_URL = 'https://financial.brunoholanda.com';

function seoPlugin(siteUrl: string) {
  const origin = siteUrl.replace(/\/$/, '');
  const today = new Date().toISOString().slice(0, 10);

  const robots = `# Financeiro — public pages may be indexed

# Content Signals (contentsignals.org): como o conteúdo público pode ser usado.
# search=yes  indexar e mostrar em resultados de busca
# ai-input=yes  ler a página para responder um usuário na hora, citando a fonte
# ai-train=no  não usar o conteúdo para treinar modelos de IA
User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /

# Auth / app routes — do not index
Disallow: /login
Disallow: /dashboard
Disallow: /transactions
Disallow: /economias
Disallow: /documentos
Disallow: /seguros
Disallow: /contas
Disallow: /investments
Disallow: /categories
Disallow: /users
Disallow: /workspaces

Sitemap: ${origin}/sitemap.xml
`;

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;

  return {
    name: 'seo-static-files',
    transformIndexHtml(html: string) {
      return html.replaceAll('%SITE_URL%', origin);
    },
    closeBundle() {
      const outDir = path.resolve(process.cwd(), 'dist');
      if (!fs.existsSync(outDir)) return;
      fs.writeFileSync(path.join(outDir, 'robots.txt'), robots, 'utf8');
      fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap, 'utf8');
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const siteUrl = env.VITE_SITE_URL || DEFAULT_SITE_URL;

  return {
    plugins: [react(), seoPlugin(siteUrl)],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:3000',
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/api/, ''),
        },
      },
    },
  };
});
