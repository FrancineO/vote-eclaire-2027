import { describe, expect, it } from 'vitest';
import { filtrerFinalistes } from './election';

const liste = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

describe('filtrerFinalistes', () => {
  it('garde tous les candidats au 1er tour, même si des finalistes sont renseignés', () => {
    expect(filtrerFinalistes(liste, { tour: 1, finalistes: ['a'] })).toEqual(liste);
  });

  it('ne garde que les finalistes au 2nd tour', () => {
    expect(filtrerFinalistes(liste, { tour: 2, finalistes: ['a', 'c'] })).toEqual([{ id: 'a' }, { id: 'c' }]);
  });

  it('ne vide pas la liste au 2nd tour tant que les finalistes ne sont pas renseignés', () => {
    expect(filtrerFinalistes(liste, { tour: 2, finalistes: [] })).toEqual(liste);
    expect(filtrerFinalistes(liste, { tour: 2 })).toEqual(liste);
  });
});
