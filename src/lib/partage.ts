import { u } from './url';
export interface LignePartage {
  id: string;
  nom: string;
  parti: string;
  photo: string | null;
  pct: number;
}

const W = 1080;
const H = 1350;
const JAUNE = '#ffd60a';

function charger(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function couleurDe(id: string): { c: string; ct: string } {
  const el = document.createElement('span');
  el.dataset.c = id;
  document.body.appendChild(el);
  const st = getComputedStyle(el);
  const res = { c: st.getPropertyValue('--c').trim() || '#475569', ct: st.getPropertyValue('--ct').trim() || '#fff' };
  el.remove();
  return res;
}

function rectArrondi(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function ajuster(ctx: CanvasRenderingContext2D, texte: string, max: number): string {
  if (ctx.measureText(texte).width <= max) return texte;
  let t = texte;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t}…`;
}

/** Image de partage : uniquement le top 3 (jamais les réponses), le logo et l'adresse du site. */
export async function creerImagePartage(top: LignePartage[], urlSite: string): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const police = 'system-ui, -apple-system, "Segoe UI", sans-serif';

  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = JAUNE;
  ctx.fillRect(0, 0, W, 14);
  ctx.fillRect(0, H - 14, W, 14);

  const logo = await charger(u('/favicon.svg'));
  if (logo) ctx.drawImage(logo, 70, 70, 96, 96);
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.font = `800 44px ${police}`;
  ctx.fillText('Vote éclairé', 190, 100);
  ctx.fillStyle = JAUNE;
  ctx.fillText('2027', 190, 148);

  ctx.fillStyle = '#fff';
  ctx.font = `800 76px ${police}`;
  ctx.fillText('Mon top 3', 70, 280);
  ctx.fillStyle = '#c9ccd4';
  ctx.font = `500 34px ${police}`;
  ctx.fillText('Les candidats les plus proches de mes idées', 70, 345);

  const photos = await Promise.all(top.map((t) => (t.photo ? charger(t.photo) : Promise.resolve(null))));
  const hauteur = 270;
  top.forEach((t, i) => {
    const y = 410 + i * (hauteur + 24);
    const { c, ct } = couleurDe(t.id);
    ctx.fillStyle = '#1e222b';
    rectArrondi(ctx, 60, y, W - 120, hauteur, 36);
    ctx.fill();
    ctx.fillStyle = c;
    rectArrondi(ctx, 60, y, 22, hauteur, 11);
    ctx.fill();

    const cx = 205;
    const cy = y + hauteur / 2;
    const r = 80;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    const img = photos[i];
    if (img) {
      const s = Math.max((r * 2) / img.width, (r * 2) / img.height);
      ctx.drawImage(img, cx - (img.width * s) / 2, cy - r, img.width * s, img.height * s);
    } else {
      ctx.fillStyle = c;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = ct;
      ctx.font = `800 64px ${police}`;
      ctx.textAlign = 'center';
      ctx.fillText(t.nom[0] ?? '', cx, cy);
      ctx.textAlign = 'left';
    }
    ctx.restore();
    ctx.lineWidth = 6;
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = JAUNE;
    ctx.font = `800 40px ${police}`;
    ctx.fillText(`#${i + 1}`, 320, y + 62);
    ctx.fillStyle = '#fff';
    ctx.font = `800 46px ${police}`;
    ctx.fillText(ajuster(ctx, t.nom, 450), 320, y + 118);
    ctx.fillStyle = '#c9ccd4';
    ctx.font = `500 30px ${police}`;
    ctx.fillText(ajuster(ctx, t.parti, 450), 320, y + 165);

    ctx.fillStyle = '#fff';
    ctx.font = `800 84px ${police}`;
    ctx.textAlign = 'right';
    ctx.fillText(`${t.pct} %`, W - 100, y + 105);
    ctx.textAlign = 'left';

    const bx = 320;
    const bw = W - 100 - bx;
    ctx.fillStyle = '#343a47';
    rectArrondi(ctx, bx, y + 205, bw, 22, 11);
    ctx.fill();
    ctx.fillStyle = c;
    rectArrondi(ctx, bx, y + 205, Math.max(22, (bw * t.pct) / 100), 22, 11);
    ctx.fill();
  });

  ctx.fillStyle = JAUNE;
  rectArrondi(ctx, 60, H - 150, W - 120, 84, 42);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.font = `800 38px ${police}`;
  ctx.textAlign = 'center';
  ctx.fillText(`Fais le test : ${urlSite.replace(/^https?:\/\//, '')}`, W / 2, H - 107);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Image impossible à créer'))), 'image/png'),
  );
}
