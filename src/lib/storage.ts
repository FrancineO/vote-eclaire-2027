import type { Reponses } from './types';

export const CLE = 'vote-eclaire-2027:reponses';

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

export function effacer(): void {
  localStorage.removeItem(CLE);
}
