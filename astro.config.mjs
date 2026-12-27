// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import site from './src/data/site.json' with { type: 'json' };
import { origineAction } from './src/lib/notifications.ts';

// Le formulaire de notifications n'est autorisé à envoyer des données que vers le service d'envoi configuré.
const origineNotifications = origineAction(site.notifications);

export default defineConfig({
  // Déploiement provisoire sur GitHub Pages ; remplacer par le domaine définitif (et retirer `base`).
  site: 'https://francineo.github.io',
  base: '/vote-eclaire-2027',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [preact(), sitemap({ filter: (page) => origineNotifications !== null || !page.includes('/notifications') })],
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
        `form-action 'self'${origineNotifications ? ` ${origineNotifications}` : ''}`,
      ],
    },
  },
});
