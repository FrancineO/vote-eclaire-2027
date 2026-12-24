import { useEffect, useState } from 'preact/hooks';
import type { Proposition, Theme } from '../lib/types';
import { u } from '../lib/url';

export interface CandidatAxes {
  id: string;
  nom: string;
  nomFamille: string;
  parti: string;
  propositions: Proposition[];
}

interface Props {
  candidats: CandidatAxes[];
  themes: Theme[];
}

type Vue = 'theme' | 'candidat';

const hote = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};
const date = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { timeZone: 'UTC' });

function Axe({ p, theme }: { p: Proposition; theme?: string }) {
  return (
    <li>
      {theme && <span class="chip-theme">{theme}</span>}
      {p.texte}{' '}
      <a class="src" href={p.source.url} title={p.source.titre}>
        {hote(p.source.url)}
      </a>{' '}
      <span class="muted">({date(p.source.date)})</span>
    </li>
  );
}

export default function Axes({ candidats, themes }: Props) {
  const nbParTheme = (t: string) => candidats.filter((c) => c.propositions.some((p) => p.theme === t)).length;
  const avecAxes = themes.filter((t) => nbParTheme(t.id) > 0);
  const sansAxes = themes.filter((t) => nbParTheme(t.id) === 0);

  const [vue, setVue] = useState<Vue>('theme');
  const [theme, setTheme] = useState(avecAxes[0]?.id ?? '');

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (p.get('vue') === 'candidat') setVue('candidat');
    const t = p.get('theme');
    if (t && avecAxes.some((x) => x.id === t)) setTheme(t);
  }, []);

  function sync(v: Vue, t: string) {
    const p = new URLSearchParams();
    if (v === 'candidat') p.set('vue', 'candidat');
    else p.set('theme', t);
    history.replaceState(null, '', `?${p}`);
  }
  function choisirVue(v: Vue) {
    setVue(v);
    sync(v, theme);
  }
  function choisirTheme(t: string) {
    setTheme(t);
    sync('theme', t);
  }

  const libelle = (id: string) => themes.find((t) => t.id === id)?.libelle ?? id;
  const themeActif = themes.find((t) => t.id === theme);
  const presents = candidats.filter((c) => c.propositions.some((p) => p.theme === theme));
  const absents = candidats.filter((c) => !c.propositions.some((p) => p.theme === theme));

  return (
    <div>
      <div class="pills vues" role="group" aria-label="Mode d'affichage">
        <button type="button" aria-pressed={vue === 'theme'} onClick={() => choisirVue('theme')}>Par thème</button>
        <button type="button" aria-pressed={vue === 'candidat'} onClick={() => choisirVue('candidat')}>Par candidat</button>
      </div>

      {vue === 'theme' ? (
        <div>
          <div class="pills" role="group" aria-label="Thème">
            {avecAxes.map((t) => (
              <button type="button" aria-pressed={t.id === theme} onClick={() => choisirTheme(t.id)}>{t.libelle}</button>
            ))}
          </div>
          {themeActif && (
            <section aria-live="polite">
              <h2>{themeActif.libelle}</h2>
              <p class="muted">
                {presents.length} candidat{presents.length > 1 ? 's' : ''} sur {candidats.length} {presents.length > 1 ? 'ont' : 'a'} mis en avant au moins un axe sur ce thème.{' '}
                <a href={u(`/comparer?theme=${theme}`)}>Comparer leurs positions détaillées</a>
              </p>
              <div class="grid axes">
                {presents.map((c) => (
                  <article class="card axe-carte" data-c={c.id}>
                    <h3>
                      <a href={u(`/candidats/${c.id}`)}>{c.nom}</a>
                    </h3>
                    <p class="parti"><span class="tag">{c.parti}</span></p>
                    <ul>
                      {c.propositions.filter((p) => p.theme === theme).map((p) => <Axe p={p} />)}
                    </ul>
                  </article>
                ))}
              </div>
              {absents.length > 0 && (
                <p class="muted sans-axe">
                  <strong>Sans axe recensé sur ce thème :</strong>{' '}
                  {absents.map((c, i) => (
                    <>
                      {i > 0 && ', '}
                      <a href={u(`/candidats/${c.id}`)}>{c.nomFamille}</a>
                    </>
                  ))}
                  . Cela ne veut pas dire qu'ils n'ont pas de position : consultez leur fiche ou le comparateur.
                </p>
              )}
            </section>
          )}
          {sansAxes.length > 0 && (
            <p class="muted">Aucun axe de campagne recensé pour : {sansAxes.map((t) => t.libelle).join(', ')}.</p>
          )}
        </div>
      ) : (
        <div class="liste-axes">
          {candidats.map((c) => (
            <details class="card axe-candidat" data-c={c.id}>
              <summary>
                <strong>{c.nom}</strong> <span class="tag">{c.parti}</span>
                <span class="muted nb">{c.propositions.length} axes</span>
              </summary>
              <ul>
                {c.propositions.map((p) => <Axe p={p} theme={libelle(p.theme)} />)}
              </ul>
              <p><a href={u(`/candidats/${c.id}`)}>Voir la fiche et toutes les positions</a></p>
            </details>
          ))}
        </div>
      )}
      <p class="muted">
        Chaque axe est une mesure que le candidat met lui-même en avant, reformulée brièvement, avec un lien vers la source où elle est énoncée. Le classement par thème est celui du questionnaire. Les candidats sont toujours listés par ordre alphabétique.
      </p>
    </div>
  );
}
