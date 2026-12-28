/** Réglage de la mesure d'audience (site.json, clé `audience`). */
export interface ConfigAudience {
  fournisseur: string;
  /** Code du compte GoatCounter (sous-domaine `<code>.goatcounter.com`). Vide : aucune mesure. */
  code: string;
  confidentialite: string;
}

/** Clé lue par GoatCounter : quand elle vaut « t », les visites de ce navigateur ne sont plus comptées. */
export const CLE_REFUS_AUDIENCE = 'skipgc';

const CODE_VALIDE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** Adresse qui reçoit les visites comptées, ou null si le code est absent ou invalide. */
export function urlCompteur(code: string): URL | null {
  return CODE_VALIDE.test(code) ? new URL(`https://${code}.goatcounter.com/count`) : null;
}

/** Tant qu'aucun code valide n'est renseigné, aucun script n'est chargé et aucune visite n'est comptée. */
export const audienceActive = (c: Pick<ConfigAudience, 'code'>): boolean => urlCompteur(c.code) !== null;

/** Origine à autoriser dans les directives `connect-src` et `img-src` de la CSP, ou null si la mesure est désactivée. */
export const origineCompteur = (c: Pick<ConfigAudience, 'code'>): string | null => urlCompteur(c.code)?.origin ?? null;
