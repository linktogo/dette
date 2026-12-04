# Simulateurs de dette publique : dix pays européens

Application web pédagogique pour explorer l'évolution de la dette publique de **2027 à 2036**, à partir d'un point de départ estimé fin 2026, pour dix pays :

- **France** (`/fr/`) : dette de 115,6 % du PIB fin 2025 (Insee), point de départ 2026 d'après la Cour des comptes.
- **Espagne** (`/es/`) : dette de 100,8 % du PIB fin 2025 (Banco de España), point de départ 2026 d'après l'AIReF, leviers adaptés (IVA à 21 / 10 / 4 %, barème de l'IRPF, âge légal de 67 ans, MEI, SMI, ingreso mínimo vital…).
- **Allemagne** (`/de/`) : dette de 63,5 % du PIB fin 2025 (Bundesbank), point de départ 2026 d'après le Stabilitätsrat, programmes votés en 2025 (fonds spécial d'infrastructure de 500 Md€, défense à 3,5 % du PIB en 2029), baisse programmée de l'impôt sur les sociétés, Mindestlohn, retraite à 67 ans…
- **Royaume-Uni** (`/uk/`) : dette nette du secteur public (PSND) de 93,8 % du PIB fin mars 2026 (ONS), point de départ 2026-27 d'après l'OBR, en livres sterling et par exercice d'avril à mars ; gilts indexés sur l'inflation, triple verrou des pensions, National Living Wage, cotisations (NICs)…
- **Italie** (`/it/`) : dette de 136,7 % du PIB fin 2025 (Istat), déficit de 3,1 % et intérêts proches de 4 % du PIB ; IRPEF 23 / 33 / 43 %, TVA à quatre taux, pas de salaire minimum légal.
- **Portugal** (`/pt/`) : dette de 89,2 % du PIB fin 2025 (INE), excédent de 0,7 % ; âge légal indexé sur l'espérance de vie, salaire minimum de 920 €.
- **Grèce** (`/gr/`) : dette de 146,1 % du PIB fin 2025 (ELSTAT), excédent primaire de 4,9 % ; dette surtout faite de prêts européens à taux fixe et longue échéance.
- **Autriche** (`/at/`) : dette de 81,5 % du PIB fin 2025 (Statistik Austria), déficit de 4,2 % ; point de départ 2026 d'après le ministère des Finances et le Fiskalrat, pas de salaire minimum légal.
- **Belgique** (`/be/`) : dette de 107,9 % du PIB fin 2025, déficit de 5,2 % (Banque nationale) ; point de départ 2026 d'après les projections de juin 2026 de la BNB (déficit 5,3 %, dette 111,3 %).
- **Pays-Bas** (`/nl/`) : dette de 44,7 % du PIB fin 2025, déficit de 1,6 % (CBS) ; point de départ 2026 d'après le CPB (déficit 2,7 %, dette 46,1 %), le gouvernement retenant 2,3 % et 45,6 %.

L'Italie, le Portugal, la Grèce, l'Autriche, la Belgique et les Pays-Bas reposent sur un modèle commun paramétrable ([modele.js](./modele.js)) et des textes communs ([textes-communs.js](./textes-communs.js)) : chaque pays n'apporte que ses chiffres et ses particularités.

L'interface est disponible en **français, anglais, espagnol et allemand** : sélecteur FR · EN · ES · DE en haut de chaque page. La langue est choisie par le paramètre `?lang=` de l'adresse, sinon par le dernier choix mémorisé, sinon par la langue du navigateur ; nombres et unités suivent la langue (Md€, €bn, mil M€, Mrd. €) et la devise du pays (livres sterling pour le Royaume-Uni).

La page d'accueil présente une tuile par pays : dette mesurée fin 2025, scénario tendanciel en 2036 avec sa courbe, déficit, charge d'intérêts et solde stabilisant, calculés en direct par les modèles. Un lien en haut de chaque simulateur permet de passer d'un pays à l'autre.

