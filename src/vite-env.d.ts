/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  /** URL pública canônica do site (sem barra final), ex.: https://financial.brunoholanda.com */
  readonly VITE_SITE_URL?: string;
  /** Código de verificação do Google Search Console */
  readonly VITE_GOOGLE_SITE_VERIFICATION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
