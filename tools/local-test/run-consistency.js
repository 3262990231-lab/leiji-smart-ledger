/**
 * Cross-file contract cases: `utils/config.js` vs the constants duplicated inside
 * each cloud function (todo A-12 sibling, owned by X).
 *
 * WHY THIS EXISTS: cloud functions cannot `require('../../utils/config.js')`
 * (different runtime, and the mini program folder is not uploaded with them), so
 * the same numbers are written down twice on purpose. Every duplicated number is
 * a chance for the two copies to disagree silently -- and one already did:
 * the confirmed debt limit is 2500 in `utils/config.js`, while `oilRequest`
 * still blocks at 1000 (see docs/70 U-06, docs/76 B-18).
 *
 * A comment saying "keep these in sync" is not a mechanism. This is.
 *
 * USAGE: node tools/local-test/run-consistency.js
 *
 * LIMIT: this reads source text. It compares the VALUES written in the files, it
 * does NOT prove the cloud function behaves correctly at that value.
 * `UNKNOWN` means "could not parse that key" -- go look by hand, it is not a pass.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const CONFIG = require(path.join(ROOT, 'utils', 'config.js'));

function source(...parts) {
  return fs.readFileSync(path.join(ROOT, ...parts), 'utf8');
}

const OIL_REQUEST = source('cloudfunctions', 'oilRequest', 'index.js');
const OIL_RECORD = source('cloudfunctions', 'oilRecord', 'index.js');
const USER_LIST = source('cloudfunctions', 'userList', 'index.js');
const LEDGER_LIST = source('cloudfunctions', 'ledgerList', 'index.js');

function num(src, key) {
  const m = src.match(new RegExp('\\b' + key + ':\\s*([0-9]+)'));
  return m ? Number(m[1]) : null;
}

function str(src, key) {
  const m = src.match(new RegExp('\\b' + key + ":\\s*'([^']*)'"));
  return m ? m[1] : null;
}

/** Extract `NAME: { A: 'a', B: 'b' }` from a source file. */
function enumBlock(src, name) {
  const m = src.match(new RegExp('\\b' + name + ':\\s*\\{([^}]*)\\}'));
  if (!m) return null;
  const out = {};
  const re = /([A-Z_][A-Z0-9_]*):\s*'([^']*)'/g;
  let hit;
  while ((hit = re.exec(m[1]))) out[hit[1]] = hit[2];
  return out;
}

/** Extract `NAME: { key: 'value' }`; unlike enumBlock, lower-case keys are valid. */
function stringMapBlock(src, name) {
  const m = src.match(new RegExp('\\b' + name + ':\\s*\\{([^}]*)\\}'));
  if (!m) return null;
  const out = {};
  const re = /([A-Za-z_][A-Za-z0-9_]*):\s*'([^']*)'/g;
  let hit;
  while ((hit = re.exec(m[1]))) out[hit[1]] = hit[2];
  return out;
}

function sortedPairs(obj) {
  return Object.keys(obj)
    .sort()
    .map((k) => k + '=' + obj[k])
    .join(',');
}

const results = [];

function record(id, desc, verdict, detail) {
  results.push({ id: id, desc: desc, verdict: verdict, detail: detail || '' });
}

/**
 * verdict: 'PASS' | 'FAIL' | 'UNKNOWN'
 * actual === null (unparseable) is always UNKNOWN, never a pass and never a fail.
 */
function compare(id, desc, expected, actual, note) {
  if (actual === null || actual === undefined) {
    record(id, desc, 'UNKNOWN', 'could not find the key in the cloud function source -- check by hand');
    return;
  }
  const same = JSON.stringify(expected) === JSON.stringify(actual);
  record(
    id,
    desc,
    same ? 'PASS' : 'FAIL',
    (same
      ? 'both=' + JSON.stringify(expected)
      : 'config=' + JSON.stringify(expected) + ' cloud=' + JSON.stringify(actual)) +
      (note ? ' | ' + note : '')
  );
}

