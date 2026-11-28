/**
 * 只读探针：检查各集合是否存在、小程序端权限是否已收紧到最严档。
 *
 * 为什么需要它：集合权限档位在**云开发控制台**里，代码和仓库里都查不到，
 * 所以 `docs/80` 一直把 `C-01`（权限档位）记成"只能人工核对"。
 * 这个探针把那条人工检查变成了可复验的机器检查。
 *
 * 判定标准（关键）：
 *   Permission denied  → 集合存在，且权限够严 ✅（这是我们要的结果）
 *   ResourceNotFound   → 集合不存在 ❌
 *   返回了数据          → 权限太松，小程序端能直连 ❌（安全问题）
 *
 * A-12（冷启动假警报）：模拟器**刚起来**时，最先几次 `wx.cloud` 调用会超时 ——
 * 那不是"没有权限"，是环境还没热。旧版把超时直接判成 `UNKNOWN` 报 FAIL，
 * 于是"最干净的那次首跑"反而最像失败，人会去追一个不存在的权限问题。
 * 现在两道保险：① 先做一次哨兵预热读；② 只有 `UNKNOWN`（超时/异常）才重试，
 *   `Permission denied` / `ResourceNotFound` / 读到数据 三类结论**一次即定**，不做无谓重试。
 * 重试到上限仍是 `UNKNOWN` 的，照样算 FAIL —— 重试是防抖动，不是把不确定洗成通过。
 *
 * 用法（需要微信开发者工具处于自动化模式）：
 *   1) npm install miniprogram-automator --prefix %TEMP%\mp-automator
 *   2) cli.bat auto --project <仓库路径> --auto-port 9420 --trust-project
 *   3) node tools/probe-collections.js
 *
 * 可调（默认值见 envOpts；回归测试 tools/local-test/run-probe.js 会用小值）：
 *   PROBE_TIMEOUT_MS / PROBE_ATTEMPTS / PROBE_RETRY_DELAY_MS /
 *   PROBE_WARMUP_ATTEMPTS / PROBE_WARMUP=0（关掉预热）
 *
 * 设计约束：**只读**。绝不用写入来试探权限 —— 那会在生产集合里留垃圾数据。
 */

'use strict';

const path = require('path');

const MODULE_DIR = path.join(process.env.TEMP || '/tmp', 'mp-automator', 'node_modules', 'miniprogram-automator');
const ENDPOINT = process.env.AUTO_ENDPOINT || 'ws://127.0.0.1:9420';

/** 期望全部为"存在且权限最严"的集合 */
const TARGETS = ['users', 'shifts', 'oil_records', 'requests', 'ledger_entries', 'tenant_subscriptions'];

/**
 * 预热用的哨兵集合名：**故意取一个不存在的名字**，所以它必然回 ResourceNotFound。
 * 只要问出口能拿到任何"确定答复"，就说明环境（云初始化 + 网络握手）已经热了；
 * 拿不到答复 = 还是冷的。只读：不存在的集合读一次不会有任何副作用。
 */
const WARMUP_COLLECTION = '__probe_warmup__';

