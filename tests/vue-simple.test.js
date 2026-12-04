// Vue simple : calcul des cartes de scénarios, identique pour les dix pays.
const test = require('node:test');
const assert = require('node:assert/strict');
const VueSimple = require('../vue-simple.js');
const fr = require('../fr/model.js');

const IDS = ['fr', 'es', 'de', 'uk', 'it', 'pt', 'gr', 'at', 'be', 'nl'];
const PAYS = Object.fromEntries(IDS.map((id) => {
  const m = require(`../${id}/model.js`);
  return [id, { m, P: require(`../${id}/textes.js`)(m, require(`../${id}/sources.js`)) }];
}));

const proche = (a, b, tol, msg) =>
  assert.ok(Math.abs(a - b) <= tol, `${msg || ''} attendu ${b} ± ${tol}, obtenu ${a}`);

const ENTREES = [
  { id: 'tendanciel', nom: 'Tendanciel', groupe: 'scenarios', p: {} },
  { id: 'plan', nom: 'Plan', groupe: 'scenarios', p: { depenses: -0.2 } },
  { id: 'taux', nom: 'Taux', groupe: 'scenarios', p: { tauxMarche: 5.5 } },
];

test('cartes : tri croissant par dette 2036, écart au tendanciel', () => {
  const cartes = VueSimple.cartes(fr, ENTREES);
  assert.deepEqual(cartes.map((c) => c.id), ['plan', 'tendanciel', 'taux']);
  const tend = cartes.find((c) => c.id === 'tendanciel');
  assert.equal(tend.ecart, 0);
  assert.equal(tend.tendanciel, true);
  assert.equal(cartes.find((c) => c.id === 'plan').tendanciel, false);
  proche(cartes.find((c) => c.id === 'plan').ecart, -35.7, 0.1, 'écart du plan');
});

test('cartes : à égalité de ratio, l’ordre des entrées est conservé', () => {
  const doublon = [
    { id: 'a', nom: 'A', groupe: 'scenarios', p: { depenses: -0.2 } },
    { id: 'tendanciel', nom: 'T', groupe: 'scenarios', p: {} },
    { id: 'b', nom: 'B', groupe: 'scenarios', p: { depenses: -0.2 } },
  ];
  assert.deepEqual(VueSimple.cartes(fr, doublon).map((c) => c.id), ['a', 'b', 'tendanciel']);
});

test('barre : largeur sur une échelle au multiple de 10 supérieur, repère du tendanciel', () => {
  const cartes = VueSimple.cartes(fr, ENTREES);
  const taux = cartes.find((c) => c.id === 'taux');
  const tend = cartes.find((c) => c.id === 'tendanciel');
  proche(VueSimple.barre(taux, cartes).largeur, (173.6 / 180) * 100, 0.1, 'largeur');
  for (const c of cartes) proche(VueSimple.barre(c, cartes).repere, (tend.ratio / 180) * 100, 1e-9, 'repère');
});

test('cartes : valeurs finies pour chaque préréglage des dix pays', () => {
  for (const [id, { m, P }] of Object.entries(PAYS)) {
    const entrees = P.structure.prereglages.map((s) => ({ id: s.id, nom: s.id, groupe: 'scenarios', p: s.p }));
    const cartes = VueSimple.cartes(m, entrees);
    assert.equal(cartes.length, entrees.length, id);
    for (const c of cartes) {
      for (const k of ['ratio', 'ecart', 'dette', 'interets', 'interetsPib', 'soldePib']) {
        assert.ok(Number.isFinite(c[k]), `${id} ${c.id} ${k} : ${c[k]}`);
      }
    }
  }
});

test('entrees : préréglages et partis nommés dans les quatre langues, pour les dix pays', () => {
  const I18N = require('../i18n.js');
  for (const [id, { P }] of Object.entries(PAYS)) {
    for (const code of I18N.CODES) {
      const u = I18N.outils(code, P.devise);
      const C = I18N.COMMUN[code](u);
      const L = P.textes[code](u, P.modele, C);
      const TP = P.partis ? P.partis.textes[code] : null;
      const e = VueSimple.entrees(P, L, TP);
      const scen = e.filter((x) => x.groupe === 'scenarios');
      const partis = e.filter((x) => x.groupe === 'partis');
      assert.equal(scen.length, P.structure.prereglages.length, `${id} ${code}`);
      assert.equal(partis.length, P.partis ? P.partis.liste.length : 0, `${id} ${code}`);
      assert.equal(e.length, scen.length + partis.length);
      for (const x of e) {
        assert.equal(typeof x.nom, 'string', `${id} ${code} ${x.id}`);
        assert.ok(x.nom.trim() && !/undefined|NaN/.test(x.nom), `${id} ${code} ${x.id} : « ${x.nom} »`);
        assert.equal(typeof x.p, 'object');
      }
    }
  }
});

test('vueInitiale : choix mémorisé valide, sinon selon la largeur', () => {
  assert.equal(VueSimple.vueInitiale('detail', 390), 'detail');
  assert.equal(VueSimple.vueInitiale(null, 390), 'simple');
  assert.equal(VueSimple.vueInitiale(null, 1200), 'detail');
  assert.equal(VueSimple.vueInitiale('bizarre', 390), 'simple');
  assert.equal(VueSimple.vueInitiale('simple', 1200), 'simple');
});
