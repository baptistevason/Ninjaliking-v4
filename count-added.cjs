const { execSync } = require('child_process');

function dataAt(rev) {
  const src = execSync(`git show ${rev}:ninja-linking-script.js`, {
    cwd: '/workspace/Ninjaliking-v4', maxBuffer: 50 * 1024 * 1024
  }).toString();
  const m = src.match(/const footprintsData = (\{[\s\S]*?\n\});/);
  return eval('(' + m[1] + ')');
}

const revs = [
  ['e4342f2', 'avant tout'],
  ['eee2e86', 'commit 1 (PR #1)'],
  ['e0c2401', 'commit 2 (actuel)'],
];

const snap = {};
for (const [rev, label] of revs) {
  const d = dataAt(rev);
  const total = Object.values(d).reduce((a, v) => a + v.length, 0);
  snap[rev] = { d, total, cats: Object.keys(d).length };
  console.log(`${label.padEnd(22)} ${rev}  categories=${Object.keys(d).length}  footprints=${total}`);
}

const A = snap['e4342f2'].d, B = snap['eee2e86'].d, C = snap['e0c2401'].d;
const all = new Set([...Object.keys(A), ...Object.keys(B), ...Object.keys(C)]);

console.log('\n--- détail par catégorie (avant -> commit1 -> commit2)');
let t1 = 0, t2 = 0;
for (const k of all) {
  const a = (A[k] || []).length, b = (B[k] || []).length, c = (C[k] || []).length;
  if (a === b && b === c) continue;
  t1 += b - a; t2 += c - b;
  console.log(`${k.padEnd(26)} ${String(a).padStart(3)} -> ${String(b).padStart(3)} -> ${String(c).padStart(3)}   (+${b - a} / +${c - b})`);
}
console.log(`\nAjoutés commit 1 : +${t1}`);
console.log(`Ajoutés commit 2 : +${t2}`);
console.log(`TOTAL ajouté      : +${t1 + t2}  (${snap['e4342f2'].total} -> ${snap['e0c2401'].total})`);
