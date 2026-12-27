import { describe, expect, it } from 'vitest';
import { porteeDuVote, rapprocher } from './votes';

describe('rapprocher', () => {
  it('compare le vote à la position selon le sens du lien', () => {
    expect(rapprocher(2, 'pour', 1)).toBe('meme-sens');
    expect(rapprocher(-1, 'contre', 1)).toBe('meme-sens');
    expect(rapprocher(2, 'contre', 1)).toBe('sens-oppose');
    expect(rapprocher(2, 'pour', -1)).toBe('sens-oppose');
    expect(rapprocher(-2, 'pour', -1)).toBe('meme-sens');
  });

  it('ne compare ni une position inconnue ou nuancée, ni une abstention, ni une absence', () => {
    expect(rapprocher(null, 'pour', 1)).toBe('non-comparable');
    expect(rapprocher(0, 'pour', 1)).toBe('non-comparable');
    expect(rapprocher(2, 'abstention', 1)).toBe('non-comparable');
    expect(rapprocher(2, 'absent', 1)).toBe('non-comparable');
  });
});

describe('porteeDuVote', () => {
  it('rappelle qu\'un vote en première lecture n\'est pas définitif', () => {
    expect(porteeDuVote({ nature: 'proposition de loi', etape: 'première lecture' })).toMatch(/pas une adoption définitive/);
  });

  it('distingue une résolution d\'un texte de loi', () => {
    expect(porteeDuVote({ nature: 'proposition de résolution', etape: null })).toMatch(/pas valeur de loi/);
  });
});
