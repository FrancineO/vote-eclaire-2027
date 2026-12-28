import { describe, expect, it } from 'vitest';
import { audienceActive, origineCompteur, urlCompteur } from './audience';

describe('audience', () => {
  it('reste désactivée sans code ou avec un code qui pourrait viser un autre domaine', () => {
    for (const code of ['', 'Vote Eclaire', '-abc', 'abc-', 'a.b', 'evil.com/', 'a@b']) {
      expect(audienceActive({ code })).toBe(false);
      expect(origineCompteur({ code })).toBeNull();
    }
  });

  it("n'envoie les visites qu'à goatcounter.com et n'autorise que cette origine dans la CSP", () => {
    expect(urlCompteur('vote-eclaire')?.href).toBe('https://vote-eclaire.goatcounter.com/count');
    expect(origineCompteur({ code: 'vote-eclaire' })).toBe('https://vote-eclaire.goatcounter.com');
  });
});
