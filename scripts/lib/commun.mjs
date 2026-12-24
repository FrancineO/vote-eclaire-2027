import fs from 'node:fs';

const racine = new URL('../../', import.meta.url);

export const args = process.argv.slice(2);
export const option = (nom) => {
  const i = args.indexOf(nom);
  return i >= 0 ? args[i + 1] : undefined;
};
export const drapeau = (nom) => args.includes(nom);

export function lireDonnees(nom) {
  return JSON.parse(fs.readFileSync(new URL(`src/data/${nom}.json`, racine), 'utf8'));
}

/** Reprend l'indentation et le retour à la ligne final du fichier existant, pour des diffs minimaux. */
export function ecrireDonnees(nom, donnees) {
  const fichier = new URL(`src/data/${nom}.json`, racine);
  const actuel = fs.readFileSync(fichier, 'utf8');
  const indentation = actuel.match(/^\{?\[?\n( +)/)?.[1].length ?? 2;
  fs.writeFileSync(fichier, JSON.stringify(donnees, null, indentation) + (actuel.endsWith('\n') ? '\n' : ''));
}

function ajouterAuFichier(nom, texte) {
  fs.appendFileSync(new URL(nom, racine), texte);
}

/** Section du rapport lu par le workflow : corps de la pull request et résumé de l'exécution. */
export function ajouterRapport(titre, lignes) {
  if (lignes.length) ajouterAuFichier('rapport-maj.md', `## ${titre}\n\n${lignes.map((l) => `- ${l}`).join('\n')}\n\n`);
}

/** Alertes qui exigent une décision humaine : le workflow ouvre une issue. */
export function ajouterAlerte(lignes) {
  if (lignes.length) ajouterAuFichier('alerte-maj.md', lignes.map((l) => `- ${l}`).join('\n') + '\n');
}

/** Nouveaux votes à examiner : le workflow ouvre une issue, car ils ne modifient aucune donnée. */
export function ajouterVeille(lignes) {
  if (lignes.length) ajouterAuFichier('veille-maj.md', lignes.map((l) => `- ${l}`).join('\n') + '\n');
}

/** Veille des sources (liens morts, pages de campagne modifiées) : le workflow ouvre une issue. */
export function ajouterSources(lignes) {
  if (lignes.length) ajouterAuFichier('sources-maj.md', lignes.map((l) => `- ${l}`).join('\n') + '\n');
}

export async function telecharger(url) {
  const reponse = await fetch(url, { headers: { 'user-agent': 'vote-eclaire-2027 (mise à jour des données)' } });
  if (!reponse.ok) throw new Error(`Téléchargement impossible (${reponse.status}) : ${url}`);
  return reponse;
}

export const aujourdhui = () => new Date().toISOString().slice(0, 10);
