import type { Reponses } from './types';
import { effacerGraine } from './ordre';
import { nettoyerPoidsThemes, type PoidsThemes } from './scoring';

export const CLE = 'vote-eclaire-2027:reponses';
export const CLE_POIDS = 'vote-eclaire-2027:poids-themes';

export function lire(): Reponses {
  try {
    return JSON.parse(localStorage.getItem(CLE) ?? '{}') as Reponses;
  } catch {
    return {};
  }
}

export function ecrire(r: Reponses): void {
  localStorage.setItem(CLE, JSON.stringify(r));
}

export function lirePoidsThemes(): PoidsThemes {
  try {
    return nettoyerPoidsThemes(JSON.parse(localStorage.getItem(CLE_POIDS) ?? '{}'));
  } catch {
    return {};
  }
}

export function ecrirePoidsThemes(poids: PoidsThemes): void {
  if (Object.keys(poids).length === 0) localStorage.removeItem(CLE_POIDS);
  else localStorage.setItem(CLE_POIDS, JSON.stringify(poids));
}

export function effacer(): void {
  localStorage.removeItem(CLE);
  localStorage.removeItem(CLE_POIDS);
  effacerGraine();
}
