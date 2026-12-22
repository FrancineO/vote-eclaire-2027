// Vérifie les prérequis de mise en production. Échoue tant qu'il reste des éléments provisoires.
import { readFileSync } from 'node:fs';

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const erreurs = [];

const site = JSON.parse(lire('src/data/site.json'));
if (/vote-eclaire-2027\.fr/.test(site.url)) erreurs.push('src/data/site.json et astro.config.mjs : domaine encore provisoire.');
if (/example|exemple/.test(site.contact ?? '')) erreurs.push('site.json : adresse de contact factice.');
if (lire('src/pages/mentions-legales.astro').includes('à compléter')) erreurs.push('mentions-legales.astro : éditeur / hébergeur à compléter.');
const positions = JSON.parse(lire('src/data/positions.json'));
const nonValidees = positions.filter((p) => p.valideParCampagne === false).length;
if (nonValidees) erreurs.push(`positions.json : ${nonValidees} positions encore provisoires (à sourcer et à valider).`);

if (erreurs.length) {
  console.error('Publication impossible :\n- ' + erreurs.join('\n- '));
  process.exit(1);
}
console.log('Prérequis de publication satisfaits.');
