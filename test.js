// Runs the puzzle engine from index.html and checks every case has exactly one solution.
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const js = html.match(/<script>([\s\S]*)<\/script>/)[1].split('/* ============ App state / UI')[0];
const { generatePuzzle, countSolutions, allAssignments } =
  new Function(js + '; return { generatePuzzle, countSolutions, allAssignments };')();
const all = allAssignments();
const seeds = [];
for (let i = 0; i < 300; i++) seeds.push('practice-' + Math.random().toString(36).slice(2));
for (let i = 0; i < 365; i++) {
  const d = new Date(2027, 0, 1 + i);
  seeds.push(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
}
let bad = 0, min = 99, max = 0;
for (const s of seeds) {
  const p = generatePuzzle(s), q = generatePuzzle(s);
  const same = JSON.stringify(p.clues.map(c => c.text)) === JSON.stringify(q.clues.map(c => c.text));
  if (countSolutions(p.clues, all) !== 1 || !p.clues.every(c => c.check(p.solution)) || !same) { bad++; console.log('FAIL', s); }
  min = Math.min(min, p.clues.length); max = Math.max(max, p.clues.length);
}
console.log(`${seeds.length} cases, ${bad} failures, ${min} to ${max} clues`);
process.exit(bad ? 1 : 0);
