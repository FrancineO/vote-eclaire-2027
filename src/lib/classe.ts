import type { Question, Position } from './types';

export interface QuestionDebat {
  id: string;
  theme: string;
  affirmation: string;
  pour: number;
  contre: number;
  nuance: number;
  inconnu: number;
}

/**
 * Questions qui partagent le plus les candidats, pour nourrir un débat en classe.
 * Règle mécanique, identique pour tous : au moins `minimum` positions connues, puis rapport entre le
 * plus petit et le plus grand camp (1 = coupés en deux), puis nombre de positions connues, puis identifiant.
 * Au plus `parTheme` questions par thème pour varier les sujets.
 */
export function questionsClivantes(
  questions: Pick<Question, 'id' | 'theme' | 'affirmation' | 'extra'>[],
  positions: Pick<Position, 'candidat' | 'question' | 'valeur'>[],
  { nombre = 8, parTheme = 2, minimum = 6 } = {},
): QuestionDebat[] {
  const parQuestion = new Map<string, number[]>();
  const candidats = new Set<string>();
  for (const p of positions) {
    candidats.add(p.candidat);
    if (p.valeur === null || p.valeur === undefined) continue;
    parQuestion.set(p.question, [...(parQuestion.get(p.question) ?? []), p.valeur]);
  }
  const lignes = questions
    .filter((q) => !q.extra)
    .map((q) => {
      const valeurs = parQuestion.get(q.id) ?? [];
      const pour = valeurs.filter((v) => v > 0).length;
      const contre = valeurs.filter((v) => v < 0).length;
      return {
        id: q.id,
        theme: q.theme,
        affirmation: q.affirmation,
        pour,
        contre,
        nuance: valeurs.length - pour - contre,
        inconnu: candidats.size - valeurs.length,
        connues: valeurs.length,
        equilibre: Math.max(pour, contre) === 0 ? 0 : Math.min(pour, contre) / Math.max(pour, contre),
      };
    })
    .filter((l) => l.connues >= minimum && l.pour > 0 && l.contre > 0)
    .sort((a, b) => b.equilibre - a.equilibre || b.connues - a.connues || a.id.localeCompare(b.id));

  const retenues: typeof lignes = [];
  const compte = new Map<string, number>();
  for (const l of lignes) {
    if ((compte.get(l.theme) ?? 0) >= parTheme) continue;
    retenues.push(l);
    compte.set(l.theme, (compte.get(l.theme) ?? 0) + 1);
    if (retenues.length === nombre) break;
  }
  return retenues.map(({ id, theme, affirmation, pour, contre, nuance, inconnu }) => ({ id, theme, affirmation, pour, contre, nuance, inconnu }));
}
