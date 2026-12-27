// Runs the puzzle engine from index.html and checks every case has exactly one solution.
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const js = html.match(/<script>([\s\S]*)<\/script>/)[1].split('/* ============ App state / UI')[0];
const { generatePuzzle, countSolutions, allAssignments, QUICK_TYPES, CLASSICS, quickTypeFor, dailyQuick, quickIsRight, sylMust, mulberry32, hashStr } =
  new Function(js + '; return { generatePuzzle, countSolutions, allAssignments, QUICK_TYPES, CLASSICS, quickTypeFor, dailyQuick, quickIsRight, sylMust, mulberry32, hashStr };')();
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

// Quick Questions: solve each one a second way and compare.
const again = {
  'Worst Luck': ({ goal, counts }) => {
    // Largest unlucky handful, found by trying every handful, plus one.
    let worst = 0;
    const go = (i, got) => {
      if (i === counts.length) {
        const won = goal === 'pair' ? got.some((g) => g > 1) : goal === 'color' ? got[0] > 1 : got.every((g) => g > 0);
        if (!won) worst = Math.max(worst, got.reduce((a, b) => a + b, 0));
        return;
      }
      for (let g = 0; g <= counts[i]; g++) go(i + 1, got.concat(g));
    };
    go(0, []);
    return worst + 1;
  },
  'Two Buckets': ({ A, B, T }) => {
    const go = (a, b, left) => {
      if (a === T || b === T) return true;
      if (!left) return false;
      const x = Math.min(a, B - b), y = Math.min(b, A - a);
      return go(A, b, left - 1) || go(a, B, left - 1) || go(0, b, left - 1) || go(a, 0, left - 1) || go(a - x, b + x, left - 1) || go(a + y, b - y, left - 1);
    };
    let n = 0; while (!go(0, 0, n)) n++; return n;
  },
  'What Comes Next': ({ s }) => s[6],
  'The Balance Scale': ({ n }) => { let w = 0, p = 1; while (p < n) { p *= 3; w++; } return w; },
  'The Night Bridge': ({ times: [a, b, c, d] }) => Math.min(a + 3 * b + d, 2 * a + b + c + d),
  'The Climb': ({ up, slip, depth }) => { let h = 0, d = 0; for (;;) { d++; h += up; if (h >= depth) return d; h -= slip; } },
  'Count Them Up': ({ v, n, h }) => {
    if (v === 'knockout') { let m = 0; for (let p = n; p > 1; p = Math.ceil(p / 2)) m += Math.floor(p / 2); return m; }
    let c = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) c++;
    return v === 'shake' ? c : c === h ? n : -1;
  },
};
const holds = {
  'Truth and Lies': (d) => d.fits === 1,
  'Finishing Order': (d) => d.fits === 1 && d.clues.every((c) => c.ok(d.real)),
  'Crack the Lock': (d, q) => d.fits === 1 && /^\d{3}$/.test(q.answer),
  'How Old': ({ k, m, t, x }) => k * x + t === m * (x + t),
  'Must Be True': (d) => sylMust(d.p, d.c) && d.wrong.length === 3 && d.wrong.every((c) => !sylMust(d.p, c)),
  'Day by Day': (d, q) => {
    const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    let day = d.given; for (let i = 0; i < 70 - d.off; i++) day = (day + 1) % 7; // step from the given day to today
    for (let i = 0; i < d.n; i++) day = (day + (d.back ? 6 : 1)) % 7;
    return names[day] === q.answer;
  },
  'The Classics': () => true,
};
let qBad = 0, qCount = 0;
function checkQuick(title, q, id) {
  qCount++;
  const ok = (again[title] ? again[title](q.data) === q.answer : holds[title](q.data, q)) &&
    quickIsRight(Object.assign({ title }, q), String(q.answer)) && !/undefined|NaN|\u2014/.test(JSON.stringify(q)) &&
    (!q.choices || (q.choices.includes(q.answer) && new Set(q.choices).size === q.choices.length));
  if (!ok) { qBad++; console.log('QUICK FAIL', title, id, q.prompt, q.answer); }
}
for (const [title, gen] of QUICK_TYPES) for (let i = 0; i < 300; i++) checkQuick(title, gen(mulberry32(hashStr(title + i))), i);
CLASSICS.forEach((q, i) => checkQuick('The Classics', q, i));
for (let day = 0; day < 3650; day++) if (day && quickTypeFor(day) === quickTypeFor(day - 1)) { qBad++; console.log('REPEAT', day); }
for (let i = 0; i < 365; i++) {
  const d = new Date(2027, 0, 1 + i), q = dailyQuick(365 + i, `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
  checkQuick(q.title, q, 'day ' + i);
}
console.log(`${qCount} quick questions, ${QUICK_TYPES.length} types, ${qBad} failures`);
process.exit(bad || qBad ? 1 : 0);
