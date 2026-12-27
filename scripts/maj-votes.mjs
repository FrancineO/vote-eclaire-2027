// Votes de l'Assemblée nationale (open data, 17e législature).
//   node scripts/maj-votes.mjs                        actualise les scrutins déjà liés et liste les nouveaux votes à examiner
//   node scripts/maj-votes.mjs --ajouter 881 --question q42 --sens 1 --lien direct --note "…" [--titre "…"]
// Options : --zip fichier.zip (archive déjà téléchargée), --jours 7 (fenêtre de veille), --dry.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ajouterRapport, ajouterVeille, aujourdhui, drapeau, ecrireDonnees, lireDonnees, option, telecharger } from './lib/commun.mjs';

const ARCHIVE = 'https://data.assemblee-nationale.fr/static/openData/repository/17/loi/scrutins/Scrutins.json.zip';

/** Identifiants des groupes dans les données ouvertes de l'Assemblée. Un groupe inconnu interrompt l'actualisation du scrutin. */
const ORGANES = {
  PO845401: 'RN',
  PO845407: 'EPR',
  PO845413: 'LFI-NFP',
  PO845419: 'SOC',
  PO845425: 'DR',
  PO845439: 'EcoS',
  PO845454: 'Dem',
  PO845470: 'HOR',
  PO845485: 'LIOT',
  PO845514: 'GDR',
  PO847173: 'UDR',
  PO872880: 'UDR',
  PO840056: 'NI',
};

const votes = lireDonnees('votes');
const deputes = votes.deputes ?? {};
const noms = new Map();
for (const g of Object.values(votes.scrutins).flatMap((s) => s.groupes)) {
  if (g.nom.length > (noms.get(g.sigle)?.length ?? 0)) noms.set(g.sigle, g.nom);
}

function preparerArchive() {
  const dossier = path.join(os.tmpdir(), 'vote-eclaire-scrutins');
  fs.mkdirSync(dossier, { recursive: true });
  return (async () => {
    let zip = option('--zip');
    if (!zip) {
      zip = path.join(dossier, 'Scrutins.json.zip');
      fs.writeFileSync(zip, Buffer.from(await (await telecharger(ARCHIVE)).arrayBuffer()));
    }
    const sortie = path.join(dossier, 'extrait');
    fs.rmSync(sortie, { recursive: true, force: true });
    execFileSync('unzip', ['-q', '-o', zip, '-d', sortie]);
    return path.join(sortie, 'json');
  })();
}

const lireScrutin = (dossier, numero) => {
  const fichier = path.join(dossier, `VTANR5L17V${numero}.json`);
  if (!fs.existsSync(fichier)) throw new Error(`Scrutin ${numero} introuvable dans l'archive.`);
  return JSON.parse(fs.readFileSync(fichier, 'utf8')).scrutin;
};

const NATURES = [
  [/proposition de résolution/i, 'proposition de résolution'],
  [/proposition de loi/i, 'proposition de loi'],
  [/projet de loi/i, 'projet de loi'],
];

/** Nature du texte et étape du vote, lues dans le libellé officiel du scrutin (rien n'est déduit au-delà). */
function decrire(objet) {
  const libelle = objet.libelle ?? '';
  const nature = NATURES.find(([re]) => re.test(libelle))?.[1] ?? null;
  const parenthese = libelle.match(/\(([^()]*)\)\s*\.?\s*$/)?.[1].toLowerCase() ?? '';
  const etape = /première lecture/.test(parenthese)
    ? 'première lecture'
    : /commission mixte paritaire/.test(parenthese)
      ? 'commission mixte paritaire'
      : /lecture définitive/.test(parenthese)
        ? 'lecture définitive'
        : null;
  const dossier = objet.dossierLegislatif?.dossierRef ? `https://www.assemblee-nationale.fr/dyn/17/dossiers/${objet.dossierLegislatif.dossierRef}` : null;
  return { nature, etape, dossier };
}

const liste = (x) => (x?.votant ? [x.votant].flat() : []);

/** Vote individuel (tel qu'enregistré par l'Assemblée) des candidats qui ont siégé dans la législature. */
function individuels(s) {
  const positions = { pours: 'pour', contres: 'contre', abstentions: 'abstention', nonVotants: 'non-votant' };
  const noms = { pour: 'pour', contre: 'contre', abstention: 'abstention' };
  const trouver = (refs) => {
    const groupes = [s.ventilationVotes.organe.groupes.groupe].flat();
    for (const g of groupes) {
      for (const [cle, vote] of Object.entries(positions)) {
        const v = liste(g.vote.decompteNominatif?.[cle]).find((x) => x.acteurRef === refs);
        if (v) return { vote, delegation: v.parDelegation === 'true' };
      }
    }
    return null;
  };
  const sortie = {};
  for (const [candidat, ref] of Object.entries(deputes)) {
    const brut = trouver(ref);
    const entree = brut ? { vote: brut.vote === 'non-votant' ? 'absent' : brut.vote } : { vote: 'absent' };
    if (brut?.delegation) entree.delegation = true;
    const correction = Object.entries({ pour: 'pours', contre: 'contres', abstention: 'abstentions' }).find(([, cle]) =>
      liste(s.miseAuPoint?.[cle]).some((x) => x.acteurRef === ref),
    );
    if (correction) entree.miseAuPoint = noms[correction[0]];
    sortie[candidat] = entree;
  }
  return sortie;
}

