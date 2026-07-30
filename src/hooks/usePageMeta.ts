import { useEffect } from 'react';

type PageMeta = {
  title: string;
  description: string;
  path?: string;
  image?: string;
  /** Se true, pede aos buscadores para não indexar (ex.: /login). */
  noIndex?: boolean;
};

function siteOrigin(): string {
  const fromEnv = import.meta.env.VITE_SITE_URL?.replace(/\/$/, '');
  if (fromEnv) return fromEnv;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://financial.brunoholanda.com';
}

function upsertMeta(
  attr: 'name' | 'property',
  key: string,
  content: string,
) {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`,
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, attrs?: Record<string, string>) {
  const selector = attrs?.hreflang
    ? `link[rel="${rel}"][hreflang="${attrs.hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, v);
      }
    }
    document.head.appendChild(el);
  }
  el.href = href;
}

/** Atualiza title/meta Open Graph/canonical para SEO em SPA. */
export function usePageMeta({
  title,
  description,
  path = '/',
  image,
  noIndex = false,
}: PageMeta) {
  useEffect(() => {
    const origin = siteOrigin();
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = `${origin}${normalizedPath === '/' ? '/' : normalizedPath}`;
    const img = image
      ? image.startsWith('http')
        ? image
        : `${origin}${image.startsWith('/') ? image : `/${image}`}`
      : `${origin}/marketing-hero.jpg`;

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta(
      'name',
      'robots',
      noIndex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    );
    upsertMeta(
      'name',
      'googlebot',
      noIndex ? 'noindex, nofollow' : 'index, follow',
    );
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:locale', 'pt_BR');
    upsertMeta('property', 'og:site_name', 'Financeiro');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', url);
    upsertMeta('property', 'og:image', img);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', img);
    upsertLink('canonical', url);
    if (!noIndex) {
      upsertLink('alternate', url, { hreflang: 'pt-BR' });
      upsertLink('alternate', url, { hreflang: 'x-default' });
    }
  }, [title, description, path, image, noIndex]);
}

export function getSiteOrigin() {
  return siteOrigin();
}
