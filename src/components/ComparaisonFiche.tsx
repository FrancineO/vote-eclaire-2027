import { useEffect, useState } from 'preact/hooks';
import { u } from '../lib/url';
import type { Question, Reponses, Theme, Valeur } from '../lib/types';
import { calculerScores, ECART_DESACCORD, nombreReponses, peuDocumente, poidsReponse, POURCENT_INCONNU, type PoidsThemes } from '../lib/scoring';
import { LIBELLES_VALEUR, libelleValeur } from '../lib/data';
import { lire, lirePoidsThemes } from '../lib/storage';
import { Meter } from './ui';

type Filtre = 'tous' | 'desaccords' | 'accords' | 'inconnues';

interface Props {
  candidat: { id: string; nom: string; nomFamille: string };
  questions: Pick<Question, 'id' | 'theme' | 'affirmation'>[];
  /** Position du candidat sur chaque question (null = inconnue). */
  valeurs: Record<string, Valeur | null>;
  themes: Theme[];
}

const NB_LIGNES = 10;

export default function ComparaisonFiche({ candidat, questions, valeurs, themes }: Props) {
  const [reponses, setReponses] = useState<Reponses | null>(null);
  const [poids, setPoids] = useState<PoidsThemes>({});
  const [filtre, setFiltre] = useState<Filtre>('tous');
  const [toutVoir, setToutVoir] = useState(false);
  useEffect(() => {
    setReponses(lire());
    setPoids(lirePoidsThemes());
  }, []);

  if (!reponses) return null;
  if (nombreReponses(reponses) === 0) {
    return (
      <p class="comp-invite no-print">
        <a href={u('/questionnaire')}>Faites le test</a> pour comparer vos réponses, sujet par sujet, avec les positions de {candidat.nom}.
      </p>
    );
  }

  const points = questions.map((q) => ({ candidat: candidat.id, question: q.id, valeur: valeurs[q.id] ?? null }));
  const [score] = calculerScores([candidat.id], questions, points, reponses, poids);
  const lignes = questions
    .filter((q) => reponses[q.id]?.valeur != null && poidsReponse(q, reponses[q.id], poids) > 0)
    .map((q) => {
      const vous = reponses[q.id].valeur as Valeur;
      const sienne = valeurs[q.id] ?? null;
      return { q, vous, sienne, ecart: sienne === null ? null : Math.abs(vous - sienne), important: reponses[q.id].important };
    });
  const desaccords = lignes.filter((l) => l.ecart !== null && l.ecart >= ECART_DESACCORD);
  const accords = lignes.filter((l) => l.ecart !== null && l.ecart < ECART_DESACCORD);
  const inconnues = lignes.filter((l) => l.ecart === null);
  const choix: Record<Filtre, typeof lignes> = { tous: lignes, desaccords, accords, inconnues };
  const affichees = [...choix[filtre]].sort((a, b) => (b.ecart ?? -1) - (a.ecart ?? -1));
  const visibles = toutVoir ? affichees : affichees.slice(0, NB_LIGNES);
  const themeDe = (id: string) => themes.find((t) => t.id === id)?.libelle;
  const pct = score.score === null ? null : Math.round(score.score * 100);

  const onglets: [Filtre, string, number][] = [
    ['tous', 'Tous', lignes.length],
    ['desaccords', 'Désaccords marqués', desaccords.length],
    ['accords', 'Accords', accords.length],
    ['inconnues', 'Position inconnue', inconnues.length],
  ];

  return (
    <section class="card comp-fiche no-print" data-c={candidat.id} aria-labelledby="titre-comp">
      <h2 id="titre-comp">Comparé à vos réponses</h2>
      <p>
        <strong>{pct === null ? '—' : `${pct} %`}</strong> de proximité avec {candidat.nom} sur les {lignes.length} sujets auxquels vous avez répondu :{' '}
        {desaccords.length} désaccord{desaccords.length > 1 ? 's' : ''} marqué{desaccords.length > 1 ? 's' : ''}
        {inconnues.length > 0 && `, ${inconnues.length} position${inconnues.length > 1 ? 's' : ''} inconnue${inconnues.length > 1 ? 's' : ''} (comptée${inconnues.length > 1 ? 's' : ''} à ${POURCENT_INCONNU} %)`}.
      </p>
      {peuDocumente(lignes.length - inconnues.length, lignes.length) && (
        <p class="warn">Peu de positions connues : seulement {lignes.length - inconnues.length} sujet{lignes.length - inconnues.length > 1 ? 's' : ''} sur {lignes.length} {lignes.length - inconnues.length > 1 ? 'sont comparables' : 'est comparable'}. Ce pourcentage est à interpréter avec prudence.</p>
      )}
      <div class="pills" role="group" aria-label="Filtrer les sujets">
        {onglets.map(([id, libelle, n]) => (
          <button type="button" aria-pressed={filtre === id} onClick={() => { setFiltre(id); setToutVoir(false); }}>{libelle} ({n})</button>
        ))}
      </div>
      {affichees.length === 0 ? (
        <p class="muted">Aucun sujet dans cette catégorie.</p>
      ) : (
        <div class="tablewrap" tabIndex={0} role="region" aria-label="Divergences avec ce candidat (tableau défilant)">
          <table class="diverg">
            <thead>
              <tr>
                <th scope="col" class="q">Sujet</th>
                <th scope="col">Vous</th>
                <th scope="col" data-c={candidat.id}>{candidat.nomFamille}</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((l) => {
                const ko = l.ecart !== null && l.ecart >= ECART_DESACCORD;
                return (
                  <tr>
                    <th scope="row" class="q">
                      <small class="muted">{themeDe(l.q.theme)}{l.important && ' · important pour vous'}</small>
                      {l.q.affirmation}
                    </th>
                    <td class="v" data-label="Vous"><Meter valeur={l.vous} /><small>{LIBELLES_VALEUR[l.vous]}</small></td>
                    <td class={`v${ko ? ' ko' : ''}${l.sienne === null ? ' inconnu' : ''}`} data-label={candidat.nomFamille}>
                      <Meter valeur={l.sienne} />
                      <small>
                        {ko && <span class="pastille ko" title="Désaccord marqué">≠</span>}
                        {l.ecart === 0 && <span class="pastille ok" title="Même position">✓</span>}
                        {libelleValeur(l.sienne)}
                      </small>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {affichees.length > NB_LIGNES && (
        <button class="btn sec" type="button" onClick={() => setToutVoir(!toutVoir)}>
          {toutVoir ? 'Voir moins' : `Voir les ${affichees.length - NB_LIGNES} autres sujets`}
        </button>
      )}
      <p class="muted"><a href={u('/resultats')}>Voir tous mes résultats</a> · Une position inconnue est comptée à {POURCENT_INCONNU} % : ni bonus ni pénalité.</p>
    </section>
  );
}
