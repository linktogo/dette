// Langues de l'interface : détection, formats de nombres et textes communs aux pages.
// Fonctionne dans le navigateur (window.I18N) et sous Node (require), pour les tests.
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique();
  else racine.I18N = fabrique();
})(globalThis, function () {
  const LANGUES = [
    { code: 'fr', court: 'FR', nom: 'Français', locale: 'fr-FR' },
    { code: 'en', court: 'EN', nom: 'English', locale: 'en-GB' },
    { code: 'es', court: 'ES', nom: 'Español', locale: 'es-ES' },
    { code: 'de', court: 'DE', nom: 'Deutsch', locale: 'de-DE' },
  ];
  const CODES = LANGUES.map((l) => l.code);

  // Ordre : ?lang= dans l'adresse, choix mémorisé, langue du navigateur, français.
  function langueCourante() {
    const g = globalThis;
    try {
      const url = new URLSearchParams(g.location.search).get('lang');
      if (CODES.includes(url)) return url;
    } catch { /* hors navigateur */ }
    try {
      const memo = g.localStorage.getItem('langue');
      if (CODES.includes(memo)) return memo;
    } catch { /* stockage indisponible */ }
    try {
      for (const l of g.navigator.languages || [g.navigator.language]) {
        const c = String(l).slice(0, 2).toLowerCase();
        if (CODES.includes(c)) return c;
      }
    } catch { /* hors navigateur */ }
    return 'fr';
  }

  // Mots et unités propres à chaque langue.
  const MOTS = {
    fr: {
      pctSuffixe: ' %', mds: (n, d) => `${n} Md${d}`, unite: (d) => `Md${d}`, milliards: (d) => (d === '£' ? 'milliards de livres' : 'milliards d’euros'), an: '/an', parHab: '/hab.', mois: '/mois', parAn: 'par an',
      duPib: 'du PIB', ptPib: 'pt de PIB', point: 'point', points: 'points',
      aucun: 'aucun', aucune: 'aucune', non: 'non',
      ansMois: (a, m) => `${a} ans${m ? ` et ${m} mois` : ''}`,
      annees: (n) => `${n} an${n > 1 ? 's' : ''}`,
    },
    en: {
      pctSuffixe: '%', mds: (n, d) => `${d}${n}bn`, unite: (d) => `${d}bn`, milliards: (d) => (d === '£' ? 'billions of pounds' : 'billions of euros'), an: '/yr', parHab: '/person', mois: '/month', parAn: 'a year',
      duPib: 'of GDP', ptPib: 'pp of GDP', point: 'pt', points: 'pts',
      aucun: 'none', aucune: 'none', non: 'no',
      ansMois: (a, m) => `${a} years${m ? ` ${m} month${m > 1 ? 's' : ''}` : ''}`,
      annees: (n) => `${n} year${n > 1 ? 's' : ''}`,
    },
    es: {
      pctSuffixe: ' %', mds: (n, d) => `${n} mil M${d}`, unite: (d) => `mil M${d}`, milliards: (d) => (d === '£' ? 'miles de millones de libras' : 'miles de millones de euros'), an: '/año', parHab: '/hab.', mois: '/mes', parAn: 'al año',
      duPib: 'del PIB', ptPib: 'pp del PIB', point: 'punto', points: 'puntos',
      aucun: 'ninguno', aucune: 'ninguna', non: 'no',
      ansMois: (a, m) => `${a} años${m ? ` y ${m} mes${m > 1 ? 'es' : ''}` : ''}`,
      annees: (n) => `${n} año${n > 1 ? 's' : ''}`,
    },
    de: {
      pctSuffixe: ' %', mds: (n, d) => `${n} Mrd. ${d}`, unite: (d) => `Mrd. ${d}`, milliards: (d) => (d === '£' ? 'Milliarden Pfund' : 'Milliarden Euro'), an: '/Jahr', parHab: '/Einw.', mois: '/Monat', parAn: 'pro Jahr',
      duPib: 'des BIP', ptPib: 'Pp. des BIP', point: 'Punkt', points: 'Punkte',
      aucun: 'keiner', aucune: 'keine', non: 'nein',
      ansMois: (a, m) => `${a} Jahre${m ? ` und ${m} Monat${m > 1 ? 'e' : ''}` : ''}`,
      annees: (n) => `${n} Jahr${n > 1 ? 'e' : ''}`,
    },
  };

  // Outils de formatage pour une langue.
  // devise : 'EUR' (par défaut) ou 'GBP' ; les montants suivent la devise du pays.
  function outils(code, devise = 'EUR') {
    const symbole = devise === 'GBP' ? '£' : '€';
    const langue = LANGUES.find((l) => l.code === code) || LANGUES[0];
    const w = MOTS[langue.code];
    const nf = (d) => new Intl.NumberFormat(langue.locale, { minimumFractionDigits: d, maximumFractionDigits: d });
    const fmt = (v, d = 1) => nf(d).format(v);
    const marque = (v, d) => {
      const arrondi = Number(v.toFixed(d));
      return arrondi > 0 ? '+' : arrondi < 0 ? '−' : '';
    };
    const signe = (v, d = 1) => marque(v, d) + fmt(Math.abs(Number(v.toFixed(d))), d);
    const pct = (v, d = 1) => fmt(v, d) + w.pctSuffixe;
    const pctSigne = (v, d = 1) => signe(v, d) + w.pctSuffixe;
    const mds = (v, d = 0) => w.mds(fmt(v, d), symbole);
    const mdsSigne = (v, d = 1) => marque(v, d) + w.mds(fmt(Math.abs(Number(v.toFixed(d))), d), symbole);
    const euros = (v) => new Intl.NumberFormat(langue.locale, { style: 'currency', currency: devise, maximumFractionDigits: 0 }).format(v);
    const eurosSigne = (v) => marque(v, 0) + euros(Math.abs(Math.round(v)));
    const points = (v, d = 1) => `${signe(v, d)} ${Math.abs(v) >= 2 ? w.points : w.point}`;
    const ansMois = (v) => {
      const mois = Math.round(v * 12);
      return w.ansMois(Math.floor(mois / 12), mois % 12);
    };
    return {
      code: langue.code, locale: langue.locale, mots: w, devise, symbole,
      unite: w.unite(symbole), milliards: w.milliards(symbole),
      fmt, signe, pct, pctSigne, mds, mdsSigne, euros, eurosSigne, points, ansMois,
      pctAn: (v, d = 1) => pct(v, d) + w.an,
      annees: w.annees,
    };
  }

  // Textes communs aux deux simulateurs et à l'accueil.
  const COMMUN = {
    fr: (u) => ({
      pays: { fr: 'France', es: 'Espagne', de: 'Allemagne', uk: 'Royaume-Uni', it: 'Italie', pt: 'Portugal', gr: 'Grèce', at: 'Autriche', be: 'Belgique', nl: 'Pays-Bas' },
      nav: { accueil: 'Accueil', pays: 'Pays', langue: 'Langue' },
      chapo: 'Déplacez les curseurs pour tester vos hypothèses. Projection pédagogique : un déroulé arithmétique d’hypothèses, pas une prévision.',
      aria: { prereglages: 'Scénarios préréglés', hypotheses: 'Hypothèses' },
      h2: {
        ratio: 'Dette publique en % du PIB',
        solde: 'Solde public en % du PIB',
        interets: `Charge d’intérêts de votre scénario, en ${u.unite}`,
        postes: (a) => `Dépenses par poste en ${a}, en % du PIB`,
      },
      simple: {
        titre: (p, a) => `Que devient la dette publique (${p}) en ${a} ?`,
        intro: (r0, a0, rt, a) => `En ${a0}, la dette est à ${r0} du PIB. Si rien ne change, elle atteint ${rt} en ${a}. Choisissez une piste pour voir l’écart.`,
        personnalise: 'Vos réglages',
        choisir: 'Choisissez une piste', scenarios: 'Scénarios', partis: 'Programmes des partis', autresPays: 'Idées d’autres pays',
        carte: { ecart: (pts) => `${pts} vs tendanciel`, tendanciel: 'Si rien ne change', repereBarre: (r) => `Trait noir : ${r}, la trajectoire si rien ne change.` },
        chiffres: { dette: 'Dette', interets: 'Intérêts par an', deficit: 'Déficit' },
        actions: { affiner: 'Affiner les réglages', detail: 'Voir le détail' },
        bascule: { simple: 'Simple', detail: 'Détaillé', aria: 'Affichage' },
        paysMenu: 'Pays',
        onglets: { reglages: 'Réglages', graphiques: 'Graphiques', postes: 'Postes', tableau: 'Tableau', methode: 'Méthode' },
        avertissement: 'Projection d’hypothèses, pas une prévision économique.',
      },
      noteSolde: 'Quand le solde passe au-dessus du solde stabilisant, le ratio de dette recule.',
      legende: { scenario: 'Votre scénario', tendanciel: 'Tendanciel', soldePublic: 'Solde public', soldeStabilisant: 'Solde stabilisant' },
      details: { tableau: 'Tableau année par année', methode: 'Méthode et limites', sources: 'Sources' },
      usage: 'Usage :',
      modifies: (n) => `${n} curseur${n > 1 ? 's' : ''} modifié${n > 1 ? 's' : ''}`,
      bandeau: {
        dette: (a) => `Dette ${a}`, parHab: 'Par habitant', interets: 'Intérêts', solde: 'Solde public',
        stab: (v) => `stabilisant : ${v}`,
      },
      tuiles: {
        detteEn: (a) => `Dette en ${a}`,
        depuis: (pts, a, r) => `${pts} depuis ${a} (${r})`,
        identique: 'identique au tendanciel',
        vsTendanciel: (pts) => `${pts} vs tendanciel`,
        encoursEn: (a) => `Encours en ${a}`,
        enDixAns: (m) => `${m} en 10 ans`,
        chargeEn: (a) => `Charge d’intérêts en ${a}`,
        pibContre: (p1, p0, a0) => `${p1} du PIB, contre ${p0} en ${a0}`,
        soldeEn: (a) => `Solde public en ${a}`,
        soldeStab: (v, ue = true) => `Solde stabilisant : ${v} du PIB${ue ? ' · seuil européen : −3 %' : ''}`,
        parHabEn: (a) => `Dette par habitant en ${a}`,
        parHabDetail: (v, a0, i) => `${v} depuis ${a0} · intérêts : ${i} par an`,
      },
      verdict: {
        baisseTout: 'Dette en baisse sur toute la période',
        baissePic: (r, a) => `Dette en baisse : pic à ${r} en ${a}`,
        stabilisee: (r, a) => `Stabilisée après un pic à ${r} en ${a}`,
        remonte: (a, r, pts, fin) => `Remonte depuis ${a} (${r}) : ${pts} en ${fin}`,
        derive: (pts, fin) => `En dérive : ${pts} en ${fin}`,
      },
      graph: {
        descRatio: (pays) => `Dette publique (${pays}) en pourcentage du PIB, de 2025 à 2036, votre scénario comparé au tendanciel`,
        descSolde: 'Solde public et solde stabilisant en pourcentage du PIB, de 2027 à 2036',
        descInterets: `Charge d’intérêts annuelle en ${u.milliards}, de 2026 à 2036`,
        interets: 'Intérêts', enPctPib: 'En % du PIB', tauxMoyen: 'Taux moyen de la dette',
        noteInterets: (t0, a0, t1, a1) => `Taux moyen payé sur la dette : ${t0} en ${a0}, ${t1} en ${a1}.`,
        parHab: 'Par habitant',
      },
      postesRepere: (montant, part, note, annee) => `≈ ${montant} en ${annee}, soit ${part} du PIB. ${note}`,
      tableau: {
        depart: 'départ',
        entetes: [`Année`, `PIB (${u.unite})`, `Croissance en valeur`, `Recettes (${u.unite})`, `Dépenses hors intérêts (${u.unite})`, `Solde primaire`,
          `Intérêts (${u.unite})`, `Taux moyen`, `Solde public`, `Solde stabilisant`, `Dette (${u.unite})`, `Dette / PIB`, `Dette par habitant (${u.symbole})`, `Intérêts par habitant (${u.symbole})`],
      },
      accueil: {
        titre: 'Dette publique en Europe : dix pays',
        h1: 'Dette publique : projections 2027-2036',
        chapo: 'Dix simulateurs pédagogiques, même méthode : choisissez un pays, puis déplacez les curseurs pour tester vos hypothèses. Les projections ci-dessous sont les scénarios tendanciels, pas des prévisions.',
        ouvrir: 'Ouvrir le simulateur →',
        detteFin2025: 'Dette fin 2025',
        tendanciel: (a) => `Tendanciel ${a}`,
        pic: (r, a) => `pic ${r} en ${a}`,
        legendeCourbe: '% du PIB, même échelle pour tous les pays · pointillés : 100 %',
        evolution: (pts, a0, r0, a1) => `${pts} entre ${a0} (${r0}) et ${a1}`,
        deficit: (a) => `Déficit ${a}`,
        solde: (a) => `Solde public ${a}`,
        interets: (a) => `Intérêts ${a}`,
        detteHab: (a) => `Dette par habitant ${a}`,
        recettes: 'Recettes publiques',
        soldeStab: 'Solde stabilisant',
        courbeAria: (a0, a1, r0, r1) => `Dette en % du PIB de ${a0} à ${a1} : de ${r0} à ${r1}`,
        note: 'Chiffres de 2025 mesurés par les instituts nationaux, 2026 estimés d’après les prévisions officielles ou internationales, 2036 calculés par les simulateurs sans modifier aucun réglage. Dette au sens de Maastricht, sauf au Royaume-Uni : dette nette du secteur public, exercices d’avril à mars. Sources détaillées dans chaque simulateur.',
        resume: {
          fr: 'Dette au-dessus de 115 % du PIB et déficit d’environ 5 % : sans mesures, la dette continue de monter.',
          es: 'Dette repassée sous 100 % du PIB grâce à une forte croissance, mais les retraites et les intérêts la font remonter après 2030.',
          de: 'Dette parmi les plus faibles, mais le fonds d’infrastructure et le réarmement font passer le déficit au-dessus de 3 % : la dette monte vite.',
          uk: 'Dette nette proche de 95 % du PIB et charge d’intérêts parmi les plus lourdes, gonflée par les titres indexés sur l’inflation.',
          it: 'Dette proche de 137 % du PIB, intérêts proches de 4 % du PIB : malgré un excédent primaire, le ratio ne baisse pas.',
          pt: 'Excédents budgétaires et forte croissance : la dette est passée sous 90 % du PIB et continue de baisser.',
          at: 'Déficit au-dessus de 4 % malgré la consolidation : la dette, proche de 82 % du PIB, continue de monter.',
          be: 'Déficit supérieur à 5 % et intérêts en hausse : la dette, déjà au-delà de 110 % du PIB, grimpe de plus de 2 points par an.',
          nl: 'Dette la plus faible des dix, sous 50 % du PIB, mais le déficit se rapproche de 3 % avec la défense et les soins.',
          gr: 'Dette la plus élevée de l’UE, mais en baisse rapide grâce à de gros excédents primaires et à des prêts européens bon marché.',
        },
      },
    }),

    en: (u) => ({
      pays: { fr: 'France', es: 'Spain', de: 'Germany', uk: 'United Kingdom', it: 'Italy', pt: 'Portugal', gr: 'Greece', at: 'Austria', be: 'Belgium', nl: 'Netherlands' },
      nav: { accueil: 'Home', pays: 'Country', langue: 'Language' },
      chapo: 'Move the sliders to test your assumptions. An educational projection: the arithmetic consequences of assumptions, not a forecast.',
      aria: { prereglages: 'Preset scenarios', hypotheses: 'Assumptions' },
      h2: {
        ratio: 'Public debt, % of GDP',
        solde: 'Budget balance, % of GDP',
        interets: `Interest bill in your scenario, ${u.unite}`,
        postes: (a) => `Spending by function in ${a}, % of GDP`,
      },
      simple: {
        titre: (p, a) => `What happens to public debt (${p}) in ${a}?`,
        intro: (r0, a0, rt, a) => `In ${a0}, debt is ${r0} of GDP. If nothing changes, it reaches ${rt} in ${a}. Pick a path to see the gap.`,
        personnalise: 'Your settings',
        choisir: 'Pick a path', scenarios: 'Scenarios', partis: 'Party programmes', autresPays: 'Ideas from other countries',
        carte: { ecart: (pts) => `${pts} vs baseline`, tendanciel: 'If nothing changes', repereBarre: (r) => `Black mark: ${r}, the path if nothing changes.` },
        chiffres: { dette: 'Debt', interets: 'Interest per year', deficit: 'Deficit' },
        actions: { affiner: 'Fine-tune the settings', detail: 'See the details' },
        bascule: { simple: 'Simple', detail: 'Detailed', aria: 'View' },
        paysMenu: 'Countries',
        onglets: { reglages: 'Settings', graphiques: 'Charts', postes: 'Spending', tableau: 'Table', methode: 'Method' },
        avertissement: 'A projection of assumptions, not an economic forecast.',
      },
      noteSolde: 'When the balance rises above the debt-stabilising balance, the debt ratio falls.',
      legende: { scenario: 'Your scenario', tendanciel: 'Baseline', soldePublic: 'Budget balance', soldeStabilisant: 'Debt-stabilising balance' },
      details: { tableau: 'Year-by-year table', methode: 'Method and limitations', sources: 'Sources' },
      usage: 'Use:',
      modifies: (n) => `${n} slider${n > 1 ? 's' : ''} changed`,
      bandeau: {
        dette: (a) => `Debt ${a}`, parHab: 'Per person', interets: 'Interest', solde: 'Budget balance',
        stab: (v) => `stabilising: ${v}`,
      },
      tuiles: {
        detteEn: (a) => `Debt in ${a}`,
        depuis: (pts, a, r) => `${pts} since ${a} (${r})`,
        identique: 'same as baseline',
        vsTendanciel: (pts) => `${pts} vs baseline`,
        encoursEn: (a) => `Debt stock in ${a}`,
        enDixAns: (m) => `${m} over 10 years`,
        chargeEn: (a) => `Interest bill in ${a}`,
        pibContre: (p1, p0, a0) => `${p1} of GDP, against ${p0} in ${a0}`,
        soldeEn: (a) => `Budget balance in ${a}`,
        soldeStab: (v, ue = true) => `Debt-stabilising balance: ${v} of GDP${ue ? ' · EU threshold: −3%' : ''}`,
        parHabEn: (a) => `Debt per person in ${a}`,
        parHabDetail: (v, a0, i) => `${v} since ${a0} · interest: ${i} a year`,
      },
      verdict: {
        baisseTout: 'Debt falls throughout the period',
        baissePic: (r, a) => `Debt falling: peak of ${r} in ${a}`,
        stabilisee: (r, a) => `Stabilised after peaking at ${r} in ${a}`,
        remonte: (a, r, pts, fin) => `Rising again since ${a} (${r}): ${pts} in ${fin}`,
        derive: (pts, fin) => `Drifting up: ${pts} in ${fin}`,
      },
      graph: {
        descRatio: (pays) => `Public debt (${pays}) as a percentage of GDP, 2025 to 2036, your scenario against the baseline`,
        descSolde: 'Budget balance and debt-stabilising balance as a percentage of GDP, 2027 to 2036',
        descInterets: `Annual interest bill in ${u.milliards}, 2026 to 2036`,
        interets: 'Interest', enPctPib: '% of GDP', tauxMoyen: 'Average interest rate on debt',
        noteInterets: (t0, a0, t1, a1) => `Average rate paid on the debt: ${t0} in ${a0}, ${t1} in ${a1}.`,
        parHab: 'Per person',
      },
      postesRepere: (montant, part, note, annee) => `≈ ${montant} in ${annee}, i.e. ${part} of GDP. ${note}`,
      tableau: {
        depart: 'start',
        entetes: [`Year`, `GDP (${u.unite})`, `Nominal growth`, `Revenue (${u.unite})`, `Primary spending (${u.unite})`, `Primary balance`,
          `Interest (${u.unite})`, `Average rate`, `Budget balance`, `Stabilising balance`, `Debt (${u.unite})`, `Debt / GDP`, `Debt per person (${u.symbole})`, `Interest per person (${u.symbole})`],
      },
      accueil: {
        titre: 'Public debt in Europe: ten countries',
        h1: 'Public debt: projections 2027-2036',
        chapo: 'Ten educational simulators using the same method: pick a country, then move the sliders to test your assumptions. The projections below are baseline scenarios, not forecasts.',
        ouvrir: 'Open the simulator →',
        detteFin2025: 'Debt at end-2025',
        tendanciel: (a) => `Baseline ${a}`,
        pic: (r, a) => `peak ${r} in ${a}`,
        legendeCourbe: '% of GDP, same scale for all countries · dotted line: 100%',
        evolution: (pts, a0, r0, a1) => `${pts} between ${a0} (${r0}) and ${a1}`,
        deficit: (a) => `Deficit ${a}`,
        solde: (a) => `Budget balance ${a}`,
        interets: (a) => `Interest ${a}`,
        detteHab: (a) => `Debt per person ${a}`,
        recettes: 'Public revenue',
        soldeStab: 'Debt-stabilising balance',
        courbeAria: (a0, a1, r0, r1) => `Debt as % of GDP from ${a0} to ${a1}: from ${r0} to ${r1}`,
        note: '2025 figures are outturns from national statistics, 2026 figures are estimates based on official or international forecasts, 2036 figures are computed by the simulators with default settings. Maastricht debt, except for the UK: public sector net debt, fiscal years April to March. Detailed sources in each simulator.',
        resume: {
          fr: 'Debt above 115% of GDP and a deficit of around 5%: without action, debt keeps rising.',
          es: 'Debt back below 100% of GDP thanks to strong growth, but pensions and interest push it up again after 2030.',
          de: 'One of the lowest debts, but the infrastructure fund and rearmament push the deficit above 3%: debt rises fast.',
          uk: 'Net debt close to 95% of GDP and one of the heaviest interest bills, swollen by inflation-linked gilts.',
          it: 'Debt close to 137% of GDP and interest near 4% of GDP: despite a primary surplus, the ratio is not falling.',
          pt: 'Budget surpluses and strong growth: debt has fallen below 90% of GDP and keeps falling.',
          at: 'A deficit above 4% despite consolidation: debt, close to 82% of GDP, keeps rising.',
          be: 'A deficit above 5% and rising interest: debt, already above 110% of GDP, climbs by more than 2 points a year.',
          nl: 'The lowest debt of the ten, below 50% of GDP, but the deficit nears 3% with defence and care spending.',
          gr: 'The highest debt in the EU, but falling fast thanks to large primary surpluses and cheap European loans.',
        },
      },
    }),

    es: (u) => ({
      pays: { fr: 'Francia', es: 'España', de: 'Alemania', uk: 'Reino Unido', it: 'Italia', pt: 'Portugal', gr: 'Grecia', at: 'Austria', be: 'Bélgica', nl: 'Países Bajos' },
      nav: { accueil: 'Inicio', pays: 'País', langue: 'Idioma' },
      chapo: 'Mueva los controles para probar sus hipótesis. Proyección didáctica: el desarrollo aritmético de unas hipótesis, no una previsión.',
      aria: { prereglages: 'Escenarios predefinidos', hypotheses: 'Hipótesis' },
      h2: {
        ratio: 'Deuda pública en % del PIB',
        solde: 'Saldo público en % del PIB',
        interets: `Gasto en intereses de su escenario, en ${u.unite}`,
        postes: (a) => `Gasto por función en ${a}, en % del PIB`,
      },
      simple: {
        titre: (p, a) => `¿Qué ocurre con la deuda pública (${p}) en ${a}?`,
        intro: (r0, a0, rt, a) => `En ${a0}, la deuda es del ${r0} del PIB. Si nada cambia, llega al ${rt} en ${a}. Elija una vía para ver la diferencia.`,
        personnalise: 'Sus ajustes',
        choisir: 'Elija una vía', scenarios: 'Escenarios', partis: 'Programas de los partidos', autresPays: 'Ideas de otros países',
        carte: { ecart: (pts) => `${pts} frente al tendencial`, tendanciel: 'Si nada cambia', repereBarre: (r) => `Marca negra: ${r}, la trayectoria si nada cambia.` },
        chiffres: { dette: 'Deuda', interets: 'Intereses al año', deficit: 'Déficit' },
        actions: { affiner: 'Afinar los ajustes', detail: 'Ver el detalle' },
        bascule: { simple: 'Simple', detail: 'Detallada', aria: 'Vista' },
        paysMenu: 'Países',
        onglets: { reglages: 'Ajustes', graphiques: 'Gráficos', postes: 'Partidas', tableau: 'Tabla', methode: 'Método' },
        avertissement: 'Proyección de supuestos, no una previsión económica.',
      },
      noteSolde: 'Cuando el saldo supera el saldo estabilizador, la ratio de deuda baja.',
      legende: { scenario: 'Su escenario', tendanciel: 'Tendencial', soldePublic: 'Saldo público', soldeStabilisant: 'Saldo estabilizador' },
      details: { tableau: 'Tabla año por año', methode: 'Método y limitaciones', sources: 'Fuentes' },
      usage: 'Uso:',
      modifies: (n) => `${n} control${n > 1 ? 'es' : ''} modificado${n > 1 ? 's' : ''}`,
      bandeau: {
        dette: (a) => `Deuda ${a}`, parHab: 'Por habitante', interets: 'Intereses', solde: 'Saldo público',
        stab: (v) => `estabilizador: ${v}`,
      },
      tuiles: {
        detteEn: (a) => `Deuda en ${a}`,
        depuis: (pts, a, r) => `${pts} desde ${a} (${r})`,
        identique: 'igual que el tendencial',
        vsTendanciel: (pts) => `${pts} frente al tendencial`,
        encoursEn: (a) => `Saldo vivo en ${a}`,
        enDixAns: (m) => `${m} en 10 años`,
        chargeEn: (a) => `Gasto en intereses en ${a}`,
        pibContre: (p1, p0, a0) => `${p1} del PIB, frente al ${p0} en ${a0}`,
        soldeEn: (a) => `Saldo público en ${a}`,
        soldeStab: (v, ue = true) => `Saldo estabilizador: ${v} del PIB${ue ? ' · umbral europeo: −3 %' : ''}`,
        parHabEn: (a) => `Deuda por habitante en ${a}`,
        parHabDetail: (v, a0, i) => `${v} desde ${a0} · intereses: ${i} al año`,
      },
      verdict: {
        baisseTout: 'Deuda a la baja en todo el periodo',
        baissePic: (r, a) => `Deuda a la baja: máximo del ${r} en ${a}`,
        stabilisee: (r, a) => `Estabilizada tras un máximo del ${r} en ${a}`,
        remonte: (a, r, pts, fin) => `Repunta desde ${a} (${r}): ${pts} en ${fin}`,
        derive: (pts, fin) => `Al alza: ${pts} en ${fin}`,
      },
      graph: {
        descRatio: (pays) => `Deuda pública (${pays}) en porcentaje del PIB, de 2025 a 2036, su escenario frente al tendencial`,
        descSolde: 'Saldo público y saldo estabilizador en porcentaje del PIB, de 2027 a 2036',
        descInterets: `Gasto anual en intereses en ${u.milliards}, de 2026 a 2036`,
        interets: 'Intereses', enPctPib: 'En % del PIB', tauxMoyen: 'Tipo medio de la deuda',
        noteInterets: (t0, a0, t1, a1) => `Tipo medio pagado por la deuda: ${t0} en ${a0}, ${t1} en ${a1}.`,
        parHab: 'Por habitante',
      },
      postesRepere: (montant, part, note, annee) => `≈ ${montant} en ${annee}, es decir, el ${part} del PIB. ${note}`,
      tableau: {
        depart: 'inicio',
        entetes: [`Año`, `PIB (${u.unite})`, `Crecimiento nominal`, `Ingresos (${u.unite})`, `Gasto primario (${u.unite})`, `Saldo primario`,
          `Intereses (${u.unite})`, `Tipo medio`, `Saldo público`, `Saldo estabilizador`, `Deuda (${u.unite})`, `Deuda / PIB`, `Deuda por habitante (${u.symbole})`, `Intereses por habitante (${u.symbole})`],
      },
      accueil: {
        titre: 'Deuda pública en Europa: diez países',
        h1: 'Deuda pública: proyecciones 2027-2036',
        chapo: 'Diez simuladores didácticos con el mismo método: elija un país y mueva los controles para probar sus hipótesis. Las proyecciones siguientes son escenarios tendenciales, no previsiones.',
        ouvrir: 'Abrir el simulador →',
        detteFin2025: 'Deuda a finales de 2025',
        tendanciel: (a) => `Tendencial ${a}`,
        pic: (r, a) => `máximo ${r} en ${a}`,
        legendeCourbe: '% del PIB, misma escala para todos los países · punteado: 100 %',
        evolution: (pts, a0, r0, a1) => `${pts} entre ${a0} (${r0}) y ${a1}`,
        deficit: (a) => `Déficit ${a}`,
        solde: (a) => `Saldo público ${a}`,
        interets: (a) => `Intereses ${a}`,
        detteHab: (a) => `Deuda por habitante ${a}`,
        recettes: 'Ingresos públicos',
        soldeStab: 'Saldo estabilizador',
        courbeAria: (a0, a1, r0, r1) => `Deuda en % del PIB de ${a0} a ${a1}: del ${r0} al ${r1}`,
        note: 'Cifras de 2025 observadas por los institutos nacionales, de 2026 estimadas a partir de previsiones oficiales o internacionales y de 2036 calculadas por los simuladores sin modificar ningún ajuste. Deuda según Maastricht, salvo en el Reino Unido: deuda neta del sector público, ejercicios de abril a marzo. Fuentes detalladas en cada simulador.',
        resume: {
          fr: 'Deuda por encima del 115 % del PIB y déficit cercano al 5 %: sin medidas, la deuda sigue subiendo.',
          es: 'Deuda de nuevo por debajo del 100 % del PIB gracias a un fuerte crecimiento, pero las pensiones y los intereses la hacen repuntar después de 2030.',
          de: 'Una de las deudas más bajas, pero el fondo de infraestructuras y el rearme llevan el déficit por encima del 3 %: la deuda sube deprisa.',
          uk: 'Deuda neta cercana al 95 % del PIB y uno de los mayores gastos en intereses, inflado por los bonos indexados a la inflación.',
          it: 'Deuda cercana al 137 % del PIB e intereses cercanos al 4 % del PIB: pese al superávit primario, la ratio no baja.',
          pt: 'Superávits presupuestarios y fuerte crecimiento: la deuda ha bajado del 90 % del PIB y sigue bajando.',
          at: 'Déficit por encima del 4 % pese a la consolidación: la deuda, cercana al 82 % del PIB, sigue subiendo.',
          be: 'Déficit superior al 5 % e intereses al alza: la deuda, ya por encima del 110 % del PIB, sube más de 2 puntos al año.',
          nl: 'La deuda más baja de los diez, por debajo del 50 % del PIB, pero el déficit se acerca al 3 % por la defensa y los cuidados.',
          gr: 'La deuda más alta de la UE, pero bajando deprisa gracias a grandes superávits primarios y a préstamos europeos baratos.',
        },
      },
    }),

    de: (u) => ({
      pays: { fr: 'Frankreich', es: 'Spanien', de: 'Deutschland', uk: 'Vereinigtes Königreich', it: 'Italien', pt: 'Portugal', gr: 'Griechenland', at: 'Österreich', be: 'Belgien', nl: 'Niederlande' },
      nav: { accueil: 'Start', pays: 'Land', langue: 'Sprache' },
      chapo: 'Bewegen Sie die Regler, um Ihre Annahmen zu testen. Eine didaktische Projektion: die rechnerische Folge von Annahmen, keine Prognose.',
      aria: { prereglages: 'Voreingestellte Szenarien', hypotheses: 'Annahmen' },
      h2: {
        ratio: 'Staatsschulden in % des BIP',
        solde: 'Finanzierungssaldo in % des BIP',
        interets: `Zinsausgaben in Ihrem Szenario, ${u.unite}`,
        postes: (a) => `Ausgaben nach Aufgabenbereich ${a}, in % des BIP`,
      },
      simple: {
        titre: (p, a) => `Wie entwickelt sich die Staatsschuld (${p}) bis ${a}?`,
        intro: (r0, a0, rt, a) => `${a0} liegt die Schuld bei ${r0} des BIP. Ohne Änderung erreicht sie ${a} ${rt}. Wählen Sie einen Weg, um den Abstand zu sehen.`,
        personnalise: 'Ihre Einstellungen',
        choisir: 'Weg wählen', scenarios: 'Szenarien', partis: 'Parteiprogramme', autresPays: 'Ideen aus anderen Ländern',
        carte: { ecart: (pts) => `${pts} ggü. Basisszenario`, tendanciel: 'Wenn alles bleibt', repereBarre: (r) => `Schwarze Marke: ${r}, der Verlauf ohne Änderung.` },
        chiffres: { dette: 'Schuld', interets: 'Zinsen pro Jahr', deficit: 'Defizit' },
        actions: { affiner: 'Einstellungen anpassen', detail: 'Details ansehen' },
        bascule: { simple: 'Einfach', detail: 'Detailliert', aria: 'Ansicht' },
        paysMenu: 'Länder',
        onglets: { reglages: 'Einstellungen', graphiques: 'Grafiken', postes: 'Ausgaben', tableau: 'Tabelle', methode: 'Methode' },
        avertissement: 'Projektion von Annahmen, keine Wirtschaftsprognose.',
      },
      noteSolde: 'Liegt der Saldo über dem schuldenstabilisierenden Saldo, sinkt die Schuldenquote.',
      legende: { scenario: 'Ihr Szenario', tendanciel: 'Basisszenario', soldePublic: 'Finanzierungssaldo', soldeStabilisant: 'Stabilisierender Saldo' },
      details: { tableau: 'Tabelle Jahr für Jahr', methode: 'Methode und Grenzen', sources: 'Quellen' },
      usage: 'Verwendung:',
      modifies: (n) => `${n} Regler geändert`,
      bandeau: {
        dette: (a) => `Schulden ${a}`, parHab: 'Je Einwohner', interets: 'Zinsen', solde: 'Finanzierungssaldo',
        stab: (v) => `stabilisierend: ${v}`,
      },
      tuiles: {
        detteEn: (a) => `Schulden ${a}`,
        depuis: (pts, a, r) => `${pts} seit ${a} (${r})`,
        identique: 'wie im Basisszenario',
        vsTendanciel: (pts) => `${pts} ggü. Basisszenario`,
        encoursEn: (a) => `Schuldenstand ${a}`,
        enDixAns: (m) => `${m} in 10 Jahren`,
        chargeEn: (a) => `Zinsausgaben ${a}`,
        pibContre: (p1, p0, a0) => `${p1} des BIP, gegenüber ${p0} im Jahr ${a0}`,
        soldeEn: (a) => `Finanzierungssaldo ${a}`,
        soldeStab: (v, ue = true) => `Stabilisierender Saldo: ${v} des BIP${ue ? ' · EU-Grenze: −3 %' : ''}`,
        parHabEn: (a) => `Schulden je Einwohner ${a}`,
        parHabDetail: (v, a0, i) => `${v} seit ${a0} · Zinsen: ${i} pro Jahr`,
      },
      verdict: {
        baisseTout: 'Schulden sinken im gesamten Zeitraum',
        baissePic: (r, a) => `Schulden sinken: Höchststand ${r} im Jahr ${a}`,
        stabilisee: (r, a) => `Stabilisiert nach Höchststand von ${r} im Jahr ${a}`,
        remonte: (a, r, pts, fin) => `Steigt wieder seit ${a} (${r}): ${pts} im Jahr ${fin}`,
        derive: (pts, fin) => `Steigend: ${pts} im Jahr ${fin}`,
      },
      graph: {
        descRatio: (pays) => `Staatsschulden (${pays}) in Prozent des BIP, 2025 bis 2036, Ihr Szenario im Vergleich zum Basisszenario`,
        descSolde: 'Finanzierungssaldo und stabilisierender Saldo in Prozent des BIP, 2027 bis 2036',
        descInterets: `Jährliche Zinsausgaben in ${u.milliards}, 2026 bis 2036`,
        interets: 'Zinsen', enPctPib: 'In % des BIP', tauxMoyen: 'Durchschnittszins der Schulden',
        noteInterets: (t0, a0, t1, a1) => `Durchschnittlicher Zins auf die Schulden: ${t0} im Jahr ${a0}, ${t1} im Jahr ${a1}.`,
        parHab: 'Je Einwohner',
      },
      postesRepere: (montant, part, note, annee) => `≈ ${montant} im Jahr ${annee}, also ${part} des BIP. ${note}`,
      tableau: {
        depart: 'Start',
        entetes: [`Jahr`, `BIP (${u.unite})`, `Nominales Wachstum`, `Einnahmen (${u.unite})`, `Primärausgaben (${u.unite})`, `Primärsaldo`,
          `Zinsen (${u.unite})`, `Durchschnittszins`, `Finanzierungssaldo`, `Stabilisierender Saldo`, `Schulden (${u.unite})`, `Schulden / BIP`, `Schulden je Einwohner (${u.symbole})`, `Zinsen je Einwohner (${u.symbole})`],
      },
      accueil: {
        titre: 'Staatsschulden in Europa: zehn Länder',
        h1: 'Staatsschulden: Projektionen 2027-2036',
        chapo: 'Zehn didaktische Simulatoren mit derselben Methode: Wählen Sie ein Land und bewegen Sie die Regler, um Ihre Annahmen zu testen. Die folgenden Projektionen sind Basisszenarien, keine Prognosen.',
        ouvrir: 'Simulator öffnen →',
        detteFin2025: 'Schulden Ende 2025',
        tendanciel: (a) => `Basisszenario ${a}`,
        pic: (r, a) => `Höchststand ${r} im Jahr ${a}`,
        legendeCourbe: '% des BIP, gleiche Skala für alle Länder · gepunktet: 100 %',
        evolution: (pts, a0, r0, a1) => `${pts} zwischen ${a0} (${r0}) und ${a1}`,
        deficit: (a) => `Defizit ${a}`,
        solde: (a) => `Finanzierungssaldo ${a}`,
        interets: (a) => `Zinsen ${a}`,
        detteHab: (a) => `Schulden je Einwohner ${a}`,
        recettes: 'Staatseinnahmen',
        soldeStab: 'Stabilisierender Saldo',
        courbeAria: (a0, a1, r0, r1) => `Schulden in % des BIP von ${a0} bis ${a1}: von ${r0} auf ${r1}`,
        note: 'Werte 2025 gemessen von den nationalen Statistikämtern, 2026 geschätzt auf Basis offizieller oder internationaler Prognosen, 2036 von den Simulatoren mit Standardeinstellungen berechnet. Maastricht-Schulden, außer im Vereinigten Königreich: Nettoschulden des öffentlichen Sektors, Haushaltsjahre April bis März. Ausführliche Quellen in jedem Simulator.',
        resume: {
          fr: 'Schulden über 115 % des BIP und ein Defizit von rund 5 %: Ohne Maßnahmen steigen die Schulden weiter.',
          es: 'Schulden dank starken Wachstums wieder unter 100 % des BIP, doch Renten und Zinsen lassen sie nach 2030 wieder steigen.',
          de: 'Mit die niedrigsten Schulden, doch Infrastrukturfonds und Aufrüstung treiben das Defizit über 3 %: Die Schulden steigen schnell.',
          uk: 'Nettoschulden nahe 95 % des BIP und mit die höchsten Zinsausgaben, aufgebläht durch inflationsindexierte Anleihen.',
          it: 'Schulden nahe 137 % des BIP und Zinsen von fast 4 % des BIP: Trotz Primärüberschuss sinkt die Quote nicht.',
          pt: 'Haushaltsüberschüsse und starkes Wachstum: Die Schulden liegen unter 90 % des BIP und sinken weiter.',
          at: 'Defizit über 4 % trotz Konsolidierung: Die Schulden nahe 82 % des BIP steigen weiter.',
          be: 'Defizit über 5 % und steigende Zinsen: Die Schulden, bereits über 110 % des BIP, steigen um mehr als 2 Punkte pro Jahr.',
          nl: 'Die niedrigsten Schulden der zehn, unter 50 % des BIP, doch Verteidigung und Pflege bringen das Defizit nahe an 3 %.',
          gr: 'Die höchsten Schulden der EU, aber schnell sinkend dank hoher Primärüberschüsse und günstiger europäischer Kredite.',
        },
      },
    }),
  };

  // Sélecteur de langue et application des textes statiques (attributs data-t).
  function lire(objet, chemin) {
    return chemin.split('.').reduce((o, k) => (o == null ? o : o[k]), objet);
  }

  function appliquer(T, racine = document) {
    for (const el of racine.querySelectorAll('[data-t]')) {
      const v = lire(T, el.dataset.t);
      if (typeof v === 'string') el.textContent = v;
    }
    for (const el of racine.querySelectorAll('[data-t-aria]')) {
      const v = lire(T, el.dataset.tAria);
      if (typeof v === 'string') el.setAttribute('aria-label', v);
    }
  }

  // Ajoute la langue courante à un lien interne.
  function lien(href, code) {
    return `${href}?lang=${code}`;
  }

  function selecteur(conteneur, code, T) {
    conteneur.setAttribute('aria-label', T.nav.langue);
    conteneur.innerHTML = LANGUES.map((l) =>
      `<a href="?lang=${l.code}" lang="${l.code}" hreflang="${l.code}" title="${l.nom}"${l.code === code ? ' aria-current="true"' : ''}>${l.court}</a>`).join('');
    for (const a of conteneur.querySelectorAll('a')) {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        try { localStorage.setItem('langue', a.lang); } catch { /* stockage indisponible */ }
        const url = new URL(location.href);
        url.searchParams.set('lang', a.lang);
        location.assign(url.href);
      });
    }
  }

  // Prépare une page : langue, outils, textes communs, sélecteur et navigation.
  function preparer(devise = 'EUR') {
    const code = langueCourante();
    try { localStorage.setItem('langue', code); } catch { /* stockage indisponible */ }
    const u = outils(code, devise);
    const T = COMMUN[code](u);
    document.documentElement.lang = code;
    const langues = document.getElementById('langues');
    if (langues) selecteur(langues, code, T);
    for (const a of document.querySelectorAll('a[data-lien]')) a.href = lien(a.dataset.lien, code);
    appliquer(T);
    return { code, u, T };
  }

  return { LANGUES, CODES, COMMUN, langueCourante, outils, appliquer, preparer, lien };
});
