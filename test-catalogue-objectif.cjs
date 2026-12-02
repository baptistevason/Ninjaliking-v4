const fs = require('fs');

const html = fs.readFileSync('index.html', 'utf8');
const js = fs.readFileSync('ninja-linking-script.js', 'utf8');
const svc = fs.readFileSync('supabase-service.js', 'utf8');
let fail = 0;
const ok = (l, c, x) => { console.log((c ? 'OK  ' : 'FAIL') + '  ' + l + (x ? '   ' + x : '')); if (!c) fail++; };

// 1. Formulaire catalogue
const sel = html.match(/<select id="siteObjective">([\s\S]*?)<\/select>/);
ok('formulaire catalogue : #siteObjective', !!sel);
if (sel) {
  const opts = [...sel[1].matchAll(/value="([^"]+)"/g)].map(m => m[1]);
  ok('  options SEO / E-Réputation / GEO',
     JSON.stringify(opts) === JSON.stringify(['SEO','E-Réputation','GEO']), opts.join(' | '));
}

// 2. Tableau du catalogue
const thead = html.match(/<table class="catalog-table" id="catalogTable">[\s\S]*?<\/thead>/)[0];
const ths = [...thead.matchAll(/<th[\s>][^>]*>/g)];
ok('catalogue : 11 colonnes', ths.length === 11, ths.length + '');
ok('colonne OBJECTIF presente', /data-sort="objectif"/.test(thead));

const render = js.match(/function renderSites\(\)[\s\S]*?\n\}/)[0];
const body = render.slice(render.indexOf('row.innerHTML'), render.indexOf('tbody.appendChild(row)'));
const tds = (body.match(/<td[\s>]/g) || []).length;
ok('ligne catalogue : 11 cellules', tds === 11, tds + '');
ok('cellule objectif branchee', /site\.objectif \? renderSpotObjectif\(site\.objectif\)/.test(body));
ok('colspan vide = 11', (js.match(/colspan="11"/g) || []).length === 2);

// 3. Enregistrement
ok('saveSite lit #siteObjective', /const objectif = document\.getElementById\('siteObjective'\)\.value/.test(js));
ok('siteData contient objectif', /const siteData = \{\s*url,\s*type,\s*objectif,/.test(js));
ok('edition pre-remplit objectif', /'siteObjective'\)\.value = site\.objectif \|\| 'SEO'/.test(js));

// 4. Service Supabase
ok('saveSite envoie objectif', /objectif: site\.objectif \|\| null/.test(svc));
ok('repli si colonne absente', /_isMissingColumn\(error, 'objectif'\)/.test(svc));
ok('_isMissingColumn defini', /_isMissingColumn\(error, column\)/.test(svc));
ok('saveSites (import) envoie objectif', /sitesData\.map\(\(\{ objectif, \.\.\.rest \}\) => rest\)/.test(svc));

// 5. Migration SQL
const sql = fs.readFileSync('add-objectif-sites-column.sql', 'utf8');
ok('migration : ALTER TABLE sites', /ALTER TABLE sites[\s\S]*ADD COLUMN IF NOT EXISTS objectif/.test(sql));
ok('migration : contrainte CHECK', /CHECK \(objectif IN \('SEO', 'E-Réputation', 'GEO'\)/.test(sql));
ok('migration : idempotente (IF NOT EXISTS sur la contrainte)', /pg_constraint WHERE conname/.test(sql));

// 6. Import / export
ok('import CSV accepte Objectif', /'Follow', 'Objectif'\]/.test(js));
ok('import CSV lit la colonne', /objectifIdx = headers\.findIndex/.test(js));
ok('import Excel lit la colonne', /const objectifIdx = headers\.findIndex\(h => h\.toLowerCase\(\) === 'objectif'\)/.test(js));
ok('export Excel : colonne H', /H1: \{ v: 'Objectif'/.test(js) && /`H\$\{row\}`/.test(js));
ok('modele CSV contient Objectif', /Trust Flow,TTF,Follow,Objectif/.test(js));

// 7. Propagation catalogue -> projet
ok('ajout au projet herite de objectif', /objectif: site\.objectif \|\| project\.objective \|\| 'SEO'/.test(js));

// 8. Tri robuste
ok('getColumnIndex dynamique', /headers\[i\]\.dataset\.sort === column/.test(js) &&
   /#catalogTable thead th/.test(js));

console.log('\n' + (fail === 0 ? 'TOUT PASSE' : fail + ' ECHEC(S)'));
process.exit(fail === 0 ? 0 : 1);
