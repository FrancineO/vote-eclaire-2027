import crypto from 'node:crypto';

export const hoteDe = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
};

/** Vrai si l'URL appartient à l'un des sites (ou sous-domaines) de campagne listés. */
export function estSiteCampagne(url, sitesCampagne = []) {
  const hote = hoteDe(url);
  return sitesCampagne.some((s) => hote === s || hote.endsWith(`.${s}`));
}

const BLOCS_ANNEXES = /<(header|footer|nav|aside|form)\b[\s\S]*?<\/\1>/gi;
// Listes d'articles récents ou liés, qui changent dès que le site publie : hors du contenu surveillé.
const MARQUEURS_ANNEXES = /(?:À|A) lire aussi|Lire aussi|Découvrez aussi|Articles? (?:similaires?|récents?|liés?|suivants?|les plus lus)|Derni(?:er|ère)s? (?:articles?|actualités?|nouvelles?|billets?)|Les plus lus|Dans la même rubrique|Voir aussi|Vous aimerez aussi|Related posts?/gi;

/** Texte du contenu d'une page HTML : sans scripts, styles, en-têtes, pieds de page, menus ni listes d'articles liés. */
export function normaliserTexte(html) {
  const texte = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(BLOCS_ANNEXES, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
  // Un marqueur n'est retenu qu'en seconde moitié de page, pour ne pas couper un titre de rubrique.
  const coupure = [...texte.matchAll(MARQUEURS_ANNEXES)].find((m) => m.index > texte.length / 2);
  return coupure ? texte.slice(0, coupure.index).trim() : texte;
}

/** Page de protection anti-robot ou page quasi vide : le contenu réel n'a pas pu être lu. */
export const contenuIlisible = (texte) => texte.length < 200 || /^(Just a moment|Attention Required|Access denied|Verifying you are human)/i.test(texte);

export const empreinte = (contenu) => crypto.createHash('sha256').update(contenu).digest('hex').slice(0, 32);

const estSourcee = (p) => p.valeur !== null;

/** url → [{ candidat, question }] pour les positions réellement sourcées et les axes de campagne (question = « axes »). */
export function usagesParUrl(positions, candidats = []) {
  const usages = new Map();
  const ajouter = (url, usage) => {
    if (!usages.has(url)) usages.set(url, []);
    usages.get(url).push(usage);
  };
  for (const p of positions) {
    if (!estSourcee(p)) continue;
    for (const s of p.sources) ajouter(s.url, { candidat: p.candidat, question: p.question });
  }
  for (const c of candidats) {
    for (const p of c.propositions ?? []) ajouter(p.source.url, { candidat: c.id, question: 'axes' });
  }
  return usages;
}

/** « Mélenchon (q03, q12) ; Attal (q05) » à partir d'une liste d'usages. */
export function resumerUsages(usages, nomsParId) {
  const parCandidat = new Map();
  for (const { candidat, question } of usages) {
    if (!parCandidat.has(candidat)) parCandidat.set(candidat, []);
    parCandidat.get(candidat).push(question);
  }
  return [...parCandidat]
    .map(([id, qs]) => `${nomsParId[id] ?? id} (${[...new Set(qs)].sort().join(', ')})`)
    .join(' ; ');
}

/** Exécute `tache` sur chaque élément avec au plus `concurrence` appels simultanés. */
export async function enParallele(elements, concurrence, tache) {
  const resultats = new Array(elements.length);
  let suivant = 0;
  const travailleur = async () => {
    while (suivant < elements.length) {
      const i = suivant++;
      resultats[i] = await tache(elements[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrence, elements.length) }, travailleur));
  return resultats;
}
