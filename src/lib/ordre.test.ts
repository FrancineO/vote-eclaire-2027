import { describe, expect, it } from 'vitest';
import { melanger } from './ordre';

describe('melanger', () => {
  const liste = Array.from({ length: 30 }, (_, i) => i);

  it('est déterministe pour une graine donnée', () => {
    expect(melanger(liste, 42)).toEqual(melanger(liste, 42));
  });

  it('conserve tous les éléments sans modifier la liste d\'origine', () => {
    const m = melanger(liste, 7);
    expect([...m].sort((a, b) => a - b)).toEqual(liste);
    expect(liste[0]).toBe(0);
  });

  it('change l\'ordre selon la graine', () => {
    expect(melanger(liste, 1)).not.toEqual(melanger(liste, 2));
  });
});
