import { describe, expect, it } from 'vitest';
import { decoderFragment, depuisFichier, encoderFragment, TAILLE_MAX_FICHIER, versFichier, type Sauvegarde } from './reprise';

const ref = { questions: new Set(['q01', 'q02', 'q10', 'q101']), themes: new Set(['economie', 'travail']) };
const sauvegarde: Sauvegarde = {
  reponses: {
    q01: { valeur: 2, important: true },
    q02: { valeur: -2, important: false },
    q10: { valeur: null, important: false },
    q101: { valeur: 0, important: false },
  },
  poidsThemes: { economie: 3, travail: 0 },
};

describe('fragment de reprise', () => {
  it('conserve réponses, importance et poids des thèmes', () => {
    const fragment = encoderFragment(sauvegarde);
    expect(fragment).toBe('r=01E02a10x101c&p=economie3-travail0');
    expect(decoderFragment(`#${fragment}`, ref)).toEqual(sauvegarde);
  });

  it('refuse un fragment mal formé ou vide', () => {
    expect(decoderFragment('#r=01Z', ref)).toBeNull();
    expect(decoderFragment('#r=', ref)).toBeNull();
    expect(decoderFragment('#autre=1', ref)).toBeNull();
    expect(decoderFragment('#r=<script>', ref)).toBeNull();
  });

  it('ignore les questions et thèmes inconnus', () => {
    expect(decoderFragment('#r=01E99a&p=economie2-inconnu3', ref)).toEqual({
      reponses: { q01: { valeur: 2, important: true } },
      poidsThemes: { economie: 2 },
    });
  });
});

describe('fichier de reprise', () => {
  it("relit ce qu'il a exporté", () => {
    expect(depuisFichier(versFichier(sauvegarde, new Date('2026-12-27')), ref)).toEqual(sauvegarde);
  });

  it('refuse un fichier étranger, invalide ou trop gros', () => {
    expect(depuisFichier('pas du json', ref)).toBeNull();
    expect(depuisFichier('{"reponses":{"q01":{"valeur":2}}}', ref)).toBeNull();
    expect(depuisFichier(' '.repeat(TAILLE_MAX_FICHIER + 1), ref)).toBeNull();
  });

  it('écarte les valeurs hors échelle', () => {
    const texte = JSON.stringify({ application: 'vote-eclaire-2027', reponses: { q01: { valeur: 7, important: true }, q02: { valeur: 1, important: 'oui' } } });
    expect(depuisFichier(texte, ref)).toEqual({ reponses: { q02: { valeur: 1, important: false } }, poidsThemes: {} });
  });
});
