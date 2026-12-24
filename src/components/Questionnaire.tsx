import { u } from '../lib/url';
import { lienContact } from '../lib/contact';
import { useEffect, useState } from 'preact/hooks';
import type { Question, Reponses, Theme, Valeur } from '../lib/types';
import { LIBELLES_VALEUR, VALEURS } from '../lib/data';
import { ecrire, effacer, lire } from '../lib/storage';
import { lireGraine, melanger } from '../lib/ordre';

const ICONES: Record<Valeur, string> = { 2: '✓✓', 1: '✓', 0: '–', [-1]: '✕', [-2]: '✕✕' };

function filtrer(toutes: Question[], mode: 'court' | 'standard' | 'extra') {
  if (mode === 'court') return toutes.filter((x) => x.essentielle);
  if (mode === 'extra') return toutes;
  return toutes.filter((x) => !x.extra);
}

/** Ordre mélangé (graine propre à l'appareil), les questions déjà répondues d'abord pour reprendre au bon endroit. */
function construireOrdre(toutes: Question[], mode: 'court' | 'standard' | 'extra', r: Reponses) {
  const m = melanger(filtrer(toutes, mode), lireGraine());
  return [...m.filter((x) => r[x.id]), ...m.filter((x) => !r[x.id])];
}

export default function Questionnaire({ questions: toutes, themes }: { questions: Question[]; themes: Theme[] }) {
  const [ordre, setOrdre] = useState<Question[] | null>(null);
  const questions = ordre ?? [];
  const [reponses, setReponses] = useState<Reponses>({});
  const [i, setI] = useState(0);
  const [reprise, setReprise] = useState(false);
  const [choix, setChoix] = useState(false);

  useEffect(() => {
    const r = lire();
    setReponses(r);
    const demande = new URLSearchParams(location.search).get('mode');
    const horsCourte = toutes.some((x) => r[x.id] && !x.essentielle);
    const horsStandard = toutes.some((x) => r[x.id] && x.extra);
    const choisi = demande === 'extra' || horsStandard ? 'extra' : demande === 'court' && !horsCourte ? 'court' : 'standard';
    if (Object.keys(r).length === 0 && !demande) {
      setChoix(true);
      return;
    }
    const liste = construireOrdre(toutes, choisi, r);
    const prochaine = liste.findIndex((q) => !r[q.id]);
    if (Object.keys(r).length > 0) setReprise(true);
    setOrdre(liste);
    setI(prochaine === -1 ? 0 : prochaine);
  }, []);

  const q = questions[i];
  const r = q ? reponses[q.id] : undefined;
  const theme = q ? themes.find((t) => t.id === q.theme)?.libelle : undefined;
  const dernier = i + 1 === questions.length;

  function maj(valeur: Valeur | null, important = r?.important ?? false) {
    const suivant = { ...reponses, [q.id]: { valeur, important } };
    setReponses(suivant);
    ecrire(suivant);
  }
  function avancer() {
    if (!dernier) setI(i + 1);
    else location.href = u('/resultats');
  }
  function repondre(v: Valeur | null) {
    maj(v, v === null ? false : undefined);
    setTimeout(avancer, 180);
  }

  useEffect(() => {
    function touche(e: KeyboardEvent) {
      const cible = e.target as HTMLElement;
      if (choix || !q || cible.tagName === 'INPUT' || e.metaKey || e.ctrlKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 5) repondre(VALEURS[n - 1]);
      else if (n === 6) repondre(null);
      else if (e.key === 'ArrowRight' && r) avancer();
      else if (e.key === 'ArrowLeft' && i > 0) setI(i - 1);
    }
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  });

  if (choix) {
    const nb = (m: 'court' | 'standard' | 'extra') => filtrer(toutes, m).length;
    const options = [
      { m: 'court' as const, titre: 'Courte', duree: '≈ 6 min', desc: 'Au moins une question par thème.' },
      { m: 'standard' as const, titre: 'Complète', duree: '≈ 12 min', desc: 'Le questionnaire de référence.' },
      { m: 'extra' as const, titre: 'Extra complète', duree: '≈ 30 min', desc: 'Résultat plus fin, tous les sujets.' },
    ];
    return (
      <div class="card">
        <h2>Quelle longueur de test ?</h2>
        <p class="muted">Vous pourrez changer d'avis plus tard : vos réponses restent sur votre appareil.</p>
        <div class="choix-longueur">
          {options.map((o) => (
            <button type="button" class="card choix" onClick={() => { setOrdre(construireOrdre(toutes, o.m, {})); setI(0); setChoix(false); }}>
              <strong>{o.titre}</strong>
              <span>{nb(o.m)} questions · {o.duree}</span>
              <span class="muted">{o.desc}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (!q) return <div class="card quest"><p class="muted">Chargement…</p></div>;

  return (
    <div class="card quest">
      {reprise && i > 0 && (
        <p class="warn">Vos réponses précédentes ont été retrouvées. Vous reprenez à la question {i + 1}.</p>
      )}
      <div class="row sp nav-quest">
        <button class="btn ghost prec" type="button" disabled={i === 0} onClick={() => setI(i - 1)}>← Précédent</button>
        <span class="muted">Question {i + 1} sur {questions.length}</span>
      </div>
      <progress value={i + 1} max={questions.length} aria-label="Progression" />
      <p class="row">
        <span class="chip">{theme}</span>
      </p>
      <h2 key={`t-${q.id}`} class="slide">{q.affirmation}</h2>
      <details class="info" key={`i-${q.id}`}>
        <summary>ℹ️ En savoir plus</summary>
        <div class="info-corps">
          {q.enClair && <p><strong>En clair :</strong> {q.enClair}</p>}
          {q.pour && <p><strong>Pour :</strong> {q.pour}</p>}
          {q.contre && <p><strong>Contre :</strong> {q.contre}</p>}
          <p><strong>Aujourd'hui :</strong> {q.explication}</p>
          <p class="muted"><a href={lienContact({ type: 'correction', sujet: `Question « ${q.affirmation} »`, page: u('/questionnaire') })}>Signaler un problème sur cette question</a></p>
        </div>
      </details>
      <div key={`c-${q.id}`} class="choices slide" role="group" aria-label="Votre réponse">
        {VALEURS.map((v, k) => (
          <button type="button" data-v={v} aria-pressed={r?.valeur === v} onClick={() => repondre(v)}>
            <span class="ico" aria-hidden="true">{ICONES[v]}</span>
            <span class="lbl">{LIBELLES_VALEUR[v]}</span>
            <kbd>{k + 1}</kbd>
          </button>
        ))}
        <button type="button" data-v="aucun" aria-pressed={r !== undefined && r.valeur === null} onClick={() => repondre(null)}>
          <span class="ico" aria-hidden="true">?</span>
          <span class="lbl">Sans avis</span>
          <kbd>6</kbd>
        </button>
      </div>
      <label>
        <input
          type="checkbox"
          checked={r?.important ?? false}
          disabled={!r || r.valeur === null}
          onChange={(e) => maj(r!.valeur, e.currentTarget.checked)}
        />{' '}
        Ce sujet compte double pour moi
      </label>
      <p class="muted">« Neutre » signifie ni pour ni contre. Pas d'avis sur le sujet ? Choisissez « Sans avis » : la question ne comptera pas dans votre résultat.</p>
      <p class="muted kbdhint">Raccourcis : touches 1 à 6 pour répondre, flèches ← → pour naviguer.</p>
      <p>
        <button
          class="btn ghost"
          type="button"
          onClick={() => {
            if (confirm('Effacer toutes vos réponses ?')) { effacer(); location.href = u('/questionnaire'); }
          }}
        >
          Recommencer
        </button>
      </p>
    </div>
  );
}
