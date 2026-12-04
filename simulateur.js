// Moteur commun des simulateurs : curseurs, préréglages, tuiles, graphiques, tableau,
// méthode et sources. Chaque pays fournit globalThis.PAYS (structure et textes par
// langue) et son modèle ; les textes communs viennent de i18n.js.
(() => {
  const P = globalThis.PAYS;
  const { code, u, T: C } = I18N.preparer(P.devise);
  const M = P.modele;
  const { BASE, DEFAUTS, H, COMPTES_2025, simuler, pointDeDepart } = M;
  const L = P.textes[code](u, M, C);
  const { fmt, signe, pct, pctSigne, mds, points } = u;
  // Montant par habitant, en unités de la devise : Md / millions d'habitants × 1000.
  const parHab = (v, a) => (v / a.population) * 1000;

  document.title = L.titreDoc;
  document.getElementById('titre').textContent = L.h1;
  document.getElementById('h2-postes').textContent = C.h2.postes(BASE.annee + 10);
  document.getElementById('legende-postes').innerHTML =
    `<span><i style="background:var(--serie-1);height:8px"></i>${BASE.annee + 10}</span><span><i style="background:var(--encre);width:2px;height:12px"></i>${BASE.annee}</span>`;

  // Curseurs : structure du pays (bornes, pas) + textes de la langue.
  const GROUPES = P.structure.groupes.map((g) => {
    const tg = L.groupes[g.id];
    const curseurs = g.postes
      ? H.postes.map((q) => ({
        id: 'poste_' + q.id, min: g.min, max: g.max, pas: g.pas,
        nom: L.postes[q.id].nom,
        f: (v, p) => pctSigne(p.depenses + v) + u.mots.an,
        repere: C.postesRepere(mds(q.montant), pct(q.montant / P.pib2024 * 100), L.postes[q.id].note, P.anneePostes || 2024),
      }))
      : g.curseurs.map((c) => ({ ...c, ...L.curseurs[c.id] }));
    return { id: g.id, titre: tg.titre, intro: tg.intro, resume: tg.resume, curseurs };
  });
  const PREREGLAGES = P.structure.prereglages.map((s) => ({ ...s, nom: L.prereglages[s.id] }));
  // Programmes des partis (pays qui en ont) : réglages, textes de la langue, sources.
  const TP = P.partis ? P.partis.textes[code] : null;
  const PARTIS = P.partis ? P.partis.liste.map((s) => ({ ...s, ...TP[s.id] })) : [];

  const CURSEURS = GROUPES.flatMap((g) => g.curseurs);
  // Configurations venues des autres pays (transpositions.js), recalculées pour ce pays.
  const TT = globalThis.Transpositions ? Transpositions.TEXTES[code](u) : null;
  const IMPORTS = TT ? Transpositions.pour(P.id, M)
    .filter((s) => Object.keys(s.p).every((k) => CURSEURS.some((c) => c.id === k)))
    .map((s) => ({ ...s, nom: TT.configs[s.id], pays: s.origines.map((o) => C.pays[o]).join(' · ') })) : [];
  let params = lireAdresse();
  const tendanciel = [pointDeDepart(), ...simuler(DEFAUTS)];

  function lireAdresse() {
    const p = { ...DEFAUTS };
    for (const [k, v] of new URLSearchParams(location.hash.slice(1))) {
      const c = CURSEURS.find((x) => x.id === k);
      const n = Number(v);
      if (c && Number.isFinite(n)) p[k] = Math.min(c.max, Math.max(c.min, n));
    }
    return p;
  }

  function ecrireAdresse() {
    const q = new URLSearchParams();
    for (const c of CURSEURS) if (params[c.id] !== DEFAUTS[c.id]) q.set(c.id, params[c.id]);
    history.replaceState(null, '', q.size ? '#' + q : location.pathname + location.search);
  }

  function construireCurseurs() {
    const racine = document.getElementById('curseurs');
    for (const g of GROUPES) {
      const bloc = document.createElement('details');
      bloc.className = 'groupe';
      // Seuls le premier groupe et ceux déjà modifiés sont dépliés au chargement.
      bloc.open = g === GROUPES[0] || g.curseurs.some((c) => params[c.id] !== DEFAUTS[c.id]);
      g.bloc = bloc;
      bloc.innerHTML = `<summary>${g.titre}<span class="pastille-groupe" hidden></span></summary>${g.intro ? `<p class="repere">${g.intro}</p>` : ''}`;
      if (g.resume) {
        const r = document.createElement('p');
        r.className = 'resume';
        g.elementResume = r;
        bloc.appendChild(r);
      }
      for (const c of g.curseurs) {
        const div = document.createElement('div');
        div.className = 'curseur';
        div.id = 'c-' + c.id;
        div.innerHTML = `
          <div class="ligne"><label for="i-${c.id}">${c.nom}</label><output for="i-${c.id}"></output></div>
          <input type="range" id="i-${c.id}" min="${c.min}" max="${c.max}" step="${c.pas}">
          <p class="repere">${c.repere}</p>`;
        div.querySelector('input').addEventListener('input', (e) => {
          params[c.id] = Number(e.target.value);
          rendre();
        });
        bloc.appendChild(div);
      }
      racine.appendChild(bloc);
    }
  }

  function construireBoutons(racine, liste, titre) {
    for (const s of liste) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = s.nom;
      if (titre) b.title = titre(s);
      b.addEventListener('click', () => {
        params = { ...DEFAUTS, ...s.p };
        ouvrirGroupesModifies();
        rendre();
      });
      racine.appendChild(b);
    }
  }

  function construirePrereglages() {
    construireBoutons(document.getElementById('prereglages'), PREREGLAGES);
    const bloc = document.getElementById('partis');
    if (!PARTIS.length || !bloc) return;
    bloc.hidden = false;
    document.getElementById('libelle-partis').textContent = TP.titre;
    const groupe = document.getElementById('boutons-partis');
    groupe.setAttribute('aria-label', TP.titre);
    construireBoutons(groupe, PARTIS, (s) => s.titre);
  }

  // Un curseur compte comme modifié s'il s'écarte de la référence et reste actif.
  const modifie = (c, p = params) => p[c.id] !== DEFAUTS[c.id] && !(c.actifSi && !c.actifSi(p));
  // Une configuration importée est active si tous ses réglages sont en place.
  const importActif = (s) => Object.entries(s.p).every(([k, v]) => params[k] === v);

  function ouvrirGroupesModifies() {
    for (const g of GROUPES) if (g.curseurs.some((c) => params[c.id] !== DEFAUTS[c.id])) g.bloc.open = true;
  }

  // Bascule d'une configuration importée : elle s'ajoute aux réglages en cours, ou
  // ses curseurs reviennent à la référence si elle est déjà active.
  function basculerImport(s) {
    if (importActif(s)) for (const k of Object.keys(s.p)) params[k] = DEFAUTS[k];
    else Object.assign(params, s.p);
    ouvrirGroupesModifies();
    rendre();
  }

  function construireImports() {
    if (!IMPORTS.length) return;
    const pre = document.getElementById('prereglages');
    let choix = pre.closest('.choix');
    if (!choix) {
      choix = document.createElement('div');
      choix.className = 'choix';
      pre.replaceWith(choix);
      choix.appendChild(pre);
    }
    const bloc = document.createElement('div');
    bloc.className = 'imports';
    bloc.innerHTML = `<span class="libelle-partis" title="${TT.intro}">${TT.titre}</span><div class="prereglages" id="boutons-imports" role="group" aria-label="${TT.titre}"></div>`;
    const groupe = bloc.querySelector('#boutons-imports');
    for (const s of IMPORTS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = `${s.nom} <small class="origine">${s.origines.map((o) => o.toUpperCase()).join(' · ')}</small>`;
      b.title = `${TT.origine(s.pays)}. ${Transpositions.detail(TT, s.p, P.id)}.${s.limite ? ` (${TT.limite})` : ''}`;
      b.addEventListener('click', () => basculerImport(s));
      groupe.appendChild(b);
    }
    choix.appendChild(bloc);
  }

  // Panneau des changements effectués : curseurs modifiés, regroupés par pays
  // d'origine quand ils viennent d'une configuration importée.
  function construireChangements() {
    if (!TT) return;
    const carte = document.createElement('section');
    carte.className = 'carte changements';
    carte.id = 'changements';
    carte.setAttribute('aria-live', 'polite');
    const ancre = document.getElementById('fiche-parti') || document.getElementById('tuiles');
    ancre.after(carte);
    carte.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-action]');
      if (!b) return;
      if (b.dataset.action !== 'tout') return basculerImport(IMPORTS.find((s) => s.id === b.dataset.action));
      params = { ...DEFAUTS };
      rendre();
    });
  }

  function majChangements() {
    const carte = document.getElementById('changements');
    if (!carte) return;
    const modifies = CURSEURS.filter((c) => modifie(c));
    const ligne = (c) => `<li><span class="nom">${c.nom}</span> <span class="avant">${c.f(DEFAUTS[c.id], DEFAUTS)}</span> → <b>${c.f(params[c.id], params)}</b></li>`;
    const actifs = IMPORTS.filter(importActif);
    const vus = new Set();
    const blocs = actifs.map((s) => {
      const cs = CURSEURS.filter((c) => c.id in s.p && modifie(c));
      cs.forEach((c) => vus.add(c.id));
      return `<div class="changement-pays">
        <header><h3>${TT.parPays(s.pays)} : ${s.nom}</h3><button type="button" data-action="${s.id}">${TT.retirer}</button></header>
        <ul>${cs.map(ligne).join('')}</ul>
        <p class="note">${TT.effetSeul(points(s.effet), s.annee)}${s.limite ? ` · ${TT.limite}` : ''}</p>
      </div>`;
    });
    const autres = modifies.filter((c) => !vus.has(c.id));
    if (autres.length) {
      blocs.push(`<div class="changement-pays"><header><h3>${TT.manuels} (${C.pays[P.id]})</h3></header><ul>${autres.map(ligne).join('')}</ul></div>`);
    }
    carte.innerHTML = `<header><h2>${TT.changements}</h2>${modifies.length ? `<button type="button" data-action="tout">${TT.toutRetirer}</button>` : ''}</header>`
      + (blocs.length ? blocs.join('') : `<p class="note">${TT.aucunChangement}</p>`);
  }

  // Les réglages courants correspondent-ils exactement à ce préréglage ?
  // Un curseur inactif (année de crise sans crise, par exemple) ne compte pas.
  function correspond(s) {
    const cible = { ...DEFAUTS, ...s.p };
    return CURSEURS.every((c) => params[c.id] === cible[c.id] || (c.actifSi && !c.actifSi(params) && !c.actifSi(cible)));
  }

  // Fiche d'un programme : mesures reprises, non reprises, avis, sources.
  function htmlFiche(s) {
    const liste = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;
    return `
      <header><h2>${s.titre}</h2></header>
      <p class="date-parti">${s.date}</p>
      <h3>${TP.mesures}</h3>${liste(s.mesures)}
      <h3>${TP.nonModelise}</h3>${liste(s.nonModelise)}
      <p class="avis-parti">${s.avis}</p>
      <p class="note">${TP.avertissement}</p>
      <p class="note">${TP.sources} : ${s.sources.map((x) => `<a href="${x.url}" target="_blank" rel="noopener">${x.nom}</a>`).join(' · ')}</p>`;
  }

  function majFicheParti() {
    const fiche = document.getElementById('fiche-parti');
    if (!fiche) return;
    const s = PARTIS.find(correspond);
    fiche.hidden = !s;
    if (!s) return;
    fiche.innerHTML = htmlFiche(s);
  }

  function majCurseurs() {
    for (const c of CURSEURS) {
      const div = document.getElementById('c-' + c.id);
      div.querySelector('input').value = params[c.id];
      div.querySelector('output').textContent = c.f(params[c.id], params);
      div.classList.toggle('modifie', params[c.id] !== DEFAUTS[c.id]);
      div.classList.toggle('inactif', c.actifSi ? !c.actifSi(params) : false);
    }
    for (const g of GROUPES) {
      if (g.resume) g.elementResume.textContent = g.resume(params);
      const modifies = g.curseurs.filter((c) => modifie(c)).length;
      const pastille = g.bloc.querySelector('.pastille-groupe');
      pastille.hidden = !modifies;
      pastille.textContent = modifies;
      pastille.title = C.modifies(modifies);
    }
    const boutons = document.querySelectorAll('#prereglages button');
    PREREGLAGES.forEach((s, i) => boutons[i].setAttribute('aria-pressed', correspond(s)));
    const boutonsPartis = document.querySelectorAll('#boutons-partis button');
    PARTIS.forEach((s, i) => boutonsPartis[i].setAttribute('aria-pressed', correspond(s)));
    const boutonsImports = document.querySelectorAll('#boutons-imports button');
    IMPORTS.forEach((s, i) => boutonsImports[i].setAttribute('aria-pressed', importActif(s)));
  }

  function verdict(t) {
    const debut = t[0], fin = t[t.length - 1], avant = t[t.length - 2];
    const pic = t.reduce((a, b) => (b.ratio > a.ratio ? b : a));
    const creux = t.reduce((a, b) => (b.ratio < a.ratio ? b : a));
    if (fin.ratio < debut.ratio && fin.ratio <= avant.ratio) {
      return { etat: 'bon', icone: '✓', texte: pic === debut ? C.verdict.baisseTout : C.verdict.baissePic(pct(pic.ratio), pic.annee) };
    }
    if (fin.ratio <= avant.ratio) return { etat: 'alerte', icone: '!', texte: C.verdict.stabilisee(pct(pic.ratio), pic.annee) };
    if (creux !== fin && creux !== debut) {
      return { etat: 'critique', icone: '×', texte: C.verdict.remonte(creux.annee, pct(creux.ratio), points(fin.ratio - avant.ratio), fin.annee) };
    }
    return { etat: 'critique', icone: '×', texte: C.verdict.derive(points(fin.ratio - avant.ratio), fin.annee) };
  }

  // Bandeau fixe : les chiffres clés restent visibles quand les tuiles sortent
  // de l'écran (curseurs au-dessus des résultats sur mobile, défilement).
  const bandeau = document.createElement('div');
  bandeau.className = 'bandeau';
  bandeau.setAttribute('aria-hidden', 'true'); // les tuiles annoncent déjà les résultats
  document.body.prepend(bandeau);
  // Visible quand ni la navigation du haut ni les tuiles ne sont à l'écran.
  const vus = new Map();
  const observateur = new IntersectionObserver((entrees) => {
    for (const e of entrees) vus.set(e.target, e.isIntersecting);
    const visible = ![...vus.values()].some(Boolean);
    bandeau.classList.toggle('visible', visible);
    document.body.classList.toggle('avec-bandeau', visible);
  });
  for (const el of [document.getElementById('tuiles'), document.querySelector('.barre-nav')]) observateur.observe(el);

  function majBandeau(t, v, vsTendanciel) {
    const debut = t[0], fin = t[t.length - 1];
    const cases = [
      ['ratio', C.bandeau.dette(fin.annee), `${pct(fin.ratio)} <small>${u.mots.duPib}</small>`, vsTendanciel],
      ['hab', C.bandeau.parHab, u.euros(parHab(fin.dette, fin)), u.eurosSigne(parHab(fin.dette, fin) - parHab(debut.dette, debut))],
      ['interets', C.bandeau.interets, mds(fin.interets), pct(fin.interetsPib)],
      ['solde', C.bandeau.solde, pctSigne(fin.soldePib), C.bandeau.stab(pctSigne(fin.soldeStabilisant))],
    ];
    if (!bandeau.firstChild) {
      bandeau.innerHTML = `<div class="bandeau-contenu"><span class="verdict" data-etat=""><span class="pastille"></span></span>${
        cases.map(([id]) => `<div class="bandeau-case" data-id="${id}"><span class="libelle"></span><b></b><span class="detail"></span></div>`).join('')}</div>`;
    }
    const pastille = bandeau.querySelector('.verdict');
    pastille.dataset.etat = v.etat;
    pastille.title = v.texte;
    pastille.firstChild.textContent = v.icone;
    for (const [id, libelle, valeur, detail] of cases) {
      const c = bandeau.querySelector(`[data-id="${id}"]`);
      c.querySelector('.libelle').textContent = libelle;
      const b = c.querySelector('b');
      if (b.innerHTML !== valeur) {
        b.innerHTML = valeur;
        // Petit éclair pour signaler le chiffre qui vient de bouger.
        b.classList.remove('flash');
        void b.offsetWidth;
        b.classList.add('flash');
      }
      c.querySelector('.detail').textContent = detail;
    }
  }

  function majTuiles(t) {
    const debut = t[0], fin = t[t.length - 1];
    const ref = tendanciel[tendanciel.length - 1];
    const v = verdict(t);
    const ecart = fin.ratio - ref.ratio;
    const vsTendanciel = Math.abs(ecart) < 0.05 ? C.tuiles.identique : C.tuiles.vsTendanciel(points(ecart));
    majBandeau(t, v, vsTendanciel);
    document.getElementById('tuiles').innerHTML = `
      <div class="tuile hero">
        <div class="libelle">${C.tuiles.detteEn(fin.annee)}</div>
        <div class="valeur">${pct(fin.ratio)} <span class="libelle">${u.mots.duPib}</span></div>
        <div class="detail">${C.tuiles.depuis(points(fin.ratio - debut.ratio), debut.annee, pct(debut.ratio))} · ${vsTendanciel}</div>
        <div class="verdict" data-etat="${v.etat}"><span class="pastille" aria-hidden="true">${v.icone}</span>${v.texte}</div>
      </div>
      <div class="tuile">
        <div class="libelle">${C.tuiles.encoursEn(fin.annee)}</div>
        <div class="valeur">${mds(fin.dette)}</div>
        <div class="detail">${C.tuiles.enDixAns(u.mdsSigne(fin.dette - debut.dette, 0))}</div>
      </div>
      <div class="tuile">
        <div class="libelle">${C.tuiles.parHabEn(fin.annee)}</div>
        <div class="valeur">${u.euros(parHab(fin.dette, fin))}</div>
        <div class="detail">${C.tuiles.parHabDetail(u.eurosSigne(parHab(fin.dette, fin) - parHab(debut.dette, debut)), debut.annee, u.euros(parHab(fin.interets, fin)))}</div>
      </div>
      <div class="tuile">
        <div class="libelle">${C.tuiles.chargeEn(fin.annee)}</div>
        <div class="valeur">${mds(fin.interets)}</div>
        <div class="detail">${C.tuiles.pibContre(pct(fin.interetsPib), pct(debut.interetsPib), debut.annee)}</div>
      </div>
      <div class="tuile">
        <div class="libelle">${C.tuiles.soldeEn(fin.annee)}</div>
        <div class="valeur">${pctSigne(fin.soldePib)}</div>
        <div class="detail">${C.tuiles.soldeStab(pctSigne(fin.soldeStabilisant), !P.horsUE)}</div>
      </div>`;
  }

  const css = (nom) => `var(--${nom})`;
  const legende = (id, items) => {
    document.getElementById(id).innerHTML = items.map(([nom, couleur]) => `<span><i style="background:${css(couleur)}"></i>${nom}</span>`).join('');
  };
  // Une décimale sur l'axe seulement quand le pas de graduation n'est pas entier.
  const dec = (v) => (Number.isInteger(v) ? 0 : 1);

  // Courbe du ratio de dette : scénario contre tendanciel (vue détaillée et vue simple).
  function optionsRatio(t) {
    const identique = t.every((a, i) => Math.abs(a.ratio - tendanciel[i].ratio) < 1e-9);
    const mesure = { x: 2025, y: COMPTES_2025.ratio };
    return {
      description: C.graph.descRatio(C.pays[P.id]),
      format: (v) => pct(v), formatAxe: (v) => pct(v, dec(v)),
      series: [
        { nom: C.legende.tendanciel, couleur: css('reference'), etiquette: !identique, points: [mesure, ...tendanciel.map((a) => ({ x: a.annee, y: a.ratio }))] },
        { nom: C.legende.scenario, couleur: css('serie-1'), points: [mesure, ...t.map((a) => ({ x: a.annee, y: a.ratio }))] },
      ],
    };
  }

  function majGraphiques(t) {
    Graphiques.courbes(document.getElementById('g-ratio'), optionsRatio(t));
    legende('legende-ratio', [[C.legende.scenario, 'serie-1'], [C.legende.tendanciel, 'reference']]);

    const projete = t.slice(1);
    Graphiques.courbes(document.getElementById('g-solde'), {
      hauteur: 260,
      description: C.graph.descSolde,
      format: (v) => pctSigne(v), formatAxe: (v) => pctSigne(v, dec(v)),
      series: [
        { nom: C.legende.soldeStabilisant, couleur: css('serie-2'), points: projete.map((a) => ({ x: a.annee, y: a.soldeStabilisant })) },
        { nom: C.legende.soldePublic, couleur: css('serie-1'), points: projete.map((a) => ({ x: a.annee, y: a.soldePib })) },
      ],
    });
    legende('legende-solde', [[C.legende.soldePublic, 'serie-1'], [C.legende.soldeStabilisant, 'serie-2']]);

    Graphiques.colonnes(document.getElementById('g-interets'), {
      description: C.graph.descInterets,
      couleur: css('serie-1'), format: (v) => fmt(v, 0), formatAxe: (v) => fmt(v, dec(v)),
      points: t.map((a) => ({
        x: a.annee, y: a.interets,
        detail: `<div><span>${C.graph.interets}</span><span>${mds(a.interets)}</span></div>
          <div><span>${C.graph.enPctPib}</span><span>${pct(a.interetsPib)}</span></div>
          <div><span>${C.graph.parHab}</span><span>${u.euros(parHab(a.interets, a))}</span></div>
          <div><span>${C.graph.tauxMoyen}</span><span>${pct(a.tauxMoyen, 2)}</span></div>`,
      })),
    });
    const fin = t[t.length - 1];
    document.getElementById('note-interets').textContent =
      C.graph.noteInterets(pct(t[0].tauxMoyen, 2), t[0].annee, pct(fin.tauxMoyen, 2), fin.annee);
  }

  function majPostes(t) {
    const debut = t[0], fin = t[t.length - 1];
    const part = (a, id) => (a.postes[id] / a.pib) * 100;
    const max = Math.max(...H.postes.flatMap((q) => [part(debut, q.id), part(fin, q.id)]));
    const lignes = H.postes.map((q) => {
      const avant = part(debut, q.id), apres = part(fin, q.id);
      return `
        <div class="poste">
          <span class="nom">${L.postes[q.id].nom}</span>
          <span class="piste" title="${debut.annee} : ${pct(avant)}">
            <span class="barre" style="width:${(apres / max) * 100}%"></span>
            <span class="repere-depart" style="left:${(avant / max) * 100}%"></span>
          </span>
          <span class="chiffres"><b>${pct(apres)}</b> ${signe(apres - avant)} ${u.mots.point} · ${mds(fin.postes[q.id])} · ${u.euros(parHab(fin.postes[q.id], fin))}${u.mots.parHab}</span>
        </div>`;
    }).join('');
    const reste = fin.nonVentile;
    document.getElementById('postes').innerHTML = lignes + (Math.abs(reste) < 0.5 ? '' :
      `<p class="note">${L.nonVentile(u.mdsSigne(reste, 0), fin.annee)}</p>`);
  }

  function majTableau(t) {
    const lignes = t.map((a, i) => `
      <tr${i ? '' : ' class="depart"'}>
        <td>${a.annee}${i ? '' : ` (${C.tableau.depart})`}</td>
        <td>${fmt(a.pib, 0)}</td>
        <td>${a.croissanceNominale === null ? '–' : pct(a.croissanceNominale)}</td>
        <td>${fmt(a.recettes, 0)}</td>
        <td>${fmt(a.depensesPrimaires, 0)}</td>
        <td>${pctSigne(a.soldePrimairePib)}</td>
        <td>${fmt(a.interets, 0)}</td>
        <td>${pct(a.tauxMoyen, 2)}</td>
        <td>${pctSigne(a.soldePib)}</td>
        <td>${a.soldeStabilisant === null ? '–' : pctSigne(a.soldeStabilisant)}</td>
        <td>${fmt(a.dette, 0)}</td>
        <td>${pct(a.ratio)}</td>
        <td>${fmt(parHab(a.dette, a), 0)}</td>
        <td>${fmt(parHab(a.interets, a), 0)}</td>
      </tr>`).join('');
    document.getElementById('tableau').innerHTML = `
      <thead><tr>${C.tableau.entetes.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${lignes}</tbody>`;
  }

  function construireTextes() {
    document.getElementById('methode').innerHTML = L.methode(pointDeDepart());
    const traduire = (v) => (v && typeof v === 'object' ? v[code] || v.fr : v);
    document.getElementById('sources').innerHTML = P.sources.map((s) => `
      <li><a href="${s.url}" target="_blank" rel="noopener">${traduire(s.nom)}</a><br>${traduire(s.chiffre)}
        <div class="usage">${C.usage} ${traduire(s.usage)}</div></li>`).join('');
  }

  // Vue simple : une carte par scénario (préréglages, partis, configurations d'autres
  // pays), avec son résultat en fin d'horizon ; la carte qui correspond aux réglages
  // courants se déplie avec le graphique, trois chiffres et la fiche du parti.
  const SV = C.simple;
  const ENTREES_CARTES = [...VueSimple.entrees(P, L, TP),
    ...IMPORTS.map((s) => ({ id: s.id, nom: s.nom, groupe: 'imports', p: s.p }))];
  const CARTES = VueSimple.cartes(M, ENTREES_CARTES);
  const cleCarte = (c) => `${c.groupe}:${c.id}`;
  // Une seule carte est dépliée : la première dont les réglages sont exactement ceux en
  // place (préréglages, puis partis, puis configurations d'autres pays). Sans correspondance,
  // une carte « Vos réglages » prend la place, pour les liens de partage et les mélanges.
  const ORDRE_GROUPES = ['scenarios', 'partis', 'imports'];
  let cleActive = null;
  const carteActive = (c) => cleCarte(c) === cleActive;
  let derniere = null;

  function choisirCarte(cle) {
    const c = CARTES.find((x) => cleCarte(x) === cle);
    if (!c) return;
    if (c.groupe === 'imports') basculerImport(IMPORTS.find((s) => s.id === c.id));
    else {
      params = { ...DEFAUTS, ...c.p };
      ouvrirGroupesModifies();
      rendre();
    }
    // La carte dépliée avant celle-ci se replie : on garde la carte touchée à l'écran.
    const el = document.querySelector(`#vue-simple [data-carte="${cle}"]`);
    if (el) el.scrollIntoView({ block: 'nearest' });
  }

  function construireVueSimple() {
    const racine = document.createElement('section');
    racine.id = 'vue-simple';
    racine.className = 'vue-simple';
    document.querySelector('main').prepend(racine);
    racine.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-carte]');
      if (b) return choisirCarte(b.dataset.carte);
      const a = e.target.closest('button[data-action]');
      if (!a) return;
      ouvrirGroupesModifies();
      choisirVue('detail', a.dataset.action === 'affiner' ? 'curseurs' : 'tuiles');
    });
    // Le graphique de la carte choisie suit la largeur disponible.
    let largeur = 0;
    new ResizeObserver(() => {
      if (racine.clientWidth === largeur) return;
      largeur = racine.clientWidth;
      if (derniere) majVueSimple(derniere);
    }).observe(racine);
  }

  // Téléphone : la liste des pays se replie derrière un bouton (CSS sous 700 px).
  function compacterNavigation() {
    const nav = document.querySelector('nav.pays');
    if (!nav) return;
    nav.id = 'nav-pays';
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'menu-pays';
    bouton.setAttribute('aria-controls', 'nav-pays');
    bouton.setAttribute('aria-expanded', 'false');
    bouton.textContent = `${SV.paysMenu} · ${C.pays[P.id]} ▾`;
    bouton.addEventListener('click', () => {
      const ouvert = nav.classList.toggle('ouvert');
      bouton.setAttribute('aria-expanded', ouvert);
    });
    nav.before(bouton);
  }

  // Téléphone, vue détaillée : une section à la fois, choisie par onglet (CSS sous 700 px).
  const ONGLETS = {
    reglages: () => [document.getElementById('curseurs'), document.getElementById('changements')],
    graphiques: () => [document.getElementById('g-ratio').closest('.carte'), document.querySelector('.duo')],
    postes: () => [document.getElementById('postes').closest('.carte')],
    tableau: () => [document.getElementById('tableau').closest('.carte')],
    methode: () => [document.getElementById('methode').closest('.carte'), document.getElementById('sources').closest('.carte')],
  };

  function choisirOnglet(cle) {
    for (const [k, elements] of Object.entries(ONGLETS)) {
      for (const e of elements()) if (e) e.classList.toggle('actif', k === cle);
    }
    for (const b of document.querySelectorAll('.onglets button')) b.setAttribute('aria-selected', b.dataset.tab === cle);
    // Les graphiques d'un onglet masqué n'ont pas pris la largeur de la page : on les redessine.
    rendre();
  }

  function construireOnglets() {
    for (const [k, elements] of Object.entries(ONGLETS)) for (const e of elements()) if (e) e.dataset.onglet = k;
    const barre = document.createElement('div');
    barre.className = 'onglets';
    barre.setAttribute('role', 'tablist');
    barre.innerHTML = Object.keys(ONGLETS).map((k) => `<button type="button" role="tab" data-tab="${k}">${SV.onglets[k]}</button>`).join('');
    barre.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-tab]');
      if (b) choisirOnglet(b.dataset.tab);
    });
    document.querySelector('.bascule').after(barre);
    choisirOnglet('reglages');
  }

  // Bascule Simple / Détaillé : choix mémorisé, applicable à toute la page par body[data-vue].
  function lireVue() {
    let stockee = null;
    try { stockee = localStorage.getItem('vue'); } catch { /* stockage indisponible */ }
    return VueSimple.vueInitiale(stockee, window.innerWidth);
  }

  function choisirVue(v, defiler) {
    document.body.dataset.vue = v;
    try { localStorage.setItem('vue', v); } catch { /* stockage indisponible */ }
    for (const b of document.querySelectorAll('.bascule button')) b.setAttribute('aria-pressed', b.dataset.vue === v);
    // Les graphiques masqués n'ont pas pris la largeur de la page : on les redessine.
    // Les curseurs ne sont visibles sur téléphone que dans l'onglet Réglages.
    if (defiler === 'curseurs') choisirOnglet('reglages');
    else rendre();
    if (defiler) {
      const cible = document.getElementById(defiler);
      cible.scrollIntoView({ block: 'start' });
      cible.setAttribute('tabindex', '-1');
      cible.focus({ preventScroll: true });
    }
  }

  function construireBascule() {
    const bascule = document.createElement('div');
    bascule.className = 'bascule';
    bascule.setAttribute('role', 'group');
    bascule.setAttribute('aria-label', SV.bascule.aria);
    bascule.innerHTML = ['simple', 'detail'].map((v) => `<button type="button" data-vue="${v}">${SV.bascule[v]}</button>`).join('');
    bascule.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-vue]');
      if (b) choisirVue(b.dataset.vue);
    });
    document.querySelector('.barre-nav').after(bascule);
    document.body.dataset.vue = lireVue();
    for (const b of bascule.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.vue === document.body.dataset.vue);
  }

  function htmlCarte(c) {
    const actif = carteActive(c);
    const b = VueSimple.barre(c, c.groupe === 'perso' ? [...CARTES, c] : CARTES);
    const sens = Math.abs(c.ecart) < 0.05 ? '' : c.ecart < 0 ? 'baisse' : 'hausse';
    const sous = c.tendanciel ? SV.carte.tendanciel : SV.carte.ecart(points(c.ecart));
    const detail = actif ? `
      <div class="carte-detail">
        <div class="graphique" id="vs-graphique"></div>
        <div class="trois-chiffres">
          <div><span class="libelle">${SV.chiffres.dette}</span><b>${mds(derniere[derniere.length - 1].dette)}</b></div>
          <div><span class="libelle">${SV.chiffres.interets}</span><b>${mds(derniere[derniere.length - 1].interets)}</b></div>
          <div><span class="libelle">${SV.chiffres.deficit}</span><b>${pctSigne(derniere[derniere.length - 1].soldePib)}</b></div>
        </div>
        <div class="actions-carte">
          <button type="button" class="principal" data-action="affiner">${SV.actions.affiner}</button>
          <button type="button" data-action="detail">${SV.actions.detail}</button>
        </div>
        ${c.groupe === 'partis' ? `<div class="fiche-parti">${htmlFiche(PARTIS.find((s) => s.id === c.id))}</div>` : ''}
      </div>` : '';
    return `
      <div class="carte-bloc">
        <button type="button" class="carte-scenario" data-carte="${cleCarte(c)}" aria-pressed="${actif}">
          <span class="cs-tete"><span class="cs-nom">${c.nom}</span><span class="cs-ratio">${pct(c.ratio)}</span></span>
          <span class="cs-ecart" data-sens="${sens}">${sous}</span>
          <span class="cs-barre" aria-hidden="true"><i style="width:${b.largeur.toFixed(1)}%"></i><b style="left:${b.repere.toFixed(1)}%"></b></span>
        </button>${detail}
      </div>`;
  }

  function majVueSimple(t) {
    derniere = t;
    const racine = document.getElementById('vue-simple');
    if (!racine) return;
    const ref = tendanciel[tendanciel.length - 1];
    const fin = t[t.length - 1];
    const exacte = ORDRE_GROUPES.flatMap((g) => CARTES.filter((c) => c.groupe === g)).find(correspond);
    const perso = exacte ? null : { id: 'perso', nom: SV.personnalise, groupe: 'perso', p: {}, ratio: fin.ratio, ecart: fin.ratio - ref.ratio, tendanciel: false };
    cleActive = cleCarte(exacte || perso);
    // Le rendu remplace tout le contenu : le focus clavier revient sur le même bouton.
    const ancien = racine.contains(document.activeElement) ? document.activeElement : null;
    const refocus = ancien && (ancien.dataset.carte ? `[data-carte="${ancien.dataset.carte}"]` : ancien.dataset.action ? `[data-action="${ancien.dataset.action}"]` : null);
    const groupe = (g, titre) => {
      const liste = CARTES.filter((c) => c.groupe === g);
      return liste.length ? `<h3>${titre}</h3><div class="cartes-liste" role="group" aria-label="${titre}">${liste.map(htmlCarte).join('')}</div>` : '';
    };
    const autres = CARTES.some((c) => c.groupe === 'imports');
    racine.innerHTML = `
      <h2>${SV.titre(C.pays[P.id], ref.annee)}</h2>
      <p class="intro-simple">${SV.intro(pct(tendanciel[0].ratio), tendanciel[0].annee, pct(ref.ratio), ref.annee)}</p>
      <div class="cartes" role="group" aria-label="${SV.choisir}">
        ${perso ? `<div class="cartes-liste">${htmlCarte(perso)}</div>` : ''}
        ${groupe('scenarios', SV.scenarios)}
        ${groupe('partis', SV.partis)}
        ${autres ? `<details class="cartes-autres"${CARTES.some((c) => c.groupe === 'imports' && carteActive(c)) ? ' open' : ''}><summary>${SV.autresPays}</summary><div class="cartes-liste">${CARTES.filter((c) => c.groupe === 'imports').map(htmlCarte).join('')}</div></details>` : ''}
      </div>
      <p class="note">${SV.carte.repereBarre(pct(ref.ratio))}</p>
      <p class="note">${SV.avertissement}</p>`;
    const g = document.getElementById('vs-graphique');
    if (g) Graphiques.courbes(g, optionsRatio(t));
    const suivant = refocus && racine.querySelector(refocus);
    if (suivant) suivant.focus({ preventScroll: true });
  }

  function rendre() {
    const t = [pointDeDepart(), ...simuler(params)];
    majCurseurs();
    majFicheParti();
    majChangements();
    majVueSimple(t);
    majTuiles(t);
    majGraphiques(t);
    majPostes(t);
    majTableau(t);
    ecrireAdresse();
  }

  construireCurseurs();
  construirePrereglages();
  construireImports();
  construireChangements();
  construireVueSimple();
  construireBascule();
  compacterNavigation();
  construireOnglets();
  construireTextes();
  rendre();
  new ResizeObserver(() => majGraphiques([pointDeDepart(), ...simuler(params)])).observe(document.getElementById('g-ratio'));
  window.addEventListener('hashchange', () => { params = lireAdresse(); rendre(); });
})();
