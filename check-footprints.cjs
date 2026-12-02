const fs = require('fs');
const src = fs.readFileSync('ninja-linking-script.js', 'utf8');
const m = src.match(/const footprintsData = (\{[\s\S]*?\n\});/);
const obj = eval('(' + m[1] + ')');
let total = 0;
for (const [k, v] of Object.entries(obj)) {
  total += v.length;
  console.log(k.padEnd(24), v.length);
}
console.log('---');
console.log('categories:', Object.keys(obj).length, '| footprints:', total);

// vérifie que chaque carte de l'index a bien une clé correspondante
const html = fs.readFileSync('index.html', 'utf8');
const cards = [...html.matchAll(/data-category="([^"]+)"/g)].map(x => x[1]);
const missing = cards.filter(c => !(c in obj));
const orphans = Object.keys(obj).filter(k => !cards.includes(k));
console.log('cartes index.html:', cards.length);
console.log('cartes sans données:', missing.length ? missing : 'aucune');
console.log('clés sans carte:', orphans.length ? orphans : 'aucune');