function main() {
  // --- numbers that decide what the user is allowed to do -------------------
  compare(
    'K-01',
    'debt limit: config.debt.limit == oilRequest DEBT_LIMIT (the block-at-2500 line)',
    CONFIG.debt.limit,
    num(OIL_REQUEST, 'DEBT_LIMIT')
  );
  compare(
    'K-12',
    'temporary unlock days: config.debt.unlockDays == userList DEBT_UNLOCK_DAYS (the 30-day unlock)',
    CONFIG.debt.unlockDays,
    num(USER_LIST, 'DEBT_UNLOCK_DAYS')
  );
  compare(
    'K-02',
    'single request amount cap: config.request.amountMax == oilRequest AMOUNT_MAX',
    CONFIG.request.amountMax,
    num(OIL_REQUEST, 'AMOUNT_MAX')
  );
  compare(
    'K-03',
    'remark length cap: config.request.remarkMax == oilRequest REMARK_MAX',
    CONFIG.request.remarkMax,
    num(OIL_REQUEST, 'REMARK_MAX')
  );
  compare(
    'K-04',
    'single record amount cap: config.record.amountMax == oilRecord AMOUNT_MAX',
    CONFIG.record.amountMax,
    num(OIL_RECORD, 'AMOUNT_MAX')
  );
  compare(
    'K-05',
    'money cap: config.record.moneyMax == oilRecord MONEY_MAX',
    CONFIG.record.moneyMax,
    num(OIL_RECORD, 'MONEY_MAX')
  );
  compare(
    'K-06',
    'low-oil warning: config.oil.warnPercent == oilRecord WARN_PERCENT',
    CONFIG.oil.warnPercent,
    num(OIL_RECORD, 'WARN_PERCENT')
  );
  compare(
    'K-07',
    'default page size: config.pageSize == userList PAGE_SIZE == oilRequest LIST_LIMIT == oilRecord LIST_LIMIT',
    [CONFIG.pageSize, CONFIG.pageSize, CONFIG.pageSize],
    [num(USER_LIST, 'PAGE_SIZE'), num(OIL_REQUEST, 'LIST_LIMIT'), num(OIL_RECORD, 'LIST_LIMIT')]
  );

  // --- enums: one typo here silently breaks a status machine ---------------
  compare(
    'K-08',
    'request status enum: config.REQUEST_STATUS == oilRequest STATUS',
    sortedPairs(CONFIG.REQUEST_STATUS),
    OIL_REQUEST.indexOf('const C = {') !== -1 ? sortedPairs(enumBlock(OIL_REQUEST, 'STATUS') || {}) : null
  );
  compare(
    'K-13',
    'request status enum (second copy): config.REQUEST_STATUS == oilRecord REQUEST_STATUS',
    sortedPairs(CONFIG.REQUEST_STATUS),
    sortedPairs(enumBlock(OIL_RECORD, 'REQUEST_STATUS') || {})
  );
  compare(
    'K-14',
    'confirm view names: config.CONFIRM_VIEW == oilRequest CONFIRM_VIEW (pendingConfirm / confirmed)',
    sortedPairs(CONFIG.CONFIRM_VIEW),
    sortedPairs(enumBlock(OIL_REQUEST, 'CONFIRM_VIEW') || {})
  );
  // --- 第 7 轮（订单页改版）新加的两个契约 -------------------------------
  // 自定义编辑的四个上限：页面用它做输入校验，云函数用它做真校验 —— 两边不一致时
  // 会出现"页面说能存、云端说不行"（或反过来）。这条把两份副本钉在一起。
  compare(
    'K-15',
    '自定义编辑上限：config.order.{moneyMax,itemsMax,itemLabelMax,itemValueMax} == oilRequest 的四条同名上限',
    [CONFIG.order.moneyMax, CONFIG.order.itemsMax, CONFIG.order.itemLabelMax, CONFIG.order.itemValueMax],
    [
      num(OIL_REQUEST, 'MONEY_MAX'),
      num(OIL_REQUEST, 'ITEMS_MAX'),
      num(OIL_REQUEST, 'ITEM_LABEL_MAX'),
      num(OIL_REQUEST, 'ITEM_VALUE_MAX'),
    ]
  );
  compare(
    'K-16',
    '派生状态视图（第 7 轮补的两个）：config.STATUS_VIEW == oilRequest STATUS_VIEW（inProgress / all）',
    sortedPairs(CONFIG.STATUS_VIEW),
    sortedPairs(enumBlock(OIL_REQUEST, 'STATUS_VIEW') || {})
  );
  compare(
    'K-17',
    '加油量上限（第 10 轮）：config.order.amountMax == oilRequest AMOUNT_MAX（详情页填写区 / 申报共用）',
    CONFIG.order.amountMax,
    num(OIL_REQUEST, 'AMOUNT_MAX')
  );
  // 卡片底色档（第 12 轮立、第 13 轮改成六档）由云函数逐条下发 stateKey，前端拿它去查 THEME ——
  // 两边字面量必须一致。不一致的症状很隐蔽：认不出的键在 orderCardStyle 里会**静默**退回灰色那档
  // （页面不报错、只是颜色全错），用例也不该靠人去肉眼比色值。
  compare(
    'K-18',
    '卡片底色档键（第 13 轮六档）：config.STATE_KEY == oilRequest STATE_KEY（待接/进行中/待确认/已确认/已取消/终止）',
    sortedPairs(CONFIG.STATE_KEY),
    sortedPairs(enumBlock(OIL_REQUEST, 'STATE_KEY') || {})
  );
  compare(
    'K-09',
    'payment method enum: config.PAY_METHOD == oilRecord PAY_METHOD',
    sortedPairs(CONFIG.PAY_METHOD),
    sortedPairs(enumBlock(OIL_RECORD, 'PAY_METHOD') || {})
  );
  // NOTE: a cloud function may legitimately define fewer codes than config.CODE
  // (oilRequest has no OK / CONFLICT). The contract is "whatever it defines must
  // match", not "it must define all of them" -- the first draft got this wrong.
  (function resultCodes() {
    const bad = [];
    let checked = 0;
    [
      ['oilRequest', OIL_REQUEST],
      ['oilRecord', OIL_RECORD],
    ].forEach((pair) => {
      const name = pair[0];
      const block = enumBlock(pair[1], 'CODE');
      if (!block) {
        bad.push(name + ': could not parse the CODE block');
        return;
      }
      Object.keys(block).forEach((key) => {
        checked += 1;
        if (CONFIG.CODE[key] !== block[key]) {
          bad.push(name + '.' + key + '=' + block[key] + ' (config: ' + CONFIG.CODE[key] + ')');
        }
      });
    });
    record(
      'K-10',
      'result codes: every code a cloud function defines == config.CODE (same key, same value)',
      bad.length === 0 ? 'PASS' : 'FAIL',
      bad.length === 0 ? 'checked ' + checked + ' code constants' : bad.join(' | ')
    );
  })();

  // --- collection names: a typo here = "table not exist" in production -----
  // Scans every cloud function, so a newly added COLLECTION_* constant cannot
  // sneak in unchecked.
  (function collectionNames() {
    const dir = path.join(ROOT, 'cloudfunctions');
    const files = fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, 'index.js')));
    const checked = [];
    const bad = [];
    files.forEach((fn) => {
      const src = source('cloudfunctions', fn, 'index.js');
      const re = /COLLECTION_([A-Z_]+):\s*'([^']*)'/g;
      let hit;
      while ((hit = re.exec(src))) {
        const key = hit[1];
        const value = hit[2];
        const expected = CONFIG.COLLECTION[key];
        checked.push(fn + '.' + key);
        if (expected !== value) bad.push(fn + '.' + key + '=' + value + ' (config: ' + expected + ')');
      }
    });
    record(
      'K-11',
      'collection names: every COLLECTION_* constant in every cloud function == config.COLLECTION',
      bad.length === 0 ? 'PASS' : 'FAIL',
      bad.length === 0 ? 'checked ' + checked.length + ' constants' : bad.join(' | ')
    );
  })();

  // --- ledger categories: UI choices and the server whitelist must match ----
  (function ledgerCategories() {
    const expected = {};
    (CONFIG.ledger.categories || []).forEach(function (item) {
      expected[item.key] = item.text;
    });
    const actual = stringMapBlock(LEDGER_LIST, 'CATEGORY');
    if (actual) delete actual.debt_settlement; // server-only category, never user-selectable
    compare(
      'K-19',
      'ledger categories: config.ledger.categories == ledgerList CATEGORY (excluding server-only debt_settlement)',
      sortedPairs(expected),
      actual ? sortedPairs(actual) : null
    );
  })();

  (function annualLedgerContract() {
    const summary = source('pages', 'finance', 'summary', 'summary.js');
    const docs = source('docs', '10-tech-design.md');
    const implemented = LEDGER_LIST.indexOf("action === 'annualOverview'") !== -1;
    // JADE-03-A05（X 改，2026-10-07）：统计页的数据源已从「账面年度聚合」换成 statistics 契约，
    // 原「统计页必须仍发一次年度请求」的前提不再成立——留着它会逼出一段只为喂测试的旧口径兜底代码。
    // K-20 保留它真正要守的部分：云函数实现 + **账面页仍在调用** + docs/10 契约行。
    const callers = (summary.match(/action:\s*'annualOverview'/g) || []).length > 0;
    const documented = docs.indexOf('| `annualOverview` | `year`') !== -1 &&
      docs.indexOf('{ year, income, expense, balance,') !== -1;
    record('K-20', 'annualOverview is implemented, still called by the ledger page, and documented with a whitelist',
      implemented && callers && documented ? 'PASS' : 'FAIL',
      'implemented=' + implemented + ' ledgerPageCaller=' + callers + ' docs=' + documented);
  })();

  // JADE-03-A05 新增 **K-27**：统计/客户两页只接 statistics 四 action，且不得回落 ledgerList 旧口径。
  // 这是本轮「接线真的完成、口径不混用」的机器守卫（配合 selfcheck 第 11 项 WARN 消失）。
  // 编号说明：X 首版误用 K-22（已被 ledgerList.remove 契约占用，见本文件下方），
  //   由 A 在 A05-R1 复述中指出 → 改名 K-27（现有最大为 K-26）；位置就近放在 K-20 之后，不搬动既有块。
  (function statisticsPageContract() {
    const stats = source('pages', 'finance', 'ledger-stats', 'ledger-stats.js');
    const detail = source('pages', 'admin', 'user-detail', 'user-detail.js');
    const three = ['moneyOverview', 'customerOverview', 'customerRanking']
      .map((a) => stats.indexOf("action: '" + a + "'") !== -1);
    const detailOne = detail.indexOf("action: 'customerDetail'") !== -1;
    const statsNoLedger = stats.indexOf("call('ledgerList'") === -1 &&
      stats.indexOf("action: 'annualOverview'") === -1;
    const detailNoLedger = detail.indexOf("call('ledgerList'") === -1;
    record('K-27', 'statistics page/detail use only the statistics contract (no legacy ledgerList fallback)',
      three.every(Boolean) && detailOne && statsNoLedger && detailNoLedger ? 'PASS' : 'FAIL',
      'statsThree=' + three.join(',') + ' detailOne=' + detailOne +
      ' statsNoLedgerList=' + statsNoLedger + ' detailNoLedgerList=' + detailNoLedger);
  })();

  (function annualChartAsset() {
    const crypto = require('crypto');
    const app = JSON.parse(source('app.json'));
    const rel = String(CONFIG.ICON.ledgerChart || '').replace(/^\//, '');
    const full = path.join(ROOT, rel);
    const exists = fs.existsSync(full);
    const size = exists ? fs.statSync(full).size : 0;
    const hash = exists ? crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex').toUpperCase() : '';
    const route = app.pages.indexOf('pages/finance/ledger-stats/ledger-stats') !== -1;
    // 第 16 轮 B16-1：图标换成需求方给的「统计查询.png」（原样覆盖，未重编码）—— 路径不变、哈希跟新原件。
    record('K-21', 'annual chart icon path/hash and ledger-stats route stay fixed',
      rel === 'images/ui/ledger-chart.png' && size === 3489 &&
        hash === 'C6C39B2E3D911A6535B49BBFD87F56876B439B99243577FA5108196C104D3F44' && route ? 'PASS' : 'FAIL',
      rel + ' ' + size + 'B/' + hash.slice(0, 12) + ' route=' + route);
  })();

  // 第 20 轮 B20-3：删账动作的三方契约 —— 云函数实现了（且是软删除三件套）、账面页真的在调、
  // docs/10 有契约行。少任何一角，都会出现"按钮点了没反应"或"文档说能删、代码没有"的漂移。
  (function removeActionContract() {
    const summary = source('pages', 'finance', 'summary', 'summary.js');
    const docs = source('docs', '10-tech-design.md');
    const implemented = LEDGER_LIST.indexOf("action === 'remove'") !== -1;
    const softDelete = LEDGER_LIST.indexOf('deleted: true') !== -1 &&
      LEDGER_LIST.indexOf('deleted_at: db.serverDate()') !== -1 &&
      LEDGER_LIST.indexOf('deleted_by:') !== -1;
    const pageCall = summary.indexOf("action: 'remove'") !== -1;
    const documented = docs.indexOf('| `remove` | `source`, `id` |') !== -1 &&
      docs.indexOf('deleted_at') !== -1 && docs.indexOf('deleted_by') !== -1;
    record('K-22', 'ledgerList.remove: implemented (soft-delete fields), called by the ledger page, documented in docs/10',
      implemented && softDelete && pageCall && documented ? 'PASS' : 'FAIL',
      'implemented=' + implemented + ' softDelete=' + softDelete + ' pageCall=' + pageCall + ' docs=' + documented);
  })();

  // 第 21 轮 B21-2：终止角色的四方契约 —— 云函数门（admin + finance）、错误文案、页面长按入口、docs/10。
  // 任何一角漂移都会出现"财务长按了却说没权限"或"页面没入口、云函数放行"的静默错位。
  (function terminateRoleContract() {
    const ordersJs = source('pages', 'staff', 'requests', 'requests.js');
    const ordersWxml = source('pages', 'staff', 'requests', 'requests.wxml');
    const docs = source('docs', '10-tech-design.md');
    const gate = /status === C\.STATUS\.TERMINATED &&[\s\S]{0,120}caller\.role !== C\.ROLE\.ADMIN &&[\s\S]{0,120}caller\.role !== C\.ROLE\.FINANCE/.test(OIL_REQUEST);
    const message = OIL_REQUEST.indexOf('只有管理员和财务能终止订单') !== -1;
    // 第 25 轮 B25-3：长按改由 tap-feedback 组件回抛（bind:longpress），断言跟着换写法
    const pageEntry = (ordersWxml.indexOf('bindlongpress="onOrderLongPress"') !== -1 ||
      ordersWxml.indexOf('bind:longpress="onOrderLongPress"') !== -1) &&
      ordersJs.indexOf('role === CONFIG.ROLE.FINANCE') !== -1;
    const documented = docs.indexOf('`terminated` 只给 admin / finance') !== -1;
    record('K-23', 'terminate role: oilRequest allows admin+finance, message/page entry/docs all agree',
      gate && message && pageEntry && documented ? 'PASS' : 'FAIL',
      'gate=' + gate + ' message=' + message + ' pageEntry=' + pageEntry + ' docs=' + documented);
  })();

  // 第 22 轮 K-24：默认租户在所有云函数里是同一个值（前端 config.TENANT.default 对得上）
  (function tenantDefaultContract() {
    const names = ['login', 'tenantMigrate', 'oilRecord', 'oilRequest', 'ledgerList', 'userList', 'serviceList', 'shiftList'];
    const bad = [];
    names.forEach((fn) => {
      const src = source('cloudfunctions', fn, 'index.js');
      const hit = /DEFAULT_TENANT:\s*'([^']*)'/.exec(src);
      if (!hit || hit[1] !== CONFIG.TENANT.default) {
        bad.push(fn + '=' + (hit ? hit[1] : 'MISSING'));
      }
    });
    record('K-24', 'tenant: every cloud function DEFAULT_TENANT == config.TENANT.default',
      bad.length === 0 ? 'PASS' : 'FAIL',
      bad.length === 0 ? 'checked ' + names.length + ' functions, all=' + CONFIG.TENANT.default : bad.join(' | '));
  })();

  // 第 22 轮 K-25：隔离真的落地 —— 每个读写函数都带 tenant_id 过滤；平台超管名单默认空
  (function tenantIsolationContract() {
    const scoped = ['login', 'oilRecord', 'oilRequest', 'ledgerList', 'userList', 'serviceList', 'shiftList'];
    const bad = [];
    scoped.forEach((fn) => {
      const src = source('cloudfunctions', fn, 'index.js');
      if (src.indexOf('tenant_id') === -1) bad.push(fn + ': 没有 tenant_id 过滤');
      if (fn !== 'login' && !/PLATFORM_ADMINS:\s*\[\]/.test(src)) {
        bad.push(fn + ': 平台超管名单不是默认空');
      }
    });
    // 迁移函数必须逐个集合地补字段（users/requests/oil_records/ledger_entries 四个必查）
    const migrate = source('cloudfunctions', 'tenantMigrate', 'index.js');
    ['users', 'requests', 'oil_records', 'ledger_entries'].forEach((name) => {
      if (migrate.indexOf("'" + name + "'") === -1) bad.push('tenantMigrate: 缺集合 ' + name);
    });
    // 前端码解析：scene 前缀与 config 对得上
    const inviteSrc = source('utils', 'invite.js');
    if (inviteSrc.indexOf('CONFIG.TENANT') === -1) bad.push('invite.js: 没读 CONFIG.TENANT');
    record('K-25', 'tenant isolation: every read/write function filters by tenant_id, platform admins default empty, migration covers the named collections',
      bad.length === 0 ? 'PASS' : 'FAIL',
      bad.length === 0 ? 'checked ' + scoped.length + ' functions + tenantMigrate + invite.js' : bad.join(' | '));
  })();

  // 第 22 轮 B2 K-26：改角色的四方契约 —— 4 档白名单 / 不能改自己 / 页面入口 / docs/10 契约行
  (function setRoleContract() {
    const usersWxml = source('pages', 'admin', 'users', 'users.wxml');
    const detailPage = source('pages', 'admin', 'user-detail', 'user-detail.js');
    const detailWxml = source('pages', 'admin', 'user-detail', 'user-detail.wxml');
    const docs = source('docs', '10-tech-design.md');
    const implemented = USER_LIST.indexOf("action === 'setRole'") !== -1;
    const whitelist = /ALL_ROLES = \[C\.ROLE\.USER, C\.ROLE\.STAFF, C\.ROLE\.FINANCE, C\.ROLE\.ADMIN\]/.test(USER_LIST);
    const selfGuard = USER_LIST.indexOf('不能修改自己的角色') !== -1;
    // 第 25 轮 B25-6/B25-7：行内操作收编 —— setRole 入口从前台页搬到用户详情里页
    const pageEntry = detailPage.indexOf("action: 'setRole'") !== -1 &&
      detailWxml.indexOf('onOpenRoleSheet') !== -1 && detailWxml.indexOf('onRoleSave') !== -1 &&
      usersWxml.indexOf('onChangeRole') === -1;
    const documented = docs.indexOf('`setRole`（**第 22 轮 B2**）') !== -1;
    record('K-26', 'setRole: 4-role whitelist + self guard in userList, entry on the admin page, documented in docs/10',
      implemented && whitelist && selfGuard && pageEntry && documented ? 'PASS' : 'FAIL',
      'implemented=' + implemented + ' whitelist=' + whitelist + ' selfGuard=' + selfGuard +
      ' pageEntry=' + pageEntry + ' docs=' + documented);
  })();

  let pass = 0;
  let fail = 0;
  let unknown = 0;
  console.log('case   result   detail');
  console.log('-----  -------  ------------------------------------------');
  results.forEach(function (r) {
    if (r.verdict === 'PASS') pass += 1;
    else if (r.verdict === 'FAIL') fail += 1;
    else unknown += 1;
    console.log([r.id.padEnd(5), r.verdict.padEnd(8), r.desc + ' -> ' + r.detail].join('  '));
  });

  console.log('');
  console.log('========================================');
  console.log('PASS=' + pass + '  FAIL=' + fail + '  UNKNOWN=' + unknown + '  (total ' + results.length + ')');
  if (unknown > 0) {
    console.log('WARN: ' + unknown + ' contract(s) could not be parsed -- verify by hand, they are not verified.');
  }
  console.log('LIMIT: compares values written in files. Proves agreement, not runtime behaviour.');
  process.exitCode = fail > 0 ? 1 : 0;
}

main();
