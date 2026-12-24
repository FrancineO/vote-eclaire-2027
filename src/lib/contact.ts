import { u } from './url';

export const TYPES = [
  { id: 'bug', libelle: 'Signaler un bug', aide: 'Décrivez ce que vous avez fait, ce que vous attendiez et ce qui s’est passé.' },
  { id: 'correction', libelle: 'Corriger une information', aide: 'Position, axe de campagne, question ou source : indiquez le candidat, la question ou le thème concerné et, si possible, un lien vers la source (programme, vote, déclaration datée).' },
  { id: 'suggestion', libelle: 'Suggérer une amélioration', aide: 'Une question à ajouter, une fonctionnalité, un point à clarifier…' },
  { id: 'reponse', libelle: 'Droit de réponse', aide: 'Réservé aux candidats et équipes de campagne : précisez qui vous êtes, le candidat ou mouvement concerné et ce que vous souhaitez voir corrigé, avec une source.' },
  { id: 'autre', libelle: 'Autre message', aide: 'Tout autre sujet.' },
] as const;

export type TypeContact = (typeof TYPES)[number]['id'];

export interface Brouillon {
  type: TypeContact;
  sujet: string;
  page: string;
  source: string;
  message: string;
  technique?: string;
}

export const MESSAGE_MAX = 1500;
const SUJET_MAX = 200;
const PAGE_MAX = 200;

const typeValide = (t: string | null): t is TypeContact => TYPES.some((x) => x.id === t);

export const libelleType = (t: TypeContact) => TYPES.find((x) => x.id === t)!.libelle;

/** Lit les paramètres d'une adresse /contact?type=…&sujet=…&page=… ; tout ce qui est inattendu est ignoré. */
export function lireParametres(recherche: string): Pick<Brouillon, 'type' | 'sujet' | 'page'> {
  const p = new URLSearchParams(recherche);
  const type = p.get('type');
  const page = p.get('page') ?? '';
  return {
    type: typeValide(type) ? type : 'bug',
    sujet: (p.get('sujet') ?? '').slice(0, SUJET_MAX),
    page: /^\/(?!\/)[^\s]*$/.test(page) ? page.slice(0, PAGE_MAX) : '',
  };
}

/** Lien vers le formulaire de contact, prérempli. */
export function lienContact(o: Partial<Pick<Brouillon, 'type' | 'sujet' | 'page'>> = {}): string {
  const p = new URLSearchParams();
  if (o.type) p.set('type', o.type);
  if (o.sujet) p.set('sujet', o.sujet.slice(0, SUJET_MAX));
  if (o.page) p.set('page', o.page.replace(/(\/index)?\.html$/, ''));
  const q = p.toString();
  return u('/contact') + (q ? `?${q}` : '');
}

export function construireObjet(b: Pick<Brouillon, 'type' | 'sujet'>): string {
  const court = { bug: 'Bug', correction: 'Correction', suggestion: 'Suggestion', reponse: 'Droit de réponse', autre: 'Message' }[b.type];
  const sujet = b.sujet.trim();
  return `[Vote éclairé] ${court}${sujet ? ` : ${sujet}` : ''}`;
}

export function construireCorps(b: Brouillon, origine = ''): string {
  const lignes = [`Type : ${libelleType(b.type)}`];
  if (b.sujet.trim()) lignes.push(`Sujet concerné : ${b.sujet.trim()}`);
  if (b.page) lignes.push(`Page : ${origine}${b.page}`);
  if (b.source.trim()) lignes.push(`Source : ${b.source.trim()}`);
  if (b.technique) lignes.push(`Infos techniques : ${b.technique}`);
  lignes.push('', 'Message :', b.message.trim());
  return lignes.join('\n');
}

export function construireMailto(adresse: string, b: Brouillon, origine = ''): string {
  const corps = construireCorps(b, origine).replace(/\n/g, '\r\n');
  return `mailto:${adresse}?subject=${encodeURIComponent(construireObjet(b))}&body=${encodeURIComponent(corps)}`;
}
