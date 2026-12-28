// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import site from './src/data/site.json' with { type: 'json' };
import { origineAction } from './src/lib/notifications.ts';
import { origineCompteur } from './src/lib/audience.ts';

// Le formulaire de notifications n'est autorisé à envoyer des données que vers le service d'envoi configuré.
const origineNotifications = origineAction(site.notifications);
// Le compteur de visites (script auto-hébergé) n'est autorisé à envoyer que ses totaux vers le service de mesure configuré.
const origineAudience = origineCompteur(site.audience);
const apresAudience = origineAudience ? ` ${origineAudience}` : '';

export default defineConfig({
  // Domaine personnalisé servi par GitHub Pages (déploiement via Actions : aucun fichier CNAME requis).
  site: 'https://vote-eclaire.fr',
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
        `img-src 'self' data: blob:${apresAudience}`,
        `connect-src 'self'${apresAudience}`,
        "font-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        `form-action 'self'${origineNotifications ? ` ${origineNotifications}` : ''}`,
      ],
    },
  },
});
