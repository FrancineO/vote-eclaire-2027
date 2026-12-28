import { describe, expect, it } from 'vitest';
import { ACCORD_INCONNU, accord, calculerScores, divergences, nettoyerPoidsThemes, peuDocumente, positionCarte, scoresParTheme, trierScores } from './scoring';
import type { Position, Reponses, Valeur } from './types';

const pos = (candidat: string, question: string, valeur: Valeur | null): Position => ({
  candidat,
  question,
  valeur,
  justification: '',
  sources: [],
  valideParCampagne: false,
  misAJour: '2026-01-01',
});
const qs = [{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }];

describe('accord', () => {
  it('vaut 1 si identique et 0 si opposé', () => {
    expect(accord(2, 2)).toBe(1);
    expect(accord(2, -2)).toBe(0);
    expect(accord(0, 2)).toBe(0.75);
  });

  it('pénalise proportionnellement beaucoup plus un gros désaccord qu\'un petit', () => {
    const penalite = (e: number) => 1 - accord(0, e as Valeur);
    expect(penalite(2) / penalite(1)).toBe(4);
  });
});

describe('peuDocumente', () => {
  it('signale une couverture inférieure à la moitié des positions', () => {
    expect(peuDocumente(49, 100)).toBe(true);
    expect(peuDocumente(50, 100)).toBe(false);
    expect(peuDocumente(0, 0)).toBe(false);
  });
});

describe('calculerScores', () => {
  const positions = [pos('a', 'q1', 2), pos('a', 'q2', -2), pos('b', 'q1', -2), pos('b', 'q2', null)];

  it('ignore les questions passées', () => {
    const r: Reponses = { q1: { valeur: 2, important: false }, q2: { valeur: null, important: false } };
    const [a] = calculerScores(['a'], qs, positions, r);
    expect(a.score).toBe(1);
    expect(a.comparees).toBe(1);
  });

  it('double le poids des sujets importants', () => {
    const r: Reponses = { q1: { valeur: 2, important: true }, q2: { valeur: 2, important: false } };
    const [a] = calculerScores(['a'], qs, positions, r);
    expect(a.score).toBeCloseTo((2 * 1 + 0) / 3);
  });

  it("compte une position inconnue pour l'accord moyen du hasard, sans la mêler aux positions comparées", () => {
    const r: Reponses = { q1: { valeur: -2, important: false }, q2: { valeur: -2, important: false } };
    const [a, b] = calculerScores(['a', 'b'], qs, positions, r);
    expect(b.comparees).toBe(1);
    expect(b.inconnues).toBe(1);
    expect(b.score).toBeCloseTo((1 + ACCORD_INCONNU) / 2);
    expect(a.comparees).toBe(2);
  });

  it('classe un candidat qui partage tous vos avis devant un candidat à moitié inconnu', () => {
    const r: Reponses = { q1: { valeur: 0, important: false }, q2: { valeur: 0, important: false } };
    const p = [pos('muet', 'q1', null), pos('muet', 'q2', 0), pos('clair', 'q1', 0), pos('clair', 'q2', 0)];
    const [muet, clair] = calculerScores(['muet', 'clair'], qs, p, r);
    expect(clair.score).toBe(1);
    expect(muet.score).toBeCloseTo((ACCORD_INCONNU + 1) / 2);
  });

  it("ne favorise pas le candidat dont on connaît le plus de positions", () => {
    const r: Reponses = { q1: { valeur: 2, important: false }, q2: { valeur: 2, important: false }, q3: { valeur: 2, important: false } };
    const p = [
      pos('complet', 'q1', 0), pos('complet', 'q2', 0), pos('complet', 'q3', 0),
      pos('partiel', 'q1', 0), pos('partiel', 'q2', null), pos('partiel', 'q3', null),
    ];
    const [complet, partiel] = calculerScores(['complet', 'partiel'], qs, p, r);
    expect(complet.score).toBeCloseTo(ACCORD_INCONNU);
    expect(partiel.score).toBeCloseTo(complet.score!);
  });

  it("n'attribue pas de score à un candidat dont toutes les positions sont inconnues", () => {
    const r: Reponses = { q1: { valeur: 2, important: false }, q2: { valeur: 2, important: false } };
    const [muet] = calculerScores(['muet'], qs, [pos('muet', 'q1', null)], r);
    expect(muet.score).toBeNull();
    expect(muet.inconnues).toBe(2);
  });

  it('renvoie null si le candidat est inconnu sur toutes les questions répondues', () => {
    const r: Reponses = { q2: { valeur: 2, important: false } };
    const [b] = calculerScores(['b'], qs, positions, r);
    expect(b.score).toBeNull();
    expect(b.inconnues).toBe(1);
  });

  it('renvoie null sans question comparable', () => {
    const [a] = calculerScores(['a'], qs, positions, {});
    expect(a.score).toBeNull();
  });

  it("conserve l'ordre d'entrée à égalité", () => {
    const tri = trierScores([
      { candidat: 'x', score: 0.5, comparees: 1, inconnues: 0 },
      { candidat: 'y', score: 0.5, comparees: 1, inconnues: 0 },
      { candidat: 'z', score: 0.9, comparees: 1, inconnues: 0 },
    ]);
    expect(tri.map((s) => s.candidat)).toEqual(['z', 'x', 'y']);
  });
});

