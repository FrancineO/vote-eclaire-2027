// Met à jour la liste des candidatures à partir du jeu de données data.gouv.fr (licence ouverte).
// Automatique : « autres candidatures déclarées » et leur nombre. Décision humaine : intégrer ou retirer un candidat.
//   node scripts/maj-candidats.mjs [--csv fichier.csv] [--dry]
import fs from 'node:fs';
import { analyserCsv } from './lib/csv.mjs';
import { ajouterAlerte, ajouterRapport, aujourdhui, drapeau, ecrireDonnees, lireDonnees, option, telecharger } from './lib/commun.mjs';

const JEU = 'candidats-a-lelection-presidentielle-2027-liste-statut-date-de-chaque-candidature-parti-et-famille-politique';

async function recupererCsv() {
  const fichier = option('--csv');
  if (fichier) return fs.readFileSync(fichier, 'utf8');
  const meta = await (await telecharger(`https://www.data.gouv.fr/api/1/datasets/${JEU}/`)).json();
  const ressource = meta.resources.find((r) => r.format === 'csv');
  if (!ressource) throw new Error('Aucune ressource CSV dans le jeu de données.');
  return (await telecharger(ressource.url)).text();
}

const lignes = analyserCsv(await recupererCsv());
if (!lignes.length || !('candidat' in lignes[0]) || !('statut' in lignes[0])) {
  throw new Error('Format de la liste inattendu (colonnes « candidat » et « statut » attendues).');
}

const candidats = lireDonnees('candidats');
const site = lireDonnees('site');
const parCle = new Map(lignes.map((l) => [l.candidat, l]));
const suivis = new Set(candidats.map((c) => c.dataGouv));
const normaliser = (s) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

const alertes = [];
const infos = [];
for (const c of candidats) {
  const l = parCle.get(c.dataGouv);
  if (!l) alertes.push(`**${c.nom}** : introuvable dans la liste data.gouv.fr (clé « ${c.dataGouv} »). Vérifier la clé \`dataGouv\` dans \`candidats.json\`.`);
  else if (l.statut === 'retiré') alertes.push(`**${c.nom}** : candidature retirée (${l.etat_de_la_candidature}). À retirer du site après vérification : fiche, positions, couleur, texte « évolutions ».`);
  else if (!normaliser(c.parti).includes(normaliser(l.parti))) infos.push(`${c.nom} : parti « ${l.parti} » dans la liste, « ${c.parti} » sur le site.`);
}

const autres = lignes
  .filter((l) => l.statut === 'candidature déclarée' && !suivis.has(l.candidat))
  .map((l) => l.nom)
  .sort((a, b) => a.localeCompare(b, 'fr'));
const avant = new Set(site.autresCandidats);
const apres = new Set(autres);
const ajoutes = autres.filter((n) => !avant.has(n));
const retires = site.autresCandidats.filter((n) => !apres.has(n));

// Candidatures retirées d'après la liste officielle (pas de jugement éditorial : on recopie le statut et son libellé).
const retiresListe = lignes
  .filter((l) => l.statut === 'retiré')
  .map((l) => ({ nom: l.nom, parti: l.parti, etat: l.etat_de_la_candidature, date: l.date_etat }))
  .sort((a, b) => b.date.localeCompare(a.date) || a.nom.localeCompare(b.nom, 'fr'));
const retiresModifies = JSON.stringify(retiresListe) !== JSON.stringify(site.candidatsRetires ?? []);
const nouveauxRetires = retiresListe.filter((r) => !(site.candidatsRetires ?? []).some((x) => x.nom === r.nom));

if (retiresModifies) {
  ajouterRapport('Candidatures retirées', [
    ...nouveauxRetires.map((r) => `Nouvelle candidature retirée : **${r.nom}** (${r.parti}) — ${r.etat}.`),
    'La section « Ne sont plus dans la course » de la page Candidats est mise à jour automatiquement.',
  ]);
  site.candidatsRetires = retiresListe;
  site.candidatsAu = aujourdhui();
  if (!drapeau('--dry')) ecrireDonnees('site', site);
}

if (ajoutes.length || retires.length) {
  const raison = (nom) => lignes.find((l) => l.nom === nom)?.etat_de_la_candidature;
  ajouterRapport('Candidatures', [
    ...ajoutes.map((n) => `Nouvelle candidature déclarée, non intégrée : **${n}** (${lignes.find((l) => l.nom === n).parti}).`),
    ...retires.map((n) => `**${n}** n'est plus dans les candidatures déclarées${raison(n) ? ` : ${raison(n)}` : ''}.`),
    `Le texte « évolutions » de \`site.json\` (page d'accueil) n'est pas modifié automatiquement : à compléter si besoin.`,
  ]);
  site.autresCandidats = autres;
  site.candidatsAu = aujourdhui();
  if (!drapeau('--dry')) ecrireDonnees('site', site);
}
ajouterRapport('À vérifier (libellés)', infos);
ajouterAlerte(alertes);
ajouterRapport('Action humaine requise', alertes);

console.log(`Liste data.gouv.fr : ${lignes.length} personnes, ${autres.length} candidatures déclarées non intégrées.`);
console.log(ajoutes.length || retires.length ? `Modifié : +${ajoutes.length} / −${retires.length}${drapeau('--dry') ? ' (simulation)' : ''}.` : 'Aucun changement.');
for (const a of [...alertes, ...infos]) console.log(`⚠ ${a}`);
