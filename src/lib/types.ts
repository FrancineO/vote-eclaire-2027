export type Valeur = -2 | -1 | 0 | 1 | 2;
export type AxeId = 'economique' | 'societal';

export interface Theme {
  id: string;
  libelle: string;
  ordre: number;
}

export interface Question {
  id: string;
  theme: string;
  ordre: number;
  affirmation: string;
  explication: string;
  /** Reformulation simple de la mesure. */
  enClair?: string;
  /** Principal argument en faveur de l'affirmation. */
  pour?: string;
  /** Principal argument contre l'affirmation. */
  contre?: string;
  axe: { id: AxeId; sens: 1 | -1 } | null;
  essentielle?: boolean;
  extra?: boolean;
}

export interface Axe {
  id: AxeId;
  libelle: string;
  negatif: string;
  positif: string;
  description: string;
}

export interface Candidat {
  id: string;
  /** Identifiant du candidat dans la liste data.gouv.fr (mise à jour automatique des candidatures). */
  dataGouv?: string;
  nom: string;
  nomFamille: string;
  parti: string;
  photo: string | null;
  photoCredit: string | null;
  logo: string | null;
  logoCredit: string | null;
  bio: string;
  /** Axes de campagne : de 3 à 5 mesures que le candidat met lui-même en avant, chacune rattachée à la source où elle est énoncée. */
  propositions: Proposition[];
  liens: { site?: string; programme?: string; [cle: string]: string | undefined };
  /** Domaines de campagne ou de parti surveillés chaque semaine pour détecter une modification de programme. */
  sitesCampagne?: string[];
  statut: 'declare' | 'officiel' | 'qualifie_2nd_tour';
  misAJour: string;
}

export interface Source {
  titre: string;
  url: string;
  date: string;
}

export interface Proposition {
  texte: string;
  /** Identifiant d'un thème de themes.json : sert à regrouper les axes par thème. */
  theme: string;
  source: Source;
}

export interface Position {
  candidat: string;
  question: string;
  /** null = position inconnue */
  valeur: Valeur | null;
  justification: string;
  sources: Source[];
  valideParCampagne: boolean;
  misAJour: string;
}

/** Réponse de l'utilisateur. `valeur: null` = question passée. */
export interface Reponse {
  valeur: Valeur | null;
  important: boolean;
}

export type Reponses = Record<string, Reponse>;
