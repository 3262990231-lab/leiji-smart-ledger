#!/usr/bin/env node
/*
 * JADE-V2-X01 · 聚合复验器（run-all.js）
 *
 * 用途：一次跑完全部 V2 runner 与旧套件，逐套报 EXIT/计数，并按 caseId 抽取结果，
 *       对 X01 §8 的 90 条目标 caseId 出覆盖表。只做「接收与汇总」——不代替 C 的独立审查。
 *
 * 用法：node tools/local-test/jade-v2/run-all.js [--quiet] [--output-dir <dir>]
 *   A02：`--output-dir` 明确输出目录（相对仓库根）；缺省保持旧 X01 目录（向后兼容只读行为）。
 *   V2.1 各包输出只能落自己证据目录（如 output/jade-v2-1/A02），不得覆盖旧 X01 记录。
 * 退出码：0 = 全部套件 EXIT=0 且无 FAIL；1 = 有套件失败或无结果（DEFECT 不算 FAIL）。
 */
'use strict';

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const QUIET = process.argv.indexOf('--quiet') !== -1;
const outArgIndex = process.argv.indexOf('--output-dir');
const OUT_ARG = outArgIndex !== -1 ? String(process.argv[outArgIndex + 1] || '').trim() : '';
if (outArgIndex !== -1 && (!OUT_ARG || OUT_ARG.indexOf('..') !== -1)) {
  process.stderr.write('run-all: --output-dir 需要一个仓库内的安全相对路径\n');
  process.exit(2);
}
const OUT_DIR = OUT_ARG ? path.resolve(ROOT, OUT_ARG) : path.join(ROOT, 'output', 'jade-v2-delivery', 'X01');
if (path.relative(ROOT, OUT_DIR).startsWith('..')) {
  process.stderr.write('run-all: --output-dir 越出仓库根，已拒绝\n');
  process.exit(2);
}

const V2 = [
  'run-activation.js', 'run-auth-pages.js', 'run-auth.js', 'run-books.js', 'run-confirmation.js',
  'run-coupon-pages.js', 'run-coupon-reservation.js', 'run-customer-note-pages.js', 'run-customers.js',
  'run-export.js', 'run-foundation.js', 'run-identity.js', 'run-ledger-pages.js', 'run-notes.js',
  'run-settings-pages.js', 'run-statistics-pages.js', 'run-statistics.js',
];
// A02：接入本轮已交回的 V2.1 专项（A01 页面专项 + B01 账号/成员 + B02 更正一致性 + A02 交互事件）。
const V21 = [
  'run-account-lifecycle.js', 'run-membership-sync.js', 'run-account-management-pages.js',
  'run-ledger-amendments.js', 'run-interaction-events.js',
];
const LEGACY = [
  'run-cases.js', 'run-features.js', 'run-pages.js', 'run-consistency.js',
  'run-jade-stats.js', 'run-jade-user.js', 'run-jade-foundation.js', 'run-jade-finance.js',
];

/** X01 §8 目标 caseId（90 条） */
const TARGETS = ('VIS-01 VIS-02 VIS-03 VIS-04 VIS-05 VIS-06 VIS-07 VIS-08 VIS-09 VIS-10 VIS-11 VIS-12 VIS-13 VIS-14 VIS-15 VIS-16 VIS-17 VIS-18 ' +
  'CHART-01 CHART-02 CHART-03 CHART-04 CHART-05 CHART-06 CHART-07 CHART-08 ' +
  'MNY-01 MNY-02 MNY-03 MNY-04 MNY-05 MNY-06 CPN-01 CPN-02 CPN-03 CPN-04 CPN-05 CPN-06 CPN-07 CPN-08 CPN-09 ' +
  'BOOK-01 BOOK-02 BOOK-03 BOOK-04 BOOK-05 BOOK-06 EXP-01 EXP-02 EXP-03 EXP-04 EXP-05 EXP-06 ' +
  'CUS-01 CUS-02 CUS-03 CUS-04 CUS-05 CUS-06 SEC-01 SEC-02 SEC-03 SEC-04 SEC-05 SEC-06 SEC-07 SEC-08 ' +
  'AUTH-01 AUTH-02 AUTH-03 AUTH-04 AUTH-05 AUTH-06 ACT-01 ACT-02 ACT-03 ACT-04 ' +
  'NOTE-01 NOTE-02 NOTE-03 NOTE-04 NOTE-05 NOTE-06 UNT-01 UNT-02 UNT-03 CAP-01 CAP-02 CAP-03 CAP-04').split(/\s+/);

// 结果行三种形态：① `[PASS] ID …`（v2 新 runner）② `ID  PASS/FAIL …`（列式）③ `PASS=… FAIL=…`（汇总）
// id 允许「基名/子条款」形态（如 `SEC-03/伪造不能授权`），统计时归一到基名（split('/')[0]）。
const RE_BRACKET = /\[(PASS|FAIL|SKIP)\]\s+([A-Za-z][\w-]*\/[^\s:]+|[A-Za-z][\w-]{1,})/g;
const RE_COLUMN = /^\s*([A-Z][\w-]*(?:\/[^\s]+)?)\s{1,}(PASS|FAIL)\b/gm;
const RE_SUMMARY = /(?:PASS|pass)=(\d+)[\s\S]{0,24}?(?:FAIL|fail)=(\d+)/;

