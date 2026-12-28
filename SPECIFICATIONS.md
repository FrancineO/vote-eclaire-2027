# Spécifications – Site d'aide au vote · Présidentielle 2027

> **Nom de travail :** « Boussole 2027 » (à définir)
> **Porteur :** particulier, projet personnel bénévole
> **Budget cible :** ≈ 15 € / an (nom de domaine uniquement)
> **Version du document :** 1.0 – décembre 2026

---

## 1. Contexte et objectifs

### 1.1 Contexte
L'élection présidentielle française aura lieu au printemps 2027 (1er tour prévu en avril, 2nd tour deux semaines plus tard). De nombreux électeurs, notamment les jeunes et les indécis, connaissent mal les programmes des candidats.

### 1.2 Objectif
Permettre à chaque électeur de **comparer ses propres opinions aux positions des candidats**, de façon **neutre, transparente, sourcée et anonyme**.

Le site **ne donne pas de consigne de vote** : il fournit un point de départ pour s'informer.

### 1.3 Principes fondateurs (non négociables)
| Principe | Traduction concrète |
|---|---|
| **Neutralité** | Même nombre de questions, même traitement, même mise en page pour chaque candidat. Ordre d'affichage aléatoire. |
| **Transparence** | Code source ouvert (GitHub), méthodologie publique, chaque position sourcée, historique des modifications public (Git). |
| **Confidentialité** | Aucune réponse individuelle ne quitte le navigateur. Pas de compte, pas de traceur publicitaire. |
| **Accessibilité** | Conformité RGAA 4.1 / WCAG 2.1 AA visée. Mobile first. |
| **Indépendance** | Aucun financement politique. Déclaration d'absence de conflit d'intérêts du porteur sur la page « À propos ». |

### 1.4 Hors périmètre
- Pas de publication d'intentions de vote ni de « classement » des candidats par popularité.
- Pas de forum, commentaires ou contenus générés par les utilisateurs.
- Pas d'application mobile native (le site web responsive suffit).

---

## 2. Publics cibles

| Persona | Besoin | Implication |
|---|---|---|
| **Primo-votant (18-25 ans)** | Comprendre rapidement « qui pense quoi » | Parcours court (< 10 min), langage simple, partage social |
| **Électeur indécis** | Comparer en détail 2-3 candidats | Comparateur, détail par question, sources |
| **Enseignant (lycée, EMC)** | Animer une séance sur le débat démocratique | Page « En classe » : fiche imprimable, questions de débat, sans collecte de données |
| **Journaliste / curieux** | Vérifier la méthode | Page méthodologie, données ouvertes (JSON) |

---

## 3. Périmètre fonctionnel

### Priorisation
- **P1 – MVP** (indispensable au lancement)
- **P2** (souhaitable au lancement)
- **P3** (si le temps le permet)

