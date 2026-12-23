// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  // Déploiement provisoire sur GitHub Pages ; remplacer par le domaine définitif (et retirer `base`).
  site: 'https://francineo.github.io',
  base: '/vote-eclaire-2027',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [preact(), sitemap()],
  // Pas de ressource en data: URI : la CSP (font-src 'self') les bloquerait.
  vite: { build: { assetsInlineLimit: 0 } },
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data: blob:",
        "connect-src 'self'",
        "font-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
    },
  },
});