describe('positionCarte', () => {
  it('applique le sens de chaque question', () => {
    const questions = [
      { id: 'q1', axe: { id: 'economique' as const, sens: 1 as const } },
      { id: 'q2', axe: { id: 'economique' as const, sens: -1 as const } },
      { id: 'q3', axe: null },
    ];
    const p = positionCarte(questions, { q1: 2, q2: 2, q3: 2 });
    expect(p.x).toBe(0);
    expect(p.y).toBeNull();
  });
});

describe('scoresParTheme', () => {
  it('calcule la proximité thème par thème', () => {
    const questions = [{ id: 'q1', theme: 't1' }, { id: 'q2', theme: 't2' }, { id: 'q3', theme: 't3' }];
    const positions = [pos('a', 'q1', 2), pos('a', 'q2', -2)];
    const r: Reponses = { q1: { valeur: 2, important: false }, q2: { valeur: 2, important: false } };
    expect(scoresParTheme('a', questions, positions, r)).toEqual({ t1: 1, t2: 0, t3: null });
  });
});

describe('divergences', () => {
  const questions = [{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }, { id: 'q4' }];
  const positions = [
    pos('a', 'q1', -2), pos('b', 'q1', 1),
    pos('a', 'q2', 1), pos('b', 'q2', null),
    pos('a', 'q3', -1), pos('b', 'q3', -2),
    pos('a', 'q4', 0), pos('b', 'q4', 2),
  ];
  const r: Reponses = {
    q1: { valeur: 2, important: false },
    q2: { valeur: 2, important: false },
    q3: { valeur: 1, important: true },
    q4: { valeur: null, important: false },
  };

  it('ne garde que les désaccords marqués, triés par écart pondéré, et ignore les questions passées', () => {
    const lignes = divergences(['a', 'b'], questions, positions, r);
    expect(lignes.map((l) => l.question.id)).toEqual(['q3', 'q1']);
    expect(lignes[0].parCandidat.a).toEqual({ valeur: -1, ecart: 2 });
    expect(lignes[1].parCandidat.b).toEqual({ valeur: 1, ecart: 1 });
  });

  it('signale une position inconnue sans la compter comme désaccord', () => {
    const lignes = divergences(['b'], questions, positions, { q2: { valeur: 2, important: false } });
    expect(lignes).toEqual([]);
  });
});

describe('pondération par thème', () => {
  const questions = [{ id: 'q1', theme: 't1' }, { id: 'q2', theme: 't2' }];
  const positions = [pos('a', 'q1', 2), pos('a', 'q2', -2)];
  const r: Reponses = { q1: { valeur: 2, important: false }, q2: { valeur: 2, important: false } };

  it('est sans effet par défaut', () => {
    expect(calculerScores(['a'], questions, positions, r, {})[0].score).toBe(0.5);
  });

  it("donne plus de poids aux questions d'un thème important", () => {
    expect(calculerScores(['a'], questions, positions, r, { t1: 3 })[0].score).toBeCloseTo(0.75);
  });

  it("se cumule avec l'importance du sujet", () => {
    const important: Reponses = { ...r, q1: { valeur: 2, important: true } };
    expect(calculerScores(['a'], questions, positions, important, { t1: 2 })[0].score).toBeCloseTo(0.8);
  });

  it('écarte entièrement un thème ignoré, sans compter ses questions', () => {
    const [a] = calculerScores(['a'], questions, positions, r, { t2: 0 });
    expect(a.score).toBe(1);
    expect(a.comparees).toBe(1);
    expect(calculerScores(['a'], questions, positions, r, { t1: 0, t2: 0 })[0].score).toBeNull();
  });

  it('retire aussi les thèmes ignorés des divergences', () => {
    expect(divergences(['a'], questions, positions, r).map((l) => l.question.id)).toEqual(['q2']);
    expect(divergences(['a'], questions, positions, r, { t2: 0 })).toEqual([]);
  });

  it('ne garde que des poids valides venant du stockage', () => {
    expect(nettoyerPoidsThemes({ t1: 3, t2: 1, t3: 7, t4: '2', t5: 0, t6: -1, t7: 1.5 })).toEqual({ t1: 3, t5: 0 });
    expect(nettoyerPoidsThemes(null)).toEqual({});
    expect(nettoyerPoidsThemes('x')).toEqual({});
  });
});
