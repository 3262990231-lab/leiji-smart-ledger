/**
 * Probe-retry cases for tools/probe-collections.js (todo A-12, owned by X).
 *
 * WHY: on a COLD simulator the first few wx.cloud calls time out. The old probe
 * judged a timeout as UNKNOWN and reported FAIL, so the very first (cleanest) run
 * looked like a permission problem that did not exist. The fix is warmup + retry.
 * A fix nobody can run is not a fix, so this suite fakes the automator and replays
 * the cold start on purpose.
 *
 * WHAT THIS DOES **NOT** PROVE: that the real DevTools simulator behaves this way,
 * that the collections exist, or that the permission level is right. This suite
 * only proves the retry/warmup logic and that the probe stays read-only.
 * The real check is still: cli.bat auto + node tools/probe-collections.js.
 *
 * USAGE: node tools/local-test/run-probe.js
 */

'use strict';

const path = require('path');
const probe = require(path.join(__dirname, '..', 'probe-collections.js'));

/**
 * A fake automator: mp.evaluate runs the probe function for real, against a fake
 * `wx`. Every call is recorded, so read-only-ness is asserted rather than assumed.
 *
 * cfg.hangFirst    : the first N calls (warmup included) never answer -> TIMEOUT
 * cfg.hangForever  : these collection names never answer, ever
 * cfg.behaviour    : name -> 'denied' | 'missing' | 'data'
 */
function fakeAutomator(cfg) {
  const calls = [];
  const behaviour = cfg.behaviour || {};
  const hangForever = cfg.hangForever || [];
  let seen = 0;

  const wx = {
    cloud: {
      database() {
        return {
          collection(name) {
            return {
              limit(n) {
                if (n !== 1) throw new Error('probe must ask for limit(1), got limit(' + n + ')');
                return {
                  get(handlers) {
                    seen += 1;
                    calls.push({ collection: name, op: 'get', limit: 1, call: seen });
                    if (seen <= (cfg.hangFirst || 0)) return; // no callback -> probe-side timeout fires
                    if (hangForever.indexOf(name) !== -1) return;
                    const mode = behaviour[name] || 'denied';
                    if (mode === 'denied') {
                      return handlers.fail({ errCode: -502003, errMsg: 'database permission denied' });
                    }
                    if (mode === 'missing') {
                      return handlers.fail({ errCode: -502005, errMsg: 'Db or Table not exist' });
                    }
                    return handlers.success({ data: [{ _id: 'row1' }] });
                  },
                };
              },
            };
          },
        };
      },
    },
  };

  const mp = {
    evaluate(fn, arg) {
      return new Promise((resolve) => {
        const previous = globalThis.wx;
        globalThis.wx = wx;
        let out;
        try {
          out = fn(arg);
        } finally {
          globalThis.wx = previous;
        }
        resolve(out);
      });
    },
  };

  return { mp: mp, calls: calls };
}

/** Small budgets so the suite stays fast; the shapes are the production ones. */
const FAST = { timeoutMs: 60, retryDelayMs: 5, attempts: 4, warmupAttempts: 4 };

const results = [];

function record(id, desc, pass, detail) {
  results.push({ id: id, desc: desc, pass: !!pass, detail: detail || '' });
}

function verdicts(report) {
  return report.results.map((r) => r.name + '=' + r.verdict).join(' ');
}

function byName(report, name) {
  return report.results.filter((r) => r.name === name)[0];
}

async function caseColdStartIsSurvived() {
  // Cold start: the first 3 calls never answer. Warmup eats them; all 5 collections
  // must still reach a definite verdict.
  const env = fakeAutomator({ hangFirst: 3 });
  const report = await probe.runProbe(env.mp, FAST);
  record(
    'R-01',
    'cold start (first 3 calls never answer) with retry -> all 5 collections resolve to OK',
    report.pass === true && report.results.length === 5 && report.results.every((r) => r.verdict === 'OK'),
    'pass=' + report.pass + ' warmup.cold=' + report.warmup.cold + ' | ' + verdicts(report)
  );
}

async function caseOldBehaviourWouldFail() {
  // The same cold start, but with warmup off and one attempt = the old probe.
  // It must still reproduce the 3 UNKNOWN verdicts, or this suite proves nothing.
  const env = fakeAutomator({ hangFirst: 3 });
  const report = await probe.runProbe(env.mp, Object.assign({}, FAST, { attempts: 1, warmup: false }));
  const unknown = report.results.filter((r) => r.verdict === 'UNKNOWN').length;
  record(
    'R-02',
    'same cold start, old behaviour (no warmup, 1 attempt) still reproduces 3 UNKNOWN -> the test can catch the bug',
    report.pass === false && unknown === 3,
    'pass=' + report.pass + ' UNKNOWN=' + unknown + ' | ' + verdicts(report)
  );
}