/** Convertit un scrutin de l'open data au format de `votes.json` (sans titre ni url). */
function convertir(s) {
  const total = s.syntheseVote.decompte;
  const groupes = s.ventilationVotes.organe.groupes.groupe.map((g) => {
    const sigle = ORGANES[g.organeRef];
    if (!sigle) throw new Error(`Groupe inconnu ${g.organeRef} (scrutin ${s.numero}) : l'ajouter à ORGANES.`);
    const d = g.vote.decompteVoix;
    const membres = Number(g.nombreMembresGroupe);
    const [pour, contre, abstention] = [Number(d.pour), Number(d.contre), Number(d.abstentions)];
    return { sigle, nom: noms.get(sigle) ?? sigle, membres, pour, contre, abstention, absent: membres - pour - contre - abstention };
  });
  return {
    numero: Number(s.numero),
    date: s.dateScrutin,
    sort: s.sort.code,
    pour: Number(total.pour),
    contre: Number(total.contre),
    abstention: Number(total.abstentions),
    ...decrire(s.objet),
    groupes,
    individuels: individuels(s),
  };
}

const dossier = await preparerArchive();
const urlScrutin = (n) => `https://www.assemblee-nationale.fr/dyn/17/scrutins/${n}`;

if (option('--ajouter')) {
  const numero = Number(option('--ajouter'));
  const question = option('--question');
  const sens = Number(option('--sens'));
  const lien = option('--lien');
  const note = option('--note');
  const questions = lireDonnees('questions');
  if (!questions.some((q) => q.id === question)) throw new Error(`Question inconnue : ${question}`);
  if (![1, -1].includes(sens)) throw new Error('--sens doit valoir 1 (voter pour = être d\'accord) ou -1.');
  if (!['direct', 'proche'].includes(lien)) throw new Error('--lien doit valoir direct ou proche.');
  if (!note) throw new Error('--note est obligatoire (le lien entre le vote et la question).');
  const brut = lireScrutin(dossier, numero);
  const titre = option('--titre') ?? brut.objet.libelle;
  const { date, sort, pour, contre, abstention, nature, etape, dossier: dossierTexte, groupes, individuels: vus } = convertir(brut);
  votes.scrutins[numero] = { numero, date, titre, sort, pour, contre, abstention, nature, etape, dossier: dossierTexte, groupes, individuels: vus, url: urlScrutin(numero) };
  votes.liens = [...votes.liens.filter((l) => !(l.question === question && l.scrutin === numero)), { question, scrutin: numero, sens, lien, note }];
  if (!drapeau('--dry')) ecrireDonnees('votes', votes);
  console.log(`Scrutin ${numero} lié à ${question} (${lien}, sens ${sens}) : ${titre}`);
  process.exit(0);
}

// Actualisation des scrutins déjà liés : seuls les chiffres, la nature du texte et les votes individuels changent ; les titres et les liens restent éditoriaux.
const modifies = [];
for (const [cle, ancien] of Object.entries(votes.scrutins)) {
  const frais = convertir(lireScrutin(dossier, cle));
  const ordre = new Map(ancien.groupes.map((g, i) => [g.sigle, i]));
  frais.groupes.sort((a, b) => (ordre.get(a.sigle) ?? 99) - (ordre.get(b.sigle) ?? 99));
  for (const g of frais.groupes) g.nom = ancien.groupes.find((x) => x.sigle === g.sigle)?.nom ?? g.nom;
  const nouveau = { ...ancien, ...frais };
  if (JSON.stringify(nouveau) !== JSON.stringify(ancien)) {
    votes.scrutins[cle] = nouveau;
    modifies.push(`Scrutin ${cle} (${ancien.titre}) : chiffres corrigés.`);
  }
}
if (modifies.length && !drapeau('--dry')) ecrireDonnees('votes', votes);
ajouterRapport('Votes déjà liés', modifies);

// Veille : votes récents sur un texte entier ou une résolution, pas encore liés à une question.
const jours = Number(option('--jours') ?? 7);
const depuis = new Date(Date.now() - jours * 86400000).toISOString().slice(0, 10);
const nouveaux = fs
  .readdirSync(dossier)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8')).scrutin)
  .filter((s) => s.dateScrutin >= depuis && !votes.scrutins[s.numero] && /^(l'ensemble|la proposition de résolution)/i.test(s.titre))
  .sort((a, b) => b.dateScrutin.localeCompare(a.dateScrutin) || Number(b.numero) - Number(a.numero));
const lignes = nouveaux.slice(0, 30).map((s) => {
  const d = s.syntheseVote.decompte;
  return `[#${s.numero}](${urlScrutin(s.numero)}) · ${s.dateScrutin} · ${s.sort.code} (${d.pour} pour, ${d.contre} contre, ${d.abstentions} abst.) : ${s.objet.libelle}`;
});
if (lignes.length) {
  lignes.push(`Pour lier un scrutin à une question : \`node scripts/maj-votes.mjs --ajouter <numéro> --question qXX --sens 1 --lien direct --note "…"\``);
}
ajouterVeille(lignes);

console.log(`Scrutins liés : ${Object.keys(votes.scrutins).length}, corrigés : ${modifies.length}. Nouveaux votes à examiner (${jours} derniers jours) : ${nouveaux.length}.`);
console.log(`Date de référence : ${aujourdhui()}.`);
