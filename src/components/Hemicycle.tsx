import type { LienVote, Scrutin } from '../lib/votes';
import { CANDIDAT_DU_GROUPE, ORDRE_GROUPES, porteeDuVote, sieges } from '../lib/votes';

interface Props {
  scrutin: Scrutin;
  lien: LienVote;
  noms: Record<string, string>;
}

const DATE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });

export default function Hemicycle({ scrutin, lien, noms }: Props) {
  const pts = sieges(scrutin.groupes, lien.sens);
  const accord = lien.sens === 1 ? 'pour' : 'contre';
  const groupes = [...scrutin.groupes].sort(
    (a, b) => (ORDRE_GROUPES.indexOf(a.sigle) + 99) % 99 - (ORDRE_GROUPES.indexOf(b.sigle) + 99) % 99,
  );
  return (
    <div class="hemi">
      <p class="muted">
        Scrutin n° {scrutin.numero} du {DATE.format(new Date(scrutin.date))} — {scrutin.titre}{' '}
        <strong>({scrutin.sort})</strong>.{' '}
        {lien.lien === 'proche' && <em>Texte proche de l'affirmation, pas identique. </em>}
        {lien.note}
      </p>
      <p class="muted portee">
        {porteeDuVote(scrutin)}
        {scrutin.dossier && <> <a href={scrutin.dossier} rel="noopener">Dossier législatif</a>.</>}
      </p>
      <svg viewBox="0 0 600 310" role="img" aria-label={`Hémicycle : ${pts.length} députés selon leur vote`}>
        {pts.map((p) => (
          <circle class={`seat ${p.issue}`} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="5.2" />
        ))}
      </svg>
      <ul class="legende-hemi">
        <li><i class="seat accord" /> A voté {accord} (dans le sens de l'affirmation)</li>
        <li><i class="seat desaccord" /> A voté {lien.sens === 1 ? 'contre' : 'pour'}</li>
        <li><i class="seat abstention" /> Abstention</li>
        <li><i class="seat absent" /> Absent ou non votant</li>
      </ul>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Groupe</th><th>Candidat</th><th>Pour</th><th>Contre</th><th>Abst.</th><th>Absents</th></tr>
          </thead>
          <tbody>
            {groupes.map((g) => {
              const c = CANDIDAT_DU_GROUPE[g.sigle];
              return (
                <tr data-c={c}>
                  <th>{g.sigle} <span class="muted">({g.membres})</span></th>
                  <td>{c ? noms[c] : '—'}</td>
                  <td class="v">{g.pour}</td>
                  <td class="v">{g.contre}</td>
                  <td class="v">{g.abstention}</td>
                  <td class="v">{g.absent}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p class="muted">
        Source : <a href={scrutin.url} rel="noopener">Assemblée nationale, scrutin n° {scrutin.numero}</a>. Un point
        = un député. Le vote d'un groupe ne reflète pas toujours celui du candidat ni de son parti.
      </p>
    </div>
  );
}
