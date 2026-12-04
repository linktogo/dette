# Vue simple mobile Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ajouter aux dix simulateurs une vue « Simple » (cartes de scénarios avec résultat visible), par défaut sur téléphone, et rendre la vue « Détaillée » existante praticable au toucher.

**Architecture:** Un module sans dépendance `vue-simple.js` (UMD, testable sous Node) calcule les cartes à partir du modèle du pays. `simulateur.js`, moteur commun aux dix pays, construit la vue simple dans le DOM, gère la bascule Simple / Détaillé et l'état de sélection avec les mêmes `params` que les boutons de préréglages. Le style est ajouté à `style.css` ; les textes à `i18n.js` (`COMMUN`, quatre langues).

**Tech Stack:** HTML, CSS, JavaScript sans framework ni paquet ; tests avec `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-03-vue-simple-mobile-design.md` ; maquettes : https://claude.ai/artifact/2Wd4G1a1m82rjtfHSqhDBG (piste C, vue D).

## Global Constraints

- Aucun changement des modèles de calcul ni des chiffres affichés ; les liens de partage (réglages dans `#`) restent valides.
- Sans dépendance ni outil de build ; scripts chargés par `<script src>` avec paramètre de version `?v=N` (à incrémenter quand le fichier change).
- Quatre langues (`fr`, `en`, `es`, `de`) : toute clé ajoutée à `COMMUN` existe dans les quatre ; `tests/i18n.test.js` vérifie la parité.
- Vue Simple par défaut sous 700 px de large, Détaillée au-dessus ; choix mémorisé dans `localStorage` sous la clé `vue` (valeurs `simple` | `detail`), avec `try/catch`.
- Cibles tactiles d'au moins 44 px ; vraies balises `button`, `label`, `input` ; contraste 4,5:1 ; mode sombre conservé (variables CSS existantes) ; aucun défilement horizontal de la page.
- La projection reste présentée comme « projection d'hypothèses, pas prévision » dans la vue simple.
- État de départ des tests : `node --test tests/*.test.js` donne 235 réussis et 1 échec déjà présent (`transpositions : bornes recopiées identiques aux curseurs`, borne `economies` de l'Allemagne). Cet échec n'est pas lié à ce travail : ne pas le corriger ici, ne pas l'aggraver.

## Review Focus

- Pays sans programmes de partis ni configurations importées (Italie, Pays-Bas…) : la vue simple n'affiche aucune section vide ni titre orphelin.
- Royaume-Uni (devise GBP, pas de curseurs de dépenses nouvelles) : cartes calculées sans `undefined` ni `NaN`.
- Réglages issus d'un lien de partage ne correspondant à aucune carte : aucune carte sélectionnée, le panneau « Changements effectués » reste l'indicateur.
- `localStorage` indisponible ou valeur inconnue pour `vue` : retour au défaut selon la largeur, sans erreur.
- Texte long (allemand, noms de partis) dans une carte : le texte passe à la ligne, jamais coupé ni débordant à 360 px de large.

---

### Task 1: Calcul des cartes (module pur)

**Files:**
- Create: `vue-simple.js`
- Test: `tests/vue-simple.test.js`

**Interfaces:**
- Produces: `VueSimple.cartes(modele, entrees) -> Carte[]` et `VueSimple.barre(carte, cartes) -> { largeur: number, repere: number }`.
  - `modele` : `{ DEFAUTS, simuler(params), pointDeDepart() }` (forme des `model.js`).
  - `entrees` : `[{ id: string, nom: string, groupe: string, p: object }]`.
  - `Carte` : `{ id, nom, groupe, p, ratio, ecart, dette, interets, interetsPib, soldePib, tendanciel: boolean }` ; `ratio` = dette / PIB en % en 2036 (dernier élément de `simuler`) ; `ecart` = `ratio` moins celui du tendanciel (`simuler(DEFAUTS)`), en points ; `tendanciel` vrai si `p` est vide ; `soldePib` est le solde public en % du PIB (champ `soldePib` des années).
  - Tri croissant par `ratio` ; à égalité l'ordre des `entrees` est conservé.
  - `barre` : `largeur` = `ratio / max * 100`, `repere` = `ratio du tendanciel / max * 100`, où `max` est le plus grand `ratio` des cartes, tendanciel compris, arrondi au multiple de 10 supérieur.
- Module UMD, même enveloppe que `transpositions.js` : `module.exports` sous Node, `globalThis.VueSimple` dans le navigateur.

- [ ] **Step 1: Write the failing tests** dans `tests/vue-simple.test.js` (`node:test`, `assert/strict`, modèle `../fr/model.js`) :
  - `cartes` avec `[{id:'tendanciel',p:{}},{id:'plan',p:{depenses:-0.2}},{id:'taux',p:{tauxMarche:5.5}}]` : les ids sortent dans l'ordre `plan`, `tendanciel`, `taux` ; `ecart` du tendanciel vaut 0 et son champ `tendanciel` est vrai ; le ratio de `plan` est inférieur d'environ 35,7 points au tendanciel (`±0,1`).
  - Égalité de ratio : deux entrées identiques gardent leur ordre d'entrée.
  - `barre` : pour ces trois cartes, `largeur` de `taux` est `173,6 / 180 * 100` (`±0,1`), et `repere` identique pour toutes les cartes.
  - Les dix pays (liste `IDS` de `tests/transpositions.test.js`, même chargement `require('../<id>/textes.js')(model, sources)`) : pour chaque préréglage de `P.structure.prereglages`, toutes les valeurs numériques d'une carte sont finies.

- [ ] **Step 2: Run** `node --test tests/vue-simple.test.js`. Expected: FAIL (module introuvable).

- [ ] **Step 3: Implement** `vue-simple.js` selon l'interface. Calculer le tendanciel une seule fois par appel.

- [ ] **Step 4: Run** `node --test tests/vue-simple.test.js`. Expected: PASS.

- [ ] **Step 5: Commit** `git add vue-simple.js tests/vue-simple.test.js && git commit -m "Add pure scenario-card calculation for the simple view"`.

### Task 2: Textes de la vue simple (quatre langues)

**Files:**
- Modify: `i18n.js` (objet `COMMUN`, une entrée `simple` dans chacune des langues `fr`, `en`, `es`, `de`)
- Test: `tests/i18n.test.js` (existant, vérifie déjà la parité ; ajouter le test ci-dessous)

**Interfaces:**
- Produces: `COMMUN[code](u).simple` avec, pour les clés fonctions, les paramètres indiqués :
  - `titre: (pays: string, annee: number) => string` — « Que devient la dette de {pays} en {annee} ? »
  - `intro: (ratio0: string, annee0: number, ratioTend: string, annee: number) => string` — rappel du point de départ et du tendanciel, ratios déjà formatés.
  - `choisir: string`, `scenarios: string`, `partis: string`, `autresPays: string`
  - `carte: { ecart: (pts: string) => string, tendanciel: string, repereBarre: (ratio: string) => string }`
  - `chiffres: { dette: string, interets: string, deficit: string }` (étiquettes des trois chiffres de la carte choisie)
  - `actions: { affiner: string, detail: string }`
  - `bascule: { simple: string, detail: string, aria: string }`
  - `paysMenu: string` (bouton « Pays »)
  - `onglets: { reglages: string, graphiques: string, postes: string, tableau: string, methode: string }`
  - `avertissement: string` — projection d'hypothèses, pas une prévision.

- [ ] **Step 1: Write the failing test** dans `tests/i18n.test.js` : pour chaque code de `I18N.CODES`, `I18N.COMMUN[code](I18N.outils(code)).simple` existe, les fonctions appelées avec des arguments de texte renvoient des chaînes passant `propre` (ni « undefined » ni « NaN »).
- [ ] **Step 2: Run** `node --test tests/i18n.test.js`. Expected: FAIL (`simple` absent).
- [ ] **Step 3: Implement** les quatre blocs `simple` dans `i18n.js`, dans le ton des textes voisins (voix active, pas de jargon). Le français suit les libellés des maquettes : « Que devient la dette de la France en 2036 ? », « Affiner les réglages », « Voir le détail », « Simple » / « Détaillé », « Si rien ne change ».
- [ ] **Step 4: Run** `node --test tests/i18n.test.js`. Expected: PASS.
- [ ] **Step 5: Commit** `git add i18n.js tests/i18n.test.js && git commit -m "Add simple-view texts in four languages"`.

### Task 3: Vue simple : cartes, carte choisie, styles

**Files:**
- Modify: `simulateur.js` (nouvelle fonction `construireVueSimple()` et `majVueSimple(t)` appelée depuis `rendre()`), `style.css` (nouvelle section « Vue simple »)
- Modify: les dix `*/index.html` (`fr es de uk it pt gr at be nl`) : ajouter `<script src="../vue-simple.js?v=1"></script>` avant `simulateur.js`, passer `simulateur.js` et `style.css` à la version suivante (`?v=8` et `?v=16` si la base est `?v=7` et `?v=15` ; sinon version courante + 1, la même dans tous les fichiers)
- Modify: `index.html` (accueil) : `style.css` à la même nouvelle version

**Interfaces:**
- Consumes: `VueSimple.cartes`, `VueSimple.barre` (Task 1) ; `C.simple` (Task 2, `const C` du moteur = textes communs) ; `PREREGLAGES`, `PARTIS`, `IMPORTS`, `correspond(s)`, `importActif(s)`, `params`, `tendanciel`, `Graphiques.courbes`, `u.pct`, `u.mds`, `u.pctSigne`, `points`.
- Produces: un élément `<section id="vue-simple" class="vue-simple">` inséré en premier enfant de `<main>`, contenant titre, intro, trois groupes de cartes (`scenarios`, `partis` s'il y a des programmes, `autresPays` repliés dans `<details>` s'il y a des configurations importées), et la note d'avertissement. Chaque carte est un `<button type="button" class="carte-scenario" aria-pressed>` avec nom, ratio 2036, écart en points, barre (via `barre`). La carte dont `correspond` est vrai porte `aria-pressed="true"` et se déplie (dans un conteneur `.carte-detail` placé juste après) avec : un graphique `Graphiques.courbes` (scénario et tendanciel), trois chiffres (dette, intérêts, déficit en 2036) et les boutons « Affiner » et « Détail » (les actions sont câblées en Task 4).
- Un clic sur une carte applique ses réglages comme `construireBoutons` (`params = { ...DEFAUTS, ...s.p }` puis `rendre()`) ; un clic sur une carte d'import bascule via `basculerImport`.
- Fiche d'un parti : `#fiche-parti` existe déjà ; en vue simple, elle est déplacée visuellement sous la carte choisie par CSS (`order`) ou en la plaçant dans `.carte-detail`.

- [ ] **Step 1: Write the failing test** dans `tests/vue-simple.test.js` : pour chaque pays de `IDS`, les entrées construites comme le fera le moteur (préréglages + `P.partis.liste` s'il existe, groupe `scenarios` / `partis`) donnent des cartes dont aucun `nom` n'est vide pour les quatre langues (`P.textes[code]` fournit `prereglages[id]` ; les partis `P.partis.textes[code][id].nom` ou `.titre` — utiliser le champ que `simulateur.js` utilise : `s.nom` après fusion `{ ...s, ...TP[s.id] }`, repérer ce champ dans `simulateur.js:36`).
- [ ] **Step 2: Run** `node --test tests/vue-simple.test.js`. Expected: FAIL tant que le test référence une fonction d'assemblage `VueSimple.entrees(P, code, u, C) -> entrees[]` non définie. Ajouter donc cette fonction pure à `vue-simple.js` (construit les `entrees` d'un pays : préréglages groupe `scenarios`, partis groupe `partis`) et la déclarer ici dans l'interface : `entrees(P, code) -> [{ id, nom, groupe, p }]`.
- [ ] **Step 3: Implement** `VueSimple.entrees` dans `vue-simple.js`, puis `construireVueSimple` / `majVueSimple` dans `simulateur.js` et la section CSS. Le CSS suit les maquettes : cartes à bordure `--bordure`, carte choisie à bordure `--serie-1` et fond `--lavis`, barre fine avec repère noir (`--encre`) à la position du tendanciel, écarts en `--bon` (baisse) ou `--critique` (hausse), police et variables du reste du site. Les imports utilisent `IMPORTS` (déjà filtrés) et `importActif`.
- [ ] **Step 4: Run** `node --test tests/*.test.js`. Expected: tout passe sauf l'échec connu de `transpositions`. Puis lancer `node dev-server.js` et ouvrir `http://localhost:8080/fr/` ; vérifier à la main que la vue apparaît avec des cartes, sans erreur dans la console.
- [ ] **Step 5: Commit** `git add vue-simple.js simulateur.js style.css index.html */index.html tests/vue-simple.test.js && git commit -m "Add simple scenario view to the simulators"`.

### Task 4: Bascule Simple / Détaillé

**Files:**
- Modify: `simulateur.js` (fonction `construireBascule()`), `style.css`

**Interfaces:**
- Consumes: `C.simple.bascule`, `C.simple.actions` (Task 2) ; `#vue-simple` et les boutons « Affiner » / « Détail » (Task 3).
- Produces: `document.body.dataset.vue` vaut `simple` ou `detail`. Un contrôle segmenté à deux boutons (`role="group"`, `aria-pressed`) est inséré dans `.barre-nav` sous le sélecteur de langue. Le CSS masque en mode `simple` tout ce qui n'est pas `#vue-simple`, la barre de navigation et l'en-tête (`.entete`, titre compris) ; en mode `detail`, `#vue-simple` est masqué et la page actuelle s'affiche. « Affiner » passe en `detail` et ouvre les groupes de curseurs modifiés (`ouvrirGroupesModifies()`) ; « Détail » passe en `detail` en faisant défiler jusqu'aux tuiles. L'URL ne change pas, sauf le fragment existant.

- [ ] **Step 1: Write the failing test** : extraire la décision pure dans `vue-simple.js` : `VueSimple.vueInitiale(stockee: string | null, largeur: number) -> 'simple' | 'detail'` (valeur stockée valide prioritaire ; sinon `simple` si `largeur < 700`, `detail` sinon). Tests : `('detail', 390)` → `detail` ; `(null, 390)` → `simple` ; `(null, 1200)` → `detail` ; `('bizarre', 390)` → `simple` ; `('simple', 1200)` → `simple`.
- [ ] **Step 2: Run** `node --test tests/vue-simple.test.js`. Expected: FAIL (`vueInitiale` absent).
- [ ] **Step 3: Implement** `vueInitiale`, puis `construireBascule` (lecture de `localStorage.vue` avec `try/catch`, écriture au changement) et les règles CSS sur `body[data-vue]`.
- [ ] **Step 4: Run** `node --test tests/*.test.js`. Expected: seul l'échec connu. Vérifier à la main à 390 px et à 1280 px : défaut Simple puis Détaillé, choix conservé après rechargement.
- [ ] **Step 5: Commit** `git commit -am "Add simple/detailed toggle with remembered choice"`.

### Task 5: Menu des pays et en-tête compact sur téléphone

**Files:**
- Modify: `simulateur.js` (fonction `compacterNavigation()`), `style.css`

**Interfaces:**
- Consumes: `C.simple.paysMenu` (Task 2) ; le `<nav class="pays">` présent dans chaque `*/index.html`.
- Produces: sous 700 px, `nav.pays` est replié derrière un bouton `<button type="button" class="menu-pays" aria-expanded aria-controls>` « Pays ▾ » (cible 44 px) qui ouvre la liste en colonne ; le pays courant (`aria-current="page"`) y reste marqué ; au-dessus de 700 px rien ne change. Le chapô (`.chapo`) et les rangées de boutons de préréglages, partis et imports de l'en-tête (`.choix`) sont masqués sous 700 px en vue Simple (leur rôle est repris par les cartes) et restent affichés en vue Détaillée.

- [ ] **Step 1: Implement** `compacterNavigation()` et les règles `@media (max-width: 700px)`.
- [ ] **Step 2: Verify** avec Playwright (préinstallé, `chromium.launch()` sans option) : script dans le dossier de travail temporaire, pages `/fr/` et `/uk/` à 390×844 : aucune erreur console, `document.documentElement.scrollWidth <= 390`, le bouton « Pays » ouvre la liste et un lien mène à `/es/`. Prendre une capture à `deviceScaleFactor: 1` de chaque pour contrôle visuel.
- [ ] **Step 3: Commit** `git commit -am "Collapse country menu and header on phones"`.

### Task 6: Vue détaillée par onglets sur téléphone

**Files:**
- Modify: `simulateur.js` (fonction `construireOnglets()`), `style.css`

**Interfaces:**
- Consumes: `C.simple.onglets` (Task 2) ; éléments existants repérés par id : `#curseurs`, `#changements`, `#g-ratio`, `#g-solde`, `#g-interets`, `#postes`, `#tableau`, `#methode`, `#sources`, `#tuiles`, `#fiche-parti`.
- Produces: sous 700 px, en vue Détaillée, une rangée d'onglets (`role="tablist"`, boutons 44 px, défilement horizontal interne autorisé) sous la bascule : Réglages (`#curseurs` et `#changements`), Graphiques (cartes contenant `#g-ratio`, `#g-solde`, `#g-interets`), Postes (carte de `#postes`), Tableau (carte de `#tableau`), Méthode (cartes de `#methode` et `#sources`). Les tuiles de résultats et la fiche de parti restent toujours visibles. Chaque élément est repéré par `closest('.carte')` ou `closest('aside, section')` et reçoit `data-onglet`. Un seul onglet est visible à la fois ; défaut : Réglages. Au-dessus de 700 px, aucun onglet : tout s'affiche comme aujourd'hui.

- [ ] **Step 1: Implement** `construireOnglets()` et les règles CSS `body[data-vue="detail"]` sous 700 px (`[data-onglet]:not(.actif) { display: none }`).
- [ ] **Step 2: Verify** avec Playwright à 390×844 sur `/fr/` : après clic sur « Affiner les réglages », l'onglet Réglages est actif ; chaque onglet affiche sa section et masque les autres ; à 1280 px, toutes les sections sont visibles ; aucune erreur console.
- [ ] **Step 3: Commit** `git commit -am "Add tabs to the detailed view on phones"`.

### Task 7: Contrôle des dix pays, accueil et documentation

**Files:**
- Modify: `style.css` (tuiles d'accueil plus compactes sous 600 px), `README.md` (section « Fonctionnalités »)
- Test: `tests/vue-simple.test.js` (déjà couvre les dix pays pour les cartes)

- [ ] **Step 1: Verify** avec Playwright, pour chacune des dix pages (`/fr/`, `/es/`, `/de/`, `/uk/`, `/it/`, `/pt/`, `/gr/`, `/at/`, `/be/`, `/nl/`) à 360×800 puis 390×844, avec `?lang=de` pour la plus longue langue : zéro erreur console ; aucune occurrence de « undefined » ni « NaN » dans `#vue-simple` ; `scrollWidth <= largeur` ; au moins une carte `aria-pressed="true"` au chargement (le tendanciel). Italie et Pays-Bas : aucune section de partis vide ni titre orphelin. Lien de partage : charger `/fr/#depenses=-0.2` sélectionne la carte « Plan budgétaire ».
- [ ] **Step 2: Implement** les corrections que ce contrôle révèle, et le réglage CSS de l'accueil (`.pays-hero .valeur`, espacement, tuile entière tactile), puis la ligne README décrivant la vue Simple / Détaillée et le menu des pays.
- [ ] **Step 3: Run** `node --test tests/*.test.js`. Expected: seul l'échec connu de `transpositions`.
- [ ] **Step 4: Commit** `git commit -am "Polish home tiles, document the simple view, fix per-country issues"`.
- [ ] **Step 5: Pause de validation** : montrer à l'utilisateur la version française (captures 390×844 des vues Simple et Détaillée) avant de considérer le travail terminé.

---

## Self-review

- **Couverture de la spec** : bascule et mémorisation (Task 4), cartes triées et section partis / imports (Tasks 1 et 3), carte choisie avec graphique, trois chiffres et boutons (Task 3), fiche de parti (Task 3), menu des pays (Task 5), onglets détaillés sur téléphone (Task 6), accueil (Task 7), quatre langues (Task 2), tests et accessibilité (Tasks 1, 2, 7). Pas de lacune.
- **Types** : `VueSimple.cartes`, `barre`, `entrees`, `vueInitiale` sont définis dans les Tasks 1, 3 et 4 et utilisés avec les mêmes noms ensuite. `entrees` est introduit en Task 3 (déclaré dans son interface).
- **Proportion** : le plan fixe les noms, les signatures, les valeurs de la spec et les vérifications ; les corps de fonctions restent à l'implémenteur.
