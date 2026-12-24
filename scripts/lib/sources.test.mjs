import { describe, expect, it } from 'vitest';
import { contenuIlisible, enParallele, estSiteCampagne, normaliserTexte, resumerUsages, usagesParUrl } from './sources.mjs';

describe('estSiteCampagne', () => {
  it('accepte le domaine et ses sous-domaines, pas les domaines qui le contiennent', () => {
    const sites = ['ericzemmour.fr'];
    expect(estSiteCampagne('https://www.ericzemmour.fr/priorites', sites)).toBe(true);
    expect(estSiteCampagne('https://assets.ericzemmour.fr/p.pdf', sites)).toBe(true);
    expect(estSiteCampagne('https://notericzemmour.fr/', sites)).toBe(false);
  });
});

describe('normaliserTexte', () => {
  it('ignore scripts, styles, balises et espacement', () => {
    const a = '<html><head><style>a{}</style><script>var t=1</script></head><body><h1>Titre</h1>\n<p>Un   texte</p></body></html>';
    const b = '<body><!-- x --><h1>Titre</h1><p>Un texte</p><script>var t=2</script></body>';
    expect(normaliserTexte(a)).toBe('Titre Un texte');
    expect(normaliserTexte(a)).toBe(normaliserTexte(b));
  });

  it('ignore menus, pieds de page et listes d\'articles liés qui changent à chaque publication', () => {
    const corps = '<h1>Programme</h1><p>' + 'Mesure détaillée. '.repeat(40) + '</p>';
    const avant = `<header><nav>Accueil</nav></header><main>${corps}</main><section><h2>À lire aussi</h2><p>Article du lundi</p></section><footer>© 2026</footer>`;
    const apres = `<header><nav>Accueil Dons</nav></header><main>${corps}</main><section><h2>À lire aussi</h2><p>Article du mardi</p></section><footer>© 2027</footer>`;
    const modifie = avant.replace('Mesure détaillée.', 'Mesure abrogée.');
    expect(normaliserTexte(avant)).toBe(normaliserTexte(apres));
    expect(normaliserTexte(avant)).not.toBe(normaliserTexte(modifie));
  });
});

describe('contenuIlisible', () => {
  it('repère une page anti-robot ou vide', () => {
    expect(contenuIlisible('Just a moment...')).toBe(true);
    expect(contenuIlisible('texte '.repeat(100))).toBe(false);
  });
});

describe('usagesParUrl', () => {
  it('ne retient que les positions sourcées', () => {
    const src = [{ titre: 't', url: 'https://exemple.fr/a', date: '2026-01-01' }];
    const positions = [
      { candidat: 'a', question: 'q01', valeur: 1, justification: 'Programme p.3', sources: src },
      { candidat: 'a', question: 'q02', valeur: null, justification: 'Position non établie', sources: [] },
      { candidat: 'a', question: 'q03', valeur: null, justification: 'Position non établie', sources: [] },
    ];
    const usages = usagesParUrl(positions);
    expect(usages.get('https://exemple.fr/a')).toEqual([{ candidat: 'a', question: 'q01' }]);
    expect(resumerUsages(usages.get('https://exemple.fr/a'), { a: 'Alice' })).toBe('Alice (q01)');
  });

  it('inclut les sources des axes de campagne', () => {
    const candidats = [{ id: 'a', propositions: [{ texte: 'x', source: { titre: 't', url: 'https://exemple.fr/p', date: '2026-01-01' } }] }];
    const usages = usagesParUrl([], candidats);
    expect(resumerUsages(usages.get('https://exemple.fr/p'), { a: 'Alice' })).toBe('Alice (axes)');
  });
});

describe('enParallele', () => {
  it('respecte la limite de concurrence et conserve l\'ordre', async () => {
    let actifs = 0;
    let max = 0;
    const res = await enParallele([1, 2, 3, 4, 5, 6], 2, async (n) => {
      actifs++;
      max = Math.max(max, actifs);
      await new Promise((r) => setTimeout(r, 5));
      actifs--;
      return n * 2;
    });
    expect(res).toEqual([2, 4, 6, 8, 10, 12]);
    expect(max).toBeLessThanOrEqual(2);
  });
});
