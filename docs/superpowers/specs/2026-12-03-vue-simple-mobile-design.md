# Vue simple « parcours par questions » pour les simulateurs

Maquettes de référence : https://claude.ai/artifact/2Wd4G1a1m82rjtfHSqhDBG (piste C, plus la vue détaillée D).

## Intention

Un visiteur qui arrive sur un simulateur depuis son téléphone doit comprendre en quelques secondes où va la dette de son pays en 2036, puis tester une piste d'un geste, sans toucher un curseur. Le détail actuel (31 curseurs, postes, tableau, méthode, sources) reste accessible pour qui veut aller plus loin.

## Objectifs

- Sur téléphone, la vue **Simple** est la vue par défaut ; la vue **Détaillée** est la page actuelle, à un toucher.
- Un scénario se choisit en touchant une carte qui montre déjà son résultat (dette 2036 en % du PIB, écart en points avec le tendanciel, barre comparée au tendanciel).
- Un nombre limité d'éléments par écran, cibles tactiles d'au moins 44 px, aucun défilement horizontal de la page.
- Les dix pays et les quatre langues (fr, en, es, de) profitent du changement, car le moteur `simulateur.js` est commun.

## Non-objectifs et anti-objectifs

- Aucun changement des modèles de calcul ni des chiffres affichés.
- Les liens de partage (réglages dans le fragment `#`) continuent de fonctionner à l'identique.
- La mise en page ordinateur n'est pas refondue : elle garde la vue détaillée actuelle. Ce serait un échec si la vue simple cachait qu'il s'agit d'une projection d'hypothèses.

## Approches envisagées

- **A · Résultat d'abord** : page qui défile avec trois curseurs essentiels. Proche de l'existant, mais les curseurs restent le centre de l'interaction.
- **B · Panneau coulissant** : écran fixe avec panneau de réglages en bas. Le plus fluide, mais le plus coûteux à construire et à rendre accessible.
- **C · Parcours par questions (choisie)** : cartes de scénarios avec résultat visible. La plus pédagogique, la plus simple à comprendre pour un nouveau venu.

## Conception

- **Bascule Simple / Détaillé** : un contrôle en haut de page. Défaut : Simple sous 700 px de large, Détaillé au-dessus. Le choix est mémorisé dans le navigateur.
- **Vue simple** (de haut en bas) : titre en question (« Que devient la dette de [pays] en 2036 ? »), rappel du point de départ et du tendanciel, cartes de scénarios, note « projection d'hypothèses ».
- **Cartes** : une par préréglage du pays (`prereglages`), puis une section « Programmes des partis » pour les pays qui en ont, puis « Idées d'autres pays » repliée pour les configurations transposées. Chaque carte affiche son résultat, calculé avec le modèle du pays. Les cartes sont triées de la plus basse à la plus haute dette en 2036 ; le tendanciel est toujours présent et reconnaissable.
- **Carte choisie** : elle se déplie avec le graphique (scénario contre tendanciel), trois chiffres (dette, intérêts, déficit) et deux boutons : « Affiner les réglages » (ouvre les curseurs dans la vue Détaillée, groupe modifié déplié) et « Voir le détail ».
- **Fiche d'un parti** : affichée sous la carte choisie, comme aujourd'hui.
- **Pays** : sur téléphone, le sélecteur devient un bouton « Pays ▾ » qui ouvre une liste ; la langue reste un bouton compact.
- **Vue détaillée sur téléphone** : onglets Réglages, Graphiques, Postes, Tableau, Méthode ; groupes de curseurs en accordéon avec pastille du nombre de réglages modifiés ; bandeau fixe des chiffres clés conservé.
- **Page d'accueil** : les tuiles des pays deviennent plus compactes sur téléphone (chiffre principal et courbe) ; le reste est inchangé.

## Contraintes

- HTML, CSS et JavaScript sans dépendance, comme aujourd'hui.
- Les textes passent par `i18n.js` et les fichiers de textes par pays, dans les quatre langues.
- Les tests existants (`tests/`) doivent continuer à passer ; la logique de tri et de calcul des cartes reçoit ses propres tests.
- Accessibilité : vraies balises `button`, `label` et `input`, contraste d'au moins 4,5:1, mode sombre conservé.

## Laissé au réalisateur

- Seuil exact de bascule Simple / Détaillé et animation de dépliage.
- Découpage des fichiers (nouveau module pour la vue simple ou ajout à `simulateur.js`).
- Déroulement de la livraison : France d'abord pour valider, puis les neuf autres pays.