function readNumberEnv(name, fallback) {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

function envOpts(over) {
  const base = {
    timeoutMs: readNumberEnv('PROBE_TIMEOUT_MS', 8000),
    attempts: readNumberEnv('PROBE_ATTEMPTS', 4),
    warmupAttempts: readNumberEnv('PROBE_WARMUP_ATTEMPTS', 4),
    retryDelayMs: readNumberEnv('PROBE_RETRY_DELAY_MS', 1500),
    warmup: process.env.PROBE_WARMUP !== '0',
    targets: TARGETS,
    log: null,
  };
  return Object.assign(base, over || {});
}

function judge(result) {
  if (!result) return { verdict: 'UNKNOWN', note: 'no result' };
  if (result.outcome === 'FAIL' && /Permission denied/i.test(result.msg)) {
    return { verdict: 'OK', note: '存在 + 权限最严' };
  }
  if (result.outcome === 'FAIL' && /not exist|ResourceNotFound/i.test(result.msg)) {
    return { verdict: 'MISSING', note: '集合不存在' };
  }
  if (result.outcome === 'DATA') {
    return { verdict: 'TOO_LOOSE', note: '小程序端能读到数据，权限太松' };
  }
  if (result.outcome === 'TIMEOUT') {
    return { verdict: 'UNKNOWN', note: '超时未响应（环境可能还在冷启动）' };
  }
  return { verdict: 'UNKNOWN', note: result.msg || '' };
}

/** 只有"没拿到确定结论"才值得重试；三类确定结论一次即定。 */
function isRetryable(result) {
  return judge(result).verdict === 'UNKNOWN';
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 给一次调用套上超时。**关键**：mp.evaluate 在冷启动时可能永不返回
 * （旧版就是卡在这儿，等不到任何结果），所以必须有上限，否则整轮探针挂死。
 */
function withTimeout(promise, ms, label) {
  let timer = null;
  const guard = new Promise((resolve) => {
    timer = setTimeout(() => {
      resolve({
        outcome: 'TIMEOUT',
        code: '-timeout',
        msg: 'no response within ' + ms + 'ms' + (label ? ' (' + label + ')' : ''),
      });
    }, ms);
  });
  return Promise.race([promise, guard]).then(
    (r) => {
      clearTimeout(timer);
      return r;
    },
    (e) => {
      clearTimeout(timer);
      throw e;
    }
  );
}

/** 一次只读读探：limit(1)、get、绝不写。 */
async function probeOnce(mp, name, opts) {
  const probe = (n) =>
    new Promise((resolve) => {
      wx.cloud.database().collection(n).limit(1).get({
        success: (res) => resolve({ outcome: 'DATA', rows: (res.data || []).length }),
        fail: (err) =>
          resolve({ outcome: 'FAIL', code: err.errCode, msg: String(err.errMsg || '').slice(0, 80) }),
      });
    });

  let raw;
  try {
    raw = await withTimeout(mp.evaluate(probe, name), opts.timeoutMs, name);
  } catch (e) {
    return { outcome: 'THROW', msg: String((e && e.message) || e).slice(0, 100) };
  }
  if (!raw || typeof raw !== 'object') {
    return { outcome: 'THROW', msg: 'unexpected result: ' + JSON.stringify(raw) };
  }
  return raw;
}

function brief(raw) {
  if (!raw) return '';
  if (raw.outcome === 'DATA') return 'rows=' + raw.rows;
  return [raw.code || '', raw.msg || raw.outcome].join(' ').trim();
}

function note(opts, line) {
  if (typeof opts.log === 'function') opts.log(line);
}

/** 对一个集合做"重试到确定结论为止"。history 留下每一次的结果，供报告追责。 */
async function probeTarget(mp, name, opts) {
  const history = [];
  let raw = null;
  for (let attempt = 1; attempt <= opts.attempts; attempt += 1) {
    raw = await probeOnce(mp, name, opts);
    const verdict = judge(raw).verdict;
    history.push({
      attempt: attempt,
      outcome: raw.outcome,
      verdict: verdict,
      code: raw.code || '',
      msg: brief(raw),
    });
    note(opts, '  [' + name + '] attempt ' + attempt + '/' + opts.attempts + ' -> ' + verdict + ' (' + brief(raw) + ')');
    if (!isRetryable(raw)) break;
    if (attempt < opts.attempts) await sleep(opts.retryDelayMs);
  }
  const { verdict, note: noteText } = judge(raw);
  return {
    name: name,
    verdict: verdict,
    note: noteText,
    raw: raw,
    attempts: history.length,
    retried: history.length > 1,
    history: history,
  };
}

/** 哨兵预热：目的不是拿到权限结论，而是把"冷"变"热"，并且如实报告是不是冷的。 */
async function warmup(mp, opts) {
  if (!opts.warmup) return { enabled: false, attempts: 0, cold: false, raw: null };
  let raw = null;
  let attempts = 0;
  const max = opts.warmupAttempts || opts.attempts;
  for (let attempt = 1; attempt <= max; attempt += 1) {
    raw = await probeOnce(mp, WARMUP_COLLECTION, opts);
    attempts = attempt;
    note(opts, '  [warmup] attempt ' + attempt + '/' + max + ' -> ' + judge(raw).verdict + ' (' + brief(raw) + ')');
    if (!isRetryable(raw)) break;
    if (attempt < max) await sleep(opts.retryDelayMs);
  }
  return { enabled: true, attempts: attempts, cold: attempts > 1, raw: raw };
}

async function runProbe(mp, over) {
  const opts = envOpts(over);
  const warm = await warmup(mp, opts);
  const results = [];
  for (const name of opts.targets) {
    results.push(await probeTarget(mp, name, opts));
  }
  const bad = results.filter((r) => r.verdict !== 'OK');
  return { opts: opts, warmup: warm, results: results, bad: bad, pass: bad.length === 0 };
}

function printReport(report) {
  const w = report.warmup;
  if (w.enabled) {
    const state = w.cold ? '检测到冷启动（第 ' + w.attempts + ' 次才答上）' : '环境已热（首次即答上）';
    console.log('--- warmup ---');
    console.log('warmup'.padEnd(14) + 'warm'.padEnd(11) + state + '  | ' + brief(w.raw));
  }
  console.log('--- probe (read-only) ---');
  report.results.forEach((r) => {
    console.log(
      r.name.padEnd(14) + r.verdict.padEnd(11) + r.note + '  | attempts=' + r.attempts + '  ' + brief(r.raw)
    );
    if (r.retried) {
      r.history.slice(0, -1).forEach((h) => {
        console.log(''.padEnd(14) + 'retry# ' + h.attempt + ' -> ' + h.verdict + ' (' + h.msg + ')');
      });
    }
  });
  console.log('---');
  if (report.pass) {
    console.log('PASS: 所有集合都存在且权限最严' + (w.enabled && w.cold ? '（本次检测到冷启动，重试后仍全部确定为 OK）' : ''));
  } else {
    console.log('FAIL: ' + report.bad.length + ' 个集合有问题');
    report.bad.forEach((r) => console.log('  - ' + r.name + ' -> ' + r.verdict + '（' + r.note + '）'));
  }
}

async function main() {
  let automator;
  try {
    automator = require(MODULE_DIR);
  } catch (e) {
    console.error('找不到 miniprogram-automator，请先执行：npm install miniprogram-automator --prefix %TEMP%\\mp-automator');
    process.exit(2);
  }

  const mp = await automator.connect({ wsEndpoint: ENDPOINT });
  const report = await runProbe(mp);
  printReport(report);
  await mp.disconnect();
  process.exit(report.pass ? 0 : 1);
}

module.exports = {
  TARGETS: TARGETS,
  WARMUP_COLLECTION: WARMUP_COLLECTION,
  envOpts: envOpts,
  judge: judge,
  isRetryable: isRetryable,
  withTimeout: withTimeout,
  probeOnce: probeOnce,
  probeTarget: probeTarget,
  warmup: warmup,
  runProbe: runProbe,
  printReport: printReport,
};

if (require.main === module) {
  main().catch((e) => {
    console.error('探针执行失败：', (e && e.message) || e);
    process.exit(1);
  });
}
