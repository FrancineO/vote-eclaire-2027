/** Réglage des notifications par e-mail (site.json, clé `notifications`). */
export interface ConfigNotifications {
  fournisseur: string;
  action: string;
  champEmail: string;
  piege: string;
  champsCaches: Record<string, string>;
  confidentialite: string;
}

/** Adresse du formulaire du service d'envoi : seule une adresse https est acceptée. */
export function urlAction(action: string): URL | null {
  try {
    const url = new URL(action);
    return url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

/** Tant qu'aucune adresse valide n'est renseignée, aucune inscription n'est proposée sur le site. */
export const notificationsActives = (c: Pick<ConfigNotifications, 'action'>): boolean => urlAction(c.action) !== null;

/** Origine à autoriser dans la directive `form-action` de la CSP, ou null si les notifications sont désactivées. */
export const origineAction = (c: Pick<ConfigNotifications, 'action'>): string | null => urlAction(c.action)?.origin ?? null;