function runSuite(rel) {
  const full = path.join(ROOT, 'tools', 'local-test', rel);
  const started = Date.now();
  let out = '';
  let code = 0;
  try {
    out = String(execFileSync(process.execPath, [full], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  } catch (err) {
    out = String((err && err.stdout) || '') + String((err && err.stderr) || '');
    code = (err && typeof err.status === 'number') ? err.status : 1;
  }
  const cases = [];
  let m;
  RE_BRACKET.lastIndex = 0;
  // 归一到基名：`SEC-03/伪造…`→SEC-03；子条款尾字母 `SEC-03f`→SEC-03（AUTH-06a 同理）。
  const baseId = function (raw) {
    return String(raw).split('/')[0].replace(/([A-Z]+-\d+)[a-z]$/, '$1');
  };
  while ((m = RE_BRACKET.exec(out)) !== null) cases.push({ id: baseId(m[2]), raw: m[2], result: m[1] });
  RE_COLUMN.lastIndex = 0;
  while ((m = RE_COLUMN.exec(out)) !== null) cases.push({ id: baseId(m[1]), raw: m[1], result: m[2] });
  const sum = out.match(RE_SUMMARY);
  return {
    suite: rel, exit: code, ms: Date.now() - started,
    pass: sum ? Number(sum[1]) : cases.filter(function (c) { return c.result === 'PASS'; }).length,
    fail: sum ? Number(sum[2]) : cases.filter(function (c) { return c.result === 'FAIL'; }).length,
    cases: cases,
  };
}

const results = [];
V2.forEach(function (rel) { results.push(runSuite(path.join('jade-v2', rel))); });
V21.forEach(function (rel) { results.push(runSuite(path.join('jade-v2-1', rel))); });
LEGACY.forEach(function (rel) { results.push(runSuite(rel)); });

// caseId → 命中记录
const byCase = {};
results.forEach(function (row) {
  row.cases.forEach(function (c) {
    if (!byCase[c.id]) byCase[c.id] = [];
    byCase[c.id].push({ suite: row.suite.replace(/^jade-v2\//, ''), result: c.result });
  });
});
const covered = TARGETS.filter(function (id) { return byCase[id]; });
const missing = TARGETS.filter(function (id) { return !byCase[id]; });
const failed = TARGETS.filter(function (id) {
  return byCase[id] && byCase[id].some(function (r) { return r.result === 'FAIL'; });
});

const suiteFail = results.filter(function (r) { return r.exit !== 0 || r.fail > 0; });
const totals = results.reduce(function (acc, r) { acc.pass += r.pass; acc.fail += r.fail; return acc; }, { pass: 0, fail: 0 });

fs.mkdirSync(OUT_DIR, { recursive: true });
const payload = {
  generatedAt: new Date().toISOString(),
  head: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
  layer: 'W（离线/静态聚合）——不含 CLOUD/真机/独立审查',
  suites: results.map(function (r) { return { suite: r.suite, exit: r.exit, pass: r.pass, fail: r.fail, ms: r.ms }; }),
  totals: totals,
  targetCaseIds: { total: TARGETS.length, covered: covered.length, missing: missing, failed: failed },
  caseMap: byCase,
};
fs.writeFileSync(path.join(OUT_DIR, 'run-all-results.json'), JSON.stringify(payload, null, 2) + '\n', 'utf8');
// X01 §9 交付件之一：同一份机器证据直接落成 test-results.json（不手抄数字）。
// A02：显式 --output-dir 时改用 run-all-test-results.json，避免覆盖该包标准五件同名文件。
fs.writeFileSync(path.join(OUT_DIR, OUT_ARG ? 'run-all-test-results.json' : 'test-results.json'), JSON.stringify(payload, null, 2) + '\n', 'utf8');

if (!QUIET) {
  results.forEach(function (r) {
    process.stdout.write(
      (r.exit === 0 && r.fail === 0 ? 'OK   ' : 'BAD  ') + r.suite.padEnd(34) +
      ' exit=' + r.exit + ' pass=' + r.pass + ' fail=' + r.fail + '\n');
  });
  process.stdout.write('\nTOTAL pass=' + totals.pass + ' fail=' + totals.fail +
    ' | suites=' + results.length + ' bad=' + suiteFail.length + '\n');
  process.stdout.write('caseId 覆盖 ' + covered.length + '/' + TARGETS.length +
    (missing.length ? ' | 未覆盖: ' + missing.join(',') : '') +
    (failed.length ? ' | 有 FAIL: ' + failed.join(',') : '') + '\n');
  process.stdout.write('写出 ' + path.relative(ROOT, OUT_DIR).split(path.sep).join('/') + '/run-all-results.json\n');
}
process.exitCode = (totals.fail > 0 || suiteFail.length > 0 || missing.length > 0) ? 1 : 0;
