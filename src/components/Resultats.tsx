import { u } from '../lib/url';
import { useEffect, useState } from 'preact/hooks';
import type { Candidat, Position, Question, Reponses, Theme, Valeur } from '../lib/types';
import {
  calculerScores,
  divergences as calculerDivergences,
  ECART_DESACCORD,
  estFiable,
  nettoyerPoidsThemes,
  NIVEAUX_THEME,
  nombreReponses,
  peuDocumente,
  poidsReponse,
  POURCENT_INCONNU,
  type PoidsThemes,
  positionCarte,
  scoresParTheme,
  trierScores,
  valeursCandidat,
  valeursReponses,
} from '../lib/scoring';
import { LIBELLES_VALEUR, libelleValeur } from '../lib/data';
import { ecrirePoidsThemes, lire, lirePoidsThemes } from '../lib/storage';
import { lireGraine, melanger } from '../lib/ordre';
import PartageSite from './PartageSite';
import { creerImagePartage } from '../lib/partage';
import { Barre, Meter } from './ui';
import Hemicycle from './Hemicycle';
import type { VotesData } from '../lib/votes';

interface Props {
  candidats: Candidat[];
  questions: Question[];
  positions: Position[];
  themes: Theme[];
  seuil: number;
  urlSite: string;
  votes: VotesData;
  silence: { debut: string; fin: string; libelle: string }[];
}

function Carte({ candidats, questions, positions, reponses }: Pick<Props, 'candidats' | 'questions' | 'positions'> & { reponses: Reponses }) {
  const S = 300;
  const px = (v: number) => ((v + 1) / 2) * S;
  const moi = positionCarte(questions, valeursReponses(reponses));
  const points = candidats
    .map((c) => ({ c, ...positionCarte(questions, valeursCandidat(c.id, positions)) }))
    .filter((p) => p.x !== null && p.y !== null);
  return (
    <section class="card map">
      <h2>Carte politique</h2>
      <svg viewBox={`-30 -20 ${S + 60} ${S + 50}`} role="img" aria-label="Carte politique à deux axes" width="100%">
        <rect class="grille" width={S} height={S} />
        <line x1={S / 2} y1="0" x2={S / 2} y2={S} />
        <line x1="0" y1={S / 2} x2={S} y2={S / 2} />
        <text x={S / 2} y={S + 14} text-anchor="middle" font-size="10">← Plus d'État · Plus de libéralisme →</text>
        <text x={S / 2} y="-6" text-anchor="middle" font-size="10">↑ Conservatisme / autorité</text>
        <text x={S / 2} y={S + 26} text-anchor="middle" font-size="10">↓ Libertés individuelles</text>
        {points.map((p) => (
          <g data-c={p.c.id}>
            <circle class="dot" cx={px(p.x!)} cy={S - px(p.y!)} r="6" />
            <text x={px(p.x!) + 8} y={S - px(p.y!) + 3} font-size="9">{p.c.nomFamille}</text>
          </g>
        ))}
        {moi.x !== null && moi.y !== null && (
          <g>
            <circle class="moi" cx={px(moi.x)} cy={S - px(moi.y)} r="8" />
            <text x={px(moi.x) + 10} y={S - px(moi.y) + 3} font-size="11" font-weight="700">Vous</text>
          </g>
        )}
      </svg>
      <p class="muted">Une représentation en 2 axes est une simplification. <a href={u('/methodologie')}>Voir la méthode</a>.</p>
    </section>
  );
}

