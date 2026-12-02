// Reproduit l'erreur reelle renvoyee par Supabase et verifie le detecteur
function isMissingColumn(error, column) {
  if (!error) return false;
  const msg = [error.message, error.details, error.hint]
    .filter(Boolean).join(' ').toLowerCase();
  return msg.includes(column.toLowerCase()) &&
         /column|colonne|schema cache|does not exist|n'existe pas/.test(msg);
}

const realError = {
  code: '42703',
  details: null,
  hint: null,
  message: 'column sites.objectif does not exist'
};

const tests = [
  ['erreur reelle Supabase 42703', realError, 'objectif', true],
  ['erreur sur une autre colonne', realError, 'budget', false],
  ['erreur sans rapport (RLS)', { message: 'new row violates row-level security policy' }, 'objectif', false],
  ['erreur de contrainte unique', { message: 'duplicate key value violates unique constraint "sites_url_key"' }, 'objectif', false],
  ['null', null, 'objectif', false],
];

let fail = 0;
for (const [label, err, col, expected] of tests) {
  const got = isMissingColumn(err, col);
  const pass = got === expected;
  if (!pass) fail++;
  console.log((pass ? 'OK  ' : 'FAIL') + '  ' + label + ' -> ' + got);
}
console.log('\n' + (fail === 0 ? 'REPLI FIABLE' : fail + ' ECHEC(S)'));
process.exit(fail === 0 ? 0 : 1);
