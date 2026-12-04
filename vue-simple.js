// Vue simple des simulateurs : calcul des cartes de scénarios, sans accès au DOM.
// Navigateur : window.VueSimple ; Node : require('../vue-simple.js').
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique();
  else racine.VueSimple = fabrique();
})(globalThis, function () {
  const dernier = (t) => t[t.length - 1];

  // Une carte par entrée : résultat en fin d'horizon, écart au tendanciel (en points),
  // triées de la dette la plus basse à la plus haute (ordre d'entrée à égalité).
  function cartes(modele, entrees) {
    const ref = dernier(modele.simuler(modele.DEFAUTS)).ratio;
    return entrees
      .map((e, i) => {
        const fin = dernier(modele.simuler({ ...modele.DEFAUTS, ...e.p }));
        return {
          i,
          carte: {
            id: e.id, nom: e.nom, groupe: e.groupe, p: e.p,
            ratio: fin.ratio, ecart: fin.ratio - ref,
            dette: fin.dette, interets: fin.interets, interetsPib: fin.interetsPib, soldePib: fin.soldePib,
            tendanciel: Object.keys(e.p).length === 0,
          },
        };
      })
      .sort((a, b) => a.carte.ratio - b.carte.ratio || a.i - b.i)
      .map((x) => x.carte);
  }

  // Barre de comparaison : échelle commune au multiple de 10 supérieur au plus grand ratio.
  function barre(carte, toutes) {
    const max = Math.ceil(Math.max(...toutes.map((c) => c.ratio)) / 10) * 10;
    const tend = toutes.find((c) => c.tendanciel);
    return {
      largeur: (carte.ratio / max) * 100,
      repere: tend ? (tend.ratio / max) * 100 : 0,
    };
  }

  // Entrées de cartes d'un pays : ses préréglages (groupe « scenarios ») puis les
  // programmes de partis (groupe « partis »). L : textes du pays dans la langue
  // courante ; TP : textes des partis dans cette langue (null sans partis).
  function entrees(P, L, TP) {
    const scenarios = P.structure.prereglages.map((s) => ({ id: s.id, nom: L.prereglages[s.id], groupe: 'scenarios', p: s.p }));
    const partis = P.partis ? P.partis.liste.map((s) => ({ id: s.id, nom: TP[s.id].nom, groupe: 'partis', p: s.p })) : [];
    return [...scenarios, ...partis];
  }

  // Vue affichée au chargement : choix mémorisé s'il est valide, sinon Simple sur petit écran.
  function vueInitiale(stockee, largeur) {
    if (stockee === 'simple' || stockee === 'detail') return stockee;
    return largeur < 700 ? 'simple' : 'detail';
  }

  return { cartes, barre, entrees, vueInitiale };
});
