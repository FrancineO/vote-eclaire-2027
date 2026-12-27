export interface GroupeVote {
  sigle: string;
  nom: string;
  membres: number;
  pour: number;
  contre: number;
  abstention: number;
  absent: number;
}

export type VoteIndividuel = 'pour' | 'contre' | 'abstention' | 'absent';
export type EtapeVote = 'première lecture' | 'commission mixte paritaire' | 'lecture définitive';

export interface Scrutin {
  numero: number;
  date: string;
  titre: string;
  sort: string;
  pour: number;
  contre: number;
  abstention: number;
  nature?: string | null;
  etape?: EtapeVote | null;
  dossier?: string | null;
  groupes: GroupeVote[];
  individuels?: Record<string, { vote: VoteIndividuel; delegation?: boolean; miseAuPoint?: VoteIndividuel }>;
  url: string;
}

export interface LienVote {
  question: string;
  scrutin: number;
  sens: 1 | -1;
  lien: 'direct' | 'proche';
  note: string;
}

export interface VotesData {
  deputes?: Record<string, string>;
  scrutins: Record<string, Scrutin>;
  liens: LienVote[];
}

/** Ce que le résultat du scrutin signifie (ou non) pour le sort du texte, d'après son étape officielle. */
export function porteeDuVote(s: Pick<Scrutin, 'nature' | 'etape'>): string {
  if (s.nature === 'proposition de résolution') return 'Une résolution exprime la position de l\'Assemblée ; elle n\'a pas valeur de loi.';
  if (s.etape === 'première lecture') return 'Vote de l\'Assemblée en première lecture : le texte doit encore être examiné par le Sénat, ce n\'est pas une adoption définitive.';
  if (s.etape === 'commission mixte paritaire') return 'Vote sur le texte de compromis entre l\'Assemblée et le Sénat (commission mixte paritaire) : il doit être adopté par les deux assemblées.';
  if (s.etape === 'lecture définitive') return 'Vote en lecture définitive : l\'Assemblée a le dernier mot ; la promulgation et un éventuel contrôle du Conseil constitutionnel peuvent suivre.';
  return 'Vote de l\'Assemblée sur l\'ensemble du texte ; ce vote ne dit pas à lui seul si le texte est entré en vigueur.';
}

export type Rapprochement = 'meme-sens' | 'sens-oppose' | 'non-comparable';

/**
 * Compare la position issue du programme (−2..+2) au vote exprimé, selon le sens du lien entre la question et le scrutin.
 * Une position inconnue ou nuancée, une abstention ou une absence ne sont pas comparables.
 */
export function rapprocher(valeur: number | null | undefined, vote: VoteIndividuel, sens: 1 | -1): Rapprochement {
  if (valeur == null || valeur === 0 || (vote !== 'pour' && vote !== 'contre')) return 'non-comparable';
  const voteDansLeSens = (vote === 'pour' ? 1 : -1) * sens;
  return Math.sign(valeur) === voteDansLeSens ? 'meme-sens' : 'sens-oppose';
}

/** Mouvement porté par chaque groupe parlementaire (quand un candidat en est issu). */
export const CANDIDAT_DU_GROUPE: Record<string, string> = {
  'LFI-NFP': 'melenchon',
  GDR: 'roussel',
  SOC: 'glucksmann',
  EPR: 'attal',
  HOR: 'philippe',
  DR: 'retailleau',
  RN: 'le-pen',
};

/** Ordre gauche → droite dans l'hémicycle. */
export const ORDRE_GROUPES = ['LFI-NFP', 'GDR', 'EcoS', 'SOC', 'LIOT', 'Dem', 'EPR', 'HOR', 'DR', 'UDR', 'RN', 'NI'];

export type Issue = 'accord' | 'desaccord' | 'abstention' | 'absent';

export interface Siege {
  x: number;
  y: number;
  groupe: string;
  issue: Issue;
}

/** Calcule 1 point par député, réparti en demi-cercle par groupe, coloré selon le vote. */
export function sieges(groupes: GroupeVote[], sens: 1 | -1): Siege[] {
  const total = groupes.reduce((n, g) => n + g.membres, 0);
  const rangs = 9;
  const r0 = 95;
  const r1 = 285;
  const rayons = Array.from({ length: rangs }, (_, i) => r0 + ((r1 - r0) * i) / (rangs - 1));
  const somme = rayons.reduce((a, b) => a + b, 0);
  const places: { angle: number; x: number; y: number }[] = [];
  let reste = total;
  rayons.forEach((r, i) => {
    const n = i === rangs - 1 ? reste : Math.round((total * r) / somme);
    reste -= n;
    for (let k = 0; k < n; k++) {
      const angle = Math.PI - (Math.PI * (k + 0.5)) / n;
      places.push({ angle, x: 300 + r * Math.cos(angle), y: 300 - r * Math.sin(angle) });
    }
  });
  places.sort((a, b) => b.angle - a.angle);

  const tries = [...groupes].sort((a, b) => {
    const ia = ORDRE_GROUPES.indexOf(a.sigle);
    const ib = ORDRE_GROUPES.indexOf(b.sigle);
    return (ia < 0 ? 98 : ia) - (ib < 0 ? 98 : ib);
  });
  const res: Siege[] = [];
  let i = 0;
  for (const g of tries) {
    const issues: Issue[] = [
      ...Array<Issue>(sens === 1 ? g.pour : g.contre).fill('accord'),
      ...Array<Issue>(sens === 1 ? g.contre : g.pour).fill('desaccord'),
      ...Array<Issue>(g.abstention).fill('abstention'),
      ...Array<Issue>(g.absent).fill('absent'),
    ];
    for (const issue of issues) {
      const p = places[i++];
      if (p) res.push({ x: p.x, y: p.y, groupe: g.sigle, issue });
    }
  }
  return res;
}
