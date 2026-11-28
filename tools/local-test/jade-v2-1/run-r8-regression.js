'use strict';

/**
 * R8 X-level regression orchestration.
 *
 * This runner only orchestrates the four independently authored R8 suites.
 * It does not replace their assertions and does not promote mock results to
 * real CloudBase, WeChat, timer, device or deployment evidence.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../../..');
const OUT = path.join(ROOT, 'output/jade-v2-1/r8-order-ledger-reminder-integrity-20261128/X/r8-regression');
const CASES = [
  ['R8-S01-S03', 'run-r8-order-status-idempotency.js'],
  ['R8-S04-S06', 'run-r8-complete-void.js'],
  ['R8-S07-S08', 'run-r8-oil-reminder.js'],
  ['R8-S09', 'run-r8-order-pages.js'],
];

function parseCounts(stdout) {
  const pass = [...String(stdout || '').matchAll(/PASS=(\d+)/g)].reduce(function (sum, m) {
    return Math.max(sum, Number(m[1]) || 0);
  }, 0);
  const fail = [...String(stdout || '').matchAll(/FAIL=(\d+)/g)].reduce(function (sum, m) {
    return Math.max(sum, Number(m[1]) || 0);
  }, 0);
  return { pass: pass, fail: fail };
}

fs.mkdirSync(OUT, { recursive: true });
const results = [];
const lines = [];
let totalPass = 0;
let totalFail = 0;

for (const item of CASES) {
  const id = item[0];
  const file = item[1];
  const full = path.join(__dirname, file);
  const child = spawnSync(process.execPath, [full], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 120000,
  });
  const stdout = child.stdout || '';
  const stderr = child.stderr || '';
  if (stdout) process.stdout.write(stdout);
  if (stderr) process.stderr.write(stderr);
  const counts = parseCounts(stdout);
  totalPass += counts.pass;
  totalFail += counts.fail;
  const ok = child.status === 0 && counts.fail === 0;
  results.push({
    id: id,
    file: 'tools/local-test/jade-v2-1/' + file,
    status: child.status,
    signal: child.signal || null,
    pass: counts.pass,
    fail: counts.fail,
    ok: ok,
  });
  lines.push(id + ' EXIT=' + child.status + ' PASS=' + counts.pass + ' FAIL=' + counts.fail);
}

const report = {
  suite: 'R8-REGRESSION',
  generatedAt: new Date().toISOString(),
  cases: results,
  totalPass: totalPass,
  totalFail: totalFail,
  ok: results.every(function (row) { return row.ok; }),
  limits: [
    'mock/page substitute only',
    'real CloudBase MVCC and transaction retry NOT_RUN',
    'real timer overlap and subscribe-message delivery NOT_RUN',
    'WeChat compile/simulator/device NOT_RUN',
    'cloud deployment and download MATCH NOT_RUN',
    'independent C review NOT_RUN',
  ],
};

fs.writeFileSync(path.join(OUT, 'test-results.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(OUT, 'stdout.log'), lines.join('\n') + '\n', 'utf8');
console.log('R8-REGRESSION PASS=' + totalPass + ' FAIL=' + totalFail);
console.log('LIMIT: mock/page only; cloud/deploy/timer/device/independent-C NOT_RUN');
process.exitCode = report.ok ? 0 : 1;
