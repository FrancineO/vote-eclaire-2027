import fs from 'node:fs';

const lire = (f) => JSON.parse(fs.readFileSync(new URL(`../src/data/${f}.json`, import.meta.url), 'utf8'));
const candidats = lire('candidats');
const questions = lire('questions');
const themes = lire('themes');
const positions = lire('positions');
const axes = lire('axes');
const votes = lire('votes');

const erreurs = [];
const err = (m) => erreurs.push(m);

// Mesure d'audience : désactivée tant que `code` est vide ; sinon c'est le code d'un compte GoatCounter (lettres minuscules, chiffres, tirets).
const audience = lire('site').audience;
if (audience.code && !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(audience.code)) {
  err('site.json: audience.code doit être un code GoatCounter valide (minuscules, chiffres, tirets) ou vide pour désactiver la mesure');
}

// Notifications par e-mail : désactivées tant que `action` est vide ; sinon le formulaire doit viser une adresse https.
const notifications = lire('site').notifications;
if (notifications.action) {
  let url = null;
  try { url = new URL(notifications.action); } catch { /* signalé ci-dessous */ }
  if (url?.protocol !== 'https:') err('site.json: notifications.action doit être une adresse https valide (ou vide pour désactiver les notifications)');
  if (!notifications.champEmail) err('site.json: notifications.champEmail est requis');
}

const themeIds = new Set(themes.map((t) => t.id));
const axeIds = new Set(axes.map((a) => a.id));
const candIds = new Set(candidats.map((c) => c.id));
const qIds = new Set(questions.map((q) => q.id));

if (candIds.size !== candidats.length) err('Identifiants de candidats en double');
if (qIds.size !== questions.length) err('Identifiants de questions en double');

for (const q of questions) {
  if (!themeIds.has(q.theme)) err(`${q.id}: thème inconnu ${q.theme}`);
  if (q.axe && (!axeIds.has(q.axe.id) || ![1, -1].includes(q.axe.sens))) err(`${q.id}: axe invalide`);
}
for (const c of candidats) {
  if (c.bio.length > 500) err(`${c.id}: bio > 500 caractères`);
  if (c.propositions.length < 3 || c.propositions.length > 20) err(`${c.id}: entre 3 et 20 axes de campagne attendus`);
  for (const [i, p] of c.propositions.entries()) {
    const ou = `${c.id}: proposition ${i + 1}`;
    if (typeof p.texte !== 'string' || !p.texte.trim() || p.texte.length > 160) err(`${ou} : texte vide ou > 160 caractères`);
    if (!themeIds.has(p.theme)) err(`${ou} : thème inconnu ${p.theme}`);
    const s = p.source;
    if (!s || !s.titre || !/^\d{4}-\d{2}-\d{2}$/.test(s.date ?? '')) { err(`${ou} : source incomplète (titre, url, date)`); continue; }
    try {
      const u = new URL(s.url);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') err(`${ou} : URL non web ${s.url}`);
      if (u.pathname === '/' && !u.search) err(`${ou} : source sans page précise ${s.url}`);
      if (u.hostname.endsWith('wikipedia.org')) err(`${ou} : Wikipédia n'est pas une source admise`);
    } catch { err(`${ou} : URL invalide ${s.url}`); }
  }
}

const css = fs.readFileSync(new URL('../src/styles/couleurs.css', import.meta.url), 'utf8');
for (const c of candidats) if (!css.includes(`[data-c='${c.id}']`)) err(`${c.id}: couleur manquante dans couleurs.css`);
if (questions.length < 25 || questions.length > 100) err('Entre 25 et 100 questions attendues');
if (questions.filter((q) => !q.extra).length > 40) err('La version standard est limitée à 40 questions');

const vus = new Set();
for (const p of positions) {
  const cle = `${p.candidat}|${p.question}`;
  if (vus.has(cle)) err(`Position en double ${cle}`);
  vus.add(cle);
  if (!candIds.has(p.candidat)) err(`${cle}: candidat inconnu`);
  if (!qIds.has(p.question)) err(`${cle}: question inconnue`);
  if (p.valeur !== null && ![-2, -1, 0, 1, 2].includes(p.valeur)) err(`${cle}: valeur invalide`);
  if (p.valeur !== null) {
    if (!p.sources?.length) err(`${cle}: source manquante`);
    for (const s of p.sources ?? []) {
      try { new URL(s.url); } catch { err(`${cle}: URL invalide ${s.url}`); }
    }
  }
}
for (const c of candIds) for (const q of qIds) if (!vus.has(`${c}|${q}`)) err(`Position manquante ${c}|${q}`);

for (const [cle, s] of Object.entries(votes.scrutins)) {
  if (String(s.numero) !== cle) err(`Scrutin ${cle}: numéro incohérent (${s.numero})`);
  if (s.pour + s.contre + s.abstention > 577) err(`Scrutin ${cle}: total des voix > 577`);
  for (const g of s.groupes) if (g.pour + g.contre + g.abstention + g.absent !== g.membres) err(`Scrutin ${cle}, ${g.sigle}: pour + contre + abstention + absent ≠ membres`);
  if (s.groupes.reduce((n, g) => n + g.pour, 0) !== s.pour) err(`Scrutin ${cle}: somme des groupes ≠ total des pour`);
}
for (const l of votes.liens) {
  if (!qIds.has(l.question)) err(`Lien de vote : question inconnue ${l.question}`);
  if (!votes.scrutins[String(l.scrutin)]) err(`Lien de vote ${l.question} : scrutin inconnu ${l.scrutin}`);
  if (![1, -1].includes(l.sens) || !['direct', 'proche'].includes(l.lien)) err(`Lien de vote ${l.question}/${l.scrutin} : sens ou type invalide`);
}
for (const c of candidats) if (c.dataGouv !== undefined && !/^[a-z0-9-]+$/.test(c.dataGouv)) err(`${c.id}: clé dataGouv invalide`);
for (const c of candidats) {
  for (const s of c.sitesCampagne ?? []) if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s)) err(`${c.id}: sitesCampagne invalide « ${s} » (domaine sans protocole ni chemin attendu)`);
}

// Toute position renseignée doit être sourcée : une page précise, ni page d'accueil ni Wikipédia.
for (const p of positions) {
  if (p.valeur === null) continue;
  if (p.justification.startsWith('Estimation provisoire')) err(`${p.candidat}|${p.question}: une estimation non sourcée doit être « inconnue » (valeur null)`);
  for (const s of p.sources) {
    const u = new URL(s.url);
    if (u.pathname === '/' && !u.search) err(`${p.candidat}|${p.question}: source sans page précise ${s.url}`);
    if (u.hostname.endsWith('wikipedia.org')) err(`${p.candidat}|${p.question}: Wikipédia n'est pas une source admise`);
  }
}

const veille = lire('veille-sources');
for (const [url, v] of Object.entries(veille)) {
  try { new URL(url); } catch { err(`veille-sources: URL invalide ${url}`); }
  if (!/^[0-9a-f]{32}$/.test(v.empreinte ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(v.vuLe ?? '')) err(`veille-sources: entrée invalide ${url}`);
}

if (erreurs.length) {
  console.error(erreurs.map((e) => `✗ ${e}`).join('\n'));
  process.exit(1);
}
console.log(`Données valides : ${candidats.length} candidats, ${questions.length} questions, ${positions.length} positions.`);
