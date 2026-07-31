/**
 * Pré-renderiza a home dentro do `dist/index.html` depois do `vite build`.
 *
 * Só a landing é gerada: as demais rotas exigem sessão e são marcadas como
 * noindex. O React continua assumindo a página normalmente no navegador — o HTML
 * estático serve para o rastreador (e para o primeiro paint) não dependerem da
 * execução do JavaScript.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const indexPath = path.join(root, 'dist', 'index.html');
const ssrOutDir = path.join(root, '.prerender');
const ROOT_DIV = '<div id="root"></div>';

async function buildServerBundle() {
  await build({
    root,
    logLevel: 'warn',
    // Vários pacotes do ecossistema antd publicam ESM com imports sem extensão,
    // que o Node não resolve. Empacotar tudo evita depender dessa resolução.
    ssr: { noExternal: true },
    build: {
      ssr: path.join(root, 'src', 'prerender', 'landing.tsx'),
      outDir: '.prerender',
      emptyOutDir: true,
      reportCompressedSize: false,
    },
  });
  const files = await fs.readdir(ssrOutDir);
  const entry = files.find((file) => file.endsWith('.js'));
  if (!entry) {
    throw new Error('bundle de pré-renderização não foi gerado');
  }
  return pathToFileURL(path.join(ssrOutDir, entry)).href;
}

async function main() {
  const entry = await buildServerBundle();
  const { renderLanding } = await import(entry);
  const { html, css } = renderLanding();

  const index = await fs.readFile(indexPath, 'utf8');
  if (!index.includes(ROOT_DIV)) {
    // Falhar aqui é melhor que publicar uma home sem conteúdo para o buscador.
    throw new Error(`"${ROOT_DIV}" não encontrado em dist/index.html`);
  }

  const output = index
    .replace(ROOT_DIV, `<div id="root">${html}</div>`)
    .replace('</head>', `${css}</head>`);
  await fs.writeFile(indexPath, output, 'utf8');

  const kb = (Buffer.byteLength(output, 'utf8') / 1024).toFixed(1);
  console.log(`home pré-renderizada em dist/index.html (${kb} kB)`);
}

try {
  await main();
} finally {
  await fs.rm(ssrOutDir, { recursive: true, force: true });
}
