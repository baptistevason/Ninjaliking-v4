const fs = require('fs');

const html = fs.readFileSync('index.html', 'utf8');
const js = fs.readFileSync('ninja-linking-script.js', 'utf8');
let fail = 0;
function ok(label, cond, extra) {
  console.log((cond ? 'OK  ' : 'FAIL') + '  ' + label + (extra ? '   ' + extra : ''));
  if (!cond) fail++;
}

// 1. Liste deroulante dans la modale d'ajout
const addSel = html.match(/<select id="spotObjective">([\s\S]*?)<\/select>/);
ok('modale Ajouter : #spotObjective existe', !!addSel);
if (addSel) {
  const opts = [...addSel[1].matchAll(/value="([^"]+)"/g)].map(m => m[1]);
  ok('  options = SEO / E-Réputation / GEO', JSON.stringify(opts) === JSON.stringify(['SEO','E-Réputation','GEO']), opts.join(' | '));
}

// 2. Liste deroulante dans la modale d'edition
const editSel = html.match(/<select id="editSpotObjective">([\s\S]*?)<\/select>/);
ok('modale Modifier : #editSpotObjective existe', !!editSel);
if (editSel) {
  const opts = [...editSel[1].matchAll(/value="([^"]+)"/g)].map(m => m[1]);
  ok('  options = SEO / E-Réputation / GEO', JSON.stringify(opts) === JSON.stringify(['SEO','E-Réputation','GEO']), opts.join(' | '));
}

// 3. Objectif GEO dispo partout (2 projets + 2 spots + 1 catalogue)
const geoCount = (html.match(/<option value="GEO">GEO<\/option>/g) || []).length;
ok('GEO propose dans les 5 selects', geoCount === 5, geoCount + ' occurrences');
for (const id of ['projectObjective', 'editProjectObjective', 'spotObjective', 'editSpotObjective', 'siteObjective']) {
  const m = html.match(new RegExp(`<select id="${id}"[^>]*>([\\s\\S]*?)</select>`));
  ok('  ' + id + ' propose GEO', !!m && /value="GEO"/.test(m[1]));
}

// 4. En-tete du tableau
const thead = html.match(/<table class="project-spots-table" id="projectSpotsTable">[\s\S]*?<\/thead>/)[0];
const ths = [...thead.matchAll(/<th[\s>][^>]*>/g)].map(m => m[0]);
ok('en-tete : 13 colonnes', ths.length === 13, ths.length + '');
ok('colonne OBJECTIF presente', /data-sort="objectif"/.test(thead));
const sorts = [...thead.matchAll(/data-sort="([^"]+)"/g)].map(m => m[1]);
ok('data-sort uniques', new Set(sorts).size === sorts.length, sorts.join(', '));

// 5. Ligne generee : nombre de <td>
const render = js.match(/function renderProjectSpots\(\)[\s\S]*?\n\}/)[0];
const body = render.slice(render.indexOf('row.innerHTML'), render.indexOf('tbody.appendChild(row)'));
const tds = (body.match(/<td[\s>]/g) || []).length;
ok('ligne de spot : 13 cellules', tds === 13, tds + '');
ok('cellule objectif branchee', /\$\{renderSpotObjectif\(spot\.objectif\)\}/.test(body));
ok('colspan vide = 13', /colspan="13"/.test(js));

// 6. Sauvegarde / edition
ok('saveNewSpot lit #spotObjective', /const objectif = document\.getElementById\('spotObjective'\)\.value/.test(js));
ok('newSpot stocke objectif', /type: type,\s*\n\s*objectif: objectif,/.test(js));
ok('editProjectSpot pre-remplit', /'editSpotObjective'\)\.value = spot\.objectif \|\| 'SEO'/.test(js));
ok('saveEditedSpot persiste objectif', /const objectif = form\.editSpotObjective\.value/.test(js));
ok('openAddSpotModal pre-remplit depuis le projet', /objectifSelect\.value = \(project && project\.objective\) \|\| 'SEO'/.test(js));

// 7. Export Excel
ok('export : colonne Objectif', /'Objectif': spot\.objectif \|\| 'SEO'/.test(js));
ok('export : largeur de colonne ajoutee', /\/\/ Objectif/.test(js));

// 8. Calcul de la classe CSS (logique pure, recopiee du fichier)
function getObjectifClass(objectif) {
  const v = String(objectif || 'SEO').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
  return 'spot-objectif-' + (v || 'seo');
}
ok('classe SEO', getObjectifClass('SEO') === 'spot-objectif-seo', getObjectifClass('SEO'));
ok('classe E-Réputation', getObjectifClass('E-Réputation') === 'spot-objectif-ereputation', getObjectifClass('E-Réputation'));
ok('classe GEO', getObjectifClass('GEO') === 'spot-objectif-geo', getObjectifClass('GEO'));
ok('classe par defaut (ancien spot sans champ)', getObjectifClass(undefined) === 'spot-objectif-seo');

// 9. Les 3 classes existent en CSS
const css = fs.readFileSync('ninja-linking-styles.css', 'utf8');
for (const c of ['spot-objectif-badge', 'spot-objectif-seo', 'spot-objectif-ereputation', 'spot-objectif-geo']) {
  ok('CSS .' + c, css.includes('.' + c));
}

// 10. Tri : index calcule depuis l'en-tete
ok('getSpotColumnIndex dynamique', /headers\[i\]\.dataset\.sort === column/.test(js));

// 11. Import Excel : colonne Objectif optionnelle + normalisation
ok('import lit la colonne Objectif', /objectif: normalizeObjectif\(row\[headers\.indexOf\('Objectif'\)\]\)/.test(js));
function normalizeObjectif(value) {
  const v = String(value || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').trim();
  if (/^(geo|aeo|llm|generative)/.test(v)) return 'GEO';
  if (/^(e[\s-]?reputation|reputation)/.test(v)) return 'E-Réputation';
  return 'SEO';
}
ok('normalise "SEO"', normalizeObjectif('SEO') === 'SEO');
ok('normalise "Référencement"', normalizeObjectif('Référencement') === 'SEO');
ok('normalise "E-Réputation"', normalizeObjectif('E-Réputation') === 'E-Réputation');
ok('normalise "e reputation"', normalizeObjectif('e reputation') === 'E-Réputation');
ok('normalise "GEO"', normalizeObjectif('GEO') === 'GEO');
ok('normalise "AEO"', normalizeObjectif('AEO') === 'GEO');
ok('normalise vide', normalizeObjectif('') === 'SEO');
ok('normalise inconnu', normalizeObjectif('autre chose') === 'SEO');

console.log('\n' + (fail === 0 ? 'TOUT PASSE' : fail + ' ECHEC(S)'));
process.exit(fail === 0 ? 0 : 1);
