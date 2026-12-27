import { useEffect, useRef, useState } from 'preact/hooks';
import { u } from '../lib/url';
import { ecrire, ecrirePoidsThemes, lire, lirePoidsThemes } from '../lib/storage';
import { nombreReponses } from '../lib/scoring';
import { decoderFragment, depuisFichier, encoderFragment, versFichier, type Reference, type Sauvegarde } from '../lib/reprise';

interface Props {
  /** « resultats » : propose de sauvegarder ; « questionnaire » : propose seulement de reprendre un test. */
  mode: 'resultats' | 'questionnaire';
  questions: string[];
  themes: string[];
}

export default function Reprise({ mode, questions, themes }: Props) {
  const ref: Reference = { questions: new Set(questions), themes: new Set(themes) };
  const [entrant, setEntrant] = useState<Sauvegarde | null>(null);
  const [actuelles, setActuelles] = useState(0);
  const [message, setMessage] = useState('');
  const [copie, setCopie] = useState(false);
  const champ = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setActuelles(nombreReponses(lire()));
    if (!location.hash.startsWith('#r=')) return;
    const lue = decoderFragment(location.hash, ref);
    // Les réponses ne doivent pas rester dans l'adresse (historique, copier-coller de la page).
    history.replaceState(null, '', location.pathname + location.search);
    if (lue) setEntrant(lue);
    else setMessage('Ce lien de reprise est incomplet ou invalide : aucune réponse n’a été chargée.');
  }, []);

  function courante(): Sauvegarde {
    return { reponses: lire(), poidsThemes: lirePoidsThemes() };
  }

  function charger() {
    if (!entrant) return;
    ecrire(entrant.reponses);
    ecrirePoidsThemes(entrant.poidsThemes);
    location.assign(u('/resultats'));
  }

  async function copierLien() {
    const lien = `${location.origin}${u('/resultats')}#${encoderFragment(courante())}`;
    try {
      await navigator.clipboard.writeText(lien);
      setCopie(true);
    } catch {
      prompt('Copiez ce lien :', lien);
    }
  }

  function telecharger() {
    const blob = new Blob([versFichier(courante(), new Date())], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mes-reponses-vote-eclaire-2027.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function importer(e: Event) {
    const fichier = (e.currentTarget as HTMLInputElement).files?.[0];
    (e.currentTarget as HTMLInputElement).value = '';
    if (!fichier) return;
    const lue = depuisFichier(await fichier.text(), ref);
    setActuelles(nombreReponses(lire()));
    if (lue) {
      setMessage('');
      setEntrant(lue);
    } else {
      setMessage('Ce fichier n’est pas une sauvegarde valide de Vote éclairé 2027 : aucune réponse n’a été chargée.');
    }
  }

  const confirmation = entrant && (
    <div class="warn" role="alert">
      <p>
        <strong>{nombreReponses(entrant.reponses)} réponse{nombreReponses(entrant.reponses) > 1 ? 's' : ''}</strong> prête{nombreReponses(entrant.reponses) > 1 ? 's' : ''} à être chargée{nombreReponses(entrant.reponses) > 1 ? 's' : ''}.
        {actuelles > 0 && ` Vos ${actuelles} réponse${actuelles > 1 ? 's' : ''} actuelle${actuelles > 1 ? 's' : ''} sur cet appareil seront remplacées.`}
      </p>
      <div class="row">
        <button class="btn" type="button" onClick={charger}>Charger ces réponses</button>
        <button class="btn sec" type="button" onClick={() => setEntrant(null)}>Annuler</button>
      </div>
    </div>
  );

  const importFichier = (
    <>
      <button class="btn sec" type="button" onClick={() => champ.current?.click()}>Charger un fichier de réponses</button>
      <input ref={champ} type="file" accept="application/json,.json" hidden onChange={importer} aria-label="Fichier de réponses à charger" />
    </>
  );

  const messageErreur = message && <p class="warn" role="status">{message}</p>;

  return (
    <div class="no-print">
      {confirmation}
      {messageErreur}
      {actuelles === 0 ? (
        <details class="reprise">
          <summary>Reprendre un test déjà fait</summary>
          <p class="muted">
            Vous avez sauvegardé vos réponses dans un fichier ou reçu un lien de reprise ? Chargez-les ici : tout reste dans votre navigateur.
          </p>
          <div class="row">{importFichier}</div>
        </details>
      ) : mode === 'resultats' ? (
        <details class="reprise card">
          <summary><h2>Garder mes réponses</h2></summary>
          <p class="muted">
            Il n’y a pas de compte : vos réponses ne sont que dans ce navigateur. Pour les retrouver sur un autre appareil, ou après avoir vidé les données du navigateur,
            enregistrez-les dans un fichier ou copiez un lien de reprise.
          </p>
          <div class="row">
            <button class="btn sec" type="button" onClick={telecharger}>Télécharger mes réponses</button>
            {importFichier}
            <button class="btn sec" type="button" onClick={() => window.print()}>Imprimer / enregistrer en PDF</button>
          </div>
          <details class="lien">
            <summary>Copier un lien de reprise</summary>
            <p class="muted">
              Le lien contient vos réponses, dans la partie de l’adresse qui n’est jamais envoyée au site. Mais quiconque reçoit ce lien peut les lire, et certaines messageries
              analysent les liens qu’on leur envoie : ne le partagez qu’avec des personnes de confiance, et pas en public.
            </p>
            <button class="btn sec" type="button" onClick={copierLien}>{copie ? 'Lien copié ✓' : 'Copier le lien de reprise'}</button>
          </details>
        </details>
      ) : null}
    </div>
  );
}
