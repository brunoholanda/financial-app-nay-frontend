/**
 * Routing Middleware da Vercel: negociação de conteúdo da home.
 *
 * Agentes que pedem `Accept: text/markdown` recebem o conteúdo de /index.md;
 * navegadores continuam recebendo o HTML de sempre. Isso não dá para fazer com
 * `rewrites` no vercel.json porque o sistema de arquivos tem precedência sobre
 * rewrites — a requisição de "/" cai direto no index.html antes de qualquer regra.
 */

const MARKDOWN_SOURCE = '/index.md';
const API_ORIGIN = 'https://financial.api.brunoholanda.com';

/** Mesma lista que o vercel.json publica na resposta HTML; mudar nos dois. */
const LINK_HEADER = [
  '<https://financial.brunoholanda.com/>; rel="canonical"',
  `<${MARKDOWN_SOURCE}>; rel="alternate"; type="text/markdown"`,
  '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
  `<${API_ORIGIN}/openapi.json>; rel="service-desc"; type="application/json"`,
  `<${API_ORIGIN}/docs>; rel="service-doc"; type="text/html"`,
  '</site.webmanifest>; rel="manifest"',
].join(', ');

export const config = { matcher: '/' };

/** Qualidade declarada para um tipo no cabeçalho Accept (0 = não aceito). */
function quality(accept: string, type: string): number {
  const entry = accept
    .split(',')
    .map((part) => part.trim().toLowerCase())
    .find((part) => part.startsWith(type));
  if (!entry) return 0;
  const q = /;\s*q=([\d.]+)/.exec(entry);
  return q ? Number(q[1]) : 1;
}

/**
 * Só troca a resposta quando o markdown é pelo menos tão desejado quanto o HTML.
 * Nenhum navegador manda text/markdown, então o HTML segue sendo o padrão.
 */
function prefersMarkdown(accept: string): boolean {
  const markdown = quality(accept, 'text/markdown');
  return markdown > 0 && markdown >= quality(accept, 'text/html');
}

export default async function middleware(
  request: Request,
): Promise<Response | undefined> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return;
  if (!prefersMarkdown(request.headers.get('accept') ?? '')) return;

  const source = await fetch(new URL(MARKDOWN_SOURCE, request.url));
  // Sem o arquivo, entregar o HTML é melhor que devolver erro para o agente.
  if (!source.ok) return;

  const body = request.method === 'HEAD' ? null : await source.text();
  return new Response(body, {
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=3600',
      link: LINK_HEADER,
      vary: 'Accept',
    },
  });
}
