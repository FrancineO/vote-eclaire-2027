import type { AxeId, Position, Question, Reponse, Reponses, Valeur } from './types';

export const ECART_MAX = 4;

/** Importance donnée à un thème : multiplie le poids des questions du thème (0 = thème écarté). Absent = 1. */
export type PoidsThemes = Record<string, number>;

export const NIVEAUX_THEME = [
  { poids: 0, libelle: 'Ignorer' },
  { poids: 1, libelle: 'Normal' },
  { poids: 2, libelle: 'Important' },
  { poids: 3, libelle: 'Très important' },
] as const;

/** Ne garde que des poids de thème valides (entiers de 0 à 3) ; tout le reste retombe sur « Normal ». */
export function nettoyerPoidsThemes(brut: unknown): PoidsThemes {
  if (!brut || typeof brut !== 'object') return {};
  const valides = NIVEAUX_THEME.map((n) => n.poids) as number[];
  return Object.fromEntries(
    Object.entries(brut as Record<string, unknown>).filter(([, p]) => typeof p === 'number' && valides.includes(p) && p !== 1),
  ) as PoidsThemes;
}

/** Ce que le calcul lit d'une position : permet de n'envoyer au navigateur ni justifications ni sources. */
export type PositionLegere = Pick<Position, 'candidat' | 'question' | 'valeur'>;

type QuestionPonderee = Pick<Question, 'id'> & Partial<Pick<Question, 'theme'>>;

/** Poids d'une réponse : importance du thème × 2 si le sujet est marqué important. */
export function poidsReponse(question: Partial<Pick<Question, 'theme'>>, reponse: Reponse, poidsThemes: PoidsThemes = {}): number {
  const theme = question.theme === undefined ? 1 : (poidsThemes[question.theme] ?? 1);
  return theme * (reponse.important ? 2 : 1);
}

export interface ScoreCandidat {
  candidat: string;
  /** Proximité entre 0 et 1, ou null si aucune question comparable. */
  score: number | null;
  /** Questions répondues par l'utilisateur et dont la position du candidat est connue. */
  comparees: number;
  /** Questions répondues par l'utilisateur mais dont la position du candidat est inconnue : elles comptent pour ACCORD_INCONNU. */
  inconnues: number;
}

/** Écart à partir duquel une réponse et une position sont considérées en désaccord marqué (ex. « plutôt pour » contre « plutôt contre »). */
export const ECART_DESACCORD = 2;

/**
 * Accord attribué à une position inconnue : l'accord moyen de deux avis tirés au hasard sur l'échelle −2..+2 (écart carré moyen de 4, soit 1 − 4/16).
 * Ni bonus ni pénalité : sans cela, le classement avantagerait les candidats dont on connaît le plus de positions.
 */
export const ACCORD_INCONNU = 0.75;

/** ACCORD_INCONNU en pourcentage, pour les textes affichés. */
export const POURCENT_INCONNU = Math.round(ACCORD_INCONNU * 100);

/** En dessous de cette part de positions connues, la comparaison est signalée comme peu documentée. */
export const SEUIL_PEU_DOCUMENTE = 0.5;

/** Vrai si la part de positions connues (sur `total`) est trop faible pour que le score soit représentatif. */
export function peuDocumente(connues: number, total: number): boolean {
  return total > 0 && connues / total < SEUIL_PEU_DOCUMENTE;
}

/** Accord entre deux valeurs de l'échelle −2..+2 : 1 = identique, 0 = opposé. L'écart est élevé au carré : un petit écart coûte peu, un gros désaccord coûte beaucoup plus. */
export function accord(utilisateur: Valeur, candidat: Valeur): number {
  const ecart = Math.abs(utilisateur - candidat) / ECART_MAX;
  return 1 - ecart * ecart;
}

function indexerPositions(positions: PositionLegere[]): Map<string, Valeur | null> {
  return new Map(positions.map((p) => [`${p.candidat}|${p.question}`, p.valeur]));
}

/**
 * Calcule la proximité de l'utilisateur avec chaque candidat.
 * score = Σ poids × accord / Σ poids, avec poids = importance du thème × (2 si le sujet est marqué important).
 * Les questions sans avis et celles des thèmes ignorés sont écartées. Une position inconnue du candidat compte pour ACCORD_INCONNU (l'accord
 * moyen que donnerait le hasard) : elle ne favorise ni ne pénalise, de sorte que le nombre de positions connues ne décide pas du classement.
 * Un candidat sans aucune position connue parmi les questions comparées n'a pas de score.
 */
export function calculerScores(
  candidats: string[],
  questions: QuestionPonderee[],
  positions: PositionLegere[],
  reponses: Reponses,
  poidsThemes: PoidsThemes = {},
): ScoreCandidat[] {
  const index = indexerPositions(positions);
  return candidats.map((candidat) => {
    let somme = 0;
    let poidsTotal = 0;
    let comparees = 0;
    let inconnues = 0;
    for (const q of questions) {
      const r = reponses[q.id];
      if (!r || r.valeur === null) continue;
      const poids = poidsReponse(q, r, poidsThemes);
      if (poids === 0) continue;
      const pos = index.get(`${candidat}|${q.id}`);
      poidsTotal += poids;
      if (pos === null || pos === undefined) {
        inconnues++;
        somme += poids * ACCORD_INCONNU;
        continue;
      }
      somme += poids * accord(r.valeur, pos);
      comparees++;
    }
    return { candidat, score: comparees > 0 ? somme / poidsTotal : null, comparees, inconnues };
  });
}

