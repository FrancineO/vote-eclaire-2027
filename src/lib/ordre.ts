export const CLE_GRAINE = 'vote-eclaire-2027:graine';

/** Graine propre à l'appareil : l'ordre mélangé reste stable pendant tout le test, puis change à chaque nouveau test. */
export function lireGraine(): number {
  try {
    const stockee = Number(localStorage.getItem(CLE_GRAINE));
    if (Number.isInteger(stockee) && stockee > 0) return stockee;
    const graine = (Math.random() * 2 ** 32) >>> 0 || 1;
    localStorage.setItem(CLE_GRAINE, String(graine));
    return graine;
  } catch {
    return 1;
  }
}

export function effacerGraine(): void {
  localStorage.removeItem(CLE_GRAINE);
}

function generateur(graine: number): () => number {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mélange déterministe (Fisher-Yates) : même graine, même ordre. */
export function melanger<T>(liste: readonly T[], graine: number): T[] {
  const alea = generateur(graine);
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}
