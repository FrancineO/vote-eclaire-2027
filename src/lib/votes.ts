export interface GroupeVote {
  sigle: string;
  nom: string;
  membres: number;
  pour: number;
  contre: number;
  abstention: number;
  absent: number;
}

export interface Scrutin {
  numero: number;
  date: string;
  titre: string;
  sort: string;
  pour: number;
  contre: number;
  abstention: number;
  groupes: GroupeVote[];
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
  scrutins: Record<string, Scrutin>;
  liens: LienVote[];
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