export default function Resultats({ candidats, questions, positions, themes, seuil, urlSite, votes, silence }: Props) {
  const [reponses, setReponses] = useState<Reponses | null>(null);
  const [poids, setPoids] = useState<PoidsThemes>({});
  const [copie, setCopie] = useState(false);
  const [ouvert, setOuvert] = useState('');
  const [filtre, setFiltre] = useState('');
  const [toutVoir, setToutVoir] = useState(false);
  const [apercu, setApercu] = useState<{ url: string; blob: Blob } | null>(null);
  const [occupe, setOccupe] = useState(false);
  useEffect(() => {
    setReponses(lire());
    setPoids(lirePoidsThemes());
  }, []);

  if (!reponses) return <p>Chargement…</p>;
  if (nombreReponses(reponses) === 0) {
    return <p>Aucune réponse enregistrée. <a class="btn" href={u('/questionnaire')}>Répondre au questionnaire</a></p>;
  }

  function changerPoids(theme: string, niveau: number) {
    const suivant = nettoyerPoidsThemes({ ...poids, [theme]: niveau });
    setPoids(suivant);
    ecrirePoidsThemes(suivant);
    setToutVoir(false);
  }
  function reinitialiserPoids() {
    setPoids({});
    ecrirePoidsThemes({});
  }

  const scores = trierScores(calculerScores(melanger(candidats.map((c) => c.id), lireGraine()), questions, positions, reponses, poids));
  const cand = (id: string) => candidats.find((c) => c.id === id)!;
  const pct = (s: number | null) => (s === null ? null : Math.round(s * 100));
  const repondues = questions.filter((q) => reponses[q.id]?.valeur != null);
  const themesRepondus = themes
    .map((t) => ({ t, n: repondues.filter((q) => q.theme === t.id).length }))
    .filter((x) => x.n > 0);
  const personnalise = Object.keys(poids).length > 0;
  const toutIgnore = themesRepondus.every(({ t }) => poids[t.id] === 0);
  const podium = scores.slice(0, 3);
  const ecartTop3 = Math.round(((podium[0].score ?? 0) - (podium[2]?.score ?? 0)) * 100);
  const restantesStandard = questions.filter((q) => !q.extra && !reponses[q.id]).length;
  const restantesExtra = questions.filter((q) => q.extra && !reponses[q.id]).length;
  const enExtra = questions.some((q) => q.extra && reponses[q.id]);
  const affiner: { mode: string; n: number; libelle: string }[] = [];
  if (!enExtra && restantesStandard > 0) affiner.push({ mode: 'standard', n: restantesStandard, libelle: 'Compléter la version complète' });
  if (restantesStandard + restantesExtra > 0) {
    affiner.push({ mode: 'extra', n: restantesStandard + restantesExtra, libelle: enExtra ? 'Poursuivre la version extra' : 'Passer à la version extra' });
  }
  const maintenant = Date.now();
  const enSilence = silence.find((p) => Date.parse(p.debut) <= maintenant && maintenant <= Date.parse(p.fin));

  const posPremier = valeursCandidat(podium[0].candidat, positions);
  const ecarts = repondues
    .map((q) => ({ q, v: reponses[q.id].valeur as Valeur, c: posPremier[q.id], poids: poidsReponse(q, reponses[q.id], poids) }))
    .filter((x) => x.poids > 0)
    .filter((x): x is typeof x & { c: Valeur } => x.c !== null && x.c !== undefined)
    .map((x) => ({ ...x, ecart: Math.abs(x.v - x.c) * x.poids }));
  const convergences = ecarts.filter((x) => x.ecart === 0 && x.v !== 0).sort((a, b) => b.poids - a.poids).slice(0, 3);
  const divergences = [...ecarts].filter((x) => x.ecart >= 2).sort((a, b) => b.ecart - a.ecart).slice(0, 3);

  const idsPodium = podium.map((s) => s.candidat);
  const toutesDivergences = calculerDivergences(idsPodium, repondues, positions, reponses, poids);
  const nbDesaccords = Object.fromEntries(
    idsPodium.map((id) => [id, toutesDivergences.filter((l) => (l.parCandidat[id].ecart ?? 0) >= ECART_DESACCORD).length]),
  );
  const filtre3 = idsPodium.includes(filtre) ? filtre : '';
  const lignesDivergence = (filtre3
    ? toutesDivergences
        .filter((l) => (l.parCandidat[filtre3].ecart ?? 0) >= ECART_DESACCORD)
        .sort((a, b) => (b.parCandidat[filtre3].ecart ?? 0) * b.poids - (a.parCandidat[filtre3].ecart ?? 0) * a.poids)
    : toutesDivergences);
  const idsAffiches = filtre3 ? [filtre3] : idsPodium;
  const NB_LIGNES = 8;
  const lignesAffichees = toutVoir ? lignesDivergence : lignesDivergence.slice(0, NB_LIGNES);

  const texte = () =>
    `Mon top 3 sur Vote éclairé 2027 : ${podium.map((s, i) => `${i + 1}. ${cand(s.candidat).nom} (${pct(s.score)} %)`).join(', ')}. Fais le test : ${urlSite}`;

  async function partager() {
    setOccupe(true);
    try {
      const blob = await creerImagePartage(
        podium.map((s) => ({ id: s.candidat, nom: cand(s.candidat).nom, parti: cand(s.candidat).parti, photo: cand(s.candidat).photo, pct: pct(s.score) ?? 0 })),
        urlSite,
      );
      if (apercu) URL.revokeObjectURL(apercu.url);
      setApercu({ url: URL.createObjectURL(blob), blob });
      const fichier = new File([blob], 'mon-top-3-vote-eclaire-2027.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [fichier] })) {
        await navigator.share({ files: [fichier], text: texte(), url: urlSite });
      }
    } catch {
      /* partage annulé par l'utilisateur */
    } finally {
      setOccupe(false);
    }
  }

  async function copier() {
    try {
      await navigator.clipboard.writeText(texte());
      setCopie(true);
    } catch {
      prompt('Copiez ce texte :', texte());
    }
  }

  return (
    <div>
      <p class="print-only">Mes résultats sur Vote éclairé 2027, le {new Date().toLocaleDateString('fr-FR')} · {urlSite}</p>
      {!estFiable(reponses, seuil) && (
        <p class="warn">Résultat peu fiable : moins de {seuil} questions répondues.</p>
      )}
      <div class="podium">
        {podium.map((s, i) => (
          <div class="card" data-c={s.candidat}>
            <div class="avatar lg" aria-hidden="true">
              {cand(s.candidat).photo ? <img src={cand(s.candidat).photo!} alt="" width="72" height="72" /> : cand(s.candidat).nomFamille[0]}
            </div>
            <div class="rang">{i + 1}{i === 0 ? 'er' : 'e'}</div>
            <div class="pct">{pct(s.score) ?? '—'} %</div>
            <strong>{cand(s.candidat).nom}</strong>
            <br />
            <span class="muted">{cand(s.candidat).parti}</span>
            {peuDocumente(s.comparees, s.comparees + s.inconnues) && <span class="peu">Peu de positions connues : {s.comparees} sur {s.comparees + s.inconnues}</span>}
            {s.inconnues > 0 && <small class="muted inc">{s.inconnues} position{s.inconnues > 1 ? 's' : ''} inconnue{s.inconnues > 1 ? 's' : ''}, comptée{s.inconnues > 1 ? 's' : ''} à {POURCENT_INCONNU}&nbsp;%</small>}
          </div>
        ))}
      </div>

      {personnalise && <p class="muted pond-note">Classement pondéré selon l'importance que vous avez donnée aux thèmes.</p>}

      <details class="card pond" open={personnalise}>
        <summary><h2>Ce qui compte le plus pour vous</h2></summary>
        <p class="muted">
          Donnez plus ou moins de poids à chaque thème : le classement se recalcule tout de suite. Par défaut, tous les thèmes comptent de la même façon.
          Un sujet marqué « important » dans le questionnaire compte double, en plus.
        </p>
        <ul class="poids">
          {themesRepondus.map(({ t, n }) => (
            <li>
              <span class="nom" id={`poids-${t.id}`}>{t.libelle} <small class="muted">({n} réponse{n > 1 ? 's' : ''})</small></span>
              <div class="pills seg" role="group" aria-labelledby={`poids-${t.id}`}>
                {NIVEAUX_THEME.map((niveau) => (
                  <button type="button" aria-pressed={(poids[t.id] ?? 1) === niveau.poids} onClick={() => changerPoids(t.id, niveau.poids)}>
                    {niveau.libelle}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
        {toutIgnore && <p class="warn">Tous les thèmes sont ignorés : aucun score ne peut être calculé.</p>}
        {personnalise && <button class="btn sec" type="button" onClick={reinitialiserPoids}>Remettre tous les thèmes à égalité</button>}
      </details>

      {affiner.length > 0 && (
        <section class="card affiner">
          <h2>Affiner mon résultat</h2>
          <p>
            {ecartTop3 < 5
              ? `Les trois premiers sont très proches (${ecartTop3} point${ecartTop3 > 1 ? 's' : ''} d'écart entre le 1er et le 3e). Répondre à d'autres questions permet de les départager.`
              : `Votre résultat repose sur ${repondues.length} réponse${repondues.length > 1 ? 's' : ''}. Répondre à d'autres questions l'affine.`}
          </p>
          <div class="row">
            {affiner.map((a) => (
              <a class="btn sec" href={u(`/questionnaire?mode=${a.mode}`)}>{a.libelle} (+{a.n} questions)</a>
            ))}
          </div>
          <p class="muted">Vos réponses actuelles sont conservées.</p>
        </section>
      )}

      <section class="card">
        <h2>Pourquoi {cand(podium[0].candidat).nom} arrive en tête ?</h2>
        <div class="why">
          <div>
            <h3>Vos points communs</h3>
            {convergences.length === 0 && <p class="muted">Aucune réponse identique relevée.</p>}
            <ul>{convergences.map((x) => <li><span class="pastille ok">✓</span> {x.q.affirmation} <span class="muted">({LIBELLES_VALEUR[x.v]})</span></li>)}</ul>
          </div>
          <div>
            <h3>Vos principaux désaccords</h3>
            {divergences.length === 0 && <p class="muted">Aucun désaccord marqué.</p>}
            <ul>{divergences.map((x) => <li><span class="pastille ko">≠</span> {x.q.affirmation} <span class="muted">(vous : {LIBELLES_VALEUR[x.v]} · lui/elle : {LIBELLES_VALEUR[x.c]})</span></li>)}</ul>
          </div>
        </div>
      </section>

      <section class="card" id="divergences">
        <h2>Où votre top 3 diverge de vous</h2>
        <p class="muted">
          Les sujets sur lesquels au moins un des trois candidats est en désaccord marqué avec vous (au moins deux crans d'écart sur l'échelle),
          les plus importants en premier. Comparez-les pour voir ce que vous accepteriez de concéder, et avec qui.
          Choisissez un candidat pour ne voir que ses désaccords avec vous.
        </p>
        <div class="pills" role="group" aria-label="Filtrer les désaccords par candidat">
          <button type="button" aria-pressed={filtre3 === ''} onClick={() => { setFiltre(''); setToutVoir(false); }}>Les trois</button>
          {podium.map((s) => (
            <button type="button" data-c={s.candidat} aria-pressed={filtre3 === s.candidat} onClick={() => { setFiltre(s.candidat); setToutVoir(false); }}>
              {cand(s.candidat).nomFamille} ({nbDesaccords[s.candidat]})
            </button>
          ))}
        </div>
        {lignesDivergence.length === 0 ? (
          <p class="muted">Aucun désaccord marqué avec {filtre3 ? cand(filtre3).nom : 'ces trois candidats'} sur les sujets auxquels vous avez répondu.</p>
        ) : (
          <div class="tablewrap" tabIndex={0} role="region" aria-label="Désaccords par candidat (tableau défilant)">
            <table class="diverg">
              <thead>
                <tr>
                  <th scope="col" class="q">Sujet</th>
                  <th scope="col">Vous</th>
                  {idsAffiches.map((id) => (
                    <th scope="col" data-c={id}>
                      {cand(id).nomFamille}
                      <small>{nbDesaccords[id]} désaccord{nbDesaccords[id] > 1 ? 's' : ''}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lignesAffichees.map((l) => (
                  <tr>
                    <th scope="row" class="q">{l.question.affirmation}{l.important && <small class="muted"> · important pour vous</small>}</th>
                    <td class="v" data-label="Vous"><Meter valeur={l.vous} /><small>{LIBELLES_VALEUR[l.vous]}</small></td>
                    {idsAffiches.map((id) => {
                      const { valeur, ecart } = l.parCandidat[id];
                      const ko = ecart !== null && ecart >= ECART_DESACCORD;
                      return (
                        <td class={`v${ko ? ' ko' : ''}${valeur === null ? ' inconnu' : ''}`} data-label={cand(id).nomFamille}>
                          <Meter valeur={valeur} />
                          <small>{ko && <span class="pastille ko" title="Désaccord marqué">≠</span>}{libelleValeur(valeur)}</small>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {lignesDivergence.length > NB_LIGNES && (
          <button class="btn sec" type="button" onClick={() => setToutVoir(!toutVoir)}>
            {toutVoir ? 'Voir moins' : `Voir les ${lignesDivergence.length - NB_LIGNES} autres sujets`}
          </button>
        )}
      </section>

      {enSilence ? (
        <section class="card partage">
          <h2>Partage suspendu</h2>
          <p class="muted">{enSilence.libelle} : le partage des résultats est désactivé pendant la période de réserve électorale. Vos résultats restent consultables ici.</p>
        </section>
      ) : (
      <section class="card partage">
        <h2>Partager mon résultat</h2>
        <p class="muted">Une image avec votre top 3, le logo et le lien du site. Vos réponses ne sont jamais partagées.</p>
        <div class="row">
          <button class="btn" type="button" disabled={occupe} onClick={partager}>{occupe ? 'Création…' : 'Créer mon image à partager'}</button>
          <button class="btn sec" type="button" onClick={copier}>{copie ? 'Texte copié ✓' : 'Copier le texte'}</button>
        </div>
        {apercu && (
          <div class="apercu">
            <img src={apercu.url} alt="Aperçu de l'image de partage : mon top 3" width="270" height="338" />
            <div>
              <a class="btn sec" href={apercu.url} download="mon-top-3-vote-eclaire-2027.png">Télécharger l'image</a>
              <p class="muted">Ajoutez-la ensuite à votre publication Instagram, WhatsApp, X ou Facebook.</p>
            </div>
          </div>
        )}
        <hr />
        <PartageSite urlSite={urlSite} titre="Ou partager le site sans mon résultat" />
      </section>
      )}

      <section class="card">
        <h2>Classement complet</h2>
        {scores.map((s, i) => (
          <div class="rank" data-c={s.candidat}>
            <span class="n">{i + 1}</span>
            <span class="name"><a href={u(`/candidats/${s.candidat}`)}>{cand(s.candidat).nom}</a>{s.inconnues > 0 && <small class="muted"> · {s.inconnues} position{s.inconnues > 1 ? 's' : ''} inconnue{s.inconnues > 1 ? 's' : ''}</small>}{peuDocumente(s.comparees, s.comparees + s.inconnues) && <span class="peu"> Peu de positions connues</span>}</span>
            <strong>{pct(s.score) === null ? '—' : `${pct(s.score)} %`}</strong>
            <Barre pct={pct(s.score) ?? 0} c={s.candidat} />
          </div>
        ))}
        <div class="row">
          <a class="btn sec" href={u('/questionnaire')}>Modifier mes réponses</a>
          <a class="btn sec" href={u(`/comparer?c=${podium.map((s) => s.candidat).join(',')}`)}>Comparer mon top 3</a>
        </div>
      </section>

      <h2>Proximité par thème</h2>
      <div class="tablewrap" tabIndex={0} role="region" aria-label="Proximité par thème (tableau défilant)">
        <table>
          <thead>
            <tr>
              <th scope="col">Thème</th>
              {scores.map((s) => <th scope="col" data-c={s.candidat}>{cand(s.candidat).nomFamille}</th>)}
            </tr>
          </thead>
          <tbody>
            {themes.map((t) => {
              const qs = questions.filter((q) => q.theme === t.id);
              if (!qs.some((q) => reponses[q.id]?.valeur != null)) return null;
              return (
                <tr>
                  <th scope="row">{t.libelle}</th>
                  {scores.map((s) => {
                    const v = pct(scoresParTheme(s.candidat, qs, positions, reponses)[t.id] ?? null);
                    return <td class="v">{v === null ? '—' : `${v} %`}</td>;
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2>Détail question par question</h2>
      {repondues.map((q) => (
        <details open={ouvert === q.id} onToggle={(e) => e.currentTarget.open ? setOuvert(q.id) : ouvert === q.id && setOuvert('')}>
          <summary>{q.affirmation} — <strong>vous : {libelleValeur(reponses[q.id].valeur)}</strong></summary>
          {ouvert === q.id && (() => {
            const lien = votes.liens.find((l) => l.question === q.id);
            const scrutin = lien && votes.scrutins[lien.scrutin];
            return scrutin && lien ? (
              <>
                <h3>Ce que les députés ont voté</h3>
                <Hemicycle scrutin={scrutin} lien={lien} noms={Object.fromEntries(candidats.map((c) => [c.id, c.nomFamille]))} />
                <h3>Positions estimées des candidats</h3>
              </>
            ) : (
              <p class="muted">Aucun scrutin de l'Assemblée comparable n'a été retenu pour cette question.</p>
            );
          })()}
          {ouvert === q.id && (
            <ul>
              {scores.map((s) => {
                const p = positions.find((x) => x.candidat === s.candidat && x.question === q.id);
                return (
                  <li data-c={s.candidat}>
                    <Meter valeur={p?.valeur} /> <strong>{cand(s.candidat).nomFamille}</strong> : {libelleValeur(p?.valeur)}
                  </li>
                );
              })}
            </ul>
          )}
        </details>
      ))}

      <Carte candidats={candidats} questions={questions} positions={positions} reponses={reponses} />
      <p class="warn">
        Ce résultat n'est pas une consigne de vote. Il mesure la proximité entre vos réponses et les positions
        documentées des candidats sur les {repondues.length} sujets auxquels vous avez répondu uniquement.
      </p>
    </div>
  );
}
