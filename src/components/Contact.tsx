import { useEffect, useState } from 'preact/hooks';
import { MESSAGE_MAX, TYPES, construireCorps, construireMailto, construireObjet, lireParametres, type Brouillon, type TypeContact } from '../lib/contact';

type Etat = '' | 'ouvert' | 'copie' | 'echec';

export default function Contact({ adresse }: { adresse: string }) {
  const [type, setType] = useState<TypeContact>('bug');
  const [sujet, setSujet] = useState('');
  const [page, setPage] = useState('');
  const [source, setSource] = useState('');
  const [message, setMessage] = useState('');
  const [technique, setTechnique] = useState(false);
  const [etat, setEtat] = useState<Etat>('');

  useEffect(() => {
    const p = lireParametres(location.search);
    setType(p.type);
    setSujet(p.sujet);
    setPage(p.page);
  }, []);

  const avecSource = type === 'correction' || type === 'reponse';
  const infos = technique && type === 'bug' && typeof navigator !== 'undefined'
    ? `${navigator.userAgent} · fenêtre ${innerWidth}×${innerHeight}`
    : undefined;
  const brouillon: Brouillon = { type, sujet, page, source: avecSource ? source : '', message, technique: infos };
  const origine = typeof location === 'undefined' ? '' : location.origin;
  const pret = message.trim().length > 0;
  const aide = TYPES.find((t) => t.id === type)!.aide;

  function ouvrir() {
    if (!pret) return;
    setEtat('ouvert');
    location.href = construireMailto(adresse, brouillon, origine);
  }

  async function copier() {
    if (!pret) return;
    try {
      await navigator.clipboard.writeText(`À : ${adresse}\nObjet : ${construireObjet(brouillon)}\n\n${construireCorps(brouillon, origine)}`);
      setEtat('copie');
    } catch {
      setEtat('echec');
    }
  }

  return (
    <form class="card form-contact" onSubmit={(e) => e.preventDefault()}>
      <label>
        Type de message
        <select value={type} onChange={(e) => setType(e.currentTarget.value as TypeContact)}>
          {TYPES.map((t) => <option value={t.id}>{t.libelle}</option>)}
        </select>
      </label>
      <p class="muted aide">{aide}</p>
      <label>
        <span>Page ou sujet concerné <span class="muted">(facultatif)</span></span>
        <input type="text" maxLength={200} value={sujet} onInput={(e) => setSujet(e.currentTarget.value)} placeholder="Ex. : position d'un candidat sur une question" />
      </label>
      {page && <p class="muted aide">Page d'origine : <code>{page}</code></p>}
      {avecSource && (
        <label>
          <span>Source <span class="muted">(lien, facultatif)</span></span>
          <input type="url" inputMode="url" maxLength={500} value={source} onInput={(e) => setSource(e.currentTarget.value)} placeholder="https://…" />
        </label>
      )}
      <label>
        Votre message
        <textarea rows={7} maxLength={MESSAGE_MAX} value={message} onInput={(e) => setMessage(e.currentTarget.value)} />
        <span class="compteur">{message.length} / {MESSAGE_MAX}</span>
      </label>
      {type === 'bug' && (
        <label class="case">
          <input type="checkbox" checked={technique} onChange={(e) => setTechnique(e.currentTarget.checked)} />
          <span>Joindre mon navigateur et la taille de ma fenêtre, pour reproduire le bug</span>
        </label>
      )}
      <div class="actions">
        <button type="button" class="btn" disabled={!pret} onClick={ouvrir}>Ouvrir dans ma messagerie</button>
        <button type="button" class="btn sec" disabled={!pret} onClick={copier}>Copier le message</button>
      </div>
      <div role="status">
        {etat === 'ouvert' && <p class="warn">Votre messagerie devrait s'ouvrir avec le message prérempli. Rien ne s'est ouvert ? Copiez le message et envoyez-le à <strong>{adresse}</strong>.</p>}
        {etat === 'copie' && <p class="warn">Message copié. Collez-le dans votre messagerie et envoyez-le à <strong>{adresse}</strong>.</p>}
        {etat === 'echec' && <p class="warn">La copie automatique n'a pas fonctionné : sélectionnez le texte de l'aperçu ci-dessous et envoyez-le à <strong>{adresse}</strong>.</p>}
      </div>
      <details>
        <summary>Aperçu du message</summary>
        <p class="muted aide">À : {adresse}<br />Objet : {construireObjet(brouillon)}</p>
        <pre class="apercu">{construireCorps(brouillon, origine)}</pre>
      </details>
    </form>
  );
}
