import { describe, expect, it } from 'vitest';
import { analyserCsv } from './csv.mjs';

describe('analyserCsv', () => {
  it('gère les guillemets, les virgules et les retours à la ligne dans un champ', () => {
    const csv = 'candidat,nom,etat\r\na,"Dupont, Jean","Désigné le ""1er"" mai\nà Paris"\r\nb,Marie,\r\n';
    expect(analyserCsv(csv)).toEqual([
      { candidat: 'a', nom: 'Dupont, Jean', etat: 'Désigné le "1er" mai\nà Paris' },
      { candidat: 'b', nom: 'Marie', etat: '' },
    ]);
  });
});
