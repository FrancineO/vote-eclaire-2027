import { describe, expect, it } from 'vitest';
import { questionsClivantes } from './classe';

const q = (id: string, theme = 't1', extra = false) => ({ id, theme, affirmation: `Affirmation ${id}`, extra });
const pos = (question: string, valeurs: (number | null)[]) => valeurs.map((valeur, i) => ({ candidat: `c${i}`, question, valeur: valeur as never }));

describe('questionsClivantes', () => {
  it('classe selon l\'équilibre entre les camps et ignore les positions inconnues', () => {
    const positions = [
      ...pos('a', [2, 2, 2, -2, -2, -2]),
      ...pos('b', [2, 2, 2, 2, -2, null]),
      ...pos('c', [2, 2, 2, 2, 2, 2]),
    ];
    const r = questionsClivantes([q('a'), q('b'), q('c')], positions, { minimum: 5 });
    expect(r.map((x) => x.id)).toEqual(['a', 'b']);
    expect(r[1]).toMatchObject({ pour: 4, contre: 1, inconnu: 1 });
  });

  it('exclut les questions peu documentées et celles de la version extra', () => {
    const positions = [...pos('a', [2, -2, null, null, null, null]), ...pos('x', [2, 2, -2, -2, 2, -2])];
    expect(questionsClivantes([q('a'), q('x', 't1', true)], positions)).toEqual([]);
  });

  it('limite le nombre de questions par thème', () => {
    const valeurs = [2, 2, 2, -2, -2, -2];
    const positions = ['a', 'b', 'c', 'd'].flatMap((id) => pos(id, valeurs));
    const r = questionsClivantes([q('a'), q('b'), q('c', 't2'), q('d')], positions, { parTheme: 2 });
    expect(r.map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });
});