| # | Fonctionnalité | Priorité |
|---|---|---|
| F1 | Questionnaire | P1 |
| F2 | Score de proximité et résultats | P1 |
| F3 | Fiches candidats | P1 |
| F4 | Comparateur de programmes | P1 |
| F5 | Pages Méthodologie / À propos / Mentions légales | P1 |
| F6 | Carte politique 2D | P2 |
| F7 | Partage sur les réseaux sociaux | P2 |
| F8 | ~~Statistiques agrégées anonymes~~ — **abandonnée** (aucune réponse, aucune répartition, aucun compteur par candidat ; la seule mesure retenue est l'audience, cf. F14) | — |
| F9 | Page « En classe » : fiche pédagogique imprimable (sans sessions ni statistiques) | P3 — livrée |
| F10 | Votes individuels des députés et comparaison programme / actes | P2 — livrée |
| F11 | Guide « Voter en 2027 » (dates, inscription, procuration, parrainages) | P2 — livrée |
| F12 | Pondération par thème, reprise des réponses (lien, fichier, impression), comparaison sur la fiche candidat, bascule second tour | P2 — livrée |
| F13 | Notifications par e-mail lors des mises à jour des positions (service d'envoi externe, double inscription) | P3 — livrée, à brancher |
| F14 | Mesure d'audience anonyme sans cookie (GoatCounter, script auto-hébergé, refus possible) | P3 — livrée, à brancher |

---

### F1 – Questionnaire (P1)

**Description :** l'utilisateur répond à une série d'affirmations politiques.

- **Nombre de questions :** 40 en version standard (fourchette acceptable : 25-40), 20 en version courte, 100 en version « extra complète » (optionnelle).
- **Thèmes (exemple, à arbitrer) :** Économie & fiscalité, Travail & retraites, Écologie & énergie, Immigration, Sécurité & justice, Santé, Éducation, Europe & international, Institutions & démocratie, Société.
- **Échelle de réponse (5 niveaux) :**
  `Tout à fait d'accord (+2)` · `Plutôt d'accord (+1)` · `Neutre (0)` · `Plutôt pas d'accord (−1)` · `Pas du tout d'accord (−2)`
- **Options :**
  - « Sans avis » : sixième choix de la liste, au même niveau que les cinq autres (touche 6) ; la question est exclue du calcul pour tous les candidats ; « Neutre » reste une réponse à part entière ;
  - case « Ce sujet est important pour moi » → poids ×2.
- **Aide contextuelle :** bouton « En savoir plus » sous chaque affirmation (2-3 lignes explicatives neutres, sans arguments orientés).
- **Navigation :** barre de progression, retour à la question précédente, reprise possible (réponses stockées en `localStorage` uniquement, effaçables).
- **Ordre des questions :** fixe (identique pour tous) mais thèmes mélangés pour éviter l'effet de fatigue sur un seul sujet.

**Critères d'acceptation :**
- Le questionnaire se complète en moins de 10 minutes sur mobile.
- Aucune requête réseau contenant les réponses n'est émise (vérifiable dans les outils développeur).
- Un bouton « Effacer mes réponses » supprime toutes les données locales.

---

### F2 – Score de proximité et résultats (P1)

**Algorithme (publié sur la page Méthodologie) :**

Pour chaque question *q* répondue (non passée) par l'utilisateur, et pour laquelle le candidat *c* a une position connue :

```
accord(q, c)  = 1 − (|réponse_utilisateur(q) − position_candidat(q, c)| / 4)²   (gros désaccords pénalisés)
poids(q)      = importance du thème de q (0, 1, 2 ou 3 ; 1 par défaut) × (2 si "important", sinon 1)

score(c) = Σ [poids(q) × accord(q, c)] / Σ poids(q)      → affiché en %
```

- Si un candidat n'a **pas de position connue** sur une question à laquelle l'utilisateur a répondu, elle est **comptée à 0,75** (l'accord moyen de deux avis tirés au hasard) : ni bonus ni pénalité, pour que le nombre de positions connues ne décide pas du classement (avec 0, les candidats les mieux documentés étaient favorisés par construction ; testé par simulation). Un candidat sans aucune position connue sur les réponses de l'utilisateur n'a pas de score. Le nombre de positions inconnues est signalé dans les résultats, avec la mention « Peu de positions connues » quand moins de la moitié des questions répondues ont une position connue (idem sur les fiches et cartes des candidats couvrant moins de la moitié des questions). Une position n'est mise à « Neutre » que si le candidat a une position nuancée documentée.
- Si l'utilisateur a répondu à moins de 10 questions, avertissement « Résultat peu fiable ».
- **Importance des thèmes** (résultats) : « Ignorer » (0, le thème sort du calcul), « Normal » (1), « Important » (2), « Très important » (3). Se cumule avec « important » par question ; le classement, les désaccords du top 3 et « Pourquoi ce candidat arrive en tête » sont recalculés à chaque changement. Le réglage est conservé dans le navigateur avec les réponses ; un classement pondéré est signalé.
- **Garder ses réponses sans compte** : téléchargement/chargement d'un fichier JSON, lien de reprise (réponses encodées dans le fragment d'URL, jamais envoyé à un serveur, retiré de l'adresse à l'arrivée et chargé seulement après confirmation, avec avertissement avant d'écraser des réponses existantes), impression/PDF des résultats (feuille de style d'impression).

**Affichage des résultats :**
- Liste des candidats avec leur % de proximité (barres horizontales).
- **Avertissement visible :** « Ce résultat n'est pas une consigne de vote. Il mesure la proximité entre vos réponses et les positions déclarées des candidats sur ces 30 sujets uniquement. »
- Détail par thème (proximité par thème pour chaque candidat).
- **Points de divergence du top 3** : tableau comparant, pour les trois premiers candidats, les sujets où l'écart avec l'utilisateur est d'au moins 2 crans, filtrable par candidat.
- Détail par question : votre réponse vs. position de chaque candidat + **justification et lien vers la source**.
- Liens vers les fiches candidats et le comparateur.

**Critères d'acceptation :**
- Le calcul est entièrement exécuté côté client (JavaScript).
- Des tests unitaires couvrent l'algorithme (cas : questions passées, poids, position inconnue, neutralité vis-à-vis de la couverture, égalité).

---

### F3 – Fiches candidats (P1)

Pour chaque candidat officiel :
- Nom, photo (libre de droits ou fournie par l'équipe de campagne), parti / soutiens.
- Biographie factuelle courte (≤ 500 caractères, même format pour tous).
- Positions sur les 30 questions avec justification et sources.
- Axes de campagne : de 3 à 20 mesures que le candidat met lui-même en avant, en formulation brève, neutre et fidèle à la source (≤ 160 caractères), chacune rattachée à un thème du questionnaire et avec un lien précis vers la source qui l'énonce et sa date.
- Liens officiels : site de campagne, programme PDF, réseaux sociaux.
- Date de dernière mise à jour + lien vers l'historique (commit GitHub).

**Règles :** gabarit strictement identique pour tous ; ordre de la liste des candidats **aléatoire à chaque visite** (ou alphabétique, à trancher).

---

### F4 – Comparateur de programmes (P1)

- Sélection de 2 à 4 candidats.
- Affichage en colonnes par thème : position (pictogramme + libellé) + justification courte + source.
- Filtre par thème.
- URL partageable (ex. `/comparer?c=a,b&theme=ecologie`) – ne contient **aucune** donnée sur l'utilisateur.

**Axes de campagne (`/axes`) :** vue courte complémentaire du comparateur, qui ne charge que les mesures que chaque candidat met lui-même en avant.
- « Par thème » : on choisit un thème et l'on voit, pour chaque candidat qui a un axe sur ce thème, ses axes (texte court, lien et date de la source). Les candidats sans axe sur le thème sont listés en une ligne, avec un rappel que cela ne signifie pas l'absence de position (lien vers la fiche et le comparateur). Un thème sans aucun axe recensé n'est pas proposé, et la page le signale.
- « Par candidat » : liste alphabétique de tous les candidats, dépliable, chaque axe affichant son thème.
- Ordre alphabétique, jamais d'ordre de mérite. URL partageable (`/axes?theme=ecologie`, `/axes?vue=candidat`).

---

### F5 – Pages institutionnelles (P1)

- **Méthodologie :** choix des questions, méthode de détermination des positions, algorithme, limites de l'outil, procédure de contestation.
- **À propos :** qui porte le projet, indépendance, absence de financement, contact.
- **Mentions légales & confidentialité :** éditeur, hébergeur, traitement des données (cf. §6).
- **Données ouvertes :** téléchargement du fichier JSON des questions et positions (licence ODbL ou Etalab 2.0).
- **Signaler une erreur / contacter l'auteur :** page `/contact`, formulaire qui prépare un e-mail (`mailto:`) dans la messagerie du visiteur : aucun serveur, aucun service tiers, rien n'est transmis ni stocké par le site. Types de message : bug, correction (position, axe, question, source), suggestion, droit de réponse, autre. Des liens « Signaler une erreur » préremplissent le formulaire (type, sujet, page) depuis les fiches candidats (fiche, axes, chaque position), le questionnaire (chaque question), la page Axes, Sources et Méthodologie. Bouton « Copier le message » et aperçu en repli si aucune messagerie ne s'ouvre.

---

### F6 – Carte politique 2D (P2)

- Deux axes :
  - **X – Économique :** interventionnisme ↔ libéralisme ;
  - **Y – Sociétal :** progressisme / libertés ↔ conservatisme / autorité.
- Chaque question est rattachée à 0 ou 1 axe, avec un sens (+1 / −1).
- Position sur un axe = moyenne des réponses sur les questions de cet axe, normalisée entre −1 et +1.
- Les candidats sont placés avec le même calcul appliqué à leurs positions → cohérence garantie.
- L'utilisateur voit son point parmi ceux des candidats.
- **Avertissement :** « Une représentation en 2 axes est une simplification. »
- L'affectation des questions aux axes est publiée dans la méthodologie.

---

### F7 – Partage sur les réseaux sociaux (P2)

- Génération d'une **image côté client** (Canvas / SVG → PNG) : « Mon top 3 sur Boussole 2027 » + URL du site.
- L'utilisateur choisit ce qu'il partage (top 3, ou seulement « J'ai fait le test »).
- Boutons de partage natifs (Web Share API sur mobile) ou copie du lien – **pas de widgets tiers** (Facebook, X…) qui déposent des traceurs.
- Aucune réponse détaillée n'est encodée dans l'URL partagée.
- Balises Open Graph / Twitter Card sur toutes les pages (image générique).

---

### F8 – Statistiques agrégées anonymes (abandonnée)

**Décision :** le site ne collecte ni les réponses au questionnaire, ni leur répartition, ni aucun compteur par candidat. Les opinions politiques sont des données sensibles (RGPD, art. 9), et toute statistique publiée risquerait d'être assimilée à un sondage (loi n° 77-808 du 19 juillet 1977). Le site est entièrement statique et n'a aucun serveur applicatif ; le calcul reste dans le navigateur. Les anciens points de cette fonctionnalité (opt-in, Worker, D1, Turnstile) ne sont pas mis en œuvre. La seule mesure admise est la fréquentation du site (nombre de visites et pages consultées), décrite en F14.

---

### F9 – Page « En classe » (P3, livrée)

- Page `/classe` : fiche pédagogique imprimable (objectifs, déroulé de 55 minutes, activité de vérification d'une source, conseils de posture).
- Questions de débat calculées mécaniquement à partir des positions (au moins six positions connues, camps les plus équilibrés, deux sujets au plus par thème, questions « extra » exclues), présentées avec des effectifs et sans noms de candidats.
- Aucune session, aucun code, aucun tableau de bord agrégé : chaque élève garde ses réponses dans son navigateur.

---

### F10 – Votes individuels et comparaison programme / actes (P2, livrée)

- `scripts/maj-votes.mjs` lit les données ouvertes de l'Assemblée nationale : nature du texte, étape de la procédure, lien vers le dossier législatif, vote personnel des candidats ayant siégé dans la 17ᵉ législature (pour, contre, abstention, absent, délégation, mise au point).
- La fiche affiche, pour chaque scrutin rattaché à une question, la position du programme et le vote personnel, avec une comparaison mécanique (« même sens », « sens opposé », « non comparable »). Tous les scrutins rattachés sont affichés.
- Les candidats qui n'ont pas siégé dans cette législature ne sont pas comparés (mention explicite).

### F11 – Guide « Voter en 2027 » (P2, livrée)

- Page `/guide` (données dans `src/data/guide.json`) : dates des scrutins, inscription, procuration, vote, parrainages, campagne, vote blanc.
- Chaque fait porte un statut (officiel, non officiel, inconnu), une source avec date ou date de consultation ; les points non confirmés sont listés à part.
- `scripts/veille-sources.mjs` surveille les pages de référence du guide chaque semaine.

### F12 – Pondération, reprise des réponses et comparaison sur la fiche (P2, livrée)

- Pondération par thème sur la page de résultats (ignorer, normal, important, très important), conservée localement.
- Reprise des réponses sans serveur : lien, fichier, impression.
- Comparaison des réponses du visiteur avec un candidat directement sur sa fiche (score pondéré, filtres, tableau des divergences).
- Bascule second tour : seuls les finalistes sont comparés.

### F13 – Notifications par e-mail (P3, livrée, à brancher)

- **But :** permettre à un visiteur d'être prévenu par e-mail lorsque les positions des candidats sont mises à jour (le bandeau bêta rappelle que beaucoup de positions sont encore inconnues).
- **Principe :** le site reste statique et ne stocke aucune adresse. Le formulaire (`src/components/Notifications.astro`, méthode POST classique, sans script) envoie l'adresse directement à un service d'infolettre externe, **Brevo** (société française) ; le service gère la double inscription, la désinscription et l'envoi.
- **Engagement affiché à chaque formulaire :** l'adresse ne sert qu'à prévenir des mises à jour des positions, rien d'autre (ni publicité, ni démarchage, ni autre lettre d'information, ni transmission à un tiers) ; elle n'est jamais rapprochée des réponses au questionnaire. Le contenu des e-mails est neutre : il annonce les changements de données, sans consigne de vote.
- **Emplacements :** lien dans le bandeau bêta, page `/notifications` (engagements détaillés), bloc sur la page des résultats, menu et pied de page. Pages d'arrivée optionnelles `/notifications/merci` et `/notifications/confirmee`. La page Confidentialité et la Méthodologie décrivent le traitement.
- **Activation :** désactivée tant que `notifications.action` est vide dans `src/data/site.json` (aucun formulaire ni lien affiché). `scripts/validate-data.mjs` exige une adresse https ; la directive CSP `form-action` n'autorise que l'origine de ce service.
- **Mise en service :**
  1. Créer un compte Brevo et renseigner l'identité de l'expéditeur (nom, adresse postale, exigées pour tout envoi).
  2. Marketing > Formulaires : créer un formulaire d'inscription ; activer la double confirmation (e-mail de confirmation) ; désactiver le captcha (le formulaire utilise un champ piège) ; indiquer comme pages de redirection `…/notifications/merci` (après envoi) et `…/notifications/confirmee` (après confirmation) ; ajouter le texte de consentement du site dans l'e-mail de confirmation.
  3. Reprendre l'adresse `action` du code HTML du formulaire dans `notifications.action`.
  4. Après chaque fusion d'une mise à jour notable des positions : envoyer une campagne aux abonnés (factuelle, neutre). Aucun envoi pendant les périodes de silence électoral (`periodesSilence`).
- Si un autre fournisseur est choisi, adapter `champEmail`, `piege`, `champsCaches`, `fournisseur` et `confidentialite` dans `site.json`.

### F14 – Mesure d'audience anonyme (P3, livrée, à brancher)

- **But :** savoir combien de personnes visitent le site et quelles pages sont consultées, pour décider où concentrer le travail éditorial. Rien d'autre : jamais les réponses, jamais les scores, jamais de statistique par candidat.
- **Outil :** **GoatCounter** (logiciel libre, données agrégées sans cookie, sans stockage dans le navigateur hors la clé du refus, sans adresse IP conservée ni identifiant). Hébergé dans l'Union européenne (Finlande, Allemagne).
- **Principe :** le script `public/count.js` est une copie auto-hébergée (aucun script tiers n'est chargé ; licence ISC conservée en tête de fichier). Il n'envoie que le chemin de la page, le référent, le titre, la largeur d'écran et la chaîne de requête de l'URL ; **jamais le fragment `#…`**, qui contient les liens de reprise des réponses.
- **Refus :** page `/confidentialite`, bouton « Ne plus compter mes visites » (clé locale `skipgc`, sans cookie).
- **Activation :** désactivée tant que `audience.code` est vide dans `src/data/site.json` (aucun script chargé, aucun paragraphe affiché). `scripts/validate-data.mjs` valide le format du code ; la CSP n'ajoute l'origine `https://<code>.goatcounter.com` à `img-src` et `connect-src` que lorsque le code est renseigné.
- **Mise en service :**
  1. Créer un compte sur goatcounter.com et choisir le code du site.
  2. Réglages : laisser désactivés le stockage des pages vues individuelles et les statistiques publiques ; le tableau de bord reste privé.
  3. Renseigner `audience.code` dans `site.json`, puis publier.
  4. Ouvrir une fois `https://vote-eclaire.fr/#toggle-goatcounter` dans son propre navigateur pour exclure ses visites.
- **Règles :** aucun chiffre d'audience n'est publié, notamment pendant les périodes de silence électoral (`periodesSilence`). La mention de la page Confidentialité décrit le traitement ; elle reste exacte tant que ces réglages sont respectés. Ce n'est pas un avis juridique : à revalider avec l'éditeur.

---

## 4. Contenu éditorial et méthodologie

C'est **le facteur clé de crédibilité** du projet. Pour un projet individuel, la neutralité doit être compensée par une transparence maximale.

### 4.1 Sélection des questions
- Critères : sujet présent dans le débat public, **clivant entre candidats**, compréhensible sans expertise, formulé sans biais.
- Règles de rédaction :
  - une seule idée par affirmation ;
  - pas de négation ni de double négation ;
  - pas de termes connotés (« assistanat », « ultra-riches »…) ;
  - équilibre entre affirmations « de gauche » et « de droite » pour éviter le biais d'acquiescement.
- **Relecture externe :** soumettre les questions à 3-5 relecteurs de sensibilités politiques différentes (amis, enseignants, étudiants en science politique) + publication de la version bêta pour commentaires (GitHub Issues).

### 4.2 Détermination des positions des candidats
- **Sources, par ordre de priorité :**
  1. Programme officiel ;
  2. Déclarations publiques récentes (interviews, débats) ;
  3. Votes parlementaires (si le candidat est ou a été parlementaire).
- Chaque position = valeur (−2 à +2 ou « inconnue ») + justification (1-2 phrases) + au moins une source (URL + date).
- **Validation par les équipes de campagne :** envoi par e-mail du tableau des positions à chaque QG ; délai de réponse de 7 jours ; les corrections argumentées et sourcées sont intégrées ; mention « Position validée par l'équipe de campagne » ou « Non validée » affichée.
- **Contestations :** procédure publique (issue GitHub ou e-mail), réponse sous 72 h, chaque modification tracée dans l'historique Git.

### 4.3 Liste des candidats
- **Avant la liste officielle :** pas de mise en ligne publique (ou version bêta avec candidats déclarés + mention explicite).
- **Lancement officiel :** dès la publication par le Conseil constitutionnel de la liste des candidats ayant obtenu les 500 parrainages (généralement mi-mars).
- **2nd tour :** basculer le site sur les 2 finalistes dès le soir du 1er tour : il suffit de passer `election.tour` à 2 et de renseigner `election.finalistes` (identifiants des deux candidats) dans `site.json` ; un filtre à la source (`filtrerFinalistes`) et un bandeau s'appliquent à toutes les pages, sans toucher aux autres données.

### 4.4 Mises à jour automatiques (GitHub Actions, chaque lundi)
- **Candidatures :** `scripts/maj-candidats.mjs` lit la liste data.gouv.fr (licence ouverte, clé `dataGouv` de chaque candidat) et recalcule « autres candidatures déclarées ». Un candidat intégré qui se retire ou disparaît de la liste n'est jamais supprimé automatiquement : une issue est ouverte.
- **Votes :** `scripts/maj-votes.mjs` recalcule les chiffres des scrutins déjà liés à une question (données ouvertes de l'Assemblée nationale) et signale, par une issue, les nouveaux votes sur un texte entier. Le lien d'un vote à une question reste un choix éditorial : `node scripts/maj-votes.mjs --ajouter <n°> --question qXX --sens 1 --lien direct --note "…"`.
- **Sources :** `scripts/veille-sources.mjs` ouvre chaque URL citée par une position sourcée ou par un axe de campagne. Un lien mort (404/410, domaine disparu, redirection vers l'accueil, confirmé par une seconde tentative) est signalé ; les erreurs temporaires (403, 5xx, délai dépassé) sont ignorées. Pour les pages des sites de campagne (`sitesCampagne` dans `candidats.json`), une empreinte du texte visible est conservée dans `src/data/veille-sources.json` : une page modifiée est signalée chaque semaine jusqu'à relecture, puis `npm run veille:sources -- --accepter` enregistre la nouvelle empreinte. Le résultat alimente une issue unique « Veille des sources », mise à jour sur place et fermée quand il n'y a plus rien à signaler.
- **Positions :** jamais modifiées automatiquement.
- **Publication :** le workflow `maj-donnees.yml` valide les données et ouvre une pull request ; rien n'est publié sans relecture et fusion.

---

## 5. Exigences non fonctionnelles

| Domaine | Exigence |
|---|---|
| **Performance** | Site 100 % statique servi par CDN. LCP < 2 s en 4G. Poids de page < 500 Ko. Score Lighthouse ≥ 90 partout. |
| **Montée en charge** | Absorber des pics (soirs de débat télévisé) sans coût : le CDN gratuit sert les fichiers statiques sans limite pratique. |
| **Accessibilité** | RGAA 4.1 / WCAG 2.1 AA : navigation clavier, contrastes, lecteurs d'écran, alternative textuelle aux graphiques (carte 2D, barres). |
| **Responsive** | Mobile first, testé sur iOS Safari, Android Chrome, Firefox, Edge desktop. |
| **Langue** | Français. Langage clair (niveau collège). |
| **SEO** | Pages candidats et comparateur indexables, sitemap, données structurées. |
| **Sécurité** | Pas de back-office exposé (contenu dans Git). En-têtes HTTP de sécurité (CSP stricte, HSTS). 2FA sur GitHub et Cloudflare. Branche `main` protégée. Protection DDoS du CDN. |
| **Disponibilité** | Objectif 99,9 % pendant la campagne (assuré par le CDN). |
| **Maintenabilité** | Contenu séparé du code (fichiers JSON/YAML), validation automatique du schéma des données en CI. |

---

## 6. Cadre légal et conformité

### 6.1 RGPD / CNIL
- Les opinions politiques sont des **données sensibles** (art. 9 RGPD) → principe retenu : **ne pas les collecter**.
- Questionnaire et calcul 100 % côté client ; stockage local uniquement (`localStorage`), effaçable.
- Notifications par e-mail (F13) : seule donnée personnelle traitée, facultative. L'adresse est transmise directement au prestataire d'envoi (le site ne la reçoit pas) ; base légale : consentement, confirmé par double inscription ; finalité unique (prévenir des mises à jour des positions) ; désinscription à tout moment, suppression sur demande ; jamais rapprochée des réponses au questionnaire. À inscrire au registre des traitements de l'éditeur.
- Mesure d'audience (F14) : données agrégées non rattachables à une personne, pas d'IP stockée, aucune réponse au questionnaire, refus possible à tout moment. À inscrire au registre des traitements de l'éditeur.
- Politique de confidentialité claire et courte.

### 6.2 Cookies et traceurs
- Aucun cookie de mesure, publicité ou réseau social. Mesure d'audience sans cookie ni stockage (F14) → **pas de bandeau de consentement** ; pas de Google Analytics, qui en exigerait un.
- Polices et scripts auto-hébergés (pas de Google Fonts distant).

### 6.3 Droit électoral
- **Loi du 19 juillet 1977 (sondages) :** ne pas publier de résultats agrégés par candidat (cf. F8).
- **Veille et jour du scrutin :** le site reste accessible (c'est un outil d'information), mais aucune nouvelle publication, aucune statistique, aucune communication sur les réseaux sociaux à partir du vendredi minuit.
- **Égalité de traitement :** même si l'ARCOM ne s'applique pas à un site personnel, s'inspirer du principe d'équité pour se protéger des contestations.

### 6.4 Mentions légales (LCEN)
- Un particulier peut garder l'anonymat vis-à-vis du public en communiquant ses coordonnées à l'hébergeur, mais **la transparence sur l'identité du porteur renforce la crédibilité** : à arbitrer.
- Mentionner l'hébergeur (nom, adresse, téléphone).

### 6.5 Propriété intellectuelle
- Photos : utiliser celles fournies par les équipes de campagne (avec accord) ou sous licence libre (Wikimedia Commons, en citant l'auteur).
- Citations de programmes : courtes et sourcées (droit de citation).
- Code sous licence libre (MIT ou AGPL), données sous licence ouverte (Etalab 2.0 / ODbL).

---

## 7. Architecture technique (option « coût minimal »)

### 7.1 Vue d'ensemble

```
            ┌─────────────────────────────────────────────┐
            │  Dépôt GitHub (public)                      │
            │  - code Astro                               │
            │  - /data/*.json (questions, candidats,      │
            │    positions, sources)                      │
            └───────────────┬─────────────────────────────┘
                            │ push → build automatique
                            ▼
            ┌─────────────────────────────────────────────┐
            │  Cloudflare Pages (gratuit)                 │
            │  Site statique + CDN mondial + HTTPS        │
            └───────────────┬─────────────────────────────┘
                            │ (P2/P3 uniquement, opt-in)
                            ▼
            ┌─────────────────────────────────────────────┐
            │  Cloudflare Workers + D1 (offre gratuite)   │
            │  - POST /stats   (compteurs anonymes)       │
            │  - /classe/*     (sessions enseignant)      │
            └─────────────────────────────────────────────┘
```

### 7.2 Choix technologiques

| Besoin | Choix | Coût | Justification |
|---|---|---|---|
| Framework | **Astro** + îlots interactifs (Preact ou Svelte) | 0 € | Génère du HTML statique ultra-léger, excellent SEO et accessibilité |
| Style | Tailwind CSS ou CSS natif | 0 € | Rapide, léger |
| Contenu | Fichiers **JSON/YAML dans Git** (+ optionnellement Decap CMS pour éditer via une interface) | 0 € | Pas de base de données ni de back-office à sécuriser ; historique public des modifications |
| Hébergement | **Cloudflare Pages** | 0 € | Bande passante illimitée, CDN, anti-DDoS, HTTPS |
| API stats / classe | **Cloudflare Workers + D1** (SQLite) | 0 € (100 000 requêtes/jour gratuites) | Suffisant pour un projet personnel ; plafond à surveiller |
| Mesure d'audience | **GoatCounter** (F14) | 0 € (usage non commercial) | Sans cookie, sans consentement, données hébergées dans l'UE |
| Graphiques | SVG fait main ou bibliothèque légère (ex. Chart.css) | 0 € | Accessibilité maîtrisée |
| Image de partage | Canvas API (navigateur) | 0 € | Aucune donnée envoyée à un serveur |
| CI / tests | **GitHub Actions** (validation des données, tests unitaires Vitest, tests a11y axe-core, Lighthouse CI) | 0 € | Gratuit pour les dépôts publics |
| Nom de domaine | `.fr` chez un registrar français (OVH, Gandi…) | ≈ 7-15 € / an | Seul coût réel |

> **Alternatives gratuites équivalentes :** GitHub Pages ou Netlify pour le statique, Supabase pour la base de données. Cloudflare est préféré car il regroupe statique + API + base + analytics avec des plafonds gratuits élevés.
> **Point d'attention souveraineté :** Cloudflare est une société américaine. Si l'hébergement en France est un critère, alternative : Scaleway / OVHcloud (quelques €/mois).

### 7.3 Modèle de données (fichiers JSON)

```jsonc
// data/themes.json
[{ "id": "ecologie", "label": "Écologie & énergie", "ordre": 2 }]

// data/questions.json
[{
  "id": "q12",
  "theme": "ecologie",
  "affirmation": "La France doit construire de nouveaux réacteurs nucléaires.",
  "explication": "La France tire environ 65 % de son électricité du nucléaire…",
  "axe": { "id": "economique", "sens": 0 }   // ou null si non rattachée
}]

// data/candidats.json
[{
  "id": "candidat-a",
  "nom": "…", "parti": "…", "photo": "/img/candidat-a.webp",
  "photo_credit": "…",
  "bio": "…",
  "propositions": [{ "texte": "…", "theme": "ecologie", "source": { "titre": "…", "url": "…", "date": "AAAA-MM-JJ" } }],
  "liens": { "site": "…", "programme": "…" },
  "statut": "officiel"     // declare | officiel | qualifie_2nd_tour
}]

// data/positions.json
[{
  "candidat": "candidat-a",
  "question": "q12",
  "valeur": 2,              // −2..+2 ou null (inconnue)
  "justification": "Le programme prévoit la construction de 6 EPR2…",
  "sources": [{ "titre": "Programme p. 14", "url": "…", "date": "2027-02-10" }],
  "valide_par_campagne": true,
  "mis_a_jour": "2027-03-15"
}]
```

**Contrôle qualité automatique (CI) :** chaque candidat a une entrée de position pour chaque question ; chaque position non nulle a au moins une source ; les URL sont valides ; schéma JSON respecté.

### 7.4 Plan des pages

```
/                         Accueil (présentation + bouton « Commencer »)
/questionnaire            F1
/resultats                F2 (+ F6 carte 2D + F7 partage)
/candidats                Liste (ordre aléatoire)
/candidats/[id]           F3 Fiche candidat
/comparer                 F4 Comparateur
/axes                     F4 Axes de campagne, par thème ou par candidat
/classe                   F9 Créer / rejoindre une session
/classe/[code]            F9 Tableau de bord enseignant
/methodologie             F5
/a-propos                 F5
/donnees                  F5 Open data
/mentions-legales         F5
/confidentialite          F5
```

---

## 8. Design et expérience utilisateur

- **Charte graphique :** couleurs principales jaune, noir et blanc sur fond chaud. Les liserés d'accent (haut de page, carte du questionnaire, bas du bandeau d'accueil) restent jaunes, sans contour. De rares touches bleu-blanc-rouge (pastilles des trois étapes, trois coches du bandeau d'accueil, liens du texte, anneau de focus, logo) sont purement décoratives : elles reprennent le drapeau national, n'ont aucune valeur partisane et ne servent jamais à signaler une position, un score ou un classement. Le logo est une ampoule dont le verre est aux couleurs du drapeau, sur un disque jaune cerclé de noir.
- **Candidats :** chaque mouvement a une couleur distincte pour faciliter la lecture (voir la page Méthodologie) ; elle n'a aucune valeur de recommandation.
- **Ton :** tutoiement ou vouvoiement à arbitrer (vouvoiement recommandé pour le grand public, tutoiement possible pour la cible jeune).
- **Écran d'accueil :** promesse claire (« 30 questions, 8 minutes, aucune donnée collectée ») + bouton unique.
- **Maquettes à produire :** accueil, question (mobile), résultats, fiche candidat, comparateur (outil gratuit : Figma, Penpot).

---

## 9. Planning prévisionnel

> Hypothèse : 1er tour mi-avril 2027, liste officielle publiée mi-mars 2027, ~10 h / semaine de travail bénévole.

| Période | Étape | Livrables |
|---|---|---|
| **Déc. 2026** | Cadrage | Ce document validé, nom du projet, nom de domaine réservé |
| **Janv. 2027** | Contenu v1 + maquettes | Liste des 30 questions (bêta), maquettes, dépôt GitHub initialisé |
| **Janv. – févr. 2027** | Développement MVP (P1) | F1 à F5 fonctionnels avec des candidats fictifs |
| **Févr. 2027** | Relecture des questions | Questions finales après relecture pluraliste |
| **Févr. – mars 2027** | Saisie des positions + P2 | Positions des candidats déclarés, F6-F8 |
| **Mi-mars 2027** | Validation par les équipes de campagne | E-mails envoyés, corrections intégrées |
| **Fin mars 2027** | **Lancement public** | Site en ligne avec les candidats officiels |
| **Avril 2027** | Exploitation 1er tour | Corrections, communication, F9 si prêt |
| **Soir du 1er tour** | Bascule 2nd tour | Filtre sur les 2 finalistes |
| **Mai 2027** | Exploitation 2nd tour puis archivage | Site archivé en lecture seule, bilan publié |

---

## 10. Budget

| Poste | Coût annuel |
|---|---|
| Nom de domaine `.fr` | ≈ 7-15 € |
| Hébergement, CDN, API, base de données, analytics | 0 € (offres gratuites) |
| Outils (GitHub, Figma/Penpot, VS Code) | 0 € |
| **Total** | **≈ 15 € / an** |

**Risque de dépassement :** si l'API de statistiques dépasse 100 000 requêtes/jour, passer au forfait Workers payant (≈ 5 $/mois) ou désactiver temporairement F8.

---

## 11. Risques et parades

| Risque | Impact | Parade |
|---|---|---|
| Accusation de partialité | Critique | Transparence totale (open source, sources, historique Git), relecture pluraliste, validation par les QG, procédure de contestation |
| Position d'un candidat erronée | Élevé | Sources obligatoires, CI de contrôle, correction sous 72 h |
| Programmes publiés tardivement | Élevé | Utiliser les déclarations publiques en attendant ; position « inconnue » plutôt qu'estimée |
| Charge de travail trop importante pour une personne | Élevé | Prioriser P1 ; ouvrir aux contributions (GitHub) ; reporter P3 |
| Pic de trafic | Moyen | Site statique sur CDN (aucun impact) |
| Requalification en « sondage » | Moyen | Aucune statistique par candidat publiée (cf. F8) |
| Manipulation des statistiques (spam) | Faible | Limitation de débit par IP (non stockée) dans le Worker, Cloudflare Turnstile |
| Défiguration / piratage | Moyen | Pas de back-office, 2FA, branche protégée, revue de chaque commit |

---

## 12. Indicateurs de succès

- Nombre de questionnaires terminés ; taux de complétion (objectif > 70 %).
- Part de visiteurs mobile, temps moyen de complétion.
- Nombre de sessions « classe » créées.
- Nombre de contestations reçues / corrigées (et **zéro contestation fondée restée sans réponse**).
- Reprises médias / réseaux sociaux.

---

## 13. Décisions à prendre

- [ ] Nom du projet et nom de domaine
- [ ] Ordre des candidats : aléatoire ou alphabétique
- [ ] Tutoiement ou vouvoiement
- [ ] Identité du porteur affichée publiquement ou non
- [ ] Hébergement Cloudflare (gratuit) ou français (payant)
- [ ] Liste définitive des thèmes et des 30 questions
- [ ] Activation de F8 (stats) au lancement ou plus tard
- [ ] Validation juridique du point « sondages » (§6.3) – éventuellement via une association de juristes ou la Commission des sondages
