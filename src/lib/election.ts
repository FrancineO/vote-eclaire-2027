export interface Election {
  /** 1 = premier tour (tous les candidats), 2 = second tour (seuls les finalistes sont comparés). */
  tour: number;
  /** Identifiants des deux finalistes, à renseigner au passage au 2nd tour. */
  finalistes?: string[];
}

/** Au 1er tour, tous les candidats sont gardés ; au 2nd tour, seuls les finalistes le sont. */
export function filtrerFinalistes<T extends { id: string }>(candidats: T[], election: Election): T[] {
  if (election.tour < 2 || !election.finalistes?.length) return candidats;
  const retenus = new Set(election.finalistes);
  return candidats.filter((c) => retenus.has(c.id));
}
