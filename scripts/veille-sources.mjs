// Veille hebdomadaire des sources des positions : liens morts et pages de campagne modifiées.
// Ne modifie jamais une position : les changements à examiner sont signalés dans une issue.
//   --accepter       après relecture, enregistre la nouvelle empreinte des pages modifiées
//   --sans-ecriture  n'écrit pas src/data/veille-sources.json
import { ajouterRapport, ajouterSources, aujourdhui, drapeau, ecrireDonnees, lireDonnees } from './lib/commun.mjs';
import { contenuIlisible, empreinte, enParallele, estSiteCampagne, normaliserTexte, resumerUsages, usagesParUrl } from './lib/sources.mjs';

const candidats = lireDonnees('candidats');
const positions = lireDonnees('positions');
const etat = lireDonnees('veille-sources');
const noms = Object.fromEntries(candidats.map((c) => [c.id, c.nom]));
const sites = Object.fromEntries(candidats.map((c) => [c.id, c.sitesCampagne ?? []]));
const usages = usagesParUrl(positions, candidats);

const estPageCampagne = (url) => usages.get(url).some((u) => estSiteCampagne(url, sites[u.candidat]));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const entetes = { 'user-agent': 'Mozilla/5.0 (compatible; vote-eclaire-2027-veille; +https://github.com/FrancineO/vote-eclaire-2027)', 'accept-language': 'fr-FR,fr;q=0.9' };

/** Un 404/410, un domaine introuvable ou une redirection vers l'accueil, confirmés par un second essai, comptent comme lien mort. */
async function sonder(url, lireContenu) {
  let mort = null;
  for (let essai = 0; essai < 2; essai++) {
    try {
      const reponse = await fetch(url, { redirect: 'follow', headers: entetes, signal: AbortSignal.timeout(25_000) });
      const accueil = new URL(reponse.url).pathname === '/' && new URL(url).pathname !== '/';
      if (reponse.status === 404 || reponse.status === 410 || (reponse.ok && accueil)) {
        mort = reponse.ok ? "redirigé vers la page d'accueil" : `HTTP ${reponse.status}`;
        reponse.body?.cancel();
      } else if (!reponse.ok) {
        reponse.body?.cancel();
        return { etat: 'inconnu' };
      } else if (!lireContenu) {
        reponse.body?.cancel();
        return { etat: 'ok' };
      } else {
        const type = reponse.headers.get('content-type') ?? '';
        const contenu = type.includes('html') ? normaliserTexte(await reponse.text()) : Buffer.from(await reponse.arrayBuffer());
        if (typeof contenu === 'string' && contenuIlisible(contenu)) return { etat: 'inconnu' };
        return { etat: 'ok', empreinte: empreinte(contenu) };
      }
    } catch (e) {
      if (e.cause?.code !== 'ENOTFOUND') return { etat: 'inconnu' };
      mort = 'domaine introuvable';
    }
    if (essai === 0) await pause(2000);
  }
  return { etat: 'mort', detail: mort };
}

const urls = [...usages.keys()].sort(() => Math.random() - 0.5);
const resultats = await enParallele(urls, 6, async (url) => ({ url, ...(await sonder(url, estPageCampagne(url))) }));

const morts = resultats.filter((r) => r.etat === 'mort');
const modifiees = [];
let ajoutees = 0;
for (const r of resultats) {
  if (r.etat !== 'ok' || !r.empreinte) continue;
  const connue = etat[r.url];
  if (!connue) {
    etat[r.url] = { empreinte: r.empreinte, vuLe: aujourdhui() };
    ajoutees++;
  } else if (connue.empreinte !== r.empreinte) {
    modifiees.push(r);
    if (drapeau('--accepter')) etat[r.url] = { empreinte: r.empreinte, vuLe: aujourdhui() };
  }
}

const lignes = [
  ...morts.map((r) => `**Lien mort** (${r.detail}) : ${r.url} — utilisé par ${resumerUsages(usages.get(r.url), noms)}`),
  ...modifiees.map((r) => `**Page de campagne modifiée** depuis le ${etat[r.url].vuLe} : ${r.url} — position(s) ou axe(s) à relire : ${resumerUsages(usages.get(r.url), noms)}`),
];

// Guide « Voter en 2027 » : une page officielle de référence doit encore contenir les dates affichées sur le site.
for (const { url, contient } of lireDonnees('guide').surveillance ?? []) {
  try {
    const reponse = await fetch(url, { redirect: 'follow', headers: entetes, signal: AbortSignal.timeout(25_000) });
    const texte = reponse.ok ? normaliserTexte(await reponse.text()) : '';
    const absents = contient.filter((t) => !texte.includes(t));
    if (reponse.ok && absents.length) lignes.push(`**Guide « Voter en 2027 » à relire** : ${url} ne contient plus « ${absents.join(' », « ')} ».`);
  } catch {
    // page injoignable : pas d'alerte, la veille est hebdomadaire
  }
}
if (!drapeau('--accepter')) ajouterSources(lignes);
if (ajoutees) ajouterRapport('Veille des sources', [`${ajoutees} empreinte(s) de pages de campagne ajoutée(s) (référence pour détecter les modifications).`]);

const sorted = Object.fromEntries(Object.entries(etat).sort(([a], [b]) => a.localeCompare(b)));
const ecrit = (ajoutees || (drapeau('--accepter') && modifiees.length)) && !drapeau('--sans-ecriture');
if (ecrit) ecrireDonnees('veille-sources', sorted);

console.log(`${urls.length} sources vérifiées : ${morts.length} lien(s) mort(s), ${modifiees.length} page(s) de campagne modifiée(s), ${ajoutees} empreinte(s) ajoutée(s), ${resultats.filter((r) => r.etat === 'inconnu').length} non vérifiable(s).`);
