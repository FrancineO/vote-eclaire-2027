import { useEffect, useState } from 'preact/hooks';
import type { Candidat, Position, Question, Theme } from '../lib/types';
import { LIBELLES_VALEUR, libelleValeur } from '../lib/data';
import { Meter } from './ui';

interface Props {
  candidats: Candidat[];
  themes: Theme[];
  questions: Question[];
  positions: Position[];
}

export default function Comparateur({ candidats, themes, questions, positions }: Props) {
  const [sel, setSel] = useState<string[]>(['melenchon', 'le-pen']);
  const [theme, setTheme] = useState('');

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const ids = (p.get('c') ?? '').split(',').filter((id) => candidats.some((c) => c.id === id)).slice(0, 4);
    if (ids.length >= 2) setSel(ids);
    const t = p.get('theme');
    if (t && themes.some((x) => x.id === t)) setTheme(t);
  }, []);

  function sync(ids: string[], t: string) {
    const p = new URLSearchParams({ c: ids.join(',') });
    if (t) p.set('theme', t);
    history.replaceState(null, '', `?${p}`);
  }
  function basculer(id: string) {
    const suivant = sel.includes(id) ? sel.filter((x) => x !== id) : sel.length < 4 ? [...sel, id] : sel;
    if (suivant.length < 2) return;
    setSel(suivant);
    sync(suivant, theme);
  }
  function choisirTheme(t: string) {
    setTheme(t);
    sync(sel, t);
  }

  const pos = (c: string, q: string) => positions.find((p) => p.candidat === c && p.question === q);
  const colonnes = candidats.filter((c) => sel.includes(c.id));
  const themesAffiches = themes.filter((t) => !theme || t.id === theme);

  return (
    <div>
      <div class="pills" role="group" aria-label="Candidats à comparer">
        {candidats.map((c) => (
          <button type="button" data-c={c.id} aria-pressed={sel.includes(c.id)} onClick={() => basculer(c.id)}>
            {c.nomFamille}
          </button>
        ))}
      </div>
      <label>
        Thème :{' '}
        <select class="sel" value={theme} onChange={(e) => choisirTheme(e.currentTarget.value)}>
          <option value="">Tous</option>
          {themes.map((t) => <option value={t.id}>{t.libelle}</option>)}
        </select>
      </label>
      {themesAffiches.map((t) => (
        <section>
          <h2>{t.libelle}</h2>
          <div class="tablewrap" tabIndex={0} role="region" aria-label={`${t.libelle} : positions par candidat (tableau défilant)`}>
            <table>
              <thead>
                <tr>
                  <th class="q" scope="col">Affirmation</th>
                  {colonnes.map((c) => <th scope="col" data-c={c.id}>{c.nomFamille}</th>)}
                </tr>
              </thead>
              <tbody>
                {questions.filter((q) => q.theme === t.id).map((q) => (
                  <tr>
                    <th class="q" scope="row">{q.affirmation}</th>
                    {colonnes.map((c) => {
                      const p = pos(c.id, q.id);
                      return (
                        <td class="v" data-c={c.id}>
                          <Meter valeur={p?.valeur} />
                          <br />
                          <span class="muted">{libelleValeur(p?.valeur)}</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <p class="muted">Échelle : {Object.values(LIBELLES_VALEUR).reverse().join(' · ')}. Une position inconnue n'est pas un avis du candidat : aucune position sourcée n'a été trouvée.</p>
    </div>
  );
}
