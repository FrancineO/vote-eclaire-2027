import { useState } from 'preact/hooks';

interface Props {
  urlSite: string;
  titre?: string;
}

const TEXTE = "Tu ne sais pas pour qui voter en 2027 ? Fais le test, c'est gratuit, sans compte et sans collecte de données :";

export default function PartageSite({ urlSite, titre = 'Inviter mes proches à faire le test' }: Props) {
  const [copie, setCopie] = useState(false);
  const u = encodeURIComponent(urlSite);
  const t = encodeURIComponent(TEXTE);

  async function partager() {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Vote éclairé 2027', text: TEXTE, url: urlSite });
        return;
      }
      await navigator.clipboard.writeText(`${TEXTE} ${urlSite}`);
      setCopie(true);
    } catch {
      /* partage annulé */
    }
  }

  return (
    <div class="partage-site">
      <h3>{titre}</h3>
      <p class="muted">Un simple lien vers le site, sans aucun résultat : pour aider ceux qui hésitent à y voir plus clair.</p>
      <div class="row">
        <button class="btn" type="button" onClick={partager}>{copie ? 'Lien copié ✓' : 'Partager le site'}</button>
        <a class="btn sec" href={`https://wa.me/?text=${t}%20${u}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <a class="btn sec" href={`https://twitter.com/intent/tweet?text=${t}&url=${u}`} target="_blank" rel="noopener noreferrer">X</a>
        <a class="btn sec" href={`https://www.facebook.com/sharer/sharer.php?u=${u}`} target="_blank" rel="noopener noreferrer">Facebook</a>
      </div>
    </div>
  );
}
