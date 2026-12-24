import type { Axe, Candidat, Position, Question, Theme, Valeur } from './types';
import { u } from './url';
import themesJson from '../data/themes.json';
import questionsJson from '../data/questions.json';
import candidatsJson from '../data/candidats.json';
import positionsJson from '../data/positions.json';
import axesJson from '../data/axes.json';
import siteJson from '../data/site.json';

export const site = siteJson;
export const themes = [...(themesJson as Theme[])].sort((a, b) => a.ordre - b.ordre);
export const questions = [...(questionsJson as Question[])].sort((a, b) => a.ordre - b.ordre);
export const axes = axesJson as Axe[];
export const positions = positionsJson as Position[];

/** Ordre alphabétique (par nom de famille) : ordre neutre par défaut, avant mélange côté client. */
export const candidats = (candidatsJson as Candidat[]).map((c) => ({ ...c, photo: c.photo && u(c.photo), logo: c.logo && u(c.logo) })).sort((a, b) =>
  a.nomFamille.localeCompare(b.nomFamille, 'fr'),
);

/** Chiffres des candidatures, calculés pour que les textes du site restent cohérents avec les données. */
export const statsCandidats = {
  integres: candidats.length,
  declarees: candidats.length + site.autresCandidats.length,
  date: new Date(`${site.candidatsAu}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }),
};

const estProvisoire = (p: Position) => p.valeur !== null && p.justification.startsWith('Estimation provisoire');
/** Répartition de toutes les positions, pour que les textes de transparence restent exacts. */
export const statsPositions = {
  total: positions.length,
  sourcees: positions.filter((p) => p.valeur !== null && !estProvisoire(p)).length,
  provisoires: positions.filter(estProvisoire).length,
  inconnues: positions.filter((p) => p.valeur === null).length,
};

export const themeParId = new Map(themes.map((t) => [t.id, t]));
export const questionParId = new Map(questions.map((q) => [q.id, q]));
export const candidatParId = new Map(candidats.map((c) => [c.id, c]));

/** Niveau de documentation d'un candidat : une position est « sourcée » dès qu'elle n'est plus une simple estimation provisoire. */
export function couverture(candidat: string) {
  const siennes = positions.filter((p) => p.candidat === candidat && p.valeur !== null);
  return {
    renseignees: siennes.length,
    total: questions.length,
    sourcees: siennes.filter((p) => !p.justification.startsWith('Estimation provisoire')).length,
    validees: siennes.filter((p) => p.valideParCampagne).length,
  };
}

export function positionDe(candidat: string, question: string): Position | undefined {
  return positions.find((p) => p.candidat === candidat && p.question === question);
}

export const LIBELLES_VALEUR: Record<Valeur, string> = {
  2: "Tout à fait d'accord",
  1: "Plutôt d'accord",
  0: 'Neutre',
  [-1]: "Plutôt pas d'accord",
  [-2]: "Pas du tout d'accord",
};

export const VALEURS: Valeur[] = [2, 1, 0, -1, -2];

export function libelleValeur(valeur: Valeur | null | undefined): string {
  if (valeur === null || valeur === undefined) return 'Position non connue';
  return LIBELLES_VALEUR[valeur];
}

export function initiales(nom: string): string {
  return nom
    .split(/\s+/)
    .map((p) => p[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
}