Modifiez les hypothèses économiques et budgétaires pour comparer les trajectoires de dette, de solde public et de charge d'intérêts. **Il s'agit d'une projection d'hypothèses, pas d'une prévision économique.**

## Lancer en local en une commande

Depuis la racine du dépôt, avec Node.js :

```sh
node dev-server.js
```

Ouvrez **http://localhost:8080**.

Ou, avec Docker démarré et Docker Compose installé :

```sh
bash deploy.sh
```

Ouvrez **http://localhost:8098**.

## Fonctionnalités

- Deux vues, au choix, mémorisées par le navigateur. La vue **Simple**, par défaut sur téléphone, présente des cartes de scénarios (préréglages, programmes des partis, configurations d'autres pays) qui montrent chacune la dette de 2036 et son écart au tendanciel ; la carte choisie se déplie avec le graphique, trois chiffres et la fiche du parti. La vue **Détaillée**, par défaut sur ordinateur, est la page complète ; sur téléphone elle se découpe en onglets (réglages, graphiques, postes, tableau, méthode) et la liste des pays se replie derrière un bouton. Le calcul des cartes est dans [vue-simple.js](./vue-simple.js).
- Curseurs pour la croissance, l'inflation, les taux d'emprunt et la productivité.
- Réglages des dépenses par poste, des recettes fiscales, des retraites, de l'emploi, du SMIC et du revenu universel.
- Scénarios préréglés, graphiques et tableau année par année.
- France : programmes budgétaires de six partis (LFI, PS, Les Écologistes, Renaissance, LR, RN) en scénarios préréglés. Chaque programme reprend le chiffrage annoncé par le parti (contre-budgets et programmes de septembre à novembre 2026), traduit avec les curseurs et appliqué au tendanciel du simulateur. Une fiche liste les mesures reprises, celles qui ne le sont pas, les avis indépendants et les sources.
- Espagne : programmes de quatre partis pour les élections générales du 29 novembre 2026 (PSOE, PP, Vox, Sumar/Frente Amplio). Aucun n’a publié de chiffrage complet : les montants viennent des partis ou de la presse, et les mesures non chiffrées sont listées sans être reprises. Podemos n’a pas de programme chiffré dans les sources consultées.
- Allemagne : budget 2027 de la coalition CDU/CSU-SPD et propositions de l’AfD (budget alternatif), des Verts (amendements) et de Die Linke (impôt sur la fortune évalué par le DIW), avec la même fiche.
- Autres pays, même fiche, avec les seuls partis dont les propositions sont chiffrées dans les sources consultées (novembre 2026) :
  - Royaume-Uni : budget d’automne du gouvernement travailliste, plans des conservateurs et de Reform UK ;
  - Italie : loi de finances 2027 du gouvernement (l’opposition n’a pas de contre-budget chiffré) ;
  - Portugal : budget 2027 du gouvernement AD et amendements du PS, de Chega et de l’IL ;
  - Grèce : budget 2027 de Nouvelle Démocratie, programmes du PASOK et de SYRIZA ;
  - Autriche : double budget 2027-2028 de la coalition, impôt sur les successions des Verts ;
  - Belgique : objectif de 10 Md€ de la coalition Arizona, taxe des millionnaires du PTB ;
  - Pays-Bas : accord de coalition D66-VVD-CDA et programme de GroenLinks-PvdA, d’après les évaluations du CPB.
- Tous les simulateurs sauf le britannique ont un curseur de dépenses nouvelles pérennes et une durée de montée en charge réglable, qui servent à reprendre les programmes.
- Bandeau fixe en haut de l’écran : dès que les tuiles de résultats sortent de la vue (curseurs sur mobile, défilement), les chiffres clés de 2036 restent affichés et se mettent à jour à chaque mouvement de curseur.
- Indicateurs par habitant, en plus des ratios au PIB : dette et charge d’intérêts par habitant (tuiles, infobulles, tableau, page d’accueil) et dépenses par poste par habitant. La population suit une projection démographique par pays (Eurostat, INE, Destatis, ONS) sans effet sur la trajectoire de dette.
- Explication de la méthode, de ses limites et des sources dans l'interface.
- Configurations venues d'autres pays : les scénarios propres à un pays sont recalculés pour les neuf autres avec leur propre modèle ([transpositions.js](./transpositions.js)) : défense à 3,5 % du PIB (Pays-Bas, Allemagne), déficit à 3 % dès 2029 (Belgique), consolidation de 0,66 % du PIB (Autriche, Allemagne), effort partagé (Italie), freinage de la dépense (France), dépenses dynamiques (Portugal, Grèce), retraite à 68 ans (Espagne, Allemagne, Royaume-Uni), sans dérive des pensions et chômage −3 points (Espagne), pensions sous l'inflation (Royaume-Uni), taux d'emprunt allemand. Mêmes objectifs, montants adaptés à la taille de chaque économie, curseurs limités à leurs bornes. Les boutons s'ajoutent aux réglages en cours ; un second clic les retire.
- Panneau « Changements effectués » dans chaque simulateur : curseurs modifiés (référence → valeur), regroupés par pays d'origine de la configuration importée, avec l'effet de chacune sur la dette en 2036. La page d'accueil liste, pays par pays, les configurations transposées, leurs réglages, leur effet et un lien qui ouvre le simulateur avec ce réglage.
- Partage d'un scénario en copiant l'URL : les réglages sont encodés dans son fragment, après `#`. Les anciens liens de partage à la racine sont redirigés vers `/fr/`, et `/espagne/` vers `/es/` (Nginx).

L'application est écrite en HTML, CSS et JavaScript, sans framework ni dépendance à installer. Les calculs sont effectués dans le navigateur ; aucun serveur applicatif ni base de données n'est nécessaire.

## Démarrage local

Prérequis : une version récente de Node.js (22 ou supérieure recommandée) et un navigateur moderne.

Depuis la racine du dépôt :

```sh
node dev-server.js
```

Ouvrez **http://localhost:8080**. Le serveur recharge automatiquement la page lors des modifications et actualise les styles CSS sans rechargement complet.

Pour choisir un autre port :

```sh
node dev-server.js 3000
```

La variable d'environnement `PORT` est également prise en charge. Arrêtez le serveur avec `Ctrl+C`. Ce serveur est destiné au développement ; utilisez Nginx pour le déploiement.

## Tests

Le modèle est testé avec le lanceur intégré à Node.js, sans installation de paquets :

```sh
node --test tests/*.test.js
```

Les tests vérifient notamment le point de départ, l'horizon de projection, les identités comptables, la transmission des taux d'intérêt et les effets des leviers.

## Déploiement avec Docker

Prérequis : Docker démarré et Docker Compose disponible (`docker compose` ou `docker-compose`).

Depuis la racine du dépôt :

```sh
bash deploy.sh
```

Le script détecte la commande Compose disponible et recrée le conteneur en arrière-plan. L'application est accessible sur **http://localhost:8098**.

La configuration utilise l'image `nginx:alpine` et monte les fichiers de l'application en lecture seule. Aucune étape de compilation n'est nécessaire. Le port hôte se règle dans [docker-compose.yml](./docker-compose.yml).

Commandes utiles avec Compose v2 :

```sh
docker compose ps
docker compose logs -f dette
docker compose down
```

Avec l'ancienne commande Compose, remplacez `docker compose` par `docker-compose`.

## Déploiement sur Raspberry Pi

Le script [deploy-to-pi.sh](./deploy-to-pi.sh) lance les tests, synchronise les fichiers par `rsync`, puis exécute le déploiement Docker via SSH.

1. Sur la machine locale, disposez de Node.js, `rsync` et d'un client SSH.
2. Sur le Raspberry Pi, installez Docker, Docker Compose et `rsync`. Le compte SSH doit pouvoir exécuter Docker.
3. Adaptez `PI_USER`, `PI_HOST` et `PI_PATH` dans le script à votre installation.
4. Depuis la racine du dépôt, lancez :

   ```sh
   bash deploy-to-pi.sh
   ```

L'application sera disponible à l'adresse `http://<adresse-du-pi>:8098`.

**Attention :** la synchronisation utilise `rsync --delete`. Utilisez un répertoire distant dédié : les fichiers absents du dépôt local peuvent y être supprimés, sauf ceux protégés par les exclusions du script. Un échec des tests annule le déploiement.

## Organisation du projet

| Fichier | Rôle |
| --- | --- |
| [index.html](./index.html), [accueil.js](./accueil.js) | Page d'accueil : une tuile par pays |
| [i18n.js](./i18n.js) | Langues : détection, sélecteur, formats de nombres et textes communs aux pages |
| [simulateur.js](./simulateur.js) | Moteur commun des simulateurs : curseurs, tuiles, graphiques, tableau, partage par URL |
| [style.css](./style.css) | Présentation et mise en page, commune aux pages |
| [charts.js](./charts.js) | Tracé des graphiques, commun aux simulateurs |
| [fr/](./fr/) | Simulateur français : `index.html`, `model.js` (hypothèses et calculs, utilisables dans le navigateur et sous Node.js), `textes.js` (structure des curseurs et textes en 4 langues), `sources.js` (références traduites), `partis.js` (programmes des partis : réglages, mesures et sources en 4 langues) |
| [es/](./es/), [de/](./de/) | Simulateurs espagnol et allemand, même organisation, avec `partis.js` (programmes des partis) |
| [uk/](./uk/) | Simulateur britannique, même organisation, avec `partis.js` |
| [modele.js](./modele.js), [textes-communs.js](./textes-communs.js) | Modèle et textes communs, paramétrés par pays |
| [it/](./it/), [pt/](./pt/), [gr/](./gr/), [at/](./at/), [be/](./be/), [nl/](./nl/) | Simulateurs italien, portugais, grec, autrichien, belge et néerlandais : `model.js` (configuration du modèle commun), `textes.js` (particularités en 4 langues), `sources.js` |
| [transpositions.js](./transpositions.js) | Configurations d'un pays recalculées pour les autres, textes en 4 langues |
| [tests/](./tests/) | Tests de la vue simple (`vue-simple.test.js`), des modèles (`fr`, `es`, `de`, `uk`, et `modele-commun.test.js` pour l'Italie, le Portugal, la Grèce, l'Autriche, la Belgique et les Pays-Bas) complétude des traductions (`i18n.test.js`) et configurations transposées (`transpositions.test.js`) |
| [dev-server.js](./dev-server.js) | Serveur local avec rechargement automatique |
| [nginx.conf](./nginx.conf) | Service des fichiers statiques et revalidation du cache |
| [docker-compose.yml](./docker-compose.yml) | Configuration du conteneur Nginx |
| [deploy.sh](./deploy.sh) | Démarrage du déploiement Docker |
| [deploy-to-pi.sh](./deploy-to-pi.sh) | Tests, synchronisation et déploiement distant |

## Méthode et limites

Chaque année, la dette augmente du déficit : dépenses hors intérêts, plus intérêts, moins recettes. Le PIB évolue avec la croissance en volume et l'inflation ; les recettes suivent le PIB et les dépenses suivent les hypothèses choisies. Les montants du modèle sont exprimés en milliards d'euros, les taux et ratios en pourcentage.

Le modèle combine des références documentées dans [fr/sources.js](./fr/sources.js) et [es/sources.js](./es/sources.js) et des hypothèses propres à l'application, détaillées dans la rubrique **Méthode et limites**. Le point de départ fin 2026 est estimé et le scénario tendanciel n'est pas une prévision officielle.

Le modèle ne représente notamment pas l'effet des économies ou des hausses d'impôts sur la croissance, la réaction des taux au niveau de dette, les titres indexés sur l'inflation, les cessions d'actifs ni les écarts entre déficit et variation de dette.
