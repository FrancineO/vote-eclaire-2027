import { describe, expect, it } from 'vitest';
import { accord, calculerScores, divergences, positionCarte, scoresParTheme, trierScores } from './scoring';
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

  it("ne compte pas une position inconnue comme un accord", () => {
    const r: Reponses = { q1: { valeur: -2, important: false }, q2: { valeur: -2, important: false } };
    const [a, b] = calculerScores(['a', 'b'], qs, positions, r);
    expect(b.comparees).toBe(1);
    expect(b.inconnues).toBe(1);
    expect(b.score).toBe(0.5);
    expect(a.comparees).toBe(2);
  });

  it('classe un candidat silencieux derrière un candidat qui partage ses avis', () => {
    const r: Reponses = { q1: { valeur: 0, important: false }, q2: { valeur: 0, important: false } };
    const p = [pos('muet', 'q1', null), pos('muet', 'q2', 0), pos('clair', 'q1', 0), pos('clair', 'q2', 0)];
    const [muet, clair] = calculerScores(['muet', 'clair'], qs, p, r);
    expect(clair.score).toBe(1);
    expect(muet.score).toBe(0.5);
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
