import { useEffect } from 'react';

/**
 * Injeta meta de verificação do Google Search Console quando
 * VITE_GOOGLE_SITE_VERIFICATION estiver definida no build.
 */
export function SearchConsoleMeta() {
  useEffect(() => {
    const code = import.meta.env.VITE_GOOGLE_SITE_VERIFICATION?.trim();
    if (!code) return;

    let el = document.head.querySelector<HTMLMetaElement>(
      'meta[name="google-site-verification"]',
    );
    if (!el) {
      el = document.createElement('meta');
      el.name = 'google-site-verification';
      document.head.appendChild(el);
    }
    el.content = code;
  }, []);

  return null;
}