/** Trie par score décroissant ; à égalité, l'ordre d'entrée (alphabétique) est conservé. */
export function trierScores(scores: ScoreCandidat[]): ScoreCandidat[] {
  return scores
    .map((s, i) => ({ s, i }))
    .sort((a, b) => (b.s.score ?? -1) - (a.s.score ?? -1) || a.i - b.i)
    .map(({ s }) => s);
}

export function nombreReponses(reponses: Reponses): number {
  return Object.values(reponses).filter((r) => r.valeur !== null).length;
}

export function estFiable(reponses: Reponses, seuil: number): boolean {
  return nombreReponses(reponses) >= seuil;
}

export interface PositionCarte {
  /** Axe économique, −1 (intervention) à +1 (libéralisme). null si aucune donnée. */
  x: number | null;
  /** Axe sociétal, −1 (progressisme) à +1 (conservatisme / autorité). null si aucune donnée. */
  y: number | null;
}

/**
 * Place un ensemble de valeurs (réponses ou positions) sur la carte 2D.
 * Coordonnée d'un axe = moyenne de (valeur × sens) sur les questions de cet axe, ramenée entre −1 et +1.
 */
export function positionCarte(
  questions: Pick<Question, 'id' | 'axe'>[],
  valeurs: Record<string, Valeur | null | undefined>,
): PositionCarte {
  const cumul: Record<AxeId, { somme: number; n: number }> = {
    economique: { somme: 0, n: 0 },
    societal: { somme: 0, n: 0 },
  };
  for (const q of questions) {
    if (!q.axe) continue;
    const v = valeurs[q.id];
    if (v === null || v === undefined) continue;
    cumul[q.axe.id].somme += v * q.axe.sens;
    cumul[q.axe.id].n++;
  }
  const moyenne = (a: { somme: number; n: number }) => (a.n ? a.somme / a.n / 2 : null);
  return { x: moyenne(cumul.economique), y: moyenne(cumul.societal) };
}

export function valeursCandidat(candidat: string, positions: PositionLegere[]): Record<string, Valeur | null> {
  return Object.fromEntries(positions.filter((p) => p.candidat === candidat).map((p) => [p.question, p.valeur]));
}

export function valeursReponses(reponses: Reponses): Record<string, Valeur | null> {
  return Object.fromEntries(Object.entries(reponses).map(([q, r]) => [q, r.valeur]));
}

/** Proximité par thème pour un candidat (null si aucune question comparable dans le thème). */
export function scoresParTheme(
  candidat: string,
  questions: Pick<Question, 'id' | 'theme'>[],
  positions: PositionLegere[],
  reponses: Reponses,
): Record<string, number | null> {
  const themes = [...new Set(questions.map((q) => q.theme))];
  return Object.fromEntries(
    themes.map((t) => [
      t,
      calculerScores([candidat], questions.filter((q) => q.theme === t), positions, reponses)[0].score,
    ]),
  );
}

export interface LigneDivergence<Q> {
  question: Q;
  /** Réponse de l'utilisateur. */
  vous: Valeur;
  important: boolean;
  /** Poids de la réponse (importance du thème × importance du sujet). */
  poids: number;
  /** Position et écart de chaque candidat comparé ; valeur et écart sont null si la position est inconnue. */
  parCandidat: Record<string, { valeur: Valeur | null; ecart: number | null }>;
}

/**
 * Questions sur lesquelles au moins un des candidats comparés est en désaccord marqué avec l'utilisateur
 * (écart ≥ ECART_DESACCORD), triées par désaccord pondéré décroissant (somme des écarts × poids sur ces candidats).
 * Les thèmes ignorés (poids 0) ne sont pas retenus.
 */
export function divergences<Q extends QuestionPonderee>(
  candidats: string[],
  questions: Q[],
  positions: PositionLegere[],
  reponses: Reponses,
  poidsThemes: PoidsThemes = {},
): LigneDivergence<Q>[] {
  const index = indexerPositions(positions);
  const lignes: { ligne: LigneDivergence<Q>; poids: number; rang: number }[] = [];
  questions.forEach((question, rang) => {
    const r = reponses[question.id];
    if (!r || r.valeur === null) return;
    const poids = poidsReponse(question, r, poidsThemes);
    if (poids === 0) return;
    const parCandidat: LigneDivergence<Q>['parCandidat'] = {};
    let total = 0;
    let marque = false;
    for (const c of candidats) {
      const valeur = index.get(`${c}|${question.id}`) ?? null;
      const ecart = valeur === null ? null : Math.abs(r.valeur - valeur);
      parCandidat[c] = { valeur, ecart };
      if (ecart !== null) {
        total += ecart * poids;
        if (ecart >= ECART_DESACCORD) marque = true;
      }
    }
    if (marque) lignes.push({ ligne: { question, vous: r.valeur, important: r.important, poids, parCandidat }, poids: total, rang });
  });
  return lignes.sort((a, b) => b.poids - a.poids || a.rang - b.rang).map((x) => x.ligne);
}
