import { describe, expect, it } from 'vitest';
import { accord, calculerScores, positionCarte, scoresParTheme, trierScores } from './scoring';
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
    expect(accord(0, 2)).toBe(0.5);
    expect(accord(0, 2, 'quadratique')).toBe(0.75);
    expect(accord(2, -2, 'quadratique')).toBe(0);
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

  it('exclut les positions inconnues du seul candidat concerné', () => {
    const r: Reponses = { q1: { valeur: -2, important: false }, q2: { valeur: -2, important: false } };
    const [a, b] = calculerScores(['a', 'b'], qs, positions, r);
    expect(b.comparees).toBe(1);
    expect(b.inconnues).toBe(1);
    expect(b.score).toBe(1);
    expect(a.comparees).toBe(2);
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
