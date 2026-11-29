'use strict';

/**
 * R7 十二组跨功能回归编排器。
 *
 * 每组指向真实业务套件中的最小用例集合；套件退出码和指定用例 PASS
 * 必须同时成立。这里只汇总，不替代每个套件自己的零写、CAS、幂等断言。
 *
 * LIMIT: 内存云替身，不等于真实 MVCC、云函数部署、微信支付或真机。
 */

const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../../..');
const SUITES = Object.freeze({
  amendments: 'tools/local-test/jade-v2-1/run-ledger-amendments.js',
  contracts: 'tools/local-test/jade-v2-1/run-r5-contracts.js',
  lifecycle: 'tools/local-test/jade-v2-1/run-account-lifecycle.js',
  context: 'tools/local-test/jade-v2-1/run-context-refresh.js',
  pages: 'tools/local-test/jade-v2-1/run-r5-pages.js',
  reminders: 'tools/local-test/jade-v2-1/run-r6-client-ledger-reminder.js',
  features: 'tools/local-test/run-features.js',
  cases: 'tools/local-test/run-cases.js',
  plans: 'tools/local-test/jade-v2-1/run-r6-agent-plan.js',
  payment: 'tools/local-test/jade-v2-1/run-membership-payment.js',
  planPage: 'tools/local-test/jade-v2-1/run-r7-plan-page.js',
  debtRace: 'tools/local-test/jade-v2-1/run-debt-settle-race.js',
});

const SCENARIOS = Object.freeze([
  {
    id: 'R7-G01',
    title: '订单与账单同时更正，版本冲突不半写',
    suites: ['amendments', 'contracts'],
    expects: ['V21-N24', 'V21-N26', 'V21-N31', 'R5-C10'],
  },
  {
    id: 'R7-G02',
    title: '完成订单并记账，金额不一致整体拒绝',
    suites: ['contracts'],
    expects: ['R5-C01', 'R5-C02', 'R5-C03'],
  },
  {
    id: 'R7-G03',
    title: '手工切身份与后台岗位分配竞争，旧上下文失效',
    suites: ['lifecycle', 'context'],
    expects: ['N45-N50-ALL-ROLES-PERSONAL-CAS-DISPLAY', 'R2-N20-scope-live-qualification-and-base-no-promotion', 'R2-N21-resume-revocation-interleaving'],
  },
  {
    id: 'R7-G04',
    title: '接单、完成、终止状态竞争只接受一个合法版本',
    suites: ['amendments'],
    expects: ['V21-N35'],
  },
  {
    id: 'R7-G05',
    title: '客户欠款新增、结清与跨账本同步',
    suites: ['contracts', 'amendments', 'debtRace'],
    expects: ['R5-C06', 'R5-C11', 'R6-C01', 'V21-N27', 'V21-N28', 'R9-DEBT-SETTLE-RACE'],
  },
  {
    id: 'R7-G06',
    title: '欠款提醒阈值、每日一次、失败关闭',
    suites: ['pages'],
    expects: ['R5-P03', 'R5-P04', 'R5-P05'],
  },
  {
    id: 'R7-G07',
    title: '油量提醒样本、时间、低余量与模板缺失',
    suites: ['features', 'reminders'],
    expects: ['F-06', 'F-07', 'F-08', 'R6-L01', 'R6-L02', 'R6-L03', 'R6-L08'],
  },
  {
    id: 'R7-G08',
    title: '注册代理码有效、过期、跨租户与幂等',
    suites: ['cases', 'lifecycle'],
    expects: ['A-18', 'A-19', 'A-20', 'A-21', 'A-22', 'A-23', 'N09-N13-N14-REGISTRATION-ROUTE-BASE-PROFILE'],
  },
  {
    id: 'R7-G09',
    title: '免费与付费会员额度临界、并发绑定不超限',
    suites: ['plans'],
    expects: ['R6 tenth member', 'R6 concurrent bindings', 'R6 member deactivation'],
  },
  {
    id: 'R7-G10',
    title: '会员下单固定价格、双签名与 openid 校验',
    suites: ['payment', 'planPage'],
    expects: ['R7-PAY-01', 'R7-PAY-02', 'R7-PAY-03', 'R7-PAGE-01', 'R7-PAGE-02', 'R7-PAGE-03'],
  },
  {
    id: 'R7-G11',
    title: '支付回调乱序、重复通知、金额商品错配与查单兜底',
    suites: ['payment', 'planPage'],
    expects: ['R7-PAY-04', 'R7-PAY-05', 'R7-PAY-06', 'R7-PAY-07', 'R7-PAY-08', 'R7-PAGE-04'],
  },
  {
    id: 'R7-G12',
    title: '续费、升级、到期降额与异常降级拦截',
    suites: ['payment', 'plans', 'planPage'],
    expects: ['R7-PAY-09', 'R7-PAY-10', 'R7-PAY-11', 'R7-PAY-12', 'R6 plan page', 'R7-PAGE-05'],
  },
]);

function hasPassingLine(output, token) {
  return String(output || '').split(/\r?\n/).some(function (line) {
    return line.indexOf(token) !== -1 && /\bPASS\b/.test(line) && !/\bFAIL\b/.test(line);
  });
}

function runSuites() {
  const results = {};
  for (const [name, relative] of Object.entries(SUITES)) {
    const startedAt = Date.now();
    const child = spawnSync(process.execPath, [relative], {
      cwd: ROOT,
      encoding: 'utf8',
      timeout: 120000,
      windowsHide: true,
      env: Object.assign({}, process.env, { NO_COLOR: '1' }),
    });
    const output = String(child.stdout || '') + String(child.stderr || '');
    results[name] = {
      status: child.status,
      signal: child.signal || '',
      elapsedMs: Date.now() - startedAt,
      output: output,
      error: child.error ? String(child.error.message || child.error) : '',
    };
  }
  return results;
}

function main() {
  const suites = runSuites();
  let pass = 0;
  let fail = 0;

  console.log('case   result  detail');
  console.log('-----  ------  ------------------------------------------');
  for (const scenario of SCENARIOS) {
    const errors = [];
    for (const name of scenario.suites) {
      const suite = suites[name];
      if (!suite || suite.status !== 0 || suite.signal || suite.error) {
        errors.push(name + ':exit=' + (suite ? suite.status : 'missing') +
          (suite && suite.signal ? ',signal=' + suite.signal : '') +
          (suite && suite.error ? ',' + suite.error : ''));
      }
    }
    for (const token of scenario.expects) {
      const found = scenario.suites.some(function (name) {
        return suites[name] && hasPassingLine(suites[name].output, token);
      });
      if (!found) errors.push('missing-pass:' + token);
    }
    if (errors.length) {
      fail += 1;
      console.log(scenario.id + '  FAIL    ' + scenario.title + ' -> ' + errors.join(' | '));
      for (const name of scenario.suites) {
        const suite = suites[name];
        if (suite && suite.status !== 0) {
          console.log('  [' + name + ' tail] ' + suite.output.split(/\r?\n/).slice(-20).join('\n'));
        }
      }
    } else {
      pass += 1;
      console.log(scenario.id + '  PASS    ' + scenario.title + ' -> ' +
        scenario.expects.length + ' assertions / ' + scenario.suites.join(','));
    }
  }

  console.log('');
  console.log('========================================');
  console.log('R7-12-SCENARIOS PASS=' + pass + ' FAIL=' + fail + ' (total ' + SCENARIOS.length + ')');
  console.log('LIMIT: mock/static only; real MVCC, cloud deploy, real payment/IAP, device and C-review NOT_RUN.');
  process.exitCode = fail ? 1 : 0;
}

main();
