import type { Reponse, Reponses, Valeur } from './types';
import { nettoyerPoidsThemes, type PoidsThemes } from './scoring';

/** Réponses et importance des thèmes : tout ce qu'il faut pour reprendre un test sur un autre appareil, sans compte. */
export interface Sauvegarde {
  reponses: Reponses;
  poidsThemes: PoidsThemes;
}

export interface Reference {
  questions: ReadonlySet<string>;
  themes: ReadonlySet<string>;
}

export const TAILLE_MAX_FICHIER = 100_000;
const CODES = 'abcde';
const VALEURS: Valeur[] = [-2, -1, 0, 1, 2];
const PASSEE = 'x';

/** Ne garde que les réponses valides portant sur des questions connues. */
export function nettoyerReponses(brut: unknown, ref: Reference): Reponses {
  const sortie: Reponses = {};
  if (!brut || typeof brut !== 'object') return sortie;
  for (const [id, r] of Object.entries(brut as Record<string, unknown>)) {
    if (!ref.questions.has(id) || !r || typeof r !== 'object') continue;
    const { valeur, important } = r as Partial<Reponse>;
    const valide = valeur === null || (typeof valeur === 'number' && (VALEURS as number[]).includes(valeur));
    if (!valide) continue;
    sortie[id] = { valeur: valeur as Valeur | null, important: valeur !== null && important === true };
  }
  return sortie;
}

function nettoyerPoids(brut: unknown, ref: Reference): PoidsThemes {
  return Object.fromEntries(Object.entries(nettoyerPoidsThemes(brut)).filter(([t]) => ref.themes.has(t)));
}

/**
 * Encode une sauvegarde dans un fragment d'URL court : « r=01E04a… » (numéro de question puis lettre a à e pour −2…+2,
 * majuscule si le sujet est important, x si passé) et « p=economie3-travail0 » pour les thèmes pondérés.
 * Un fragment n'est jamais envoyé à un serveur.
 */
export function encoderFragment({ reponses, poidsThemes }: Sauvegarde): string {
  const r = Object.entries(reponses)
    .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
    .map(([id, rep]) => {
      if (rep.valeur === null) return id.slice(1) + PASSEE;
      const lettre = CODES[rep.valeur + 2];
      return id.slice(1) + (rep.important ? lettre.toUpperCase() : lettre);
    })
    .join('');
  const p = Object.entries(poidsThemes).map(([t, n]) => `${t}${n}`).join('-');
  return `r=${r}${p ? `&p=${p}` : ''}`;
}

export function decoderFragment(fragment: string, ref: Reference): Sauvegarde | null {
  const params = new URLSearchParams(fragment.replace(/^#/, ''));
  const r = params.get('r');
  if (r === null || !/^(\d{1,3}[a-eA-Ex])*$/.test(r)) return null;
  const brut: Record<string, unknown> = {};
  for (const [, num, code] of r.matchAll(/(\d{1,3})([a-eA-Ex])/g)) {
    const minuscule = code.toLowerCase();
    brut[`q${num}`] = minuscule === PASSEE
      ? { valeur: null, important: false }
      : { valeur: VALEURS[CODES.indexOf(minuscule)], important: code !== minuscule };
  }
  const poids: Record<string, number> = {};
  for (const [, theme, n] of (params.get('p') ?? '').matchAll(/([a-z]+)(\d)/g)) poids[theme] = Number(n);
  const reponses = nettoyerReponses(brut, ref);
  return Object.keys(reponses).length === 0 ? null : { reponses, poidsThemes: nettoyerPoids(poids, ref) };
}

export function versFichier(sauvegarde: Sauvegarde, date: Date): string {
  return JSON.stringify({ application: 'vote-eclaire-2027', version: 1, exporteLe: date.toISOString(), ...sauvegarde }, null, 2);
}

export function depuisFichier(texte: string, ref: Reference): Sauvegarde | null {
  if (texte.length > TAILLE_MAX_FICHIER) return null;
  try {
    const brut = JSON.parse(texte) as { application?: unknown; reponses?: unknown; poidsThemes?: unknown };
    if (brut?.application !== 'vote-eclaire-2027') return null;
    const reponses = nettoyerReponses(brut.reponses, ref);
    return Object.keys(reponses).length === 0 ? null : { reponses, poidsThemes: nettoyerPoids(brut.poidsThemes, ref) };
  } catch {
    return null;
  }
}