async function caseWarmupReportsCold() {
  const env = fakeAutomator({ hangFirst: 3 });
  const report = await probe.runProbe(env.mp, FAST);
  record(
    'R-03',
    'warmup reports "cold" (attempts > 1) instead of hiding the cold start',
    report.warmup.enabled === true && report.warmup.cold === true && report.warmup.attempts === 4,
    'cold=' + report.warmup.cold + ' attempts=' + report.warmup.attempts
  );
}

async function caseWarmEnvironmentDoesNotRetry() {
  const env = fakeAutomator({ hangFirst: 0 });
  const report = await probe.runProbe(env.mp, FAST);
  const allOnce = report.results.every((r) => r.attempts === 1);
  record(
    'R-04',
    'a warm environment is not retried (every collection answered on the first attempt)',
    report.pass === true && report.warmup.cold === false && allOnce,
    'cold=' + report.warmup.cold + ' attempts=' + report.results.map((r) => r.attempts).join(',')
  );
}

async function caseDefinitiveVerdictsAreNotRetried() {
  const env = fakeAutomator({ behaviour: { users: 'missing', shifts: 'data' } });
  const report = await probe.runProbe(env.mp, FAST);
  const missing = byName(report, 'users');
  const loose = byName(report, 'shifts');
  record(
    'R-05',
    'MISSING and TOO_LOOSE are final verdicts: reported as problems, not retried',
    missing.verdict === 'MISSING' &&
      loose.verdict === 'TOO_LOOSE' &&
      missing.attempts === 1 &&
      loose.attempts === 1 &&
      report.pass === false &&
      report.bad.length === 2,
    'users=' + missing.verdict + '/' + missing.attempts + ' shifts=' + loose.verdict + '/' + loose.attempts
  );
}

async function casePermanentTimeoutStaysUnknown() {
  // Retry is anti-jitter, not a way to launder "no answer" into "passed".
  const env = fakeAutomator({ hangForever: ['shifts'] });
  const report = await probe.runProbe(env.mp, FAST);
  const shifts = byName(report, 'shifts');
  record(
    'R-06',
    'a collection that never answers stays UNKNOWN after all attempts (retry never launders uncertainty)',
    shifts.verdict === 'UNKNOWN' && shifts.attempts === FAST.attempts && report.pass === false,
    'shifts=' + shifts.verdict + '/' + shifts.attempts + ' bad=' + report.bad.length
  );
}

async function caseProbeIsReadOnly() {
  const env = fakeAutomator({ hangFirst: 3 });
  await probe.runProbe(env.mp, FAST);
  const onlyReads = env.calls.length > 0 && env.calls.every((c) => c.op === 'get' && c.limit === 1);
  const names = env.calls.map((c) => c.collection);
  const warmBeforeTargets = names[0] === probe.WARMUP_COLLECTION && names.indexOf('users') > 0;
  record(
    'R-07',
    'read-only proof: every call is collection(x).limit(1).get, warmup runs first, nothing writes',
    onlyReads && warmBeforeTargets,
    'calls=' + names.join(',')
  );
}

async function main() {
  await caseColdStartIsSurvived();
  await caseOldBehaviourWouldFail();
  await caseWarmupReportsCold();
  await caseWarmEnvironmentDoesNotRetry();
  await caseDefinitiveVerdictsAreNotRetried();
  await casePermanentTimeoutStaysUnknown();
  await caseProbeIsReadOnly();

  let pass = 0;
  let fail = 0;
  console.log('case   result  detail');
  console.log('-----  ------  ------------------------------------------');
  results.forEach(function (r) {
    if (r.pass) pass += 1;
    else fail += 1;
    console.log([r.id.padEnd(5), (r.pass ? 'PASS' : 'FAIL').padEnd(6), r.desc + ' -> ' + r.detail].join('  '));
  });

  console.log('');
  console.log('========================================');
  console.log('PASS=' + pass + '  FAIL=' + fail + '  DEFECT=0  (total ' + results.length + ')');
  console.log('LIMIT: fake automator. Proves the retry/warmup logic and read-only-ness, NOT the real simulator.');
  process.exitCode = fail > 0 ? 1 : 0;
}

main();
