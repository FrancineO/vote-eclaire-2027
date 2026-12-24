import type { AxeId, Position, Question, Reponses, Valeur } from './types';

export const ECART_MAX = 4;

export interface ScoreCandidat {
  candidat: string;
  /** Proximité entre 0 et 1, ou null si aucune question comparable. */
  score: number | null;
  /** Questions répondues par l'utilisateur et dont la position du candidat est connue. */
  comparees: number;
  /** Questions répondues par l'utilisateur mais dont la position du candidat est inconnue : elles ne rapportent aucun point. */
  inconnues: number;
}

/** Écart à partir duquel une réponse et une position sont considérées en désaccord marqué (ex. « plutôt pour » contre « plutôt contre »). */
export const ECART_DESACCORD = 2;

/** Accord entre deux valeurs de l'échelle −2..+2 : 1 = identique, 0 = opposé. L'écart est élevé au carré : un petit écart coûte peu, un gros désaccord coûte beaucoup plus. */
export function accord(utilisateur: Valeur, candidat: Valeur): number {
  const ecart = Math.abs(utilisateur - candidat) / ECART_MAX;
  return 1 - ecart * ecart;
}

function indexerPositions(positions: Position[]): Map<string, Valeur | null> {
  return new Map(positions.map((p) => [`${p.candidat}|${p.question}`, p.valeur]));
}

/**
 * Calcule la proximité de l'utilisateur avec chaque candidat.
 * score = Σ poids × accord / Σ poids, avec poids = 2 pour les sujets marqués importants.
 * Les questions sans avis sont ignorées. Une position inconnue du candidat ne vaut pas un accord : elle reste au
 * dénominateur sans rien rapporter, pour qu'un candidat silencieux ne passe pas devant un candidat qui s'est exprimé.
 */
export function calculerScores(
  candidats: string[],
  questions: Pick<Question, 'id'>[],
  positions: Position[],
  reponses: Reponses,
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
      const pos = index.get(`${candidat}|${q.id}`);
      const poids = r.important ? 2 : 1;
      poidsTotal += poids;
      if (pos === null || pos === undefined) {
        inconnues++;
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

export function valeursCandidat(candidat: string, positions: Position[]): Record<string, Valeur | null> {
  return Object.fromEntries(positions.filter((p) => p.candidat === candidat).map((p) => [p.question, p.valeur]));
}

export function valeursReponses(reponses: Reponses): Record<string, Valeur | null> {
  return Object.fromEntries(Object.entries(reponses).map(([q, r]) => [q, r.valeur]));
}

/** Proximité par thème pour un candidat (null si aucune question comparable dans le thème). */
export function scoresParTheme(
  candidat: string,
  questions: Pick<Question, 'id' | 'theme'>[],
  positions: Position[],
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
  /** Position et écart de chaque candidat comparé ; valeur et écart sont null si la position est inconnue. */
  parCandidat: Record<string, { valeur: Valeur | null; ecart: number | null }>;
}

/**
 * Questions sur lesquelles au moins un des candidats comparés est en désaccord marqué avec l'utilisateur
 * (écart ≥ ECART_DESACCORD), triées par désaccord pondéré décroissant (somme des écarts × poids sur ces candidats).
 */
export function divergences<Q extends Pick<Question, 'id'>>(
  candidats: string[],
  questions: Q[],
  positions: Position[],
  reponses: Reponses,
): LigneDivergence<Q>[] {
  const index = indexerPositions(positions);
  const lignes: { ligne: LigneDivergence<Q>; poids: number; rang: number }[] = [];
  questions.forEach((question, rang) => {
    const r = reponses[question.id];
    if (!r || r.valeur === null) return;
    const poids = r.important ? 2 : 1;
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
    if (marque) lignes.push({ ligne: { question, vous: r.valeur, important: r.important, parCandidat }, poids: total, rang });
  });
  return lignes.sort((a, b) => b.poids - a.poids || a.rang - b.rang).map((x) => x.ligne);
}
