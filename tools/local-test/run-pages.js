/**
 * Page-layer cases: role routing, form validation, guards, button behaviour.
 *
 * USAGE: node tools/local-test/run-pages.js
 *
 * This suite exists because the page layer was the last thing nobody had tested,
 * and page bugs are the silent kind: you tap, nothing happens, no error anywhere.
 */

'use strict';

const wxMock = require('./mock-wx');
const CONFIG = require('../../utils/config');
const navUtil = require('../../utils/nav');
const sessionState = require('../../utils/session-state');
const REAL_ENSURE_CONTEXT = sessionState.ensureContext;
const REAL_CONTEXT_READY = sessionState.contextReady;

wxMock.install();
const state = wxMock.state;

/**
 * JADE-02-A03-R3：jade 确认层（components/jade-dialog）在本地替身里没有真实组件可点，
 * 测试统一用这个包装驱动它 —— 页面调 `openDialog()` 时：
 *   · 把 options 记进 `page.__dialogs`（断言 danger 预设 / 文案用）；
 *   · 同步把 `jadeDialog` 置为 visible（断言“确认层已打开”用）；
 *   · 立刻按 `page.__dialogAnswer`（默认 true）/ `page.__dialogValue` 收口，Promise 不悬空。
 * 组件本身的行为（visible / value / confirm・cancel 事件）由组件级用例单独守。
 */
const instantiatePage = wxMock.instantiate;
wxMock.instantiate = function (cfg) {
  const page = instantiatePage(cfg);
  if (cfg && typeof cfg.openDialog === 'function') {
    page.__dialogs = [];
    page.openDialog = function (options) {
      const opts = Object.assign({}, options || {});
      page.__dialogs.push(opts);
      page.setData({ jadeDialog: Object.assign({}, page.data.jadeDialog || {}, opts, { visible: true }) });
      const answer = page.__dialogAnswer === undefined ? true : !!page.__dialogAnswer;
      return Promise.resolve({
        confirm: answer,
        content: page.__dialogValue === undefined ? '' : String(page.__dialogValue),
      });
    };
  }
  return page;
};

const CASES = [];
function must(id, desc, spec) {
  CASES.push(Object.assign({ id: id, desc: desc, kind: 'must' }, spec));
}

/** X 迁移（2026-10-14，A02）：详情读面已改 `oilRequest.detailV2`（按 orderId 直取）。
 *  本文件的既有用例夹具统一在这里构造"平铺订单对象＋按需 capabilities"响应；
 *  A02 专项三套（run-interaction-events / run-ledger-pages / run-coupon-pages）由各自文件自证。 */
function detailV2Reply(order, caps) {
  return {
    result: {
      ok: true,
      data: Object.assign({}, order, {
        capabilities: Object.assign({
          canAccept: false, canComplete: false, canTerminate: false, canEditPending: false,
          canConfirm: false, canCreateAmendment: false, canConfirmAmendment: false,
        }, caps || {}),
      }),
    },
  };
}

function ok(data) {
  return function () { return { result: { ok: true, data: data } }; };
}
function fail(code, message) {
  return function () { return { result: { ok: false, code: code, message: message } }; };
}

// A02-F1: only the five migrated cases below use this local R4 transport fixture.
// Real frontend methods remain intact; no global timer/storage/auth monkey-patches.
function a02Fixture(identity, complete) {
  const assert = require('assert'), crypto = require('crypto');
  const f = { identity: identity === undefined ? 'user' : identity, bound: false };
  f.view = function () {
    const id = f.identity, done = !!complete;
    const personalProfile = { displayName: done ? '已存称呼' : '', contactPhone: '' };
    const identities = { user: { profileComplete: done && id === 'user', serviceDraft: done && id === 'user' ? { shopName: '已存门店', shopAddress: '已存地址', contactPhone: '' } : {} },
      owner: { profileComplete: done && id === 'owner', agentDraft: done && id === 'owner' ? { tenantDisplayName: '已存代理' } : {} } };
    return { contractRevision: '2.1-r4', selectedIdentity: id, nextIdentity: id,
      nextStep: id === null ? 'chooseIdentity' : id === 'user' ? (done ? 'bindAgent' : 'customerProfile') : (done ? 'activateOwner' : 'ownerProfile'),
      routeState: id === null ? null : id === 'user' ? 'needsBinding' : 'needsActivation', personalProfile,
      personalProfileVersion: done ? 2 : 1, onboardingVersion: done ? 3 : id === null ? 1 : 2, identities,
      identityProfile: id === null ? null : id === 'user' ? { shopName: done ? '已存门店' : '', shopAddress: done ? '已存地址' : '' } : { tenantDisplayName: done ? '已存代理' : '' } };
  };
  f.reply = data => ({ result: { code: 0, data } });
  f.short = function () { const now = Date.now(); return Object.assign(f.view(), { accountId: 'fixture-r4-account', sessionToken: 'fixture-short-session',
    serverNowMs: now, sessionExpiresAt: now + 7200000, expiresAt: now + 7200000, contextExpiresAt: null, tenant: null, persistentEnabled: false }); };
  f.context = function () { const now = Date.now(); return { accountId: 'fixture-r4-account', sessionToken: 'fixture-short-session',
    nextIdentity: f.identity, identity: f.bound ? 'user' : 'account', role: f.bound ? 'user' : null,
    tenant: f.bound ? { tenantId: 'leicheng', memberId: 'fixture-member' } : null, tenantDisplayName: f.bound ? '莆田' : null,
    routeState: f.bound ? 'ready' : f.identity === 'owner' ? 'needsActivation' : 'needsBinding', bindingVersion: f.bound ? 2 : 1, contextVersion: f.bound ? 2 : 1,
    contextToken: crypto.randomBytes(32).toString('base64url'), serverNowMs: now, sessionExpiresAt: now + 7200000, expiresAt: now + 7200000, contextExpiresAt: now + 600000 }; };
  const device = crypto.randomBytes(32).toString('hex'), revoke = crypto.randomBytes(32).toString('hex');
  f.resolve = code => ({ valid: true, reason: '', code, tenantId: 'leicheng', tenantName: '莆田' });
  f.bind = () => { f.bound = true; return { requiresContextRefresh: true, bindingVersion: 2, tenantDisplayName: '莆田' }; };
  state.app = { globalData: {} }; sessionState.beginRuntime(state.app);
  state.handler = async function (name, d) {
    if (name === 'authAccount') {
      if (d.action === 'loginOrRegister') return f.reply(f.short());
      if (d.action === 'getRegistrationOptions') return f.reply({contractRevision:'ae-20261029-v1',
        username:{min:2,max:24,pattern:'^[0-9A-Za-z_\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF]{2,24}$',caseSensitive:false},password:{min:6,max:64},
        terms:{available:true,termsVersion:'terms-fixture',termsText:'正式条款测试正文',privacyVersion:'privacy-fixture',privacyText:'正式隐私测试正文'},
        methods:{username:{available:true,reason:null},phoneCode:{available:false,reason:'PROVIDER_UNAVAILABLE'},wechat:{available:true,reason:null}}});
      if (d.action === 'registerUsername') {
        assert(['user','owner'].includes(d.identity));assert(d.registrationConsent&&d.registrationConsent.termsVersion==='terms-fixture');
        f.identity=d.identity;complete=true;const now=Date.now();
        return f.reply({contractRevision:'ae-20261029-v1',accountId:'fixture-r4-account',completed:true,selectedIdentity:d.identity,
          nextStep:d.identity==='user'?'bindAgent':'activateOwner',routeState:d.identity==='user'?'needsBinding':'needsActivation',
          sessionToken:'fixture-registered-session',expiresAt:now+7200000,sessionExpiresAt:now+7200000,contextExpiresAt:null,tenant:null,
          onboardingVersion:1,personalProfileVersion:1});
      }
      if (d.action === 'getOnboarding') return f.reply(f.view());
      if (d.action === 'selectEntryIdentity') { assert.strictEqual(f.identity, null); f.identity = d.identity; return f.reply(f.view()); }
      if (d.action === 'completeIdentityProfile') {
        assert.strictEqual(d.identity, f.identity); assert.strictEqual(d.expectedPersonalVersion, 1); assert.strictEqual(d.expectedOnboardingVersion, 2);
        complete = true; const v = f.view(); v.personalProfile = d.personalProfile; v.identityProfile = d.identityProfile; return f.reply(v);
      }
      if (d.action === 'enableDeviceResume') return f.reply({ grantId: 'fixture-grant', deviceToken: device, revokeSecret: revoke });
      if (d.action === 'resumeDevice') { assert.strictEqual(d.deviceToken, device); return f.reply(f.short()); }
      if (d.action === 'refreshContext') { const v = f.context(); delete v.sessionToken; return f.reply(v); }
      if (d.action === 'switchIdentity') {
        assert.strictEqual(d.identity, 'user'); assert(f.bound);
        return f.reply(Object.assign(f.context(), {
          identityResume: { state: 'synchronized', grantId: 'fixture-grant', selectedIdentity: 'user' },
        }));
      }
    }
    if (name === 'agentCode' && d.action === 'resolve') return f.reply(f.resolve(d.code));
    if (name === 'agentCode' && d.action === 'bindV2') return f.reply(f.bind(d));
    throw Object.assign(Error('unexpected fixture call ' + name + ':' + d.action), { code: 'INVALID_PARAM' });
  };
  f.actions = () => state.cloudCalls.map(c => c.name + ':' + c.data.action);
  f.page = async function (file) { const p = wxMock.instantiate(wxMock.loadPage(file)); if (p.onLoad) await p.onLoad(); await a05Tick(); return p; };
  f.auth = () => sessionState.authenticate('loginOrRegister', { method: 'wechat', clientRequestId: sessionState.requestId() });
  // A fresh App in the next legacy case must not inherit this fixture's module-local CLOCK anchor.
  f.cleanup = () => sessionState.beginRuntime(state.app);
  f.assert = assert; return f;
}

// ===== JADE-03-A05 共享夹具（statistics 信封 / 统计页实例）=====
function a05Tick() {
  return new Promise(function (r) { setImmediate(r); });
}

/** JADE-V2（API-06）moneyOverview 夹具：默认 2026-10 月，31 桶（1–6 过去/当前，7–31 未来 null）。
 *  X 2026-10-11 迁移：原 V1 夹具（schemaVersion 1／trend／occurred／pendingCount／incomeComposition）
 *  随 A06 的 V2 适配层一并退役；字段名按 API-06 现物。 */
function a05Money(overrides) {
  const series = [];
  for (let day = 1; day <= 31; day += 1) {
    const key = '2026-10-' + String(day).padStart(2, '0');
    if (day > 6) {
      series.push({ bucket: key, label: day + '日', incomeCents: null, expenseCents: null, balanceCents: null, partial: false });
      continue;
    }
    const income = day === 1 ? 50000 : 0;
    const expense = day === 2 ? 20000 : 0;
    series.push({
      bucket: key, label: day + '日',
      incomeCents: income, expenseCents: expense, balanceCents: income - expense,
      partial: day === 6,
    });
  }
  return Object.assign({
    schemaVersion: 2, currency: 'CNY', timezone: 'Asia/Shanghai',
    periodType: 'month', period: '2026-10',
    start: '2026-10-01T00:00:00+08:00', endExclusive: '2026-11-01T00:00:00+08:00',
    asOf: '2026-10-06T18:00:00+08:00', complete: true, aggregationVersion: 2,
    bookId: 'work:t-1',
    incomeCents: 50000, actualReceiptsCents: 50000, couponIncomeCents: 0,
    expenseCents: 20000, couponExpenseCents: 0, balanceCents: 30000,
    series: series,
    composition: [{ key: 'fuel', label: '加油', direction: 'expense', amountCents: 20000 }],
  }, overrides || {});
}

/** JADE-V2 ledgerBook.list 夹具：一个工作账本（页面进入统计前先解析当前账本）。 */
function a05Books(overrides) {
  return Object.assign({
    items: [{ bookId: 'work:t-1', name: '工作账本', type: 'work', version: 0, isDefault: true, virtual: true }],
    total: 1,
  }, overrides || {});
}

/** JADE-V2（API-06）customerOverview 夹具：两条人数线＋消费金额；X 2026-10-11 迁移。 */
function a05Customers(overrides) {
  const series = [];
  for (let day = 1; day <= 30; day += 1) {
    const key = '2026-10-' + String(day).padStart(2, '0');
    if (day > 5) {
      series.push({ bucket: key, label: day + '日', consumingCustomerCount: null, newRegisteredCustomerCount: null, consumptionCents: null, partial: false });
      continue;
    }
    series.push({
      bucket: key, label: day + '日',
      consumingCustomerCount: day === 1 ? 3 : 1,
      newRegisteredCustomerCount: day === 1 ? 2 : 0,
      consumptionCents: day === 1 ? 70000 : 0,
      partial: day === 5,
    });
  }
  return Object.assign({
    schemaVersion: 2, currency: 'CNY', timezone: 'Asia/Shanghai',
    periodType: 'month', period: '2026-10',
    start: '2026-10-01T00:00:00+08:00', endExclusive: '2026-11-01T00:00:00+08:00',
    asOf: '2026-10-05T18:00:00+08:00', complete: true, aggregationVersion: 2,
    registeredCustomerCount: 48, newRegisteredCustomerCount: 2, consumingCustomerCount: 4,
    consumptionCents: 70000, orderCount: 3, series: series,
  }, overrides || {});
}

/** JADE-V2（API-06）customerRanking 夹具：customerId 稳定排序、历史客户 null 不可点；X 2026-10-11 迁移。 */
function a05Ranking(items, overrides) {
  const list = items || [
    { rank: 1, customerId: 'u-1', displayName: '老李饭店', internalCode: null, detailAvailable: true, consumptionCents: 70000, orderCount: 3 },
    { rank: 2, customerId: 'u-2', displayName: '海边餐馆', internalCode: null, detailAvailable: true, consumptionCents: 50000, orderCount: 2 },
    { rank: 3, customerId: null, displayName: '历史客户', internalCode: null, detailAvailable: false, consumptionCents: 30000, orderCount: 1 },
  ];
  return Object.assign({
    schemaVersion: 2, currency: 'CNY', timezone: 'Asia/Shanghai',
    periodType: 'month', period: '2026-10',
    start: '2026-10-01T00:00:00+08:00', endExclusive: '2026-11-01T00:00:00+08:00',
    asOf: '2026-10-06T18:00:00+08:00', complete: true, aggregationVersion: 2,
    items: list, total: list.length, nextCursor: null,
  }, overrides || {});
}

function a05StatsPage() {
  state.app = trustedApp('admin', 'admin-x');
  return wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-stats/ledger-stats.js'));
}

/** JADE-V2（API-06）customerDetail 夹具；X 2026-10-11 迁移（原 V1 无同名件）。 */
function a05Detail(overrides) {
  const series = [];
  for (let day = 1; day <= 31; day += 1) {
    const key = '2026-10-' + String(day).padStart(2, '0');
    series.push({ bucket: key, label: day + '日', consumptionCents: day === 1 ? 70000 : 0, partial: day === 1 });
  }
  return Object.assign({
    schemaVersion: 2, currency: 'CNY', timezone: 'Asia/Shanghai',
    periodType: 'month', period: '2026-10',
    start: '2026-10-01T00:00:00+08:00', endExclusive: '2026-11-01T00:00:00+08:00',
    asOf: '2026-10-06T18:00:00+08:00', complete: true, aggregationVersion: 2,
    profileSummary: { displayName: '老李饭店', internalCode: 'VIP-1' },
    consumptionCents: 70000, actualReceiptsCents: 50000, originalDebtCents: 10000,
    couponCents: 0, orderCount: 3, actualLitres: 120, currentDebtCents: 15000,
    debtAsOf: '2026-10-06T18:00:00+08:00', series: series, recentRecordsCursor: 'cur-1',
  }, overrides || {});
}


/**
 * 第 18 轮：canvas 替身 —— 按选择器给"节点 + 尺寸"，并把画过的东西记账。
 *   `sizes` 例：`{ '#ledgerStatsCanvas': {width:300,height:200}, '.ledger-stream': {height:400} }`
 * 只支持页面用到的那几种链：`.in().select().fields().exec()` 与 `.select().boundingClientRect().exec()`。
 */

// R4等价迁移：向上双柱及图下读数取代镜像柱/悬浮气泡，不改业务规则。
function r4Read(rel) { return require('fs').readFileSync(require('path').join(wxMock.ROOT,rel),'utf8'); }
function r4Geometry(type, width) {
 const page=a05StatsPage(); page.setData({periodType:type});
 const rows=Array.from({length:6},function(_,i){return {bucket:'2025-'+String(i+1).padStart(2,'0'),
   occurred:i!==5,partial:i===4,incomeCents:i===5?null:i===4?0:(i+1)*10000,
   expenseCents:i===5?null:i===4?0:(i+1)*5000,incomeText:i===5?'未发生':'¥'+(i+1)+'00.00',expenseText:i===5?'未发生':'¥'+(i+1)+'50.00'};});
 page.scheduleCharts=function(){};page.installBarRows(rows,false);
 const log={fills:[],texts:[],arcs:[],lines:[]};
 const ctx={font:'',fillStyle:'',textAlign:'',textBaseline:'',path:[],
   beginPath(){this.path=[];},moveTo(x,y){this.path.push([x,y]);},lineTo(x,y){this.path.push([x,y]);},
   quadraticCurveTo(x,y,u,v){this.path.push([x,y],[u,v]);},closePath(){},fill(){log.fills.push({color:this.fillStyle,path:this.path.slice()});},
   fillRect(x,y,w,h){log.lines.push({x,y,w,h,color:this.fillStyle});},
   fillText(text,x,y){log.texts.push({text:String(text),x,y,font:this.font,color:this.fillStyle,align:this.textAlign});},
   arc(x,y,r,s,e){log.arcs.push({x,y,r,s,e});}};
 page.drawBars(ctx,width||300,140);return {page,rows,log,ctx,geom:page.barGeom};
}
function r4Result(pass,note){return {pass:!!pass,note:note||'R4逻辑/静态证据，非微信实测'};}

function stubCanvas(sizes) {
  const log = { __queries: 0 }; // 第 18 轮：顺带记"一共查了几次"（两个 canvas 应各查一次）
  global.wx.getSystemInfoSync = function () { return { windowWidth: 375, pixelRatio: 1 }; };
  global.wx.createSelectorQuery = function () {
    log.__queries += 1;
    let current = '';
    let rectCb = null;
    const query = {
      in: function () { return query; },
      select: function (selector) { current = selector; rectCb = null; return query; },
      fields: function () { return query; },
      boundingClientRect: function (cb) { rectCb = cb; return query; },
      exec: function (cb) {
        const size = sizes[current] || null;
        if (rectCb) {
          rectCb(size || { height: 400, width: 375, left: 0, top: 0 });
          if (cb) cb([]);
          return;
        }
        if (!size) { cb([]); return; }
        if (!log[current]) log[current] = { rects: [], strokes: [], texts: [], textDraws: [], order: 0, paths: 0 };
        const entry = log[current];
        const ctx = {
          fillRect: function (x, y, w, h) {
            entry.rects.push({ x: x, y: y, w: w, h: h, color: this.fillStyle, order: entry.order++ });
          },
          strokeRect: function (x, y, w, h) {
            entry.strokes.push({ x: x, y: y, w: w, h: h, color: this.strokeStyle, order: entry.order++ });
          },
          // 第 20 轮 P-124：X 轴月份数字要核"位置 / 字号 / 颜色 / 绘制顺序" —— 逐条记下来（texts 仍只存字符串）
          fillText: function (t, x, y) {
            const text = String(t);
            entry.texts.push(text);
            entry.textDraws.push({
              text: text, x: Number(x), y: Number(y), font: this.font, color: this.fillStyle,
              align: this.textAlign, baseline: this.textBaseline, order: entry.order++,
            });
          },
          strokeText: function (t) { entry.texts.push(String(t)); },
          // 第 19 轮：圆环的引线 / 选中描边走的是 path（stroke / lineTo），替身也得认
          stroke: function () { entry.paths += 1; entry.strokes.push({ kind: 'path', color: this.strokeStyle }); },
          lineTo: function () {}, quadraticCurveTo: function () {},
          measureText: function (t) { return { width: String(t).length * 9 }; },
          clearRect: function () {}, fill: function () {}, scale: function () {},
          beginPath: function () {}, moveTo: function () {}, arc: function () {}, closePath: function () {},
        };
        cb([{
          node: { width: 0, height: 0, getContext: function () { return ctx; } },
          width: size.width, height: size.height,
        }]);
      },
    };
    return query;
  };
  return log;
}

function unstubCanvas() {
  delete global.wx.createSelectorQuery;
  delete global.wx.getSystemInfoSync;
}

// ---------- index: 启动恢复链（R2；正常恢复不再 switchIdentity） ----------
// 需求方 2026-09-28：**不做工作台**；财务/老板落地＝账面，staff＝订单，user＝加油。
// R2-AB-TRIAGE-20261016：只迁移本文件夹具；生产与共享 mock 保持冻结。
const IDX_LANDING = {
  admin: '/pages/finance/summary/summary',
  staff: '/pages/staff/requests/requests',
  user: '/pages/user/request/request',
  finance: '/pages/finance/summary/summary',
};
function idxWithResume() {
  // 冷启动必须是独立 App，不能只换 handler 却复用前一角色的有效 auth。
  // 不 reset 导航记录，P-48/49 仍检查全部运行态的真实导航历史。
  state.app = { globalData: {} };
  sessionState.beginRuntime(state.app);
  state.storage['auth:device-resume:v1'] = { grantId: 'g-1',
    deviceToken: require('crypto').randomBytes(32).toString('hex'),
    revokeSecret: require('crypto').randomBytes(32).toString('hex') };
}
/** mock 的 instantiate 不触发 onLoad：这里显式调用一次并等它完成（_routing 单飞守卫拒绝重入）。 */
async function idxBoot() {
  const page = wxMock.instantiate(wxMock.loadPage('pages/index/index.js'));
  await page.routeByRole();
  return page;
}
function idxChain(role, over) {
  const selected = role === 'admin' ? 'owner' : 'user';
  const sessionToken = require('crypto').randomBytes(32).toString('base64url');
  return function (name, data) {
    if (name !== 'authAccount') throw new Error('unexpected ' + name + ':' + data.action);
    if (data.action === 'resumeDevice') {
      const expiry = Date.now() + 7199000;
      return { result: { code: 0, data: { contractRevision: '2.1', authRevision: 'R2', accountId: 'acc-1', bindingVersion: 1,
        nextIdentity: selected, routeState: 'ready', sessionToken: sessionToken, sessionExpiresAt: expiry, expiresAt: expiry } } };
    }
    if (data.action === 'refreshContext') {
      if (data.sessionToken !== sessionToken) throw new Error('refresh must retain the resumed short session');
      const now = Date.now(), expiry = now + 7199000;
      return { result: { code: 0, data: Object.assign({
        contractRevision: '2.1', authRevision: 'R2', accountId: 'acc-1', bindingVersion: 1, nextIdentity: selected,
        routeState: 'ready', serverNowMs: now, sessionExpiresAt: expiry, expiresAt: expiry, contextExpiresAt: now + 599000,
        contextToken: require('crypto').randomBytes(32).toString('base64url'), identity: selected, role: role,
        tenant: { tenantId: 'leicheng', memberId: role === 'admin' ? null : 'm-1' },
        tenantDisplayName: '磊城', contextVersion: 2, needsBinding: false, needsActivation: false,
      }, over || {}) } };
    }
    throw new Error('unexpected action ' + data.action);
  };
}
[
  { id: 'P-01', role: 'admin', expect: '/pages/finance/summary/summary' },
  { id: 'P-02', role: 'staff', expect: '/pages/staff/requests/requests' },
  { id: 'P-03', role: 'user', expect: '/pages/user/request/request' },
  { id: 'P-30', role: 'finance', expect: '/pages/finance/summary/summary' },
  // 脏 routeState 的恢复上下文必须安全拒绝，不按页面位置猜角色落地。
  { id: 'P-47', role: 'user', over: { routeState: 'unknown' }, expect: '' },
  // 无会话：停在安全入口（不自动跳登录链），加一步用户主动去登录/注册。
  { id: 'P-04', role: '', expect: '' },
].forEach(function (c) {
  must(c.id, 'index ' + (c.role ? c.id === 'P-47' ? 'rejects malformed restore context' : 'restores role=' + c.role : 'safe entry') + ' by session chain', {
    run: async function () {
      if (c.role) {
        idxWithResume();
        state.handler = idxChain(c.role, c.over);
      }
      const page = await idxBoot();
      const base = {
        redirect: state.redirects[state.redirects.length - 1] || '',
        expect: c.expect,
        loadingDone: page.data.loading === false,
        rejected: !!page.data.errorMessage,
        errorCode: (sessionState.contextStatus().error || {}).code || '',
        errorMessage: page.data.errorMessage,
        chain: state.cloudCalls.map(function (x) { return x.data.action; }).join(','),
        role: navUtil.roleOf(''),
      };
      if (c.role && c.id !== 'P-47') {
        const beforeFresh = state.cloudCalls.length;
        await idxBoot();
        base.freshRequests = state.cloudCalls.length - beforeFresh;
      }
      if (c.id === 'P-04') {
        const before = state.navCalls.length;
        base.sheetOpens = 0;
        page.selectComponent = function (selector) {
          if (selector !== '#login-sheet') return null;
          return { open: function () { base.sheetOpens++; page.onSheetVisibility({ detail: { visible: true } }); } };
        };
        // R4：单入口十连点仍只开一层，安全入口不再跳两张退役表单页。
        await Promise.all(Array.from({ length: 10 }, function () { return page.onLogin(); }));
        base.sheetOpen = page.data.sheetOpen;
        base.navs = state.navCalls.slice(before).map(function (n) { return n.url; }).join('|');
      }
      return base;
    },
    check: function (r) {
      // 成功路径 redirect 即销毁页面（loading 保持 true 不设），失败/入口路径才要求 loadingDone。
      let pass = r.redirect === r.expect;
      if (c.id === 'P-47') pass = pass && r.rejected === true && r.loadingDone && r.chain === 'resumeDevice,refreshContext' &&
        r.errorCode === 'CONTRACT_MISSING' && r.errorMessage === '身份响应不完整，请重新登录';
      else if (c.role) pass = pass && r.role === c.role && r.chain === 'resumeDevice,refreshContext' && r.freshRequests === 0;
      if (c.id === 'P-04') pass = pass && r.rejected === false && r.loadingDone && r.chain === '' && r.navs === '' && r.sheetOpens === 1 && r.sheetOpen === true;
      return { pass: pass, note: 'redirect=' + JSON.stringify(r.redirect) + ' rejected=' + r.rejected +
        ' chain=' + r.chain + ' freshRequests=' + r.freshRequests + ' error=' + r.errorMessage + (r.navs ? ' navs=' + r.navs : '') };
    },
  });
});

// 需求方 2026-09-28：**不做工作台**。这条是"别再回头看它"的守门用例：
// 任何一个角色、任何一种脏角色值，都不许被送到 pages/workbench/。
must('P-48', 'no role is ever routed to the retired workbench page', {
  run: async function () {
    let landed = 0;
    const apps = new Set(), chains = [];
    for (const role of ['admin', 'staff', 'finance', 'user']) {
      idxWithResume();
      apps.add(state.app);
      const beforeCalls = state.cloudCalls.length, beforeNav = state.redirects.length;
      state.handler = idxChain(role);
      const page = await idxBoot();
      chains.push(state.cloudCalls.slice(beforeCalls).map(function (x) { return x.data.action; }).join(','));
      if (state.redirects.length === beforeNav + 1 && state.redirects[beforeNav] === IDX_LANDING[role]) landed += 1;
    }
    idxWithResume();
    apps.add(state.app);
    const beforeBad = state.redirects.length;
    state.handler = idxChain('user', { routeState: 'unknown' });
    const bad = await idxBoot();
    const rejected = bad.data.loading === false && bad.data.errorMessage === '身份响应不完整，请重新登录' && state.redirects.length === beforeBad;
    const hits = state.navCalls.map(function (x) { return x.url; }).concat(state.redirects).filter((u) => u.indexOf('/pages/workbench/') !== -1);
    return { hits: hits.join(','), landed: landed, rejected: rejected, apps: apps.size,
      correctChains: chains.every(function (x) { return x === 'resumeDevice,refreshContext'; }) };
  },
  check: function (r) {
    return { pass: r.hits === '' && r.landed === 4 && r.rejected === true && r.apps === 5 && r.correctChains,
      note: 'landed=' + r.landed + ' rejected=' + r.rejected + ' independentApps=' + r.apps + ' R2chains=' + r.correctChains + ' workbench=' + (r.hits || 'none') };
  },
});

// 第 2 轮拍板（需求方 2026-09-28）：**财务 / 老板的落地页 = 账面**。
// 这条用例专门守它 —— 只改 P-01/P-30 的期望值容易被后来的人当成"顺手改绿"，
// 这里让"财务/老板不去订单页"这件事有独立的名字。
must('P-49', 'finance and admin land on 账面; staff on 订单; user on 加油', {
  run: async function () {
    const got = {};
    const apps = new Set(), chains = [];
    for (const role of ['finance', 'admin', 'staff', 'user']) {
      idxWithResume();
      apps.add(state.app);
      const before = state.redirects.length, beforeCalls = state.cloudCalls.length;
      state.handler = idxChain(role);
      const page = await idxBoot();
      got[role] = state.redirects.length === before + 1 ? state.redirects[before] : '';
      chains.push(state.cloudCalls.slice(beforeCalls).map(function (x) { return x.data.action; }).join(','));
    }
    got.independentApps = apps.size;
    got.correctChains = chains.every(function (x) { return x === 'resumeDevice,refreshContext'; });
    return got;
  },
  check: function (r) {
    return {
      pass:
        r.finance === '/pages/finance/summary/summary' &&
        r.admin === '/pages/finance/summary/summary' &&
        r.staff === '/pages/staff/requests/requests' &&
        r.user === '/pages/user/request/request' && r.independentApps === 4 && r.correctChains,
      note:
        'finance=' + r.finance + ' admin=' + r.admin +
        ' staff=' + r.staff + ' user=' + r.user + ' independentApps=' + r.independentApps + ' R2chains=' + r.correctChains,
    };
  },
});

must('P-05', 'index retains the exact restore error for late entry; only explicit retry sends again; missing-message fallback stays visible', {
  run: async function () {
    idxWithResume();
    state.handler = fail('NETWORK_ERROR', '网络异常，请检查网络后重试');
    const page = await idxBoot();
    const failed = { errorMessage: page.data.errorMessage, loading: page.data.loading, redirects: state.redirects.length };
    const savedError = sessionState.contextStatus().error;
    const failedCalls = state.cloudCalls.length;
    state.handler = idxChain('user');
    const late = await idxBoot();
    const cached = { message: late.data.errorMessage, loading: late.data.loading, calls: state.cloudCalls.length,
      sameError: sessionState.contextStatus().error === savedError, redirects: state.redirects.length };
    await page.onRetry();
    const retried = state.redirects[state.redirects.length - 1] || '';
    const retryChain = state.cloudCalls.slice(failedCalls).map(function (x) { return x.data.action; }).join(',');
    idxWithResume();
    const beforeFallback = { calls: state.cloudCalls.length, redirects: state.redirects.length };
    state.handler = function () { throw Object.assign(new Error(''), { code: 'NETWORK_ERROR' }); };
    const noMessage = await idxBoot();
    const fallbackCalls = state.cloudCalls.length;
    const fallbackLate = await idxBoot();
    return { failed: failed, cached: cached, failedCalls: failedCalls, retried: retried, retryChain: retryChain,
      fallback: { message: noMessage.data.errorMessage, loading: noMessage.data.loading,
        lateMessage: fallbackLate.data.errorMessage, lateLoading: fallbackLate.data.loading,
        requests: fallbackCalls - beforeFallback.calls, extraRequests: state.cloudCalls.length - fallbackCalls,
        redirects: state.redirects.length - beforeFallback.redirects } };
  },
  check: function (r) {
    return {
      pass: r.failed.errorMessage === '网络异常，请检查网络后重试' && r.failed.loading === false && r.failed.redirects === 0 && r.failedCalls === 1 &&
        r.cached.message === r.failed.errorMessage && r.cached.loading === false && r.cached.calls === r.failedCalls && r.cached.sameError && r.cached.redirects === 0 &&
        r.retried === '/pages/user/request/request' && r.retryChain === 'resumeDevice,refreshContext' &&
        r.fallback.message === '恢复登录失败，请重试' && r.fallback.loading === false && r.fallback.lateMessage === r.fallback.message &&
        r.fallback.lateLoading === false && r.fallback.requests === 1 && r.fallback.extraRequests === 0 && r.fallback.redirects === 0,
      note: 'msg=' + JSON.stringify(r.failed.errorMessage) + ' loading=' + r.failed.loading + ' cached=' + JSON.stringify(r.cached) +
        ' retry=' + JSON.stringify(r.retried) + '/' + r.retryChain + ' fallback=' + JSON.stringify(r.fallback),
    };
  },
});

// ---------- register ----------
must('P-06', 'R4 首次资料空称呼拒写（仅允许读取资料）', {
  run: async function () {
    const f = a02Fixture('user', false); await f.auth();
    const page = await f.page('pages/account/onboarding/onboarding.js');
    page.setData({ displayName: '   ', contactPhone: '', shopName: '测试门店', shopAddress: '' });
    await page.onSave();
    return { loaded: page.data.loaded, calls: f.actions(), error: page.data.errorMessage };
  },
  check: function (r) { return { pass: r.loaded && r.calls.join(',') === 'authAccount:loginOrRegister,authAccount:getOnboarding' && r.error.indexOf('个人称呼') !== -1,
    note: '调用=' + JSON.stringify(r.calls) + ' error=' + r.error }; },
});

must('P-07', 'R4 首次资料非法联系手机拒写（仅允许读取资料）', {
  run: async function () {
    const f = a02Fixture('user', false); await f.auth();
    const page = await f.page('pages/account/onboarding/onboarding.js');
    page.setData({ displayName: '测试称呼', contactPhone: '1380013800', shopName: '测试门店', shopAddress: '' });
    await page.onSave();
    return { loaded: page.data.loaded, calls: f.actions(), error: page.data.errorMessage };
  },
  check: function (r) { return { pass: r.loaded && r.calls.join(',') === 'authAccount:loginOrRegister,authAccount:getOnboarding' && r.error.indexOf('11') !== -1,
    note: '调用=' + JSON.stringify(r.calls) + ' error=' + r.error }; },
});

must('P-08', 'R5 注册页不再提供用户名密码，统一进入身份选择', {
  run: async function () {
    wxMock.reset();
    const f = a02Fixture(null, false), assert = f.assert;
    await f.auth();
    await f.page('pages/account/register/register.js');
    const accountWxml = require('fs').readFileSync(require('path').join(wxMock.ROOT, 'pages/account/register/register.wxml'), 'utf8');
    const identityWxml = require('fs').readFileSync(require('path').join(wxMock.ROOT, 'pages/account/identity/identity.wxml'), 'utf8');
    assert(!accountWxml.includes('data-field="username"'));
    assert(!accountWxml.includes('type="password"'));
    assert(identityWxml.includes('注册 · 选择身份'));
    assert(identityWxml.includes('identity-card') && identityWxml.includes('onPickUser') && identityWxml.includes('onPickOwner'));
    assert.strictEqual(state.redirects.at(-1), '/pages/account/identity/identity');
    return { pass: true, note: JSON.stringify({ redirect: state.redirects.at(-1), calls: f.actions(), accountRegister: 'NO_PASSWORD_FORM' }) };
  },
  check: function (r) { return r.__threw ? { pass: false, note: r.__threw } : r; },
});

// ---------- user home ----------
must('P-09', 'R6 home removes the legacy personal refuel form and keeps only order-based estimation', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/user/home/home.wxml'), 'utf8');
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'pages/user/home/home.js'), 'utf8');
    return {
      oldButton: wxml.indexOf('记录一次加油') !== -1,
      oldForm: wxml.indexOf('recordAmount') !== -1 || wxml.indexOf('onSubmitRecord') !== -1,
      oldMethods: js.indexOf('onSubmitRecord()') !== -1 || js.indexOf("action: 'add'") !== -1,
      estimate: wxml.indexOf('remainPercent') !== -1 && wxml.indexOf('avgDailyText') !== -1,
    };
  },
  check: function (r) {
    return {
      pass: !r.oldButton && !r.oldForm && !r.oldMethods && r.estimate,
      note: JSON.stringify(r),
    };
  },
});

must('P-10', 'R6 home displays five-order percentage and average daily consumption', {
  run: async function () {
    state.app = trustedApp('user');
    state.handler = ok({
      list: [],
      shouldRemind: true,
      warnPercent: 20,
      totalDebt: 0,
      oilEstimate: {
        eligible: true, sampleSize: 5, requiredSampleSize: 5, remainPercent: 15,
        avgDailyLitres: 42, shouldRemind: true, warnPercent: 20,
        latestOrderId: 'o5', eligibleAt: '2026-11-01T00:00:00.000Z',
        promptAt: '2026-11-15T00:00:00.000Z',
      },
      oilReminder: {
        eligible: true, promptReached: false, promptDue: false, enabled: false,
        templateConfigured: false, templateId: '', authorizationState: 'unknown',
      },
    });
    const page = wxMock.instantiate(wxMock.loadPage('pages/user/home/home.js'));
    page.refreshIdentity();
    await page.loadRecords();
    return {
      calls: state.cloudCalls.map(function (c) { return c.name + ':' + c.data.action; }).join(','),
      remain: page.data.remainPercent,
      avg: page.data.avgDailyText,
      remind: page.data.shouldRemind,
      sample: page.data.estimateSampleText,
    };
  },
  check: function (r) {
    return {
      pass: r.calls === 'oilRecord:list' && r.remain === 15 && r.avg === '42' &&
        r.remind === true && r.sample.indexOf('最近5次完成订单') !== -1,
      note: 'calls=' + r.calls + ' remain=' + r.remain + ' avg=' + r.avg + ' sample=' + r.sample,
    };
  },
});

// ---------- admin: the enable/disable button ----------
must('P-11', '第25轮 B25-7：用户详情·停用/启用 —— active=true 点它发 isActive=false（按数据状态，不看 dataset 字符串）', {
  run: async function () {
    state.handler = function (name, data) {
      if (name === 'userList' && data.action === 'detail') {
        return { result: { ok: true, data: { user: { nick_name: 'shopA', role: 'user', is_active: true, total_debt: 0, debt_settled_total: 0, debt_unlock_until: 0, phone_masked: '', store_name: '', created_at: 1, isSelf: false }, recent: [] } } };
      }
      return { result: { ok: true, data: { updated: true } } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
    page.setData({ id: 'doc_1', user: { nick_name: 'shopA', is_active: true } });
    page.__dialogAnswer = true;
    await page.onToggleActive();
    const call = state.cloudCalls.filter(function (c) { return c.data.action === 'setActive'; })[0];
    const dlg = page.__dialogs[0] || {};
    return { sent: call ? call.data : null, danger: dlg.danger === true, message: String(dlg.message || ''), modals: state.modalCount };
  },
  check: function (r) {
    return {
      pass: !!r.sent && r.sent.action === 'setActive' && r.sent.isActive === false &&
        r.danger === true && r.message.indexOf('历史记录保留') !== -1 && r.modals === 0,
      note: 'isActive=' + JSON.stringify(r.sent && r.sent.isActive) + ' danger=' + r.danger +
        ' 停用文案=' + r.message + ' 系统 modal=' + r.modals,
    };
  },
});

must('P-12', '第25轮 B25-7：用户详情·停用/启用 —— active=false 点它发 isActive=true', {
  run: async function () {
    state.handler = function (name, data) {
      if (name === 'userList' && data.action === 'detail') {
        return { result: { ok: true, data: { user: { nick_name: 'shopA', role: 'user', is_active: false, total_debt: 0, debt_settled_total: 0, debt_unlock_until: 0, phone_masked: '', store_name: '', created_at: 1, isSelf: false }, recent: [] } } };
      }
      return { result: { ok: true, data: { updated: true } } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
    page.setData({ id: 'doc_1', user: { nick_name: 'shopA', is_active: false } });
    page.__dialogAnswer = true;
    await page.onToggleActive();
    const call = state.cloudCalls.filter(function (c) { return c.data.action === 'setActive'; })[0];
    return { sent: call ? call.data : null, danger: (page.__dialogs[0] || {}).danger === true };
  },
  check: function (r) {
    return {
      pass: !!r.sent && r.sent.isActive === true && r.danger === false,
      note: 'isActive=' + JSON.stringify(r.sent && r.sent.isActive) + ' 启用不标 danger=' + (r.danger === false),
    };
  },
});

must('P-13', '第25轮 B25-7＋A05：用户详情·停用/启用取消 —— 单个 jade 确认层、零请求、零系统弹窗', {
  run: async function () {
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
    page.setData({ id: 'doc_1', user: { nick_name: 'shopA', is_active: true } });
    page.__dialogAnswer = false;
    await page.onToggleActive();
    return { calls: state.cloudCalls.length, modals: state.modalCount, dialogs: page.__dialogs.length };
  },
  check: function (r) {
    return {
      pass: r.calls === 0 && r.modals === 0 && r.dialogs === 1,
      note: 'calls=' + r.calls + ' 系统 modal=' + r.modals + ' jade 层=' + r.dialogs,
    };
  },
});

must('P-14', '第25轮 B25-7＋A05：用户详情·确认层取消零请求；云端失败不抛异常、给 jade toast、不改本地状态', {
  run: async function () {
    state.handler = fail('INTERNAL', '停用失败');
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
    page.setData({ id: 'doc_1', user: { nick_name: 'shopA', is_active: true } });
    page.__dialogAnswer = false;
    let threw = false;
    try { await page.onToggleActive(); }
    catch (err) { threw = true; }
    const cancelCalls = state.cloudCalls.length;
    page.__dialogAnswer = true;
    try { await page.onToggleActive(); }
    catch (err) { threw = true; }
    return {
      threw: threw, cancelled: cancelCalls, jadeToast: page.data.jadeToastText || '',
      userActive: page.data.user.is_active, activeText: page.data.user.activeText || '',
    };
  },
  check: function (r) {
    return {
      pass: r.threw === false && r.cancelled === 0 && r.jadeToast.length > 0 &&
        r.userActive === true && r.activeText === '',
      note: 'threw=' + r.threw + ' 取消请求=' + r.cancelled + ' jadeToast=' + JSON.stringify(r.jadeToast),
    };
  },
});

// X 迁移（A03-D2）：分页从 users 页移到 customer-list（cursor/nextCursor 服务端分页）。
must('P-15', 'customer-list loadMore stops when there is nothing more', {
  run: async function () {
    state.app = trustedApp('admin', 'admin-x'); state.app.globalData.auth = { contextToken: 'ctx-t' };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/customer-list/customer-list.js'));
    page.setData({ hasMore: false, loading: false });
    const before = state.cloudCalls.length;
    await page.onLoadMore();
    return { calls: state.cloudCalls.length - before };
  },
  check: function (r) { return { pass: r.calls === 0, note: 'calls=' + r.calls }; },
});

must('P-16', 'customer-list paging computes hasMore from nextCursor (20/page)', {
  run: async function () {
    state.app = trustedApp('admin', 'admin-x'); state.app.globalData.auth = { contextToken: 'ctx-t' };
    let n = 0;
    state.handler = function () {
      n += 1;
      return { result: { ok: true, data: { items: [], total: 25, nextCursor: n === 1 ? 'c2' : null } } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/customer-list/customer-list.js'));
    await page.loadPage(null, true);
    const first = page.data.hasMore;
    await page.loadPage('c2', false);
    const second = page.data.hasMore;
    return { first: first, second: second, total: page.data.total };
  },
  check: function (r) { return { pass: r.first === true && r.second === false && r.total === 25, note: 'page1.hasMore=' + r.first + ' page2.hasMore=' + r.second + ' total=' + r.total }; },
});

// ---------- user/service (B1: service catalogue) ----------
must('P-17', 'JADE-01 介绍有意留空，不再读取服务目录', {
  run: async function () {
    state.app = trustedApp('user');
    state.handler = () => { throw new Error('不应请求目录'); };
    const page = wxMock.instantiate(wxMock.loadPage('pages/user/service/service.js'));
    page.onLoad(); await page.loadList(1);
    return { calls: state.cloudCalls.length, ready: page.data.identityReady, rows: page.data.list.length, more: page.data.hasMore };
  },
  check: function (r) { return { pass: r.calls === 0 && r.ready && r.rows === 0 && !r.more, note: JSON.stringify(r) }; },
});

must('P-18', 'R5 了解我们三胶囊没有伪造列表或空数据失败提示', {
  run: async function () {
    state.app = trustedApp('user');
    const page = wxMock.instantiate(wxMock.loadPage('pages/user/service/service.js'));
    await page.loadList();
    const xml = require('fs').readFileSync(require('path').join(wxMock.ROOT, 'pages/user/service/service.wxml'), 'utf8');
    return { calls: state.cloudCalls.length, error: page.data.errorMessage, loading: page.data.loading,
      capsules: xml.includes('about-capsules') && xml.includes('当前代理') &&
        xml.includes('代理联系方式') && xml.includes('已支付（含券）') && xml.includes('待缴清'),
      fakeList: xml.includes('wx:for') };
  },
  check: function (r) { return { pass: r.calls === 0 && !r.error && !r.loading && r.capsules && !r.fakeList, note: JSON.stringify(r) }; },
});

must('P-19', 'JADE-01 介绍未知身份安全态不发目录请求', {
  run: async function () {
    const page = wxMock.instantiate(wxMock.loadPage('pages/user/service/service.js'));
    await page.loadList(); page.onLoadMore();
    return { calls: state.cloudCalls.length, loading: page.data.loading, ready: page.data.identityReady, error: page.data.errorMessage };
  },
  check: function (r) { return { pass: r.calls === 0 && !r.loading && !r.ready && !!r.error, note: JSON.stringify(r) }; },
});

// ---------- user/request + staff/requests (B2: oil requests) ----------
must('P-20', 'request page refuses to submit an empty amount (no request sent)', {
  run: async function () {
    state.handler = ok({ list: [], scope: 'mine' });
    const page = wxMock.instantiate(wxMock.loadPage('pages/user/request/request.js'));
    await page.onSubmit();
    return { calls: state.cloudCalls.length, toasts: state.toasts.slice() };
  },
  check: function (r) {
    return {
      pass: r.calls === 0 && r.toasts.indexOf('请填写申报数量') !== -1,
      note: 'calls=' + r.calls + ' toasts=' + JSON.stringify(r.toasts),
    };
  },
});

// X 迁移（A04-D2/接口缺口）：申请改走 createV2（元→cents 互斥、couponId、clientRequestId），
// 成功以服务端 orderId 去进展页；不再重拉旧列表。
must('P-21', 'A04：申请成功清表单，以 createV2 返回 orderId 去进展而不重拉旧列表（元→分互斥）', {
  run: async function () {
    state.app = trustedApp('user');
    state.handler = ok({ orderId: 'r9', status: 'pending', couponState: null, version: 1 });
    const page = wxMock.instantiate(wxMock.loadPage('pages/user/request/request.js'));
    page.refreshIdentity();
    page.setData({ form: { amount: '30', expectAt: '明天上午', remark: '' } });
    await page.onSubmit();
    const createCall = state.cloudCalls.filter(function (c) {
      return c.name === 'oilRequest' && c.data.action === 'createV2';
    })[0] || { data: {} };
    return { calls: state.cloudCalls.map(c => c.name + '|' + c.data.action).join('>'),
      amount: page.data.form.amount, url: state.redirects[0], sent: createCall.data,
      noList: !Object.prototype.hasOwnProperty.call(page.data, 'list') };
  },
  check: function (r) {
    return {
      pass: r.calls.endsWith('oilRequest|createV2') && r.calls.indexOf('oilRequest|list') === -1 && r.amount === '' &&
        r.url === '/pages/user/progress/progress?id=r9' &&
        r.sent.schemaVersion === 2 && r.sent.requestUnit === 'yuan' && r.sent.requestedAmountCents === 3000 &&
        r.sent.expectAt === '明天上午' &&
        typeof r.sent.clientRequestId === 'string' && r.sent.clientRequestId.length >= 16 &&
        !Object.prototype.hasOwnProperty.call(r.sent, 'amount') && r.noList,
      note: JSON.stringify(r),
    };
  },
});

must('P-22', 'JADE-01 取消迁至progress：二次确认放弃时零写请求', {
  run: async function () {
    state.app = trustedApp('user'); state.modalConfirm = false;
    const page = wxMock.instantiate(wxMock.loadPage('pages/user/progress/progress.js'));
    page.setData({ 'current.list': [{ _id: 'r1', status: 'pending' }] });
    await page.onCancel({ currentTarget: { dataset: { id: 'r1' } } });
    return { calls: state.cloudCalls.length, modals: state.modalCount, busy: page.data.cancelSubmitting };
  },
  check: function (r) { return { pass: r.calls === 0 && r.modals === 1 && !r.busy, note: JSON.stringify(r) }; },
});

must('P-23', 'staff request page asks for scope:all and advances to the next status', {
  run: async function () {
    const seen = [];
    state.handler = function (name, data) {
      seen.push(name + '|' + (data.action || '') + '|' + (data.status || '') + '|' + (data.scope || ''));
      if (data.action === 'list') {
        return {
          result: {
            ok: true,
            data: {
              list: [{ _id: 'r1', amount: 10, status: 'pending', contact_name: 'A店', created_at: 1, status_logs: [] }],
              scope: 'all',
            },
          },
        };
      }
      return { result: { ok: true, data: { request: { _id: 'r1', status: 'accepted' } } } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    await page.loadList();
    const row = page.data.list[0] || {};
    await page.onAdvance({ currentTarget: { dataset: { id: 'r1', status: row.nextValue } } });
    return {
      seen: seen.join(' ~ '),
      nextValue: row.nextValue,
      nextLabel: row.nextLabel,
    };
  },
  check: function (r) {
    return {
      pass:
        r.nextValue === 'accepted' &&
        r.nextLabel === '接单' &&
        r.seen.indexOf('oilRequest|list||all') !== -1 &&
        r.seen.indexOf('oilRequest|updateStatus|accepted|') !== -1,
      note: 'next=' + r.nextValue + '/' + r.nextLabel + ' seen=' + r.seen,
    };
  },
});

must('P-25', 'staff changes the appointment time through the editable modal', {
  run: async function () {
    const seen = [];
    state.handler = function (name, data) {
      seen.push(name + '|' + (data.action || '') + '|' + (data.expectAt || ''));
      if (data.action === 'list') {
        return {
          result: {
            ok: true,
            data: {
              list: [{ _id: 'r1', amount: 10, status: 'pending', contact_name: 'A店', expect_at: '明天上午', created_at: 1, status_logs: [] }],
              scope: 'all',
            },
          },
        };
      }
      return { result: { ok: true, data: { request: { _id: 'r1' } } } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    page.__dialogValue = '周三下午'; // R3：改预约时间走 jade 确认层的 input 模式
    await page.loadList();
    await page.onEditExpect({ currentTarget: { dataset: { id: 'r1', expect: '明天上午' } } });
    await new Promise(function (resolve) { setImmediate(resolve); });
    const dlg = (page.__dialogs || [])[0] || {};
    return {
      seen: seen.join(' ~ '), dialogs: (page.__dialogs || []).length,
      mode: dlg.mode, dlgTitle: dlg.title, modalCount: state.modalCount,
    };
  },
  check: function (r) {
    return {
      pass: r.seen.indexOf('oilRequest|updateExpectAt|周三下午') !== -1 &&
        r.dialogs === 1 && r.mode === 'input' && r.dlgTitle === '修改预约时间' && r.modalCount === 0,
      note: 'jade确认层=' + r.dialogs + '(' + r.mode + '/' + r.dlgTitle + ') 系统弹窗=' + r.modalCount + ' seen=' + r.seen,
    };
  },
});

// X 迁移（A03-D2）：manager 守卫＝admin/finance；非 manager 深链零请求进无权限态；
// 服务端 FORBIDDEN 显示失败态与文案，不把空列表当“暂无员工”。
must('P-26', 'manager 守卫：非 manager 深链零请求进无权限态；服务端 FORBIDDEN 不显示为空列表（零系统弹层）', {
  run: async function () {
    state.app = trustedApp('user', 'user-x');
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/users/users.js'));
    page.onLoad();
    const noManager = {
      forbidden: page.data.forbidden, calls: state.cloudCalls.length,
      rows: page.data.employees.length, loading: page.data.loading,
    };
    state.cloudCalls.length = 0;
    state.app = trustedApp('admin', 'admin-x');
    state.handler = fail('FORBIDDEN', '没有权限执行该操作');
    const page2 = wxMock.instantiate(wxMock.loadPage('pages/admin/users/users.js'));
    page2.setData({ identityReady: true, isAdminRole: true });
    await page2.loadEmployees();
    return {
      noManager: noManager,
      failed: page2.data.employeesFailed, loading: page2.data.employeesLoading,
      rows: page2.data.employees.length, errorText: page2.data.errorText,
      systemToasts: state.toasts.length,
    };
  },
  check: function (r) {
    return {
      pass: r.noManager.forbidden === true && r.noManager.calls === 0 && r.noManager.rows === 0 &&
        r.failed === true && r.loading === false && r.rows === 0 && r.errorText !== '' && r.systemToasts === 0,
      note: '非manager forbidden=' + r.noManager.forbidden + '/calls=' + r.noManager.calls +
        ' 服务端FORBIDDEN failed=' + r.failed + ' rows=' + r.rows +
        ' 文案=' + JSON.stringify(r.errorText) + ' 系统 toast=' + r.systemToasts,
    };
  },
});

must('P-24', 'staff request page offers no next step on finished rows', {
  run: async function () {
    state.handler = ok({
      list: [
        { _id: 'r1', amount: 10, status: 'done', contact_name: 'A店', created_at: 1, status_logs: [] },
        { _id: 'r2', amount: 10, status: 'cancelled', contact_name: 'B店', created_at: 2, status_logs: [] },
      ],
      scope: 'all',
    });
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    await page.loadList();
    return { a: page.data.list[0] || {}, b: page.data.list[1] || {} };
  },
  check: function (r) {
    return {
      pass:
        // 第 6 轮：内部视图里 done 行按入账确认显示成 待确认 / 已确认（这里没给 confirmed → 缺字段 = 已确认）
        !r.a.nextValue && !r.a.canCancel && r.a.statusText === '已确认' &&
        !r.b.nextValue && !r.b.canCancel && r.b.statusText === '已取消',
      note: 'a=' + r.a.statusText + '/next=' + JSON.stringify(r.a.nextValue) + ' b=' + r.b.statusText + '/next=' + JSON.stringify(r.b.nextValue),
    };
  },
});

// ---------- staff/record (B3: 记账) ----------
must('P-27', '订单页「完成」→ 全页完成并记账（T2 22）：进入小页零请求；确认后才提交（第21轮链路不变）', {
  run: async function () {
    const seen = [];
    state.handler = function (name, data) {
      // R6-D2：进页面会顺带取一次全量 stats —— 本用例只数"完成并记账"链路的请求
      if (data.action === 'stats') {
        return { result: { ok: true, data: { pending: 0, accepted: 1, booked: 0, pendingConfirm: 0 } } };
      }
      if (data.action === 'detailV2') {
        return detailV2Reply({ _id: 'r1', amount: 100, status: 'accepted', contact_name: 'A店', expect_at: '今天上午', created_at: 1, status_logs: [], paid_amount: 300, debt_amount: 200 }, { canComplete: true });
      }
      if (data.action === 'list' && !data.requestId) {
        return { result: { ok: true, data: { list: [{ _id: 'r1', amount: 100, status: 'accepted', contact_name: 'A店', created_at: 1, status_logs: [] }], scope: 'all' } } };
      }
      if (data.action === 'list') {
        return { result: { ok: true, data: { request: { _id: 'r1', amount: 100, status: 'accepted', contact_name: 'A店', expect_at: '今天上午', created_at: 1, status_logs: [], paid_amount: 300, debt_amount: 200 } } } };
      }
      // X 迁移（A04）：完成链改走 oilRecord.completeV2（分字段/版本/幂等键）。
      seen.push(JSON.stringify({ n: name, a: data.action, orderId: data.orderId, v: data.expectedVersion,
        rec: data.receivableAmountCents, paid: data.paidAmountCents, debt: data.debtAmountCents, litres: data.actualLitres,
        methods: (data.actualPaymentMethods || []).join(','), cid: typeof data.clientRequestId }));
      return { result: { ok: true, data: { recordId: 'rec1', requestId: data.orderId, requestStatus: 'done', confirmed: false } } };
    };
    const list = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    await list.loadList();
    const callsAtOpen = seen.length;
    list.onComplete({ currentTarget: { dataset: { id: 'r1', name: 'A店' } } });
    const url = state.redirects[state.redirects.length - 1] || '';
    const redirectCountAtOpen = state.redirects.length;

    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/detail.js'));
    page.onLoad({ id: 'r1', mode: 'complete' });
    await page.loadDetail();
    const opened = {
      mode: page.data.mode,
      fields: (page.data.sheetFields || []).map(function (row) { return row.label; }).join('/'),
      emptySummary: (page.data.sheetSummary || []).map(function (row) { return row.value; }).join('/'),
    };
    const callsBeforeConfirm = seen.length;
    page.onSheetInput({ detail: { field: 'amount', value: '120' } });
    page.onSheetInput({ detail: { field: 'paid', value: '300' } });
    page.onSheetPickPay({ detail: { value: 'transfer' } });
    const liveSummary = (page.data.sheetSummary || []).map(function (row) { return row.label + '=' + row.value; }).join('|');
    await page.onCompleteSheetConfirm();
    wxMock.flushDeferred(); // 跑掉完成成功后的 redirectTo(300ms)
    const finalUrl = state.redirects.slice(redirectCountAtOpen).at(-1) || '';
    const app = getApp();
    return {
      url: url, callsAtOpen: callsAtOpen, callsBeforeConfirm: callsBeforeConfirm,
      opened: opened, liveSummary: liveSummary, calls: seen.length,
      payload: seen.join(''), back: state.back, finalUrl: finalUrl,
      ordersDirty: !!(app && app.globalData && app.globalData.ordersDirty),
      ledgerDirty: !!(app && app.globalData && app.globalData.ledgerDirty),
    };
  },
  check: function (r) {
    return {
      pass:
        r.url === '/pages/staff/requests/detail?id=r1&mode=complete' &&
        r.callsAtOpen === 0 && r.callsBeforeConfirm === 0 &&
        r.opened.mode === 'complete' &&
        r.opened.fields === '实际油量/本单应收/实际收款/备注' &&
        r.opened.emptySummary === '¥500/¥300/¥0/¥200' &&
        r.liveSummary === '应收=¥500|实收=¥300|券=¥0|本单欠款=¥200' &&
        r.calls === 1 &&
        r.payload.indexOf('"a":"completeV2"') !== -1 && r.payload.indexOf('"orderId":"r1"') !== -1 &&
        r.payload.indexOf('"v":1') !== -1 && r.payload.indexOf('"rec":50000') !== -1 &&
        r.payload.indexOf('"paid":30000') !== -1 && r.payload.indexOf('"debt":') === -1 &&
        r.payload.indexOf('"litres":120') !== -1 &&
        r.payload.indexOf('"methods":"transfer"') !== -1 && r.payload.indexOf('"cid":"string"') !== -1 &&
        r.back === 0 && r.finalUrl === '/pages/staff/requests/detail?id=r1' &&
        r.ordersDirty && r.ledgerDirty,
      note:
        'URL=' + r.url + ' 打开前请求=' + r.callsAtOpen + ' 确认前请求=' + r.callsBeforeConfirm +
        ' 字段=' + r.opened.fields + ' 空摘要=' + r.opened.emptySummary +
        ' 实时摘要=' + r.liveSummary + ' 总请求=' + r.calls + ' 回退=' + r.back +
        ' 完成页=' + r.finalUrl + ' 脏标记=' + r.ordersDirty + '/' + r.ledgerDirty + ' payload=' + r.payload,
    };
  },
});

must('P-28', '完成并记账全页校验：空油量 / 收了钱没选方式 / 负收款都 toast + 留在本页、零写请求（T2 22）', {
  run: async function () {
    state.handler = function (name, data) {
      if (data.action === 'detailV2') {
        return detailV2Reply({ _id: 'r1', amount: 100, status: 'accepted', contact_name: 'A店', created_at: 1, status_logs: [] }, { canComplete: true });
      }
      if (data.action === 'list') {
        return { result: { ok: true, data: { request: { _id: 'r1', amount: 100, status: 'accepted', contact_name: 'A店', created_at: 1, status_logs: [] } } } };
      }
      return { result: { ok: true, data: { recordId: 'rec1' } } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/detail.js'));
    page.onLoad({ id: 'r1', mode: 'complete' });
    await page.loadDetail();
    // 订单镜像会先灌进表单（T2 22 的 实收/欠款 初值）；校验用例先清空再走。
    page.setData({ fill: { amount: '', receivable: '', paid: '', remark: '' }, fillPay: '' });
    page.refreshCompleteSheet();
    const openedAt = state.cloudCalls.length;
    const backAtOpen = state.back;

    await page.onCompleteSheetConfirm(); // 实际油量空
    const afterEmpty = state.cloudCalls.length;
    const toastEmpty = page.data.jadeToastText;
    page.onSheetInput({ detail: { field: 'amount', value: '10' } });
    page.onSheetInput({ detail: { field: 'receivable', value: '50' } });
    page.onSheetInput({ detail: { field: 'paid', value: '50' } });
    await page.onCompleteSheetConfirm(); // 收了钱但没选方式
    const afterNoMethod = state.cloudCalls.length;
    const toastNoMethod = page.data.jadeToastText;
    page.onSheetInput({ detail: { field: 'paid', value: '-5' } });
    page.onSheetPickPay({ detail: { value: 'cash' } });
    await page.onCompleteSheetConfirm(); // 负收款
    const afterNegative = state.cloudCalls.length;
    return {
      openedAt: openedAt, afterEmpty: afterEmpty, afterNoMethod: afterNoMethod,
      afterNegative: afterNegative, mode: page.data.mode, back: state.back - backAtOpen,
      toastEmpty: toastEmpty, toastNoMethod: toastNoMethod, toastNegative: page.data.jadeToastText,
      systemToasts: state.toasts.slice(),
    };
  },
  check: function (r) {
    return {
      pass:
        r.openedAt >= 1 && r.afterEmpty === r.openedAt && r.afterNoMethod === r.openedAt &&
        r.afterNegative === r.openedAt &&
        r.mode === 'complete' && r.back === 0 &&
        r.toastEmpty === '请填写加油量' &&
        r.toastNoMethod === '请选择收款方式' &&
        r.toastNegative === '应收和实收不能是负数' &&
        r.systemToasts.length === 0,
      note:
        '打开页请求=' + r.openedAt + ' 空后=' + r.afterEmpty + ' 没方式后=' + r.afterNoMethod +
        ' 负数后=' + r.afterNegative + ' 形态=' + r.mode + ' 返回=' + r.back +
        ' jade提示=' + [r.toastEmpty, r.toastNoMethod, r.toastNegative].join('/') +
        ' 系统toast=' + JSON.stringify(r.systemToasts),
    };
  },
});

must('P-29', '订单页「完成」只在 accepted 行出现，点它跳全页完成小页（T2 22）', {
  run: async function () {
    state.handler = ok({
      list: [
        { _id: 'r1', amount: 10, status: 'pending', contact_name: 'A店', created_at: 1, status_logs: [] },
        { _id: 'r2', amount: 10, status: 'accepted', contact_name: 'B店', created_at: 2, status_logs: [] },
        { _id: 'r3', amount: 10, status: 'done', contact_name: 'C店', created_at: 3, status_logs: [] },
      ],
      scope: 'all',
    });
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    await page.loadList();
    page.onComplete({ currentTarget: { dataset: { id: 'r2', name: 'B店' } } });
    return {
      pending: page.data.list[0].canComplete,
      accepted: page.data.list[1].canComplete,
      done: page.data.list[2].canComplete,
      url: state.redirects[state.redirects.length - 1] || '',
    };
  },
  check: function (r) {
    return {
      pass:
        r.pending === false && r.accepted === true && r.done === false &&
        r.url === '/pages/staff/requests/detail?id=r2&mode=complete',
      note:
        'canComplete(待接/已接/已完成)=' + r.pending + '/' + r.accepted + '/' + r.done +
        ' 跳转=' + r.url,
    };
  },
});

// ---------- workbench + finance summary (B8 / B-10) ----------
must('P-31', 'workbench gives each role exactly the agreed number of entries', {
  run: async function () {
    const counts = [];
    const titles = [];
    const roles = ['user', 'staff', 'finance', 'admin'];
    for (const role of roles) {
      state.app = { globalData: { role: role } };
      const page = wxMock.instantiate(wxMock.loadPage('pages/workbench/workbench.js'));
      page.onShow();
      counts.push(page.data.menus.length);
      titles.push(page.data.title);
    }
    return { counts: counts.join(','), titles: titles.join(' / ') };
  },
  check: function (r) {
    // 需求方 2026-09-28 更正：工作人员还有「记录」→ 用户 3 / 工作人员 2 / 财务 2 / 老板 3
    return { pass: r.counts === '3,2,2,3', note: 'counts=' + r.counts + ' titles=' + r.titles };
  },
});

// X 迁移（A03-D4）：记录页由占位改为真 staffNote 列表；新建/详情在 note-edit，不再跳账目。
must('P-37', '记录是备忘列表：接真 staffNote（list），新建/详情走 note-edit，不再跳账目', {
  run: async function () {
    state.app = trustedApp('staff', 'staff-x'); state.app.globalData.auth = { contextToken: 'ctx-t' };
    state.handler = function (name, data) {
      if (name === 'staffNote' && data.action === 'list') {
        return { result: { ok: true, data: { items: [{ noteId: 'n1', title: '送两桶', excerpt: '周三记得给 A 店送两桶', isPinned: false, version: 1, updatedAt: Date.now() }], total: 1, nextCursor: null } } };
      }
      throw new Error('记录页不应调用 ' + name + ':' + data.action);
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/record/record.js'));
    await page.loadFirst();
    page.onNewNote();
    page.onOpenNote({ currentTarget: { dataset: { id: 'n1' } } });
    const calls = state.cloudCalls.map(function (c) { return c.name + ':' + c.data.action; });
    const navs = state.navCalls.map(function (n) { return n.url; });
    return {
      items: page.data.items.length,
      calls: calls.join(','),
      navs: navs.join(','),
      failed: page.data.failed,
      hasItems: page.data.hasItems,
      showEmpty: page.data.showEmpty,
      showInitialLoading: page.data.showInitialLoading,
    };
  },
  check: function (r) {
    return {
      pass: r.items === 1 && r.hasItems === true && r.showEmpty === false && r.showInitialLoading === false &&
        r.calls === 'staffNote:list' && r.failed === false &&
        r.navs.indexOf('/pages/staff/note-edit/note-edit') !== -1 &&
        r.navs.indexOf('/pages/staff/note-edit/note-edit?noteId=n1') !== -1,
      note: 'items=' + r.items + ' hasItems=' + r.hasItems + ' 空态=' + r.showEmpty +
        ' 调用=' + r.calls + ' 导航=' + r.navs + ' failed=' + r.failed,
    };
  },
});

must('P-32', 'workbench falls back to the customer menu for an unknown role value', {
  run: async function () {
    state.app = { globalData: { role: 'some-new-role' } };
    const page = wxMock.instantiate(wxMock.loadPage('pages/workbench/workbench.js'));
    page.onShow();
    return { count: page.data.menus.length, title: page.data.title };
  },
  check: function (r) {
    // 宁可少给入口，也不给出他可能没权限的入口
    return { pass: r.count === 3 && r.title === '工作台', note: 'count=' + r.count + ' title=' + r.title };
  },
});

must('P-33', 'workbench navigates to the tapped entry', {
  run: async function () {
    state.app = trustedApp('admin');
    const page = wxMock.instantiate(wxMock.loadPage('pages/workbench/workbench.js'));
    page.onShow();
    page.onTap({ currentTarget: { dataset: { url: '/pages/finance/summary/summary' } } });
    return { url: state.redirects[state.redirects.length - 1] || '' };
  },
  check: function (r) {
    return { pass: r.url === '/pages/finance/summary/summary', note: 'url=' + r.url };
  },
});

must('P-34', '账面请求失败时结束 loading、保留空状态并明确提示', {
  run: async function () {
    state.handler = fail('FORBIDDEN', '没有权限执行该操作');
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    await page.loadAll();
    return {
      loading: page.data.loading,
      income: page.data.overview.incomeText,
      expense: page.data.overview.expenseText,
      days: page.data.days.length,
      forbidden: page.data.loadForbidden,
      failed: page.data.loadFailed,
      systemToasts: state.toasts.slice(),
    };
  },
  check: function (r) {
    return {
      // X02-F2：失败/无权限未知金额为—，真实空数据为0（P-204），仍不用系统toast。
      pass: r.loading === false && r.income === '—' && r.expense === '—' && r.days === 0 &&
        r.forbidden === true && r.failed === false && r.systemToasts.length === 0,
      note: 'income=' + r.income + ' expense=' + r.expense + ' days=' + r.days +
        ' 无权限态=' + r.forbidden + ' 失败态=' + r.failed + ' 系统toast=' + JSON.stringify(r.systemToasts),
    };
  },
});

must('P-35', '账面渲染月统计、前三排行和按日流水', {
  run: async function () {
    state.handler = function (name, data) {
      if (name === 'ledgerList' && data.action === 'overview') {
        return { result: { ok: true, data: {
          month: '2026-09', income: 1250.5, expense: 300, balance: 950.5, pendingCount: 2,
          ranking: [
            { label: '加油', amount: 900 }, { label: '灶具', amount: 200 },
            { label: '报销', amount: 100 }, { label: '其他', amount: 50.5 },
          ],
        } } };
      }
      if (name === 'ledgerList' && data.action === 'list') {
        return { result: { ok: true, data: {
          month: '2026-09', nextCursor: '', hasMore: false,
          list: [
            { id: 'l1', source: 'ledger_entry', direction: 'income', category_key: 'stove', category_text: '灶具', amount: 200, occurred_at: new Date('2026-09-20T08:00:00.000Z'), remark: '门店采购', confirmed: true },
            { id: 'l2', source: 'ledger_entry', direction: 'expense', category_key: 'reimbursement', category_text: '报销', amount: 80, occurred_at: new Date('2026-09-20T04:00:00.000Z'), remark: '运输', confirmed: true },
          ],
        } } };
      }
      return { result: { ok: false, code: 'INVALID_PARAM', message: 'unexpected' } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    await page.loadAll();
    return {
      income: page.data.overview.incomeText,
      expense: page.data.overview.expenseText,
      balance: page.data.overview.balanceText,
      pending: page.data.overview.pendingText,
      visibleRanks: page.data.overview.visibleRanking.length,
      totalRanks: page.data.overview.ranking.length,
      // 第 18 轮：days 里现在混着"月份分隔行 + 日卡"，取日卡要看 type
      days: page.data.days.filter(function (row) { return row.type === 'day'; }).length,
      seps: page.data.days.filter(function (row) { return row.type === 'month'; }).length,
      rows: ((page.data.days.filter(function (row) { return row.type === 'day'; })[0] || {}).entries || []).length,
    };
  },
  check: function (r) {
    return {
      pass: r.income.indexOf('1') !== -1 && r.expense === '300' && r.balance.indexOf('950') !== -1 &&
        r.pending === '2' && r.visibleRanks === 3 && r.totalRanks === 4 &&
        r.days === 1 && r.rows === 2 && r.seps === 1,
      note: 'income=' + r.income + ' expense=' + r.expense + ' balance=' + r.balance +
        ' pending=' + r.pending + ' ranks=' + r.visibleRanks + '/' + r.totalRanks +
        ' 日卡=' + r.days + ' 分隔行=' + r.seps + ' rows=' + r.rows,
    };
  },
});

// ---------- bottom-nav (B-11: shared bottom bar) ----------
function navComponent(role, active) {
  state.app = trustedApp(role);
  const cfg = wxMock.loadComponent('components/bottom-nav/bottom-nav.js');
  const comp = wxMock.instantiateComponent(cfg, { role: role, active: active });
  comp.attached();
  // 此处测试是独立身份快照；动态身份清理另由jade-foundation实际订阅测试覆盖。
  if (cfg.lifetimes.detached) cfg.lifetimes.detached.call(comp);
  return comp;
}

function trustedApp(role, openid) {
  return { globalData: { role: role, openid: openid || 'fixture-' + role,
    attribution: { tenantId: 'leicheng' } } };
}

function trustedV2App(role, openid) {
  const app = trustedApp(role, openid);
  app.globalData.profile = { is_active: true, deleted: false, tenant_id: 'leicheng' };
  app.globalData.auth = {
    contextToken: 'fixture-r8-context', routeState: 'ready',
    identity: role === 'user' ? 'user' : 'owner', role: role,
    tenant: { tenantId: 'leicheng' },
  };
  app.globalData.authGeneration = 9;
  app.globalData.contextAppliedGeneration = 9;
  state.app = app;
  sessionState.beginRuntime(app);
  sessionState.ensureContext = async function () {
    return { contextReady: true, routeState: 'ready', url: '' };
  };
  sessionState.contextReady = function () { return true; };
  return app;
}

function restoreTrustedV2App() {
  sessionState.ensureContext = REAL_ENSURE_CONTEXT;
  sessionState.contextReady = REAL_CONTEXT_READY;
}

must('P-40', 'bottom-nav: customer gets fuel/about/home (加油第一格、主页最右) with the theme colours from config', {
  run: function () {
    // 用户现在落地就是加油页 → 第一格选中，正好顺带验"落地页高亮的是第一格"
    const comp = navComponent('user', 'fuel');
    const first = comp.data.items[0] || {};
    return {
      keys: comp.data.items.map(function (i) { return i.key; }).join(','),
      selected: comp.data.items.map(function (i) { return i.selected ? '1' : '0'; }).join(','),
      url: first.url,
      icon: first.icon,
      iconActive: first.iconActive,
      activeStyle: first.style,
      primary: CONFIG.THEME.primary,
      inactive: CONFIG.THEME.inactive,
    };
  },
  check: function (r) {
    return {
      pass:
        r.keys === 'fuel,progress,about,home' &&
        r.selected === '1,0,0,0' &&
        r.url === '/pages/user/request/request' &&
        r.icon === '/images/nav/fuel.png' &&
        r.iconActive === '/images/nav/fuel-active.png' &&
        r.activeStyle.indexOf(CONFIG.THEME.primary) !== -1 &&
        r.primary === '#7EDA84' &&
        r.inactive === '#CDCDCD',
      note: 'keys=' + r.keys + ' selected=' + r.selected + ' icon=' + r.icon + '/' + r.iconActive + ' theme=' + r.primary + '/' + r.inactive,
    };
  },
});

must('P-41', 'bottom-nav: staff has exactly 订单 + 记录 and never sees 账面/用户/加油', {
  run: function () {
    const comp = navComponent('staff', 'record');
    return {
      keys: comp.data.items.map(function (i) { return i.key; }).join(','),
      selected: comp.data.items.map(function (i) { return i.selected ? i.key : ''; }).filter(Boolean).join(','),
      recordUrl: (comp.data.items[1] || {}).url,
    };
  },
  check: function (r) {
    return {
      pass:
        r.keys === 'order,record' &&
        r.selected === 'record' &&
        r.recordUrl === '/pages/staff/record/record' &&
        r.keys.indexOf('ledger') === -1 &&
        r.keys.indexOf('user') === -1 &&
        r.keys.indexOf('fuel') === -1,
      note: 'keys=' + r.keys + ' selected=' + r.selected + ' record->' + r.recordUrl,
    };
  },
});

must('P-42', 'bottom-nav: finance = 账面+订单+统计+客户（账面第一格；V2 DEC-01 财务四导航，禁角色/代理由页面层拒绝），no record', {
  run: function () {
    const comp = navComponent('finance', 'order');
    return {
      keys: comp.data.items.map(function (i) { return i.key; }).join(','),
      ledgerUrl: (comp.data.items[0] || {}).url,
      orderUrl: (comp.data.items[1] || {}).url,
      statsUrl: (comp.data.items[2] || {}).url,
      userUrl: (comp.data.items[3] || {}).url,
    };
  },
  check: function (r) {
    return {
      pass:
        r.keys === 'ledger,order,stats,user' &&
        r.ledgerUrl === '/pages/finance/summary/summary' &&
        r.orderUrl === '/pages/staff/requests/requests' &&
        r.statsUrl === '/pages/finance/ledger-stats/ledger-stats' &&
        r.userUrl === '/pages/admin/users/users' &&
        r.keys.indexOf('record') === -1,
      note: 'keys=' + r.keys + ' ledger->' + r.ledgerUrl + ' order->' + r.orderUrl +
        ' stats->' + r.statsUrl + ' user->' + r.userUrl,
    };
  },
});

must('P-43', 'bottom-nav: admin has 账单 + 订单 + 客户 management（账单第一格；T2 09/10）', {
  run: function () {
    const comp = navComponent('admin', 'user');
    return {
      keys: comp.data.items.map(function (i) { return i.key; }).join(','),
      labels: comp.data.items.map(function (i) { return i.label; }).join(','),
      ledgerUrl: (comp.data.items[0] || {}).url,
      statsUrl: (comp.data.items[2] || {}).url,
      userUrl: (comp.data.items[3] || {}).url,
    };
  },
  check: function (r) {
    return {
      pass:
        r.keys === 'ledger,order,stats,user' &&
        r.labels === '账单,订单,统计,客户' &&
        r.ledgerUrl === '/pages/finance/summary/summary' &&
        r.statsUrl === '/pages/finance/ledger-stats/ledger-stats' &&
        r.userUrl === '/pages/admin/users/users',
      note: 'keys=' + r.keys + ' labels=' + r.labels + ' bill->' + r.ledgerUrl +
        ' stats->' + r.statsUrl + ' user->' + r.userUrl,
    };
  },
});

must('P-44', 'JADE-01 bottom-nav: unknown identity stays empty and page fallback never grants a role', {
  run: function () {
    const empty = navComponent('', '');
    const unknown = navComponent('some-new-role', 'home');

    state.app = trustedApp('admin');
    const fromGlobal = navUtil.roleOf('staff');
    state.app = { globalData: {} };
    const fromFallback = navUtil.roleOf('staff');
    state.app = { globalData: {} };
    const fromNothing = navUtil.roleOf('');

    return {
      emptyKeys: empty.data.items.map(function (i) { return i.key; }).join(','),
      unknownKeys: unknown.data.items.map(function (i) { return i.key; }).join(','),
      fromGlobal: fromGlobal,
      fromFallback: fromFallback,
      fromNothing: fromNothing,
    };
  },
  check: function (r) {
    return {
      pass:
        r.emptyKeys === '' &&
        r.unknownKeys === '' &&
        r.fromGlobal === 'admin' &&
        r.fromFallback === '' &&
        r.fromNothing === '',
      note: 'empty=' + r.emptyKeys + ' unknown=' + r.unknownKeys + ' roleOf=' + r.fromGlobal + '/' + r.fromFallback + '/' + r.fromNothing,
    };
  },
});

must('P-45', 'bottom-nav: tapping another tab uses redirectTo; tapping the current tab does nothing', {
  run: function () {
    const comp = navComponent('user', 'home');
    comp.onTap({ currentTarget: { dataset: { key: 'home' } } });
    const afterCurrent = state.navCalls.length;
    comp.onTap({ currentTarget: { dataset: { key: 'about' } } });
    let threw = false;
    try {
      comp.onTap({ currentTarget: { dataset: { key: 'does-not-exist' } } });
      comp.onTap({});
    } catch (err) {
      threw = true;
    }
    return { afterCurrent: afterCurrent, calls: state.navCalls, threw: threw };
  },
  check: function (r) {
    const first = r.calls[0] || {};
    return {
      pass:
        r.afterCurrent === 0 &&
        r.calls.length === 1 &&
        first.type === 'redirectTo' &&
        first.url === '/pages/user/service/service' &&
        r.threw === false,
      note: 'current-tap=' + r.afterCurrent + ' calls=' + JSON.stringify(r.calls) + ' threw=' + r.threw,
    };
  },
});

// C 第 2 轮 R2-C-02：兜底高亮（角色第一格）**不是当前页** —— 它必须点得动。
// 老代码用 `hit.selected` 挡点击，把这一格点死了（导航调用数 = 0）。
must('P-57', 'bottom-nav R2-C-02: 兜底高亮那格点得动、真当前页那格点不动', {
  run: function () {
    // admin 进"记录"页：record 不在 admin 的格子里 → 兜底高亮"账面"（并非当前页）
    const fallback = navComponent('admin', 'record');
    const picked = (fallback.data.items.filter(function (i) { return i.selected; })[0] || {}).key || '';
    const before = state.navCalls.length;
    fallback.onTap({ currentTarget: { dataset: { key: picked } } });
    const afterFallback = state.navCalls.length;
    const jumpedTo = (state.navCalls[state.navCalls.length - 1] || {}).url || '';
    // 真当前页：user 在"加油"页 → 点"加油"不动
    const real = navComponent('user', 'fuel');
    real.onTap({ currentTarget: { dataset: { key: 'fuel' } } });
    const afterReal = state.navCalls.length;
    return {
      picked: picked,
      fallbackJumped: afterFallback - before,
      jumpedTo: jumpedTo,
      realJumped: afterReal - afterFallback,
    };
  },
  check: function (r) {
    return {
      pass:
        r.picked === 'ledger' &&
        r.fallbackJumped === 1 &&
        r.jumpedTo === '/pages/finance/summary/summary' &&
        r.realJumped === 0,
      note:
        'picked=' + r.picked + ' fallbackJumped=' + r.fallbackJumped + '(' + r.jumpedTo + ') realJumped=' + r.realJumped,
    };
  },
});

must('P-46', '八页底栏接线；无写死色/图；仅P3 jade观测钩子及条件选中标记', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const wired = [
      ['pages/user/home/home', 'home'],
      ['pages/user/request/request', 'fuel'],
      ['pages/user/progress/progress', 'progress'],
      ['pages/user/service/service', 'about'],
      ['pages/staff/requests/requests', 'order'],
      ['pages/staff/record/record', 'record'],
      ['pages/finance/summary/summary', 'ledger'],
      ['pages/admin/users/users', 'user'],
    ];
    const bad = [];
    wired.forEach(function (pair) {
      const base = path.join(wxMock.ROOT, pair[0]);
      const json = JSON.parse(fs.readFileSync(base + '.json', 'utf8'));
      const wxml = fs.readFileSync(base + '.wxml', 'utf8');
      const js = fs.readFileSync(base + '.js', 'utf8');
      const okJson = !!(json.usingComponents && json.usingComponents['bottom-nav'] === '/components/bottom-nav/bottom-nav');
      const okWxml = wxml.indexOf('<bottom-nav') !== -1;
      const okActive = js.indexOf("navActive: '" + pair[1] + "'") !== -1;
      const okRole = js.indexOf('roleOf(') !== -1 || js.indexOf('session.userReady(') !== -1;
      if (!(okJson && okWxml && okActive && okRole)) {
        bad.push(pair[0] + '[' + [okJson, okWxml, okActive, okRole].join('/') + ']');
      }
    });

    const compJs = fs.readFileSync(path.join(wxMock.ROOT, 'components/bottom-nav/bottom-nav.js'), 'utf8');
    const compWxml = fs.readFileSync(path.join(wxMock.ROOT, 'components/bottom-nav/bottom-nav.wxml'), 'utf8');

    const missingIcons = [];
    Object.keys(CONFIG.NAV.items).forEach(function (key) {
      const name = CONFIG.NAV.items[key].icon;
      // A05：stats 是墨玉新图标（chart-no-axes-combined），只走 jade 五色调；旧 nav 目录不产出它。
      if (key === 'stats') {
        const jadeName = (CONFIG.NAV.jade && CONFIG.NAV.jade.icons && CONFIG.NAV.jade.icons[key]) || name;
        ['active', 'brand', 'default', 'inactive', 'inverse'].forEach(function (tone) {
          const rel = 'images/jade/' + tone + '/' + jadeName + '.png';
          if (!fs.existsSync(path.join(wxMock.ROOT, rel))) missingIcons.push(tone + '/' + jadeName + '.png');
        });
        return;
      }
      [name, name + '-active'].forEach(function (file) {
        const rel = CONFIG.NAV.iconDir.replace(/^\//, '') + file + '.png';
        if (!fs.existsSync(path.join(wxMock.ROOT, rel))) missingIcons.push(file + '.png');
      });
    });

    return {
      bad: bad.join(' '),
      hardcodedColour: compJs.indexOf('#7EDA84') !== -1 || compWxml.indexOf('#7EDA84') !== -1,
      hardcodedIcon: compJs.indexOf('/images/nav/') !== -1 || compWxml.indexOf('/images/nav/') !== -1,
      wxmlClasses: [...compWxml.matchAll(/\bclass="([^"]*)"/g)].some(match => ![
        "{{jade ? 'jade-nav-bar' : ''}}", "{{jade ? 'jade-nav-label' : ''}}", 'jade-nav-marker'].includes(match[1])),
      jadeMarker: compWxml.includes('wx:if="{{jade && item.selected}}"') && compWxml.includes('style="{{markerStyle}}"'),
      missingIcons: missingIcons.join(','),
    };
  },
  check: function (r) {
    return {
      pass: r.bad === '' && !r.hardcodedColour && !r.hardcodedIcon && !r.wxmlClasses && r.jadeMarker && r.missingIcons === '',
      note: 'pages=' + (r.bad || 'ok') + ' colour=' + r.hardcodedColour + ' icon=' + r.hardcodedIcon + ' class=' + r.wxmlClasses + ' missingIcons=' + (r.missingIcons || 'none'),
    };
  },
});

// ---------- 适老刻度（第 3 轮重做：从"数类名"改成"算实值"）----------
// 【为什么重做】第 2 轮的 P-50/51/52 只数 `.wxml` 里的类名：类名在，断言就过 ——
// 哪怕 `app.wxss` 把 `.fs-40` 改回 24rpx，测试照样绿。C 第 2 轮指出的正是这一点。
// 现在：`scale-map.js` **现解析** `app.wxss`（表不是手写的）→ 沿 WXML 继承链算出
// 每个元素的**实际字号/字重** → 对照口径断言。`app.wxss` 一改，断言立刻跟着变。
// 口径（docs/72 B8 + app.wxss 刻度段）：正文 ≥32；关键数字 ≥40 且加粗；
// 可点操作字 ≥36（tag--xl）；按钮 ≥36。表↔app.wxss 的对账由 P-56 跑。
// ⚠️ 边界：这仍然只是**静态解析**，不是真机渲染（真机归 A-7）。
const scale = require('./scale-map');

/** 在用的 10 个页面（workbench / schedule 已废弃、logs 不在路由里，都不进这场体检） */
const SCALE_PAGES = [
  'pages/index/index.wxml',
  'pages/register/register.wxml',
  'pages/user/home/home.wxml',
  'pages/user/service/service.wxml',
  'pages/user/request/request.wxml',
  'pages/user/progress/progress.wxml',
  'pages/staff/requests/requests.wxml',
  'pages/staff/requests/detail.wxml', // 第 7 轮新增：详情大页也进适老体检
  'pages/staff/record/record.wxml',
  'pages/finance/summary/summary.wxml',
  'pages/admin/users/users.wxml',
  'pages/admin/user-detail/user-detail.wxml', // 第 25 轮新增：用户详情里页也进适老体检
];

function scanScalePages() {
  const fs = require('fs');
  const path = require('path');
  const resolver = scale.appResolver();
  return SCALE_PAGES.map(function (rel) {
    return { rel: rel, els: resolver.scanWxml(fs.readFileSync(path.join(wxMock.ROOT, rel), 'utf8')) };
  });
}

function elementWithText(elements, needle) {
  return elements.filter(function (e) { return e.text.indexOf(needle) !== -1; })[0] || null;
}

must('P-50', 'R6实值: 五次订单预估百分比72rpx突出显示，日均消耗与提醒说明保持可读刻度', {
  run: function () {
    const home = scanScalePages().filter(function (p) { return p.rel === 'pages/user/home/home.wxml'; })[0];
    const els = home.els;
    const percent = elementWithText(els, '{{remainPercent}}');
    const daily = elementWithText(els, 'avgDailyText');
    const threshold = elementWithText(els, '提醒阈值');
    const labels = els.filter(function (e) { return e.classes.indexOf('jade-label') !== -1 || e.classes.indexOf('jade-main-field-label') !== -1; });
    return {
      percent: percent ? percent.size + '/' + percent.weight : 'missing',
      percentSrc: percent ? percent.sizeSrc : '',
      daily: daily ? daily.size : 0,
      threshold: threshold ? threshold.size : 0,
      labelCount: labels.length,
      labelsMin: labels.length ? Math.min.apply(null, labels.map(function (e) { return e.size; })) : 0,
    };
  },
  check: function (r) {
    return {
      pass:
        r.percent === '72/500' && r.daily === 28 && r.threshold === 28 &&
        r.labelCount >= 2 && r.labelsMin >= 32,
      note: '百分比=' + r.percent + '(' + r.percentSrc + ') 日均=' + r.daily +
        ' 阈值=' + r.threshold + ' 标签=' + r.labelCount + '个/min' + r.labelsMin,
    };
  },
});

must('P-51', '适老 C-02（实值）: 10 页里所有可点文字 ≥36rpx（含撤销/搜索/启用停用）', {
  run: function () {
    const weak = [];
    const named = {};
    const namedOk = {};
    // JADE-02-A03-R2：jade--manage 页面按 ART-03 管理密度（正文/可点文字 ≥13px、按钮 ≥16px、
    // 热区 ≥44px 另测）；用户侧 P3/P4/P5 仍走原 18px 可点文字门槛，不放宽。
    const manageFloor = { tap: 13, body: 13, button: 16 };
    function isManage(e) {
      return (e.ancestorClasses || []).flat().indexOf('jade--manage') !== -1;
    }
    scanScalePages().forEach(function (p) {
      p.els.forEach(function (e) {
        const tappable = e.attrs.indexOf('bindtap') !== -1;
        const floor = scale.jadeSemanticFloor(e, 'tap');
        const applied = isManage(e) ? manageFloor.tap : floor;
        if (tappable && e.text && (applied === null ? e.size < scale.FLOOR.tap : e.sizePx < applied)) {
          weak.push(p.rel + ':L' + e.line + '(' + e.size + 'rpx)');
        }
        ['onCancel', 'onSearch', 'onToggleActive'].forEach(function (fn) {
          // R4-R4 L11：搜索按钮改为 52×46 图标按钮（无可见文字，aria-label="搜索"）；
          // 可点文字门槛由「有可见文字的元素」承担，图标按钮的几何/可达性由 P-196 看护。
          const namedHit = tappable && e.attrs.indexOf(fn) !== -1
            && (e.text || (fn === 'onSearch' && e.attrs.indexOf('aria-label="搜索"') !== -1));
          if (namedHit) {
            named[fn] = e.text ? e.size : 'aria-label';
            const ok = e.text
              ? (isManage(e) ? e.sizePx >= manageFloor.tap : e.size >= scale.FLOOR.tap)
              : true;
            namedOk[fn] = namedOk[fn] === false ? false : ok;
          }
        });
      });
    });
    return {
      weak: weak.join(' '), cancel: named.onCancel, search: named.onSearch, toggle: named.onToggleActive,
      namedOk: namedOk,
    };
  },
  check: function (r) {
    return {
      pass:
        r.weak === '' &&
        r.namedOk.onCancel === true && r.namedOk.onSearch === true && r.namedOk.onToggleActive === true,
      note:
        '低于36的可点=' + (r.weak || '无') +
        ' 撤销=' + r.cancel + ' 搜索=' + r.search + ' 启用停用=' + r.toggle,
    };
  },
});

must('P-52', '适老 C-03（实值）: 10 个在用页面正文 ≥32、卡片标题 ≥40、按钮 ≥36', {
  run: function () {
    const bad = [];
    const dynamic = [];
    const compact = [];
    const pages = scanScalePages();
    // JADE-02-A03-R2：jade--manage 走 ART-03 管理密度（正文 ≥13px、按钮 ≥16px）。
    const manageFloor = { body: 13, button: 16 };
    // R4-R4 用户覆盖：S42-N007–013 / B02 明确规定的紧凑语义字号（月条 12/13、最近记录小字 12）——
    // 只放行这组命名类；值在 styles/jade.wxss，几何/实图由 P-199/P-202 与 X 运行复验看护。
    const R4_COMPACT = ['jade-month-bar__label', 'jade-month-bar__amount', 'jade-month-sep__label',
      'jade-month-sep__amount', 'jade-cd-record__meta'];
    function isManage(e) {
      return (e.ancestorClasses || []).flat().indexOf('jade--manage') !== -1;
    }
    pages.forEach(function (p) {
      p.els.forEach(function (e) {
        // 动态内联字号（如右下角 FAB 的加号）：解析器看不见真实大小 → 点名跳过，不静默
        if (e.dynamicFont) {
          dynamic.push(p.rel + ':L' + e.line);
          return;
        }
        if (R4_COMPACT.some(function (cls) { return e.classes.indexOf(cls) !== -1; })) {
          compact.push(p.rel + ':L' + e.line + '(' + e.size + ')');
          return;
        }
        const bodyFloor = scale.jadeSemanticFloor(e, 'body');
        const kpiLabel = e.classes.indexOf('jade-kpi__label') !== -1;
        const appliedBody = isManage(e) ? (kpiLabel ? 12 : manageFloor.body) : bodyFloor;
        if (e.text && (appliedBody === null ? e.size < scale.FLOOR.body : e.sizePx < appliedBody)) {
          bad.push(p.rel + ':L' + e.line + ' 正文=' + e.size);
        }
        if (e.classes.indexOf('card__title') !== -1 && e.size < scale.FLOOR.keyNumber) {
          bad.push(p.rel + ':L' + e.line + ' 标题=' + e.size);
        }
        const buttonFloor = scale.jadeSemanticFloor(e, 'button');
        const appliedButton = isManage(e) ? manageFloor.button : buttonFloor;
        if (e.tag === 'button' && (appliedButton === null ? e.size < scale.FLOOR.button : e.sizePx < appliedButton)) {
          bad.push(p.rel + ':L' + e.line + ' 按钮=' + e.size);
        }
      });
    });
    return { pages: pages.length, bad: bad.slice(0, 8).join(' '), dynamic: dynamic.join(' '), compact: compact.join(' ') };
  },
  check: function (r) {
    return {
      pass: r.pages === SCALE_PAGES.length && r.pages >= 11 && r.bad === '',
      note: r.bad
        ? ('低于刻度：' + r.bad)
        : ('10 个在用页面达标（实际值来自 app.wxss 解析）；动态字号已点名：' + (r.dynamic || '无')
          + '；R4-R4 紧凑语义（styles/jade.wxss）：' + (r.compact || '无')),
    };
  },
});

must('P-55', '刻度会漂移：把 app.wxss 的 fs-40 篡改成 24rpx，解析值立刻掉到 24（检查器自检）', {
  run: function () {
    const fs = require('fs');
    const css = fs.readFileSync(scale.APP_WXSS, 'utf8');
    // 只改内存里的副本，不动 app.wxss（.wxss 也不归线 B）
    const poisoned = css.replace(/(\.fs-40\s*\{[^}]*?)font-size:\s*40rpx/, '$1font-size: 24rpx');
    const changed = poisoned !== css;
    const resolver = scale.createResolver(poisoned);
    // 新主页不再消费旧fs-40；保留旧刻度篡改反例，直接探测其实际继承值。
    const home = '<view><text class="fs-40 fw-700">{{item.amountText}}</text></view>';
    const amount = resolver.scanWxml(home).filter(function (e) { return e.text.indexOf('item.amountText') !== -1; })[0] || null;
    return {
      changed: changed,
      size: amount ? amount.size : 0,
      weight: amount ? amount.weight : 0,
      auditOk: resolver.audit().ok,
    };
  },
  check: function (r) {
    // 篡改后：油量元素解析成 24rpx（P-50 的那条断言必红）；
    // 同时 audit() 因为 .fs-40 ≠ 40 也会报红。源文件没被碰，撤回来就是绿的。
    return {
      pass: r.changed && r.size === 24 && r.auditOk === false,
      note: '篡改后油量=' + r.size + 'rpx/加粗' + r.weight + '  audit.ok=' + r.auditOk,
    };
  },
});

must('P-56', '刻度表 ↔ app.wxss 对账：刻度类齐全、值等于刻度、没有解析器不认识的选择器', {
  run: function () {
    const resolver = scale.appResolver();
    const audit = resolver.audit();
    const citations = resolver.rules
      .filter(function (r) { return r.size !== null; })
      .map(function (r) { return r.source + ' ' + r.selector + '=' + r.size; });
    // R3-C-03：页级 .wxss 的字号不参与解析 —— 在用页面上一律不许出现；废弃/残留页只报不拦
    const live = SCALE_PAGES.map(function (rel) { return rel.replace(/\.wxml$/, ''); });
    const liveHits = (audit.pageFontRules || []).filter(function (rule) {
      return live.indexOf(rule.rel.replace(/\.wxss$/, '')) !== -1;
    });
    return {
      ok: audit.ok,
      problems: audit.problems.join(' | '),
      ruleCount: audit.ruleCount,
      citationSample: citations.slice(0, 3).join('; '),
      liveFontRules: liveHits.map(function (rule) { return rule.rel + ':' + rule.line; }).join(', '),
      pageWarnings: (audit.warnings || []).join(' | '),
    };
  },
  check: function (r) {
    return {
      pass: r.ok && r.ruleCount >= 30 && r.liveFontRules === '',
      note:
        '规则=' + r.ruleCount + ' 问题=' + (r.problems || '无') +
        ' 在用页级字号=' + (r.liveFontRules || '无') +
        ' 提醒=' + (r.pageWarnings || '无') +
        ' 出处样例=' + r.citationSample,
    };
  },
});

must('P-53', 'bottom-nav C-05: 进非本角色页面时高亮该角色第一格（不再一格都不亮）', {
  run: function () {
    const adminOnRecord = navComponent('admin', 'record');
    const userOnLedger = navComponent('user', 'ledger');
    const financeOnOrder = navComponent('finance', 'order');
    const picked = function (comp) {
      return comp.data.items.filter(function (i) { return i.selected; })
        .map(function (i) { return i.key; }).join(',');
    };
    return {
      adminKeys: adminOnRecord.data.items.map(function (i) { return i.key; }).join(','),
      adminPicked: picked(adminOnRecord),
      userKeys: userOnLedger.data.items.map(function (i) { return i.key; }).join(','),
      userPicked: picked(userOnLedger),
      normalPicked: picked(financeOnOrder),
    };
  },
  check: function (r) {
    return {
      pass:
        r.adminKeys === 'ledger,order,stats,user' && r.adminPicked === 'ledger' &&
        r.userKeys === 'fuel,progress,about,home' && r.userPicked === 'fuel' &&
        r.normalPicked === 'order',
      note:
        'admin@record->' + r.adminPicked + ' user@ledger->' + r.userPicked +
        ' finance@order->' + r.normalPicked,
    };
  },
});

must('P-54', 'JADE-01 bottom-nav C-06: 未定义key跳过，整条无效时空栏、不猜其他角色', {
  run: function () {
    const byRole = CONFIG.NAV.byRole;
    const originalUser = byRole.user;
    const originalFinance = byRole.finance;
    let threw = '';
    let skipped = '';
    let fallback = '';
    try {
      byRole.user = ['home', 'typo'];
      skipped = navComponent('user', 'home').data.items.map(function (i) { return i.key; }).join(',');
    } catch (err) {
      threw = String((err && err.message) || err);
    } finally {
      byRole.user = originalUser;
    }
    try {
      byRole.finance = ['typo', 'nope'];
      fallback = navComponent('finance', 'ledger').data.items.map(function (i) { return i.key; }).join(',');
    } catch (err) {
      threw = threw || String((err && err.message) || err);
    } finally {
      byRole.finance = originalFinance;
    }
    return { threw: threw, skipped: skipped, fallback: fallback };
  },
  check: function (r) {
    return {
      pass: r.threw === '' && r.skipped === 'home' && r.fallback === '',
      note: '抛异常=' + (r.threw || '无') + ' 跳过未知=' + r.skipped + ' 整条兜底=' + r.fallback,
    };
  },
});

// ---------- 第 4 轮 · 客户端三格的左右滑动切页（方案 B）----------
// 判定全在 utils/swipe.js：横向 ≥70px、横向 ≥纵向×1.5、<500ms；左滑下一格、右滑上一格、边界不循环。
// 这里用纯对象造 touchstart/touchend（mock 不渲染 WXML，但页面处理器是真的）。
function fireSwipe(rel, from, to, durationMs) {
  const page = wxMock.instantiate(wxMock.loadPage(rel));
  page.onTouchStart({ touches: [{ clientX: from.x, clientY: from.y }], timeStamp: 1000 });
  return page.onTouchEnd({ changedTouches: [{ clientX: to.x, clientY: to.y }], timeStamp: 1000 + durationMs });
}

must('P-58', '第4轮滑动手势: 左滑下一格、右滑上一格、到边界不循环', {
  run: async function () {
    state.app = trustedApp('user');
    const REQ = 'pages/user/request/request.js';
    const HOME = 'pages/user/home/home.js';

    await fireSwipe(REQ, { x: 300, y: 300 }, { x: 200, y: 302 }, 100); // 加油页左滑 → 下一格「了解我们」
    const afterLeft = state.redirects.length;
    const leftUrl = state.redirects[state.redirects.length - 1] || '';

    await fireSwipe(REQ, { x: 200, y: 300 }, { x: 300, y: 302 }, 100); // 加油是第一格 → 右滑不循环
    const afterRightAtStart = state.redirects.length;

    await fireSwipe(HOME, { x: 300, y: 300 }, { x: 200, y: 302 }, 100); // 主页是最右 → 左滑不循环
    const afterLeftAtEnd = state.redirects.length;

    await fireSwipe(HOME, { x: 200, y: 300 }, { x: 300, y: 302 }, 100); // 主页右滑 → 上一格「了解我们」
    const afterRight = state.redirects.length;
    const rightUrl = state.redirects[state.redirects.length - 1] || '';

    return {
      afterLeft: afterLeft, leftUrl: leftUrl,
      afterRightAtStart: afterRightAtStart,
      afterLeftAtEnd: afterLeftAtEnd,
      afterRight: afterRight, rightUrl: rightUrl,
    };
  },
  check: function (r) {
    return {
      pass:
        r.afterLeft === 1 && r.leftUrl === '/pages/user/progress/progress' &&
        r.afterRightAtStart === 1 &&     // 边界：没新增跳转
        r.afterLeftAtEnd === 1 &&        // 边界：没新增跳转
        r.afterRight === 2 && r.rightUrl === '/pages/user/service/service',
      note:
        '左滑→' + r.leftUrl + '(第' + r.afterLeft + '次) 起点右滑=' + r.afterRightAtStart +
        ' 终点左滑=' + r.afterLeftAtEnd + ' 右滑→' + r.rightUrl + '(第' + r.afterRight + '次)',
    };
  },
});

must('P-59', '第4轮滑动手势: 纵向/太短/太慢/非客户端 都不触发', {
  run: function () {
    const REQ = 'pages/user/request/request.js';
    state.app = trustedApp('user');
    const base = state.redirects.length;

    fireSwipe(REQ, { x: 300, y: 100 }, { x: 200, y: 400 }, 100); // 纵向为主（dy=300 > dx=100）
    const afterVertical = state.redirects.length;

    fireSwipe(REQ, { x: 300, y: 100 }, { x: 260, y: 101 }, 100); // 只移了 40px（<70）
    const afterShort = state.redirects.length;

    fireSwipe(REQ, { x: 300, y: 100 }, { x: 150, y: 101 }, 900); // 太慢（900ms > 500）
    const afterSlow = state.redirects.length;

    state.app = trustedApp('staff');
    fireSwipe(REQ, { x: 300, y: 100 }, { x: 150, y: 101 }, 120); // 工作人员：不响应
    const afterStaff = state.redirects.length;

    state.app = trustedApp('finance');
    fireSwipe(REQ, { x: 300, y: 100 }, { x: 150, y: 101 }, 120); // 财务：不响应
    const afterFinance = state.redirects.length;

    return {
      base: base,
      afterVertical: afterVertical, afterShort: afterShort, afterSlow: afterSlow,
      afterStaff: afterStaff, afterFinance: afterFinance,
      distance: require('../../utils/swipe').MIN_DISTANCE_PX,
    };
  },
  check: function (r) {
    return {
      pass:
        r.base === 0 && r.afterVertical === 0 && r.afterShort === 0 &&
        r.afterSlow === 0 && r.afterStaff === 0 && r.afterFinance === 0,
      note:
        '阈值=' + r.distance + 'px 纵向=' + r.afterVertical + ' 太短=' + r.afterShort +
        ' 太慢=' + r.afterSlow + ' staff=' + r.afterStaff + ' finance=' + r.afterFinance + '（全为新增跳转数）',
    };
  },
});

must('P-60', '第4轮滑动手势: 三个用户页都接线、共用 utils/swipe，不许各抄一套阈值', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const pages = ['pages/user/home/home', 'pages/user/request/request', 'pages/user/service/service'];
    const problems = [];
    pages.forEach(function (rel) {
      const base = path.join(wxMock.ROOT, rel);
      const wxml = fs.readFileSync(base + '.wxml', 'utf8');
      const js = fs.readFileSync(base + '.js', 'utf8');
      if (wxml.indexOf('bindtouchstart="onTouchStart"') === -1 || wxml.indexOf('bindtouchend="onTouchEnd"') === -1) {
        problems.push(rel + ':wxml');
      }
      if (js.indexOf("require('../../../utils/swipe')") === -1) problems.push(rel + ':require');
      if (js.indexOf('swipe.touchEnd(') === -1) problems.push(rel + ':handler');
      if (/MIN_DISTANCE_PX|HORIZONTAL_RATIO|MAX_DURATION_MS/.test(js)) problems.push(rel + ':dup-threshold');
    });
    const swipeSrc = fs.readFileSync(path.join(wxMock.ROOT, 'utils/swipe.js'), 'utf8');
    return {
      problems: problems.join(' '),
      shared: swipeSrc.indexOf('MIN_DISTANCE_PX') !== -1 && swipeSrc.indexOf('HORIZONTAL_RATIO') !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.problems === '' && r.shared,
      note: r.problems ? r.problems : '3 个页面接线一致；阈值与判定只在 utils/swipe.js 一处',
    };
  },
});

must('P-61', '第25轮 B25-7：用户详情·只有超限才显示"临时解开 30 天"；点它走 userList/unlockDebt', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const detailOf = function (debt, unlockUntil) {
      return {
        nick_name: 'A店', role: 'user', is_active: true, phone_masked: '', store_name: '',
        created_at: Date.now(), total_debt: debt, debt_settled_total: 0,
        debt_unlock_until: unlockUntil || 0, isSelf: false,
      };
    };
    state.handler = function (name, data) {
      if (name === 'userList' && data.action === 'detail') {
        return { result: { ok: true, data: { user: detailOf(2500, 0), recent: [] } } };
      }
      if (name === 'userList' && data.action === 'unlockDebt') {
        return { result: { ok: true, data: { unlockUntil: Date.now() + 30 * 24 * 3600 * 1000, days: 30 } } };
      }
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
    page.setData({ id: 'u-over' });
    await page.loadDetail();
    const over = { canUnlock: page.data.user.canUnlock, days: page.data.unlockDays };

    page.__dialogAnswer = true;
    await page.onUnlock();
    await tick();
    const call = state.cloudCalls.filter(function (c) { return c.data.action === 'unlockDebt'; })[0] || null;

    // 已解锁的人：不再显示"临时解开"，显示到期文案
    state.handler = function (name, data) {
      if (name === 'userList' && data.action === 'detail') {
        return { result: { ok: true, data: { user: detailOf(3000, Date.now() + 5 * 24 * 3600 * 1000), recent: [] } } };
      }
      return { result: { ok: true, data: {} } };
    };
    await page.loadDetail();
    const unlocked = { canUnlock: page.data.user.canUnlock, text: page.data.user.unlockText };
    return {
      over: over,
      called: call ? call.name + '|' + call.data.action + '|' + call.data.userId : 'none',
      unlocked: unlocked,
      jadeToast: page.data.jadeToastText || '',
      dialog: page.__dialogs[0] || {},
      systemToasts: state.toasts.length,
    };
  },
  check: function (r) {
    return {
      pass:
        r.over.canUnlock === true && r.over.days === 30 &&
        r.called === 'userList|unlockDebt|u-over' &&
        r.unlocked.canUnlock === false && r.unlocked.text.indexOf('已临时解锁至') === 0 &&
        r.jadeToast === '已临时解开' && r.systemToasts === 0 &&
        String(r.dialog.title || '').indexOf('临时解开 30 天') !== -1 &&
        String(r.dialog.subject || '').indexOf('A店') !== -1,
      note:
        '超限=' + JSON.stringify(r.over) + ' 调用=' + r.called +
        ' 已解锁=' + JSON.stringify(r.unlocked) + ' jadeToast=' + JSON.stringify(r.jadeToast) +
        ' 系统 toast=' + r.systemToasts,
    };
  },
});

// 真机报的 bug（2026-09-28）：中间那页「了解我们」左右都划不动。
// 根因不是判定（utils/swipe.js 三页 × 左右六种组合都算对了），而是 **`.page` 没有高度** ——
// 内容短的那页容器只有卡片那么高，**下半屏不在手势区内**，手指落在空白处连 touchstart 都不触发。
// 修法：三个客户端页的根容器加 `.page--swipe`（min-height = 100vh − 底部条占位）。
// 这条用例钉住两件事：① 三个页面都带这个类 ② 类里的高度数字必须与 NAV.barHeight 一致。
must('P-62', '滑动容器死区修复：三个客户端页带 .page--swipe，且高度与 NAV.barHeight 对得上', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const pages = ['pages/user/home/home', 'pages/user/request/request', 'pages/user/service/service'];
    const missing = [];
    pages.forEach(function (rel) {
      const wxml = fs.readFileSync(path.join(wxMock.ROOT, rel + '.wxml'), 'utf8');
      if (!/class="[^"]*\bpage--swipe\b/.test(wxml)) missing.push(rel);
    });
    const css = fs.readFileSync(path.join(wxMock.ROOT, 'app.wxss'), 'utf8');
    const block = (css.match(/\.page--swipe\s*\{[^}]*\}/) || [''])[0];
    const height = (block.match(/min-height:\s*calc\(\s*100vh\s*-\s*([0-9]+)rpx/) || [])[1] || '';
    const hasSafeArea = /env\(\s*safe-area-inset-bottom\s*\)/.test(block);
    const bar = String(CONFIG.NAV.barHeight).replace('rpx', '');
    return { missing: missing.join(' '), height: height, bar: bar, hasBlock: !!block, hasSafeArea: hasSafeArea };
  },
  check: function (r) {
    return {
      pass: r.missing === '' && r.hasBlock && r.height !== '' && r.height === r.bar && r.hasSafeArea === true,
      note: '缺类的页=' + (r.missing === '' ? '无' : r.missing) + ' wxss高度=' + r.height + 'rpx barHeight=' + r.bar + 'rpx safeArea=' + r.hasSafeArea,
    };
  },
});

// 【第 7 轮改版，需求方批准】原来这条钉的是"页内展开"。现在「详情」= **独立大页**
// （`pages/staff/requests/detail`，navigateTo）—— 用例跟着改成钉新行为，不是把断言改绿：
// 断言点变成 ① 跳转方式与地址 ② 列表页实例还在（筛选保留、不重拉）。
must('P-64', '第7轮订单详情：点「详情」走 navigateTo 大页；返回时筛选保留、没有脏标记就不重拉', {
  run: async function () {
    state.handler = function (name, data) {
      if (data.action === 'list') {
        return {
          result: {
            ok: true,
            data: {
              scope: 'all',
              list: [{
                _id: 'r1', contact_name: 'A店', amount: 120, status: 'done', confirmed: false,
                expect_at: '明天上午', remark: '灶台那桶', handler_name: '小王',
                paid_amount: 300, debt_amount: 200, alert: true, shop_address: '城东大道 1 号',
                status_logs: [
                  { status: 'pending', at: 1000, note: '客户提交' },
                  { status: 'accepted', at: 2000, note: '' },
                  { status: 'done', at: 3000, note: '记账完成' },
                ],
                remarks: [{ at: 4000, by_name: '小王', text: '周三下午送' }],
                created_at: 1000, updated_at: 3000,
              }],
            },
          },
        };
      }
      return { result: { ok: true, data: {} } };
    };
    state.app = { globalData: { role: 'admin' } };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    // 先挑一个筛选，再点「详情」—— 回来后这个筛选必须还在
    page.setData({ statusFilter: 'pendingConfirm', circleKey: 'pendingConfirm' });
    await page.loadList();
    const row = page.data.list[0] || {};

    page.onDetail({ currentTarget: { dataset: { id: 'r1' } } });
    const nav = state.navCalls[state.navCalls.length - 1] || {};
    const before = state.cloudCalls.length;
    page.onShow(); // 模拟"从详情页返回"：没有 dirty 标记 → 不该重拉
    const reloaded = state.cloudCalls.length - before;

    return {
      type: nav.type || '',
      url: nav.url || '',
      statusFilter: page.data.statusFilter,
      reloaded: reloaded,
      statusText: row.statusText,
      style: row.statusStyle || '',
      alert: row.alert,
      // 第 12 轮：stateKey 由云端下发；这条 fixture **故意只给老字段 alert**，
      // 顺带守住"旧云函数 + 新前端"的兜底推导（不能白屏、不能判错档）
      stateKey: row.stateKey,
      alertDebt: row.alertDebt,
    };
  },
  check: function (r) {
    return {
      pass:
        r.type === 'navigateTo' &&
        r.url === '/pages/staff/requests/detail?id=r1' &&
        r.statusFilter === 'pendingConfirm' &&
        r.reloaded === 0 &&
        r.statusText === '待确认' &&
        r.alert === true &&
        r.alertDebt === true &&
        // 第 13 轮：底色按状态一刀切（这里是待确认 = 黄底），欠款只把边条变红
        r.stateKey === 'pendingConfirm' &&
        r.style.indexOf(CONFIG.THEME.stateConfirmBg) !== -1 &&
        r.style.indexOf(CONFIG.THEME.debtBar) !== -1 &&
        // 不能再拿"整卡红底"当红档的呈现（红色本轮只剩边条那一处）
        r.style.indexOf(CONFIG.THEME.statusAlertBg) === -1 &&
        r.style.indexOf('transparent') === -1,
      note:
        '跳转=' + r.type + ' ' + r.url + ' 筛选保留=' + r.statusFilter +
        ' 返回重拉=' + r.reloaded + '次 状态=' + r.statusText +
        ' stateKey=' + r.stateKey + '/alertDebt=' + r.alertDebt + ' 样式=' + JSON.stringify(r.style),
    };
  },
});

must('P-65', '第6轮订单备注：点"备注"走 updateRemark；空备注只提示、不发请求', {
  run: async function () {
    state.handler = function (name, data) {
      if (data.action === 'list') {
        return {
          result: {
            ok: true,
            data: {
              scope: 'all',
              list: [{ _id: 'r1', amount: 10, status: 'pending', contact_name: 'A店', created_at: 1, status_logs: [] }],
            },
          },
        };
      }
      return { result: { ok: true, data: { request: { _id: 'r1' } } } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    await page.loadList();
    page.__dialogValue = '';
    await page.onAddRemark({ currentTarget: { dataset: { id: 'r1', name: 'A店' } } });
    const afterEmpty = state.cloudCalls.filter(function (c) { return c.data.action === 'updateRemark'; }).length;
    const toastEmpty = page.data.jadeToastText;
    page.__dialogValue = '周三下午送';
    await page.onAddRemark({ currentTarget: { dataset: { id: 'r1', name: 'A店' } } });
    await new Promise(function (resolve) { setImmediate(resolve); });
    const calls = state.cloudCalls.filter(function (c) { return c.data.action === 'updateRemark'; });
    return {
      afterEmpty: afterEmpty,
      count: calls.length,
      text: calls.length ? calls[calls.length - 1].data.remark : '',
      toastEmpty: toastEmpty,
      dialogs: (page.__dialogs || []).length,
      systemToasts: state.toasts.slice(),
    };
  },
  check: function (r) {
    return {
      pass:
        r.afterEmpty === 0 && r.count === 1 && r.text === '周三下午送' &&
        r.toastEmpty === '备注不能为空' && r.dialogs === 2 && r.systemToasts.length === 0,
      note:
        '空备注发送=' + r.afterEmpty + ' 正常发送=' + r.count + '(' + r.text + ')' +
        ' jade提示="' + r.toastEmpty + '" jade确认层=' + r.dialogs + ' 系统toast=' + JSON.stringify(r.systemToasts),
    };
  },
});

must('P-66', '第24轮 B24-2.1：管理端"待入账"整块已下线 —— 无 pending 数据/卡片/请求；确认入口改到订单页与账面页', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const fs = require('fs');
    const path = require('path');
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/users/users.js'), 'utf8');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/users/users.wxml'), 'utf8');
    state.app = { globalData: { role: 'admin', openid: 'admin-x' } };
    state.handler = function () {
      return { result: { ok: true, data: { list: [], total: 0, page: 1, pageSize: 20 } } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/users/users.js'));
    page.onLoad();
    await tick();
    await tick();
    const pendingCalls = state.cloudCalls.filter(function (c) { return c.data.action === 'pendingRecords'; }).length;
    return {
      pendingCalls: pendingCalls,
      dataPending: Object.prototype.hasOwnProperty.call(page.data, 'pending'),
      oldMethods: js.indexOf('loadPending()') !== -1 || js.indexOf('onConfirmRecord') !== -1,
      oldCard: wxml.indexOf('待入账') !== -1 || wxml.indexOf('onConfirmRecord') !== -1,
      movedTo: [
        // T2 10：老板订单页恢复「核对」（admin-only）——确认入口 = 订单页 + 账面待确认页
        fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/requests.js'), 'utf8').indexOf('confirmRecord') !== -1,
        fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.js'), 'utf8').indexOf("action: 'confirmRecord', recordId") !== -1,
      ].join('/'),
    };
  },
  check: function (r) {
    return {
      pass:
        r.pendingCalls === 0 && r.dataPending === false && r.oldMethods === false &&
        r.oldCard === false && r.movedTo === 'true/true',
      note: '待入账请求=' + r.pendingCalls + ' data.pending 还在=' + r.dataPending +
        ' 旧方法还在=' + r.oldMethods + ' 旧卡片还在=' + r.oldCard + ' 新入口（订单页核对/账面待确认）=' + r.movedTo,
    };
  },
});

must('P-67', '第6轮筛选条：状态/时间/排序/欠款未完成/关键词 都变成服务端参数', {
  run: async function () {
    state.handler = function (name, data) {
      if (data.action === 'list') return { result: { ok: true, data: { scope: 'all', list: [] } } };
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    await page.loadList();
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const last = function () { return state.cloudCalls[state.cloudCalls.length - 1].data; };

    page.onPickStatus({ currentTarget: { dataset: { value: 'pendingConfirm' } } });
    await tick();
    const p1 = { status: last().status };

    page.onPickTime({ currentTarget: { dataset: { value: 'today' } } });
    await tick();
    const p2 = { from: Number(last().from) > 0, to: Number(last().to) > 0, status: last().status };

    page.onToggleAlert();
    await tick();
    // 第 7 轮：参数名从 alert 改成 alertOnly（云函数同时兼容旧的 alert=1）
    const p3 = { alertOnly: last().alertOnly, legacy: last().alert };

    page.onToggleOrder();
    await tick();
    const p4 = { order: last().order };

    page.onKeywordInput({ detail: { value: 'A店' } });
    page.onSearchKeyword();
    await tick();
    const p5 = { keyword: last().keyword, status: last().status, sort: last().order };

    return { p1: p1, p2: p2, p3: p3, p4: p4, p5: p5 };
  },
  check: function (r) {
    return {
      pass:
        r.p1.status === 'pendingConfirm' &&
        r.p2.from === true && r.p2.to === true && r.p2.status === 'pendingConfirm' &&
        r.p3.alertOnly === '1' && r.p3.legacy === undefined &&
        r.p4.order === 'asc' &&
        r.p5.keyword === 'A店' && r.p5.status === 'pendingConfirm' && r.p5.sort === 'asc',
      note:
        '状态=' + r.p1.status + ' 时间有界=' + r.p2.from + '/' + r.p2.to +
        ' 快捷=' + r.p3.alertOnly + ' 排序=' + r.p4.order +
        ' 组合(关键词' + r.p5.keyword + '+状态' + r.p5.status + '+排序' + r.p5.sort + ')',
    };
  },
});

// 第 12 轮 B12-4：这是老 P-68（第 6 轮的「管理调整」二选一弹层）改写版 ——
// 口径从"选改时间或终止"变成"直接叫【终止（作废）】+ 二次确认"，能力一个没丢：
// 改预约时间本来就有独立按钮（卡片上的「改时间」，另有 P-67 守着），老弹层因此退役。
must('P-68', '第12轮「终止（作废）」：老板看到按钮；二次确认取消 → 一个请求都不发；确认 → 发 updateStatus(terminated) 并留痕', {
  run: async function () {
    state.handler = function (name, data) {
      if (data.action === 'list') {
        return {
          result: {
            ok: true,
            data: {
              scope: 'all',
              // 一条待接的单：**已完成也能终止**由云函数侧用例（Q-57）守，这里守页面行为
              list: [{ _id: 'r1', amount: 10, status: 'pending', contact_name: 'A店', expect_at: '明天', created_at: 1, status_logs: [] }],
            },
          },
        };
      }
      return { result: { ok: true, data: { request: { _id: 'r1' } } } };
    };
    state.app = trustedApp('admin');
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    page.onShow();
    await page.loadList(); // onShow 只在"脏"时重拉，这里显式拉一次才拿得到 row.canTerminate
    await new Promise(function (r) { setImmediate(r); });
    const row = page.data.list[0] || {};
    const countOf = function (action) {
      return state.cloudCalls.filter(function (c) { return c.data.action === action; }).length;
    };

    // ① 二次确认里点"取消"：不许发任何请求（R3：jade danger 确认层）
    page.__dialogAnswer = false;
    await page.onTerminate({ currentTarget: { dataset: { id: 'r1', name: 'A店' } } });
    const afterCancel = countOf('updateStatus');

    // ② 确认：只发一条 updateStatus(terminated)，并带一条写进 status_logs 的说明
    page.__dialogAnswer = true;
    await page.onTerminate({ currentTarget: { dataset: { id: 'r1', name: 'A店' } } });
    await new Promise(function (r) { setImmediate(r); });
    const posts = state.cloudCalls.filter(function (c) { return c.data.action === 'updateStatus'; });
    const last = posts[posts.length - 1] || { data: {} };
    const preset = (page.__dialogs || [])[0] || {};

    return {
      isAdmin: page.data.isAdmin,
      canTerminate: !!row.canTerminate,
      afterCancel: afterCancel,
      posts: posts.length,
      status: last.data.status,
      note: last.data.note,
      dialogs: (page.__dialogs || []).length,
      danger: preset.danger === true,
      dlgTitle: preset.title,
      dlgSubject: String(preset.subject || ''),
      dlgMessage: preset.message,
      modal: state.modalCount,
      sheet: state.actionSheetCount, // 老的 actionSheet 通道**不该再被用**
    };
  },
  check: function (r) {
    return {
      pass:
        r.isAdmin === true && r.canTerminate === true &&
        r.afterCancel === 0 &&
        r.posts === 1 && r.status === 'terminated' && r.note === '管理端终止（作废）' &&
        r.dialogs === 2 && r.danger === true && r.dlgTitle === '确认终止订单？' &&
        r.dlgSubject.indexOf('A店') === 0 && r.dlgMessage === '停止后续流程，不重写已经发生的账务。' &&
        r.modal === 0 && r.sheet === 0,
      note:
        'isAdmin=' + r.isAdmin + ' 可终止=' + r.canTerminate + ' 取消后发请求=' + r.afterCancel +
        ' 确认后请求=' + r.posts + '条 status=' + r.status + ' 留痕="' + r.note + '"' +
        ' danger确认层=' + r.dialogs + '次(' + r.dlgTitle + '/' + r.dlgSubject + '/' + r.dlgMessage + ')' +
        ' 系统弹窗=' + r.modal + '次 actionSheet=' + r.sheet + '次（期望 0）',
    };
  },
});

// 第 13 轮：旧订单页 FAB / 代录面板退出可见界面；唯一“记一笔”入口迁到账面页。
must('P-69', '第13轮记一笔入口只在账面页，订单页不再显示旧加号与手工代录面板', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    state.app = { globalData: { role: 'finance' } };
    const orderPage = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    orderPage.onShow();
    const financePage = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    financePage.onAddEntry();
    const orderWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/requests.wxml'), 'utf8');
    const financeWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    const appJson = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'app.json'), 'utf8'));
    const nav = state.navCalls[state.navCalls.length - 1] || {};
    return {
      orderHasFab: orderWxml.indexOf('fab') !== -1 || orderWxml.indexOf('onOpenManual') !== -1,
      financeHasFab: financeWxml.indexOf('bindtap="onAddEntry"') !== -1 && financeWxml.indexOf('记一笔') !== -1,
      url: nav.url || '',
      registered: appJson.pages.indexOf('pages/finance/ledger-detail/ledger-detail') !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.orderHasFab === false && r.financeHasFab === true &&
        r.url === '/pages/finance/ledger-detail/ledger-detail?mode=add' && r.registered === true,
      note: '订单FAB=' + r.orderHasFab + ' 账面FAB=' + r.financeHasFab +
        ' 跳转=' + r.url + ' 路由注册=' + r.registered,
    };
  },
});

// X 迁移（A03-D2）：欠款标记跟着客户列表（customer-list，currentDebtCents>0 才显示）；已结清历史不长期标红。
must('P-70', '客户列表欠款标记只看实时欠款（currentDebtCents>0）；已结清历史不再长期标红；样式走 jade-debt', {
  run: async function () {
    state.app = trustedApp('admin', 'admin-x'); state.app.globalData.auth = { contextToken: 'ctx-t' };
    state.handler = function (name, data) {
      if (name === 'userList' && data.action === 'customersV2') {
        return { result: { ok: true, data: { total: 3, nextCursor: null, items: [
          { customerId: 'u1', displayName: 'A店', currentDebtCents: 250000 },
          { customerId: 'u2', displayName: 'B店', currentDebtCents: 0 },
          { customerId: 'u3', displayName: 'C店', currentDebtCents: 0 },
        ] } } };
      }
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/customer-list/customer-list.js'));
    await page.loadPage(null, true);
    const rows = page.data.items || [];
    return {
      marks: rows.map(function (r) { return r.debtText ? 'R' : '-'; }).join(','),
      firstDebt: rows[0] ? rows[0].debtText : '',
      wxmlDebt: require('fs').readFileSync(require('path').join(wxMock.ROOT, 'pages/admin/customer-list/customer-list.wxml'), 'utf8').indexOf('jade-debt') !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.marks === 'R,-,-' && r.firstDebt === '2500.00' && r.wxmlDebt === true,
      note: '标记=' + r.marks + ' 首行欠款=' + r.firstDebt + ' jade-debt=' + r.wxmlDebt,
    };
  },
});

// ---------- 第 7 轮：订单页改版（绿色导航 / 圆排 / 订单卡 / 详情大页 / 自定义编辑）----------

// 第 16 轮 B16-5：圈排重排成「全部 / 待确认 / 进行中 / 待接 / 筛选」——
// 「已确认」不再占圈（改从「筛选」弹层进，见 P-99），「待接」用的是服务端原始状态 status=pending。
must('P-71', 'T2 05/08/10＋R3 5/11＋R6-D1：chips 退场；staff「预约」卡点击＝status:booked＋选中＋滚；再点取消不滚；待接/已接/待确认不受影响', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/requests.wxml'), 'utf8');
    state.handler = function (name, data) {
      if (data.action === 'stats') {
        return { result: { ok: true, data: { pending: 1, accepted: 2, booked: 3, pendingConfirm: 0 } } };
      }
      if (data.action === 'list') return { result: { ok: true, data: { scope: 'all', list: [] } } };
      return { result: { ok: true, data: {} } };
    };
    const scrollCalls = [];
    const prevScroll = global.wx.pageScrollTo;
    const prevQuery = global.wx.createSelectorQuery;
    global.wx.pageScrollTo = function (opts) { scrollCalls.push(opts); };
    global.wx.createSelectorQuery = function () {
      return {
        select: function () { return this; },
        boundingClientRect: function (cb) { cb({ top: 300, left: 0, width: 375, height: 600 }); return this; },
        exec: function (cb) { if (cb) cb([]); },
      };
    };
    try {
      const lastList = function () {
        const rows = state.cloudCalls.filter(function (c) { return c.data && c.data.action === 'list'; });
        return rows.length ? rows[rows.length - 1].data : {};
      };
      state.app = trustedApp('staff');
      const staff = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
      staff.onShow();
      const staffStats = (staff.data.stats || []).map(function (c) { return c.key + ':' + c.label; }).join(',');
      await staff.loadList();
      const defaultNoStatus = lastList().status === undefined;
      // ① 对照：点「待接」仍走原链（筛选＋滚），再点取消不滚
      const scrollsBeforePending = scrollCalls.length;
      await staff.onPickCircle({ currentTarget: { dataset: { key: 'pending' } } });
      const pendingPick = { status: lastList().status, key: staff.data.circleKey, scrolls: scrollCalls.length - scrollsBeforePending };
      const scrollsBeforePendingCancel = scrollCalls.length;
      await staff.onPickCircle({ currentTarget: { dataset: { key: 'pending' } } });
      const pendingCancel = { status: lastList().status, key: staff.data.circleKey, extraScrolls: scrollCalls.length - scrollsBeforePendingCancel };
      // ② R6-D1：点「预约」→ status:'booked'＋选中＋滚；再点 → 取消回「全部」且不滚
      const scrollsBeforeBooked = scrollCalls.length;
      await staff.onPickCircle({ currentTarget: { dataset: { key: 'booked' } } });
      const bookedPick = {
        status: lastList().status, key: staff.data.circleKey,
        scrolls: scrollCalls.length - scrollsBeforeBooked, selectedStyle: staff.data.statOn,
      };
      const scrollsBeforeBookedCancel = scrollCalls.length;
      await staff.onPickCircle({ currentTarget: { dataset: { key: 'booked' } } });
      const bookedCancel = { status: lastList().status, key: staff.data.circleKey, extraScrolls: scrollCalls.length - scrollsBeforeBookedCancel };
      // ③ 其它卡不受影响
      await staff.onPickCircle({ currentTarget: { dataset: { key: 'accepted' } } });
      const otherPick = { status: lastList().status, key: staff.data.circleKey };
      state.app = trustedApp('finance');
      const finance = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
      finance.onShow();
      const financeStats = (finance.data.stats || []).map(function (c) { return c.key + ':' + c.label; }).join(',');
      return {
        staffStats: staffStats, financeStats: financeStats, defaultNoStatus: defaultNoStatus,
        pendingPick: pendingPick, pendingCancel: pendingCancel,
        bookedPick: bookedPick, bookedCancel: bookedCancel, otherPick: otherPick,
        chips: wxml.indexOf('class="jade-chip"') !== -1,
        statBound: wxml.indexOf('data-key="{{item.key}}"') !== -1 && wxml.indexOf('bindtap="onPickCircle"') !== -1,
        noCircles: wxml.indexOf('class="circles"') === -1 && wxml.indexOf("panel === 'more'") === -1,
        noScroll: wxml.indexOf('scroll-x') === -1,
      };
    } finally {
      if (prevScroll === undefined) delete global.wx.pageScrollTo; else global.wx.pageScrollTo = prevScroll;
      if (prevQuery === undefined) delete global.wx.createSelectorQuery; else global.wx.createSelectorQuery = prevQuery;
    }
  },
  check: function (r) {
    return {
      pass:
        r.staffStats === 'pending:待接,accepted:已接,booked:预约' &&
        r.financeStats === 'pending:待接,accepted:已接,pendingConfirm:待确认' &&
        r.defaultNoStatus === true &&
        r.pendingPick.status === 'pending' && r.pendingPick.key === 'pending' && r.pendingPick.scrolls >= 1 &&
        r.pendingCancel.status === undefined && r.pendingCancel.key === 'all' && r.pendingCancel.extraScrolls === 0 &&
        r.bookedPick.status === 'booked' && r.bookedPick.key === 'booked' && r.bookedPick.scrolls >= 1 &&
        r.bookedPick.selectedStyle.indexOf('background:#2D6A55') !== -1 &&
        r.bookedCancel.status === undefined && r.bookedCancel.key === 'all' && r.bookedCancel.extraScrolls === 0 &&
        r.otherPick.status === 'accepted' && r.otherPick.key === 'accepted' &&
        r.chips === false && r.statBound === true && r.noCircles && r.noScroll,
      note:
        'staff=' + r.staffStats + ' finance=' + r.financeStats +
        ' 默认不带status=' + r.defaultNoStatus +
        ' ｜ 待接=' + JSON.stringify(r.pendingPick) + ' 再点=' + JSON.stringify(r.pendingCancel) +
        ' ｜ 预约=' + JSON.stringify(r.bookedPick) + ' 再点=' + JSON.stringify(r.bookedCancel) +
        ' ｜ 已接=' + JSON.stringify(r.otherPick) +
        ' chips=' + r.chips + ' 卡接线=' + r.statBound + ' 无旧圈=' + r.noCircles + ' 无横滑=' + r.noScroll,
    };
  },
});

// "进行中 = 只回 accepted"这件事，**真正的负向对照在云函数套件**（Q-44：pending / done 都不许进来）。
// 页面层这条钉两件事：① 点"进行中"发的是 status=inProgress；② 页面**不自己筛**——
// 服务端回几条就显示几条（筛选必须发生在服务端，前端拿不到全表）。
must('P-72', 'T2 05「已接」：只发 status=accepted，页面不做本地过滤（服务端回什么就显示什么）', {
  run: async function () {
    state.handler = function (name, data) {
      if (data.action === 'list') {
        return {
          result: {
            ok: true,
            data: {
              scope: 'all',
              // 服务端说这两条都属于"进行中"：页面必须原样显示（它没有资格自己判断）
              list: [
                { _id: 'a1', contact_name: 'A店', amount: 10, status: 'accepted', created_at: 1000 },
                { _id: 'a2', contact_name: 'B店', amount: 20, status: 'pending', created_at: 2000 },
              ],
            },
          },
        };
      }
      return { result: { ok: true, data: {} } };
    };
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const last = function () { return state.cloudCalls[state.cloudCalls.length - 1].data; };

    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    await page.loadList();
    page.onPickCircle({ currentTarget: { dataset: { key: 'accepted' } } });
    await tick();

    const sent = last();
    return {
      status: sent.status,
      rows: page.data.list.length,
      ids: page.data.list.map(function (r) { return r._id; }).join(','),
    };
  },
  check: function (r) {
    return {
      pass: r.status === 'accepted' && r.rows === 2 && r.ids === 'a1,a2',
      note: '发出参数 status=' + r.status + ' 显示条数=' + r.rows + '（' + r.ids + '，原样显示=没本地筛）',
    };
  },
});

must('P-73', 'T2 05/08/10 订单条目：浅底＋4px 左条＋状态标签；数量/时间/摘要；详情›', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    state.handler = function (name, data) {
      if (data.action === 'list') {
        return {
          result: {
            ok: true,
            data: {
              scope: 'all',
              list: [
                {
                  _id: 'c1', contact_name: 'A店', amount: 120, status: 'done', confirmed: false,
                  paid_amount: 300, debt_amount: 200, owner_debt: 800, alert: true,
                  shop_address: '城东大道 1 号', handler_name: '小王',
                  created_at: new Date(2026, 8, 29, 10, 30).getTime(),
                },
                // 老订单：两份金额镜像都没有 → 金额必须显示 —（不许当 0）
                {
                  _id: 'c2', contact_name: 'B店', amount: 80, status: 'done', confirmed: true,
                  paid_amount: null, debt_amount: null, owner_debt: 0, alert: false,
                  shop_address: '', handler_name: '',
                  created_at: new Date(2026, 8, 28, 9, 0).getTime(),
                },
              ],
            },
          },
        };
      }
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    await page.loadList();
    const a = page.data.list[0] || {};
    const b = page.data.list[1] || {};
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/requests.wxml'), 'utf8');
    const rowStart = wxml.indexOf('class="jade-order-row"');
    const opsStart = wxml.indexOf('class="jade-order-row__ops"', rowStart);
    const rowEnd = opsStart !== -1 ? wxml.indexOf('</view>', opsStart) + 7 : -1;
    const row = rowStart !== -1 && rowEnd !== -1 ? wxml.slice(rowStart, rowEnd) : '';
    return {
      a: {
        volume: a.volumeText, status: a.statusText, time: a.timeLine, line: a.lineText,
        rowStyle: a.rowStyle, barStyle: a.barStyle, ink: a.statusTextStyle,
        debt: a.showDebtLine, debtText: a.debtText, shop: a.shopText,
      },
      b: {
        volume: b.volumeText, status: b.statusText, time: b.timeLine, line: b.lineText,
        rowStyle: b.rowStyle, barStyle: b.barStyle, debt: b.showDebtLine, shop: b.shopText,
      },
      rowFields: ['{{item.rowStyle}}', '{{item.barStyle}}', '{{item.statusTextStyle}}',
        '{{item.volumeText}}', '{{item.timeLine}}', '{{item.lineText}}', '{{item.debtText}}']
        .every(function (token) { return row.indexOf(token) !== -1; }),
      noOldMoney: ['应收', '已收', '实时累计欠款'].every(function (label) { return row.indexOf(label) === -1; }),
      hasDetail: row.indexOf('catchtap="onDetail"') !== -1,
      hiddenSecondary:
        row.indexOf('{{item.handlerText}}') === -1 && row.indexOf('{{item.timeText}}') === -1 &&
        row.indexOf('onCancel') === -1 && row.indexOf('onEditExpect') === -1 &&
        row.indexOf('onRemark') === -1 && row.indexOf('onTerminate') === -1,
    };
  },
  check: function (r) {
    return {
      pass:
        r.a.volume === '120' && r.a.status === '待确认' && r.a.line === '已完成，待核对' &&
        r.a.rowStyle.indexOf('#FFF1D9') !== -1 && r.a.barStyle.indexOf('#C5221F') !== -1 &&
        r.a.ink.indexOf('#936321') !== -1 && r.a.debt === true && r.a.debtText === '200' &&
        r.a.shop === '城东大道 1 号' &&
        r.b.volume === '80' && r.b.status === '已确认' && r.b.line === '账目已确认' &&
        r.b.rowStyle.indexOf('#DFEBE4') !== -1 && r.b.barStyle.indexOf('#2D6A55') !== -1 &&
        r.b.debt === false && r.b.shop === 'B店' &&
        r.rowFields === true && r.noOldMoney === true && r.hasDetail === true && r.hiddenSecondary === true,
      note:
        '待确认行 用量=' + r.a.volume + ' 状态=' + r.a.status + ' 行底/左条/字色=' +
        r.a.rowStyle + '/' + r.a.barStyle + '/' + r.a.ink + ' 摘要=' + r.a.line +
        ' 欠款=' + r.a.debt + '/' + r.a.debtText + ' 门店=' + r.a.shop +
        ' | 已确认行 用量=' + r.b.volume + ' 状态=' + r.b.status + ' 摘要=' + r.b.line +
        ' 店=' + r.b.shop + ' | 行字段=' + r.rowFields + ' 无旧金额标签=' + r.noOldMoney +
        ' 详情=' + r.hasDetail + ' 次要操作隐藏=' + r.hiddenSecondary,
    };
  },
});

must('P-74', '第7轮从详情回来：没改动不重拉；详情改过（dirty 标记）才刷新，并带回原来的筛选', {
  run: async function () {
    state.handler = function (name, data) {
      if (data.action === 'list') return { result: { ok: true, data: { scope: 'all', list: [] } } };
      return { result: { ok: true, data: {} } };
    };
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    state.app = { globalData: { role: 'staff' } };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    page.setData({ statusFilter: 'confirmed', keyword: 'A店' });
    await page.loadList();
    const base = state.cloudCalls.length;

    page.onShow(); // 详情页没改过 → 不该重拉
    await tick();
    const noChange = state.cloudCalls.length - base;

    state.app.globalData.ordersDirty = true; // 详情页保存成功后会置这个标记
    page.onShow();
    await tick();
    const afterDirty = state.cloudCalls.length - base;
    const sent = state.cloudCalls[state.cloudCalls.length - 1].data;

    return {
      noChange: noChange,
      afterDirty: afterDirty,
      status: sent.status,
      keyword: sent.keyword,
      dirtyCleared: state.app.globalData.ordersDirty === false,
    };
  },
  check: function (r) {
    return {
      pass:
        r.noChange === 0 && r.afterDirty === 1 &&
        r.status === 'confirmed' && r.keyword === 'A店' && r.dirtyCleared === true,
      note:
        '无改动重拉=' + r.noChange + '次 有改动重拉=' + r.afterDirty + '次' +
        '（带回 状态=' + r.status + ' 关键词=' + r.keyword + '）标记已清=' + r.dirtyCleared,
    };
  },
});

must('P-75', '第25轮 B25-3/B25-4：订单页无返回/刷新、无"确认入账"；详情页只留返回；两页都改下拉兜底', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const status = require('../../utils/status');
    const listWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/requests.wxml'), 'utf8');
    const detailWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/detail.wxml'), 'utf8');
    const listJson = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/requests.json'), 'utf8'));
    const detailJson = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/detail.json'), 'utf8'));
    // 第 11 轮：导航换成 components/top-nav —— 第 25 轮起两页都不再挂刷新图标
    const compWxml = fs.readFileSync(path.join(wxMock.ROOT, 'components/top-nav/top-nav.wxml'), 'utf8');
    const compJs = fs.readFileSync(path.join(wxMock.ROOT, 'components/top-nav/top-nav.js'), 'utf8');
    const compJson = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'components/top-nav/top-nav.json'), 'utf8'));
    // T2 10：老板订单页恢复 admin-only「核对」（catchtap=onConfirmRecord）；详情页仍无确认入口。
    const listConfirm = listWxml.indexOf('catchtap="onConfirmRecord"') !== -1 &&
      listWxml.indexOf('item.canConfirm && isAdmin') !== -1;
    const detailNoConfirm = detailWxml.indexOf('onConfirmRecord') === -1 && !/>确认入账</.test(detailWxml);
    return {
      custom: listJson.navigationStyle || '',
      listTop: listWxml.indexOf('<top-nav') !== -1 && listWxml.indexOf('show-back="{{true}}"') === -1 &&
        listWxml.indexOf('show-brand="{{true}}"') !== -1,
      detailTop: detailWxml.indexOf('<top-nav') !== -1 && detailWxml.indexOf('show-back="{{true}}"') !== -1 &&
        detailWxml.indexOf('jade="{{true}}"') !== -1,
      listConfirm: listConfirm,
      detailNoConfirm: detailNoConfirm,
      noRefreshIcon: listWxml.indexOf('show-refresh') === -1 && listWxml.indexOf('bind:refresh=') === -1 &&
        detailWxml.indexOf('show-refresh') === -1 && detailWxml.indexOf('bind:refresh=') === -1,
      pullDown: listJson.enablePullDownRefresh === true && detailJson.enablePullDownRefresh === true,
      navIconClass: compWxml.indexOf('class="top-nav__icon"') !== -1,
      navIcons: compWxml.indexOf('src="{{icons.back}}"') !== -1 && compWxml.indexOf('src="{{icons.refresh}}"') !== -1,
      compJson: compJson.component === true,
      compBackBehavior: compJs.indexOf('navigateBack') !== -1 && compJs.indexOf('landingUrl') !== -1,
      noMore: listWxml.indexOf('onOpenMore') === -1 && !/>\s*…\s*</.test(listWxml),
      titleClass: compWxml.indexOf('class="top-nav__title fs-40 fw-700"') !== -1,
      rightPad: compWxml.indexOf('style="{{navActionStyle}}"') !== -1,
      statusWord: status.orderStatusText('done', false) + '/' + status.orderStatusText('done', true),
    };
  },
  check: function (r) {
    return {
      pass:
        r.custom === 'custom' && r.listTop === true && r.detailTop === true &&
        r.noRefreshIcon === true && r.pullDown === true && r.listConfirm === true && r.detailNoConfirm === true &&
        r.navIconClass === true && r.navIcons === true &&
        r.compJson === true && r.compBackBehavior === true && r.noMore === true &&
        r.titleClass === true && r.rightPad === true &&
        r.statusWord === '待确认/已确认',
      note:
        'navigationStyle=' + r.custom + ' 订单页 top-nav（无返回）=' + r.listTop +
        ' 详情页 top-nav（有返回）=' + r.detailTop + ' 无刷新图标=' + r.noRefreshIcon +
        ' 两页下拉兜底=' + r.pullDown + ' 订单页核对(admin)=' + r.listConfirm + ' 详情无确认入口=' + r.detailNoConfirm +
        ' 无「…」=' + r.noMore + ' top-nav__icon=' + r.navIconClass + ' 组件图标=' + r.navIcons +
        ' component=' + r.compJson + ' 返回兜底=' + r.compBackBehavior +
        ' 标题类=' + r.titleClass + ' 胶囊让位=' + r.rightPad + ' 状态词=' + r.statusWord,
    };
  },
});

must('P-76', '第13轮次要订单操作迁入详情，列表详情跳转不再携带旧编辑模式', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const order = {
      _id: 'r1', contact_name: 'A店', amount: 120, status: 'accepted', confirmed: true,
      remark: '老备注', items: [{ label: '桶号', value: 'A-1' }],
      paid_amount: 300, debt_amount: 200, alert: true, shop_address: '城东大道 1 号',
      expect_at: '周二上午',
      handler_name: '小王', created_at: 1000, updated_at: 3000,
      status_logs: [{ status: 'accepted', at: 3000, note: '已接单' }], remarks: [],
      change_logs: [{ at: 4000, by_name: '小王', field: 'paid_amount', from: '100', to: '300' }],
    };
    state.handler = function (name, data) {
      if (data.action === 'detailV2') return detailV2Reply(order, { canTerminate: true });
      if (data.action === 'list' && data.requestId) {
        return { result: { ok: true, data: { scope: 'all', request: order } } };
      }
      if (data.action === 'list') return { result: { ok: true, data: { scope: 'all', list: [] } } };
      return { result: { ok: true, data: {} } };
    };

    // ① 列表页始终只带 id 进入详情，不再有旧 edit=1 / FAB 编辑模式。
    state.app = trustedApp('admin');
    const list = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    list.onDetail({ currentTarget: { dataset: { id: 'r1' } } });
    const url = (state.navCalls[state.navCalls.length - 1] || {}).url || '';

    // ② 详情页补齐修改预约、追加备注和取消，全部仍走原云函数动作。
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/detail.js'));
    page.onLoad({ id: 'r1' });
    await tick();
    await tick();
    const allowed = [page.data.canCancel, page.data.canEditExpect, page.data.canAddRemark, page.data.canTerminate];

    page.__dialogValue = '周三下午';
    await page.onEditExpect();
    await tick();
    page.__dialogValue = '下午三点后送';
    await page.onAddRemark();
    await tick();
    page.__dialogValue = '';
    page.__dialogAnswer = true; // 取消订单：普通确认层点确认
    await page.onCancel();
    await tick();

    const actions = state.cloudCalls.filter(function (c) {
      return c.data.action === 'updateExpectAt' || c.data.action === 'updateRemark' || c.data.action === 'updateStatus';
    }).map(function (c) {
      return c.data.action + (c.data.status ? ':' + c.data.status : '');
    });
    const detailWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/detail.wxml'), 'utf8');
    const listWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/requests.wxml'), 'utf8');

    return {
      url: url,
      allowed: allowed.join(','),
      actions: actions.join(','),
      dirty: state.app.globalData.ordersDirty === true,
      listHasSecondary: /bindtap="on(Cancel|EditExpectAt|Remark|Terminate)"/.test(listWxml),
      detailHasSecondary:
        detailWxml.indexOf('bindtap="onCancel"') !== -1 && detailWxml.indexOf('bindtap="onAddRemark"') !== -1 &&
        detailWxml.indexOf('bindtap="onTerminate"') !== -1 && detailWxml.indexOf('bindtap="onGoEdit"') !== -1 &&
        detailWxml.indexOf('bindtap="onCompleteFill"') !== -1 && detailWxml.indexOf('bindtap="onEditExpect"') === -1,
      detailHasFields:
        detailWxml.indexOf('申报') !== -1 && detailWxml.indexOf('预约时间') !== -1 &&
        detailWxml.indexOf('门店地址') !== -1 && detailWxml.indexOf('内部备注与信息项') !== -1 &&
        detailWxml.indexOf('处理记录') !== -1,
    };
  },
  check: function (r) {
    return {
      pass:
        r.url === '/pages/staff/requests/detail?id=r1' &&
        r.allowed === 'true,true,true,true' &&
        r.actions === 'updateExpectAt,updateRemark,updateStatus:cancelled' &&
        r.dirty === true && r.listHasSecondary === false && r.detailHasSecondary === true && r.detailHasFields === true,
      note:
        '详情URL=' + r.url + ' 权限=' + r.allowed + ' 动作=' + r.actions + ' dirty=' + r.dirty +
        ' 列表有次要操作=' + r.listHasSecondary + ' 详情动作齐=' + r.detailHasSecondary + ' 详情字段齐=' + r.detailHasFields,
    };
  },
});

must('P-78', 'T2 05：筛选弹层退场；时间/排序/关键词/欠款仍走服务端参数；生效高亮与一键重置保留', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    state.handler = function (name, data) {
      if (data.action === 'list') return { result: { ok: true, data: { scope: 'all', list: [] } } };
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const last = function () { return state.cloudCalls[state.cloudCalls.length - 1].data; };
    await page.loadList();
    const before = page.data.filterActive;

    page.onPickCircle({ currentTarget: { dataset: { key: 'more' } } });
    const sheetOpen = page.data.panel === 'more';
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/requests.wxml'), 'utf8');

    page.onPickTime({ currentTarget: { dataset: { value: 'today' } } });
    await tick();
    const t = last();
    const activeAfterTime = page.data.filterActive;

    page.onToggleOrder();
    await tick();
    const asc = last().order;

    page.onKeywordInput({ detail: { value: 'A店' } });
    page.onSearchKeyword();
    await tick();
    const k = last().keyword;

    page.onToggleAlert();
    await tick();
    const alert = last().alertOnly;

    page.onPickStatus({ currentTarget: { dataset: { value: 'terminated' } } });
    await tick();
    const st = last().status;

    page.onResetFilters();
    await tick();
    const reset = last();

    return {
      before: before, sheetOpen: sheetOpen,
      noPanel: wxml.indexOf("panel === 'more'") === -1 && wxml.indexOf('class="panel"') === -1,
      timeFrom: Number(t.from) > 0, timeTo: Number(t.to) > 0,
      activeAfterTime: activeAfterTime,
      asc: asc, keyword: k, alert: alert, status: st,
      resetStatus: reset.status, resetFrom: reset.from, resetOrder: reset.order,
      resetKeyword: reset.keyword, resetAlert: reset.alertOnly,
      activeAfterReset: page.data.filterActive, circleAfterReset: page.data.circleKey,
    };
  },
  check: function (r) {
    return {
      pass:
        r.before === false && r.sheetOpen === false && r.noPanel === true &&
        r.timeFrom === true && r.timeTo === true && r.activeAfterTime === true &&
        r.asc === 'asc' && r.keyword === 'A店' && r.alert === '1' && r.status === 'terminated' &&
        r.resetStatus === undefined && r.resetFrom === undefined && r.resetOrder === undefined &&
        r.resetKeyword === undefined && r.resetAlert === undefined &&
        r.activeAfterReset === false && r.circleAfterReset === 'all',
      note:
        '旧弹层=' + r.sheetOpen + ' 无弹层标记=' + r.noPanel + ' 时间有界=' + r.timeFrom + '/' + r.timeTo + ' 高亮=' + r.activeAfterTime +
        ' 排序=' + r.asc + ' 关键词=' + r.keyword + ' 欠款=' + r.alert + ' 其余状态=' + r.status +
        ' 重置后(状态/时间/排序/关键词/欠款)=' +
        [r.resetStatus, r.resetFrom, r.resetOrder, r.resetKeyword, r.resetAlert].join('/') +
        ' 高亮回默认=' + (r.activeAfterReset === false) + ' 圈回=' + r.circleAfterReset,
    };
  },
});

must('P-77', '第8轮图标：ICON.back / ICON.refresh 指向 images/ui/*.png 且文件存在（原样拷贝、未重编码）', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const out = {};
    ['back', 'refresh'].forEach(function (k) {
      const rel = String(CONFIG.ICON[k] || '').replace(/^\//, '');
      const full = path.join(wxMock.ROOT, rel);
      out[k] = { rel: rel, exists: fs.existsSync(full), size: fs.existsSync(full) ? fs.statSync(full).size : 0 };
    });
    return out;
  },
  check: function (r) {
    return {
      pass:
        r.back.rel === 'images/ui/back.png' && r.back.exists && r.back.size > 0 &&
        r.refresh.rel === 'images/ui/refresh.png' && r.refresh.exists && r.refresh.size > 0,
      note: 'back=' + r.back.rel + '(' + r.back.size + 'B) refresh=' + r.refresh.rel + '(' + r.refresh.size + 'B)',
    };
  },
});

must('P-79', '第21轮详情页动作：接单只在 pending+内部岗位；「完成并记账」直接开浮层（填写搬进浮层、旧的保存入口已删）、确认后才走完成流程', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const seed = function (status, role) {
      return function (name, data) {
        if (data.action === 'detailV2') {
          const caps = role === 'staff'
            ? { canAccept: status === 'pending', canComplete: status === 'accepted' }
            : {};
          return detailV2Reply({
            _id: 'r1', contact_name: 'A店', amount: 100, status: status,
            status_logs: [], created_at: 1, updated_at: 1,
            paid_amount: 300, debt_amount: 200, remark: '老备注',
          }, caps);
        }
        if (data.action === 'list' && data.requestId) {
          return {
            result: {
              ok: true,
              data: {
                request: {
                  _id: 'r1', contact_name: 'A店', amount: 100, status: status,
                  status_logs: [], created_at: 1, updated_at: 1,
                  paid_amount: 300, debt_amount: 200, remark: '老备注',
                },
              },
            },
          };
        }
        return { result: { ok: true, data: { confirmed: false } } };
      };
    };
    const callsOf = function (action) {
      return state.cloudCalls.filter(function (c) { return c.data.action === action; });
    };

    // ① staff + pending：接单出现、填写区不出现
    state.app = trustedApp('staff');
    state.handler = seed('pending', 'staff');
    let page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/detail.js'));
    page.onLoad({ id: 'r1' });
    await tick();
    const pendingFlags = page.data.canAccept + '/' + page.data.canFill;
    await page.onAccept();
    await tick();
    const accept = callsOf('updateStatus')[0] || { name: '', data: {} };

    // ② staff + accepted：完成入口出现、接单消失；点「完成并记账」→ **直接开浮层**（零请求）
    state.handler = seed('accepted', 'staff');
    page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/detail.js'));
    page.onLoad({ id: 'r1' });
    await tick();
    const acceptedFlags = page.data.canAccept + '/' + page.data.canFill;
    const fillInit = JSON.stringify(page.data.fill);
    page.onCompleteFill();
    const doneUrl = state.redirects[state.redirects.length - 1] || '';
    const doneBeforeConfirm = callsOf('completeV2').length;
    // T2 22：填写搬到**全页**（detail?mode=complete）；确认才发 oilRecord.add。
    const complete = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/detail.js'));
    complete.onLoad({ id: 'r1', mode: 'complete' });
    await tick();
    complete.onSheetInput({ detail: { field: 'amount', value: '180' } });
    complete.onSheetInput({ detail: { field: 'paid', value: '300' } });
    complete.onSheetInput({ detail: { field: 'receivable', value: '500' } });
    complete.onSheetPickPay({ detail: { value: 'cash' } });
    const doneSummary = (complete.data.sheetSummary || []).map(function (row) { return row.label + '=' + row.value; }).join('|');
    await complete.onCompleteSheetConfirm();
    await tick();
    const done = callsOf('completeV2')[0] || { name: '', data: {} };
    const saveGone = typeof page.onSaveFill === 'undefined';
    const wxml = require('fs').readFileSync(
      require('path').join(wxMock.ROOT, 'pages/staff/requests/detail.wxml'), 'utf8'
    );
    const noOldSave = wxml.indexOf('onSaveFill') === -1 && wxml.indexOf('保存填写') === -1 &&
      wxml.indexOf('savebar') === -1;

    // ④ 普通用户 + pending：两个动作都不显示
    state.app = trustedApp('user');
    state.handler = seed('pending', 'user');
    page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/detail.js'));
    page.onLoad({ id: 'r1' });
    await tick();
    const userFlags = page.data.canAccept + '/' + page.data.canFill;

    return {
      pendingFlags: pendingFlags, acceptedFlags: acceptedFlags, userFlags: userFlags,
      accept: accept.name + '|' + accept.data.action + '|' + accept.data.status,
      fillInit: fillInit,
      doneBeforeConfirm: doneBeforeConfirm,
      doneUrl: doneUrl,
      doneSummary: doneSummary,
      saveGone: saveGone,
      noOldSave: noOldSave,
      done: done.name + '|' + Object.keys(done.data || {}).sort().join(','),
    };
  },
  check: function (r) {
    return {
      pass:
        r.pendingFlags === 'true/false' && r.acceptedFlags === 'false/true' && r.userFlags === 'false/false' &&
        r.accept === 'oilRequest|updateStatus|accepted' &&
        r.fillInit === '{"amount":"100","receivable":"500","paid":"300","remark":"老备注"}' &&
        r.doneBeforeConfirm === 0 && r.doneUrl === '/pages/staff/requests/detail?id=r1&mode=complete' &&
        r.doneSummary === '应收=¥500|实收=¥300|券=¥0|本单欠款=¥200' &&
        r.saveGone === true && r.noOldSave === true &&
        r.done === 'oilRecord|action,actualLitres,actualPaymentMethods,clientRequestId,contextToken,expectedVersion,orderId,paidAmountCents,receivableAmountCents,remark,schemaVersion',
      note:
        '可见性(接单/填写) pending=' + r.pendingFlags + ' accepted=' + r.acceptedFlags + ' user=' + r.userFlags +
        ' 接单=' + r.accept + ' 初值=' + r.fillInit +
        ' ｜ 完成：进全页前写请求=' + r.doneBeforeConfirm + '、URL=' + r.doneUrl +
        '、实时摘要=' + r.doneSummary + '）→ ' + r.done +
        ' ｜ 旧保存条已删=' + r.saveGone + '/' + r.noOldSave,
    };
  },
});

must('P-80', 'JADE-01缓存：首屏拉一次/再次进入立即刷新/置脏仍重拉，v2身份作用域键', {
  run: async function () {
    const cache = require('../../utils/cache');
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    state.handler = function (name, data) {
      if (data.action === 'list') {
        return {
          result: {
            ok: true,
            data: { list: [], shouldRemind: false, remainPercent: null, warnPercent: 20, latest: null, totalDebt: 0 },
          },
        };
      }
      return { result: { ok: true, data: { openid: 'o1', role: 'user', isRegistered: true, profile: {}, attribution: { tenantId: 'leicheng' } } } };
    };
    state.app = trustedApp('user', 'o1');
    const listCalls = function () {
      return state.cloudCalls.filter(function (c) { return c.data.action === 'list'; }).length;
    };

    const page = wxMock.instantiate(wxMock.loadPage('pages/user/home/home.js'));
    page.onLoad();
    await tick();
    const afterLoad = listCalls();
    page.onShow();          // 第一次 onShow：跟着 onLoad 走，不重复发
    await tick();
    const afterFirstShow = listCalls();
    page.onShow();          // 第二次 onShow：下次进入立即刷新源记录
    await tick();
    const freshShow = listCalls();
    cache.markDirty('home'); // 写操作置脏 → 强制重拉
    page.onShow();
    await tick();
    const dirtyShow = listCalls();

    return {
      afterLoad: afterLoad, afterFirstShow: afterFirstShow,
      freshShow: freshShow, dirtyShow: dirtyShow,
      key: cache.keyOf('home'),
    };
  },
  check: function (r) {
    return {
      pass:
        r.afterLoad === 1 && r.afterFirstShow === 1 &&
        r.freshShow === 2 && r.dirtyShow === 3 &&
        r.key === 'cache:v2:["o1","user","leicheng","home"]',
      note:
        'onLoad 后=' + r.afterLoad + ' 首次 onShow=' + r.afterFirstShow +
        ' 再次进入 onShow=' + r.freshShow + ' 置脏后=' + r.dirtyShow + ' 键=' + r.key,
    };
  },
});

must('P-81', '第11轮顶部导航接入：10 个在用页面都接 top-nav；客户端三页/index 无返回；废弃两页没接', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const wired = [
      'pages/index/index', 'pages/register/register', 'pages/user/home/home',
      'pages/user/service/service', 'pages/user/request/request',
      'pages/staff/requests/requests', 'pages/staff/requests/detail',
      'pages/staff/record/record', 'pages/finance/summary/summary', 'pages/admin/users/users',
    ];
    const problems = [];
    wired.forEach(function (rel) {
      const base = path.join(wxMock.ROOT, rel);
      const json = JSON.parse(fs.readFileSync(base + '.json', 'utf8'));
      const wxml = fs.readFileSync(base + '.wxml', 'utf8');
      const hasComp = !!(json.usingComponents && json.usingComponents['top-nav'] === '/components/top-nav/top-nav');
      const custom = json.navigationStyle === 'custom';
      const used = wxml.indexOf('<top-nav') !== -1;
      if (!(hasComp && custom && used)) {
        problems.push(rel + '[' + [hasComp ? 'c' : '-', custom ? 'n' : '-', used ? 'w' : '-'].join('') + ']');
      }
    });
    const noBack = ['pages/index/index', 'pages/user/home/home', 'pages/user/service/service', 'pages/user/request/request'];
    const backProblems = noBack.filter(function (rel) {
      const wxml = fs.readFileSync(path.join(wxMock.ROOT, rel + '.wxml'), 'utf8');
      return wxml.indexOf('show-back="{{true}}"') !== -1;
    });
    const dead = ['pages/workbench/workbench', 'pages/staff/schedule/schedule'].filter(function (rel) {
      const wxml = fs.readFileSync(path.join(wxMock.ROOT, rel + '.wxml'), 'utf8');
      return wxml.indexOf('<top-nav') !== -1;
    });
    return { problems: problems.join(' '), backProblems: backProblems.join(' '), dead: dead.join(' '), count: wired.length };
  },
  check: function (r) {
    return {
      pass: r.count === 10 && r.problems === '' && r.backProblems === '' && r.dead === '',
      note:
        '10 页接入=' + (r.problems || 'ok') +
        ' 客户端三页/index 无返回=' + (r.backProblems || 'ok') +
        ' 废弃页未接=' + (r.dead || 'ok'),
    };
  },
});

must('P-82', '第11轮顶栏组件行为：刷新只发事件；有上一页就回去，没上一页回落地页（角色分流）', {
  run: function () {
    const cfg = wxMock.loadComponent('components/top-nav/top-nav.js');
    const comp = wxMock.instantiateComponent(cfg, { title: '订单', showBack: true, showRefresh: true });
    const events = [];
    comp.triggerEvent = function (name) { events.push(name); };
    comp.onRefresh();

    // 有上一页 → navigateBack
    state.pageStackLength = 2;
    const beforeBack = state.back;
    comp.onBack();
    const afterBack = state.back;
    const redirectsAfterBack = state.redirects.length;

    // 没有上一页（扫码直接进）→ 回**角色落地页**
    state.pageStackLength = 1;
    state.app = trustedApp('admin');
    comp.onBack();
    const landing = state.redirects[state.redirects.length - 1] || '';

    return {
      events: events.join(','),
      backJumped: afterBack - beforeBack,
      redirectsAfterBack: redirectsAfterBack,
      landing: landing,
      hasIcons: !!(comp.data.icons && comp.data.icons.back && comp.data.icons.refresh),
      green: String(comp.data.navStyle || '').indexOf(CONFIG.THEME.primary) !== -1,
    };
  },
  check: function (r) {
    return {
      pass:
        r.events === 'refresh' && r.backJumped === 1 && r.redirectsAfterBack === 0 &&
        r.landing === '/pages/finance/summary/summary' && r.hasIcons === true && r.green === true,
      note:
        '事件=' + r.events + ' navigateBack=' + r.backJumped + ' 兜底跳转=' + r.landing +
        ' 图标=' + r.hasIcons + ' 绿底来自config=' + r.green,
    };
  },
});

must('P-83', '第11轮三段金额 + 完成反馈：应收（+欠的部分）/ 已收 / 还欠（含历史）；缺镜像显示 —；按钮有"处理中…"', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const makeReq = function (paid, debt) {
      return {
        _id: 'r1', contact_name: 'A店', amount: 100, status: 'accepted',
        status_logs: [], created_at: 1, updated_at: 1,
        paid_amount: paid, debt_amount: debt, remark: '', owner_debt: 800,
      };
    };
    state.app = { globalData: { role: 'staff' } };
    state.handler = function (name, data) {
      if (data.action === 'detailV2') return detailV2Reply(makeReq(500, 200), {});
      if (data.action === 'list' && data.requestId) {
        return { result: { ok: true, data: { request: makeReq(500, 200) } } };
      }
      return { result: { ok: true, data: { confirmed: false } } };
    };
    let page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/detail.js'));
    page.onLoad({ id: 'r1' });
    await tick();
    const three = [page.data.req.dueText, page.data.req.duePlusText, page.data.req.paidText, page.data.req.owedText].join('|');

    // 缺镜像 → `—`（不许当 0）；"还欠"是**实时累计**（与镜像无关），所以这里仍是 800
    state.handler = function (name, data) {
      if (data.action === 'detailV2') return detailV2Reply(makeReq(undefined, undefined), {});
      if (data.action === 'list' && data.requestId) {
        return { result: { ok: true, data: { request: makeReq(undefined, undefined) } } };
      }
      return { result: { ok: true, data: {} } };
    };
    page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/detail.js'));
    page.onLoad({ id: 'r1' });
    await tick();
    const missing = [page.data.req.dueText, page.data.req.paidText, page.data.req.owedText].join('|');

    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/detail.wxml'), 'utf8');
    return {
      three: three,
      missing: missing,
      // T2 22：完成并记账改全页；处理中=保存中…，防连点由 sheetSubmitting 守卫。
      processing: wxml.indexOf("{{sheetSubmitting ? '保存中…' : '确认完成并记账'}}") !== -1,
      disabledWhileSaving: fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/detail.js'), 'utf8')
        .indexOf('if (this.data.sheetSubmitting || !this.data.canFill) return;') !== -1,
    };
  },
  check: function (r) {
    return {
      pass:
        r.three === '700|+200|500|800' &&
        r.missing === '—|—|800' &&
        r.processing === true && r.disabledWhileSaving === true,
      note:
        '三段=' + r.three + ' 缺镜像(应收/已收/还欠)=' + r.missing +
        ' 处理中文案=' + r.processing + ' 处理中禁用=' + r.disabledWhileSaving,
    };
  },
});

// 第 13 轮色彩定稿（需求方给色 + 三条批注）：**底色按状态一刀切**
//（待接浅蓝 / 进行中蓝 / 待确认黄 / 已确认绿 / 取消·终止灰），五档**统一深色字、没有白字**；
// **边条默认跟底色同一支主色、深一档且看得见**；**只有欠款才把边条变红**（底色不动）。
// 这条是"UI 不写死"的落地证据：页面只把云端下发的 stateKey / alertDebt 交给 orderCardStyle，
// 出来的内联样式里出现的**每一个色值都来自 utils/config.js 的 THEME**（页面零色值字面量）。
must('P-84', '第13轮卡片配色：五档底色（浅蓝/蓝/黄/绿/灰）+ 同色系深一档边条；欠款只在边条上变红、底色不动；全档深色字', {
  run: async function () {
    const row = function (id, status, extra) {
      return Object.assign(
        { _id: id, amount: 10, status: status, contact_name: id, created_at: 1, status_logs: [] },
        extra || {}
      );
    };
    state.handler = function (name, data) {
      if (data.action === 'list') {
        return {
          result: {
            ok: true,
            data: {
              scope: 'all',
              list: [
                // 五档底色（都不欠款 → 边条走"同色系深一档"那一支）
                row('pending', 'pending', { stateKey: 'pending', alertDebt: false, unfinished: true }),
                row('accepted', 'accepted', { stateKey: 'accepted', alertDebt: false, unfinished: true }),
                row('pc', 'done', { confirmed: false, stateKey: 'pendingConfirm', alertDebt: false, unfinished: true }),
                row('ok', 'done', { confirmed: true, stateKey: 'confirmed', alertDebt: false, unfinished: false }),
                row('cancelled', 'cancelled', { stateKey: 'cancelled', alertDebt: false, unfinished: false }),
                row('terminated', 'terminated', { stateKey: 'terminated', alertDebt: false, unfinished: false }),
                // 欠款：底色**不变**，只有边条变红（三种底色各来一条）
                row('pending-debt', 'pending', { stateKey: 'pending', alertDebt: true, unfinished: true }),
                row('accepted-debt', 'accepted', { stateKey: 'accepted', alertDebt: true, unfinished: true }),
                row('ok-debt', 'done', { confirmed: true, stateKey: 'confirmed', alertDebt: true, unfinished: false }),
                row('pc-debt', 'done', { confirmed: false, stateKey: 'pendingConfirm', alertDebt: true, unfinished: true }),
                // 旧云函数（不下发 stateKey / alertDebt，只有第 7~11 轮的老字段 alert）：
                // 页面必须兜底推导，不能白屏、也不能判错档
                row('legacy', 'done', { confirmed: false, alert: true }),
              ],
            },
          },
        };
      }
      return { result: { ok: true, data: {} } };
    };
    state.app = { globalData: { role: 'admin' } };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    await page.loadList();
    const out = {};
    (page.data.list || []).forEach(function (it) { out[it._id] = it.statusStyle || ''; });
    return out;
  },
  check: function (r) {
    const T = CONFIG.THEME;
    const has = function (id, token) { return String(r[id] || '').indexOf(token) !== -1; };
    const withBar = Object.keys(r).every(function (k) {
      return String(r[k]).indexOf('border-left:8rpx solid') !== -1;
    });
    const noTransparent = Object.keys(r).every(function (k) {
      return String(r[k]).indexOf('transparent') === -1;
    });
    const pass =
      // 五档底色 + 各自"同色系深一档"的边条（取消 / 终止共用灰档）
      has('pending', T.statePendingBg) && has('pending', T.statePendingBar) &&
      has('accepted', T.stateAcceptedBg) && has('accepted', T.stateAcceptedBar) &&
      has('pc', T.stateConfirmBg) && has('pc', T.stateConfirmBar) &&
      has('ok', T.stateDoneBg) && has('ok', T.stateDoneBar) &&
      has('cancelled', T.stateGrayBg) && has('cancelled', T.stateGrayBar) &&
      has('terminated', T.stateGrayBg) && has('terminated', T.stateGrayBar) &&
      // 边条**不是隐形的同色**（需求方批注②）：条 ≠ 底
      has('pending', T.statePendingText) &&
      !has('pending', T.statePendingBar + ';background:' + T.statePendingBar) &&
      T.statePendingBar !== T.statePendingBg &&
      T.stateAcceptedBar !== T.stateAcceptedBg &&
      T.stateConfirmBar !== T.stateConfirmBg &&
      T.stateDoneBar !== T.stateDoneBg &&
      T.stateGrayBar !== T.stateGrayBg &&
      // 欠款：**底色不动、边条变红**
      has('pending-debt', T.statePendingBg) && has('pending-debt', T.debtBar) &&
      has('accepted-debt', T.stateAcceptedBg) && has('accepted-debt', T.debtBar) &&
      has('ok-debt', T.stateDoneBg) && has('ok-debt', T.debtBar) &&
      has('pc-debt', T.stateConfirmBg) && has('pc-debt', T.debtBar) &&
      // 红色只许出现在边条：五档底色里一个红底都不许有（欠款条的 #C5221F 也只能在 border 那一处）
      Object.keys(r).every(function (k) {
        return String(r[k]).indexOf('background:' + T.debtBar) === -1 &&
          String(r[k]).indexOf(T.statusAlertBg) === -1;
      }) &&
      // 旧云函数兜底：只有 alert=true → 仍渲染成"待确认黄底 + 红边"
      has('legacy', T.stateConfirmBg) && has('legacy', T.debtBar) &&
      // 每条都有左边条；一个 transparent 都不许有
      withBar && noTransparent &&
      // 五档底色都是彩色 → 每档都下发文字色，**且不许有白字**（需求方批注①）
      Object.keys(r).every(function (k) { return String(r[k]).indexOf('color:') !== -1; }) &&
      Object.keys(r).every(function (k) { return String(r[k]).indexOf('color:#FFFFFF') === -1; });
    return {
      pass: pass,
      note:
        '待接=' + r.pending + ' ｜ 进行中=' + r.accepted + ' ｜ 待确认=' + r.pc + ' ｜ 已确认=' + r.ok +
        ' ｜ 取消=' + r.cancelled + ' ｜ 终止=' + r.terminated +
        ' ｜ 欠款(待接)=' + r['pending-debt'] + ' ｜ 欠款(进行中)=' + r['accepted-debt'] +
        ' ｜ 欠款(已确认)=' + r['ok-debt'] + ' ｜ 旧云函数兜底=' + r.legacy +
        ' ｜ 每卡都有左边条=' + withBar + ' 零 transparent=' + noTransparent,
    };
  },
});

must('P-85', 'R3 第 8 项：流水行**单击**即进详情（旧“同一条 350ms 内双击”口径退场）', {
  run: function () {
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    const tap = function (id, source) {
      page.onEntryTap({ currentTarget: { dataset: { id: id, source: source } } });
    };
    tap('a', 'ledger_entry');
    const afterSingle = state.navCalls.length;
    tap('b', 'ledger_entry');
    const afterDifferent = state.navCalls.length;
    tap('b', 'ledger_entry');
    const afterDouble = state.navCalls.length;
    return {
      afterSingle: afterSingle,
      afterDifferent: afterDifferent,
      afterDouble: afterDouble,
      url: (state.navCalls[state.navCalls.length - 1] || {}).url || '',
    };
  },
  check: function (r) {
    return {
      pass: r.afterSingle === 1 && r.afterDifferent === 2 && r.afterDouble === 3 &&
        r.url === '/pages/finance/ledger-detail/ledger-detail?source=ledger_entry&id=b',
      note: '第1次单击=' + r.afterSingle + ' 第2次单击=' + r.afterDifferent + ' 第3次单击=' + r.afterDouble +
        ' url=' + r.url,
    };
  },
});

must('P-86', '第13轮记一笔只调用 ledgerList.addManual 并标脏账面（V2 载荷：amountCents＋schemaVersion2＋clientRequestId；旧元字段不下发）', {
  run: async function () {
    state.app = { globalData: { role: 'finance', openid: 'finance-1' } };
    state.handler = function () { return { result: { ok: true, data: { id: 'm1', confirmed: false } } }; };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-detail/ledger-detail.js'));
    page.onLoad({ mode: 'add' });
    page.setData({
      'form.direction': 'expense', 'form.categoryText': '运输费', 'form.amount': '88.5',
      'form.storeId': 'shop-1', 'form.remark': '运输报销',
    });
    await page.onSave();
    const deferred = wxMock.flushDeferred();
    const call = state.cloudCalls[0] || { name: '', data: {} };
    const reqId = String(call.data.clientRequestId || '');
    return {
      name: call.name, action: call.data.action, direction: call.data.direction,
      schemaVersion: call.data.schemaVersion,
      categoryKey: call.data.categoryKey, categoryText: call.data.categoryText,
      amountCents: call.data.amountCents, legacyAmount: call.data.amount,
      hasBookId: Object.prototype.hasOwnProperty.call(call.data, 'bookId'),
      occurredAt: call.data.occurredAt,
      reqIdOk: /^[!-~]{16,128}$/.test(reqId),
      storeId: call.data.storeId, remark: call.data.remark,
      openidLeak: /openid/i.test(JSON.stringify(call.data)),
      dirty: state.app.globalData.ledgerDirty === true,
      // R3：成功提示走 jade toast（state.toasts 只记录系统 wx.showToast）
      toast: page.data.jadeToastText === '已记一笔' && state.toasts.indexOf('已记一笔') === -1,
      // R3：jade toast 自带 1.8s 定时器 + 页面 navigateBack 的 300ms 定时器 → ≥1 个 deferred
      deferred: deferred,
    };
  },
  check: function (r) {
    return {
      pass: r.name === 'ledgerList' && r.action === 'addManual' && r.schemaVersion === 2 &&
        r.direction === 'expense' &&
        r.categoryKey === 'other' && r.categoryText === '运输费' &&
        r.amountCents === 8850 && r.legacyAmount === undefined && r.hasBookId === false &&
        Number.isFinite(r.occurredAt) && r.reqIdOk === true &&
        r.storeId === 'shop-1' && r.remark === '运输报销' &&
        r.openidLeak === false && r.dirty === true && r.toast === true && r.deferred >= 1,
      note: r.name + '|' + r.action + '|v' + r.schemaVersion + '|' + r.direction + '|' + r.categoryKey + '/' + r.categoryText +
        '|' + r.amountCents + '|legacyAmount=' + r.legacyAmount + '|bookId=' + r.hasBookId + '|' + r.storeId +
        ' openidLeak=' + r.openidLeak + ' dirty=' + r.dirty + ' toast=' + r.toast + ' deferred=' + r.deferred,
    };
  },
});

must('P-87', '第13轮手工账详情可编辑全部白名单字段且没有删除入口', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    state.app = { globalData: { role: 'finance', openid: 'finance-1' } };
    const detail = {
      entry: {
        id: 'm1', source: 'ledger_entry', source_type: 'manual', direction: 'income', category_key: 'stove',
        category_text: '灶具', amount: 100, occurred_at: new Date('2026-09-20T02:00:00.000Z'),
        store_id: '', store_name_snapshot: '未关联门店', remark: '原备注', confirmed: true, change_logs: [],
      },
      allowed: { edit: true, fields: ['direction', 'category', 'amount', 'occurred_at', 'store', 'remark'], confirm: false },
    };
    state.handler = function (name, data) {
      if (data.action === 'detail') return { result: { ok: true, data: detail } };
      return { result: { ok: true, data: { changed: 1, confirmed: false } } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-detail/ledger-detail.js'));
    page.onLoad({ source: 'ledger_entry', id: 'm1' });
    await new Promise(function (r) { setImmediate(r); });
    await new Promise(function (r) { setImmediate(r); });
    page.setData({ 'form.amount': '120', 'form.remark': '改后备注' });
    await page.onSave();
    const sent = state.cloudCalls.filter(function (c) { return c.data.action === 'updateManual'; })[0] || { data: {} };
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/ledger-detail/ledger-detail.wxml'), 'utf8');
    return {
      canEditAll: page.data.canEditAll,
      amountCents: sent.data.amountCents, legacyAmount: sent.data.amount,
      remark: sent.data.remark, id: sent.data.id, schemaVersion: sent.data.schemaVersion,
      hasBookId: Object.prototype.hasOwnProperty.call(sent.data, 'bookId'),
      fields: Object.keys(sent.data).sort().join(','),
      hasDelete: /bindtap="onDelete"|>\s*删除\s*</.test(wxml),
    };
  },
  check: function (r) {
    return {
      pass: r.canEditAll === true && r.id === 'm1' && r.amountCents === 12000 && r.legacyAmount === undefined &&
        r.remark === '改后备注' && r.schemaVersion === 2 && r.hasBookId === false && r.hasDelete === false &&
        r.fields === 'action,amountCents,categoryKey,categoryText,clientRequestId,contextToken,direction,id,occurredAt,remark,remarkFileIds,schemaVersion,storeId',
      note: 'edit=' + r.canEditAll + ' amountCents=' + r.amountCents + ' legacyAmount=' + r.legacyAmount +
        ' fields=' + r.fields + ' delete=' + r.hasDelete,
    };
  },
});

must('P-88', '第13轮订单账详情只发送用途与备注，不发送金额油量欠款', {
  run: async function () {
    state.app = { globalData: { role: 'finance', openid: 'finance-1' } };
    const detail = {
      entry: {
        id: 'o1', source: 'oil_record', source_type: 'order', direction: 'income', category_key: 'fuel',
        category_text: '加油', amount: 300, occurred_at: new Date('2026-09-20T02:00:00.000Z'),
        store_id: 's1', store_name_snapshot: 'A店', remark: '', confirmed: true,
        oil_amount: 50, debt_amount: 20, request_id: 'r1', change_logs: [],
      },
      allowed: { edit: true, fields: ['category', 'remark'], confirm: false },
    };
    state.handler = function (name, data) {
      if (data.action === 'detail') return { result: { ok: true, data: detail } };
      return { result: { ok: true, data: { changed: 2 } } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-detail/ledger-detail.js'));
    page.onLoad({ source: 'oil_record', id: 'o1' });
    await new Promise(function (r) { setImmediate(r); });
    await new Promise(function (r) { setImmediate(r); });
    page.setData({ 'form.categoryKey': 'other', 'form.categoryText': '灶具维修', 'form.amount': '999', 'form.remark': '仅改备注' });
    await page.onSave();
    const sent = state.cloudCalls.filter(function (c) { return c.name === 'oilRecord' && c.data.action === 'updateLedgerMeta'; })[0] || { data: {} };
    return { fields: Object.keys(sent.data).sort().join(','), category: sent.data.categoryText, remark: sent.data.remark };
  },
  check: function (r) {
    return {
      pass: r.fields === 'action,categoryKey,categoryText,recordId,remark' && r.category === '灶具维修' && r.remark === '仅改备注',
      note: 'fields=' + r.fields + ' category=' + r.category + ' remark=' + r.remark,
    };
  },
});

must('P-89', '第13轮老板从手工账详情确认时只调用 confirmManual', {
  run: async function () {
    state.app = { globalData: { role: 'admin', openid: 'admin-1' } };
    const detail = {
      entry: {
        id: 'm2', source: 'ledger_entry', source_type: 'manual', direction: 'expense', category_key: 'other',
        category_text: '停车', amount: 20, occurred_at: new Date('2026-09-20T02:00:00.000Z'),
        store_id: '', store_name_snapshot: '未关联门店', remark: '', confirmed: false, change_logs: [],
      },
      allowed: { edit: true, fields: ['direction', 'category', 'amount', 'occurred_at', 'store', 'remark'], confirm: true },
    };
    state.handler = function (name, data) {
      if (data.action === 'detail') return { result: { ok: true, data: detail } };
      return { result: { ok: true, data: { confirmed: true } } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-detail/ledger-detail.js'));
    page.onLoad({ source: 'ledger_entry', id: 'm2' });
    await new Promise(function (r) { setImmediate(r); });
    await page.onConfirm();
    const calls = state.cloudCalls.filter(function (c) { return c.data.action === 'confirmManual' || c.data.action === 'confirmRecord'; });
    const call = calls[0] || { name: '', data: {} };
    return { count: calls.length, name: call.name, action: call.data.action, id: call.data.id };
  },
  check: function (r) {
    return {
      pass: r.count === 1 && r.name === 'ledgerList' && r.action === 'confirmManual' && r.id === 'm2',
      note: 'count=' + r.count + ' ' + r.name + '|' + r.action + '|' + r.id,
    };
  },
});

must('P-90', 'R3 第 3 项：折叠摘要条与 statsCollapsed 退场 —— 统计区常驻展开、滚动不翻转（原 80rpx/36rpx 回差作废）', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    page.computeThresholds();
    page.onPageScroll({ scrollTop: 400 });
    const far = page.data.statsCollapsed;
    page.onPageScroll({ scrollTop: 10 });
    const back = page.data.statsCollapsed;
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.js'), 'utf8');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    // 折叠机制的判定只看代码本体（注释里保留“已退场”的说明不算残留）
    const code = js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    return {
      hasField: Object.prototype.hasOwnProperty.call(page.data, 'statsCollapsed'),
      far: far, back: back,
      noCollapseCode: code.indexOf('statsCollapsed') === -1 &&
        code.indexOf('collapseAtPx') === -1 && code.indexOf('anchorLocked') === -1,
      noFoldBar: wxml.indexOf('jade-ledger-summary') === -1 && wxml.indexOf('本月结余') === -1,
      statsAlways: wxml.indexOf('wx:if="{{!statsCollapsed}}"') === -1 && wxml.indexOf('class="ledger-stats"') !== -1,
      thresholds: String(page.collapseAtPx) + ',' + String(page.expandAtPx),
    };
  },
  check: function (r) {
    return {
      pass: r.hasField === false && r.far === undefined && r.back === undefined &&
        r.noCollapseCode === true && r.noFoldBar === true && r.statsAlways === true &&
        r.thresholds === 'undefined,undefined',
      note: 'statsCollapsed字段=' + r.hasField + ' 滚动后=' + r.far + '/' + r.back +
        ' 代码已清=' + r.noCollapseCode + ' 折叠条已撤=' + r.noFoldBar +
        ' 统计常驻=' + r.statsAlways + ' 阈值=' + r.thresholds,
    };
  },
});

must('P-91', '第14轮账面三张原始图标路径、字节数与 SHA256 固定', {
  run: function () {
    const crypto = require('crypto');
    const fs = require('fs');
    const path = require('path');
    const expected = {
      switch: { rel: 'images/ui/switch.png', size: 3524, hash: '3A11CDB0B3AD06AEC25005F468AF2CE6C3376DE244BD4E1D2E9EAFFF80607720' },
      monthPrev: { rel: 'images/ui/month-prev.png', size: 2423, hash: 'F8F5E8C7E625D91CCED07B25045936A842BD642DA3A08EC1AE1B2D6DE942460B' },
      monthNext: { rel: 'images/ui/month-next.png', size: 2384, hash: 'A2C516A3AE662A1641B5692D4A042211B7CF12C58C5B24EFAA1E012ACE6A4684' },
    };
    const out = {};
    Object.keys(expected).forEach(function (key) {
      const rel = String(CONFIG.ICON[key] || '').replace(/^\//, '');
      const full = path.join(wxMock.ROOT, rel);
      const exists = fs.existsSync(full);
      out[key] = {
        rel: rel,
        size: exists ? fs.statSync(full).size : 0,
        hash: exists ? crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex').toUpperCase() : '',
      };
    });
    return { expected: expected, actual: out };
  },
  check: function (r) {
    const pass = Object.keys(r.expected).every(function (key) {
      const a = r.actual[key];
      const e = r.expected[key];
      return a.rel === e.rel && a.size === e.size && a.hash === e.hash;
    });
    return {
      pass: pass,
      note: Object.keys(r.actual).map(function (key) {
        const item = r.actual[key];
        return key + '=' + item.size + 'B/' + item.hash.slice(0, 12);
      }).join(' '),
    };
  },
});

// 第 16 轮 B16-3：主收入区的 switch 图标被拆掉（改成点文字本身），所以 switch 图标从 2 个变 1 个
// —— 只剩排行维度那一个（它在 P-101 里被单独钉住）。
must('P-92', 'T2 07/09 账面接线：期间收进 hero picker；排行/年度入口移除；待确认走独立小页', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.js'), 'utf8');
    const count = function (token) { return (wxml.match(new RegExp(token, 'g')) || []).length; };
    return {
      monthPrev: count('src="\\{\\{icons\\.monthPrev\\}\\}"'),
      monthNext: count('src="\\{\\{icons\\.monthNext\\}\\}"'),
      switches: count('src="\\{\\{icons\\.switch\\}\\}"'),
      prevLabels: count('aria-label="上个月"'),
      nextLabels: count('aria-label="下个月"'),
      rankLabel: wxml.indexOf('aria-label="切换收入排行维度"') === -1 && wxml.indexOf('onToggleRankBy') === -1,
      rankTitle: wxml.indexOf('收入排行') === -1 && wxml.indexOf('onOpenAnnualStats') === -1,
      picker: wxml.indexOf('bindchange="onPickMonth"') !== -1,
      pendingEntry: wxml.indexOf('bindtap="onOpenPending"') !== -1 &&
        wxml.indexOf('aria-label="返回已确认流水"') === -1,
      noVisibleArrows: (wxml.match(/>\s*[‹›]\s*</g) || []).length <= 1,
      noVisibleSwitchText: !/>[^<]*(·\s*切换|返回已确认流水)[^<]*</.test(wxml),
      keepsFilters: ['全部', '收入', '支出'].every(function (text) { return js.indexOf("label: '" + text + "'") !== -1; }),
      keepsDisclosure: wxml.indexOf("'收起'") === -1 && wxml.indexOf("'展开全部 '") === -1,
      handlers: wxml.indexOf('bindtap="onToggleRankBy"') === -1 &&
        wxml.indexOf('bindtap="onClosePending"') === -1,
      jsMonthHandlers: js.indexOf('onPreviousMonth()') !== -1 && js.indexOf('onNextMonth()') !== -1 &&
        js.indexOf('onPickMonth(e)') !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.monthPrev === 0 && r.monthNext === 0 && r.switches === 0 &&
        r.prevLabels === 0 && r.nextLabels === 0 && r.rankLabel && r.rankTitle &&
        r.picker === true && r.pendingEntry === true &&
        r.noVisibleArrows && r.noVisibleSwitchText && r.keepsFilters && r.keepsDisclosure &&
        r.handlers && r.jsMonthHandlers,
      note: 'prev/next/switch=' + r.monthPrev + '/' + r.monthNext + '/' + r.switches +
        ' labels=' + r.prevLabels + '/' + r.nextLabels + '/' + r.rankLabel +
        ' noText=' + r.noVisibleArrows + '/' + r.noVisibleSwitchText +
        ' picker=' + r.picker + ' 待确认入口=' + r.pendingEntry +
        ' filters=' + r.keepsFilters + ' disclosure=' + r.keepsDisclosure +
        ' handlers=' + r.handlers + '/' + r.jsMonthHandlers,
    };
  },
});

must('P-93', 'T2 21/22 主操作改用 jade-primary-btn（深绿），页面无蓝色内联样式', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const summary = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    const detail = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/ledger-detail/ledger-detail.wxml'), 'utf8');
    const primary = (detail.match(/jade-primary-btn/g) || []).length;
    return {
      primary: primary,
      unified: detail.indexOf('jade-primary-btn--block') !== -1,
      noInlineBlue: !/style="[^"]*(?:blue|#[0-9a-f]{6}|rgb\()/i.test(summary + '\n' + detail),
    };
  },
  check: function (r) {
    return {
      pass: r.primary >= 2 && r.unified && r.noInlineBlue,
      note: 'primary=' + r.primary + ' unified=' + r.unified + ' noInlineBlue=' + r.noInlineBlue,
    };
  },
});

must('P-94', '第15轮账面大收入可切月/年，跨年换月会重拉对应年度且其余统计仍是月口径', {
  run: async function () {
    state.app = { globalData: { role: 'finance', openid: 'finance-r15' } };
    state.handler = function (name, data) {
      if (data.action === 'annualOverview') {
        return { result: { ok: true, data: { year: data.year, income: data.year === '2027' ? 2700 : 2600, expense: 0, balance: data.year === '2027' ? 2700 : 2600, months: [], categoryBreakdown: [] } } };
      }
      if (data.action === 'overview') {
        return { result: { ok: true, data: { month: data.month, income: 100, expense: 20, balance: 80, pendingCount: 0, ranking: [] } } };
      }
      return { result: { ok: true, data: { month: data.month, list: [], nextCursor: '', hasMore: false } } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    page.setData({ month: '2026-12', overview: { incomeText: '100', expenseText: '20', balanceText: '80', pendingText: '0', ranking: [], visibleRanking: [] } });
    page.onToggleIncomeScope();
    await new Promise(function (resolve) { setImmediate(resolve); });
    await new Promise(function (resolve) { setImmediate(resolve); });
    const firstAnnual = state.cloudCalls.filter(function (call) { return call.data.action === 'annualOverview'; })[0] || { data: {} };
    page.changeMonth('2027-01');
    await new Promise(function (resolve) { setImmediate(resolve); });
    await new Promise(function (resolve) { setImmediate(resolve); });
    const annualCalls = state.cloudCalls.filter(function (call) { return call.data.action === 'annualOverview'; });
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    return {
      scope: page.data.incomeScope,
      annualText: page.data.annualIncomeText,
      annualBalance: page.data.annualBalanceText,
      firstYear: firstAnnual.data.year,
      lastYear: (annualCalls[annualCalls.length - 1] || { data: {} }).data.year,
      // 第 20 轮 B20-1：抬头大数字 = 结余（月 = overview.balanceText、年 = annualBalanceText shortMoney）；
      // 三小项 = 本月收入 / 本月支出 / 待确认（收入与支出换位、结余升到大数字那格）
      noScopeUi: wxml.indexOf('incomeScope') === -1 && wxml.indexOf('切换为本年结余') === -1,
      staticCards: wxml.indexOf('>收入<') !== -1 && wxml.indexOf('>支出<') !== -1 && wxml.indexOf('>结余<') !== -1,
      monthRank: wxml.indexOf('收入排行') === -1,
      jsHandler: require('fs').readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.js'), 'utf8')
        .indexOf('onToggleIncomeScope()') !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.scope === 'year' && r.annualText === '2,700' && r.annualBalance === '¥2,700' &&
        r.firstYear === '2026' && r.lastYear === '2027' &&
        r.noScopeUi && r.staticCards && r.monthRank && r.jsHandler,
      note: 'scope=' + r.scope + ' income=' + r.annualText + ' balance=' + r.annualBalance +
        ' years=' + r.firstYear + '->' + r.lastYear +
        ' 无年切换UI=' + r.noScopeUi + ' 静态三卡=' + r.staticCards + ' 无排行=' + r.monthRank +
        ' JS能力保留=' + r.jsHandler,
    };
  },
});

// 第 17 轮 B17-1：两张文字明细卡（月度 / 用途）整体删掉 → 这条不再断言它们存在，
// 只留"一次请求整年 + 可切模式 + 空态/图标文案"（只留图的结构断言在 P-103）。
// 第 18 轮 B18-4：切换图标与"当前是哪种图"都没了 —— 这张卡只验"一次请求整年 + 两张图都在 + 空态"。
must('P-95', 'A05：统计页进入只发当前模式的 statistics 请求（金额=moneyOverview）；同页两张金额图，不再年度 annualOverview', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const calls = [];
    state.app = trustedApp('admin', 'admin-x');
    state.handler = function (name, data) {
      calls.push(name + ':' + data.action);
      if (name === 'ledgerBook' && data.action === 'list') return { result: { ok: true, data: a05Books() } };
      if (name === 'statistics' && data.action === 'moneyOverview') return { result: { ok: true, data: a05Money() } };
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-stats/ledger-stats.js'));
    page.onLoad({ periodType: 'month', period: '2026-10' });
    await a05Tick();
    await a05Tick();
    await a05Tick();
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/ledger-stats/ledger-stats.wxml'), 'utf8');
    return {
      calls: calls.join(','),
      mode: page.data.mode,
      period: page.data.period,
      trendLen: page.data.money.data && page.data.money.data.trend ? page.data.money.data.trend.length : 0,
      annual: calls.filter(function (c) { return c.indexOf('annualOverview') !== -1; }).length,
      canvases: ['moneyBarCanvas', 'moneyPieCanvas'].filter(function (id) { return wxml.indexOf(id) !== -1; }).length,
      switches: wxml.indexOf('data-part="stats-switches"') !== -1,
      noChartModeSwitch: wxml.indexOf('bindtap="onSwitchChart"') === -1,
    };
  },
  check: function (r) {
    return {
      pass: r.calls === 'ledgerBook:list,statistics:moneyOverview' && r.mode === 'money' && r.period === '2026-10' &&
        r.trendLen === 31 && r.annual === 0 && r.canvases === 2 && r.switches && r.noChartModeSwitch,
      note: '调用=' + r.calls + ' 模式=' + r.mode + '/' + r.period + ' 桶=' + r.trendLen +
        ' 年度旧请求=' + r.annual + ' 画布=' + r.canvases + ' 开关=' + r.switches,
    };
  },
});

must('P-96', 'A03账面撤年度图表与排行入口（资产与路由保留），待确认返回仍用 back 图标', {
  run: function () {
    const crypto = require('crypto');
    const fs = require('fs');
    const path = require('path');
    const full = path.join(wxMock.ROOT, String(CONFIG.ICON.ledgerChart || '').replace(/^\//, ''));
    const backFull = path.join(wxMock.ROOT, String(CONFIG.ICON.back || '').replace(/^\//, ''));
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    const chartAt = wxml.indexOf('src="{{icons.ledgerChart}}"');
    const rankSwitchAt = wxml.indexOf('src="{{icons.switch}}"', chartAt);
    const pendingAt = wxml.indexOf('aria-label="返回已确认流水"');
    const pendingSlice = wxml.slice(pendingAt, pendingAt + 320);
    return {
      path: CONFIG.ICON.ledgerChart,
      size: fs.existsSync(full) ? fs.statSync(full).size : 0,
      hash: fs.existsSync(full) ? crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex').toUpperCase() : '',
      backSize: fs.existsSync(backFull) ? fs.statSync(backFull).size : 0,
      backHash: fs.existsSync(backFull) ? crypto.createHash('sha256').update(fs.readFileSync(backFull)).digest('hex').toUpperCase() : '',
      ordered: chartAt === -1 && rankSwitchAt === -1,
      chartHandler: wxml.indexOf('bindtap="onOpenAnnualStats"') === -1,
      chartAria: wxml.indexOf('aria-label="查看年度统计图"') === -1,
      pendingEntry: wxml.indexOf('bindtap="onOpenPending"') !== -1 && wxml.indexOf('返回已确认流水') === -1,
      pendingRoute: require('fs').readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.js'), 'utf8')
        .indexOf('summary?view=pending') !== -1,
      route: require(path.join(wxMock.ROOT, 'app.json')).pages.indexOf('pages/finance/ledger-stats/ledger-stats') !== -1,
    };
  },
  check: function (r) {
    return {
      // 第 16 轮 B16-1：统计图标换成需求方给的「统计查询.png」（原样覆盖，未重编码）
      pass: r.path === '/images/ui/ledger-chart.png' && r.size === 3489 &&
        r.hash === 'C6C39B2E3D911A6535B49BBFD87F56876B439B99243577FA5108196C104D3F44' &&
        r.backSize === 2948 && r.backHash === 'E1CCEC6EC939D213973753EEFE110DE9292B6036E84364128D53FC425684BE06' &&
        r.ordered && r.chartHandler && r.chartAria && r.pendingEntry && r.pendingRoute && r.route,
      note: r.path + ' ' + r.size + 'B/' + r.hash.slice(0, 12) + ' order=' + r.ordered +
        ' handler/aria=' + r.chartHandler + '/' + r.chartAria + ' 待确认入口/路由=' + r.pendingEntry + '/' + r.pendingRoute +
        '(' + r.backSize + 'B/' + r.backHash.slice(0, 12) + ') route=' + r.route,
    };
  },
});

must('P-97', '第15轮流水保留稳定布局挂点，加载更多使用去重合并且待确认不计日合计', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.js'), 'utf8');
    const ledgerJs = fs.readFileSync(path.join(wxMock.ROOT, 'utils/ledger.js'), 'utf8');
    return {
      hooks: ['data-part="ledger-stream"', 'data-part="ledger-day"', 'data-part="ledger-fab"', 'data-part="ledger-stream-safe-end"'].every(function (token) {
        return wxml.indexOf(token) !== -1;
      }),
      merge: js.indexOf('ledger.mergeEntries(this.entries, data.list || [])') !== -1,
      dedupe: ledgerJs.indexOf("String(entry.source || '') + ':' + String(entry.id || '')") !== -1,
      pendingExcluded: ledgerJs.indexOf("if (item.confirmed !== false)") !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.hooks && r.merge && r.dedupe && r.pendingExcluded,
      note: 'hooks=' + r.hooks + ' merge=' + r.merge + ' dedupe=' + r.dedupe + ' pendingExcluded=' + r.pendingExcluded,
    };
  },
});

// ---------- 第 16 轮：图表点击 / 圈排 / 跨月 / 日卡金额 ----------
must('P-98', 'A05：金额趋势点选 —— barSlots 与桶一一对应、点格出收/支气泡＋高亮、同格再点收起、未来桶只写未发生、命中不取坐标', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    state.app = trustedApp('admin', 'admin-x');
    state.handler = function (name, data) {
      if (name === 'ledgerBook' && data.action === 'list') return { result: { ok: true, data: a05Books() } };
      if (name === 'statistics' && data.action === 'moneyOverview') return { result: { ok: true, data: a05Money() } };
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-stats/ledger-stats.js'));
    page.onLoad({ periodType: 'month', period: '2026-10' });
    await a05Tick();
    await a05Tick();
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/ledger-stats/ledger-stats.js'), 'utf8');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/ledger-stats/ledger-stats.wxml'), 'utf8');
    page.onBarTap({ currentTarget: { dataset: { index: 0 } } });
    const first = page.data.chartTip || {};
    const active = page.data.activeIndex;
    const style = page.data.chartTipStyle;
    page.onBarTap({ currentTarget: { dataset: { index: 0 } } });
    const collapsed = page.data.chartTip === null && page.data.activeIndex === -1;
    page.onBarTap({ currentTarget: { dataset: { index: 30 } } });
    const future = page.data.chartTip || {};
    return {
      slots: page.data.barSlots.length,
      title: first.title, incomeText: first.incomeText, expenseText: first.expenseText,
      active: active, style: style, collapsed: collapsed, futureText: future.incomeText || '',
      hitHook: wxml.indexOf('wx:for="{{barSlots}}"') !== -1 && wxml.indexOf('data-index="{{item.index}}"') !== -1,
      noCoord: js.indexOf('hitBar') === -1,
    };
  },
  check: function (r) {
    return {
      pass: r.slots === 31 && r.title === '2026-10-01' && r.incomeText === '收入 ¥500.00' && r.expenseText === '支出 ¥0.00' &&
        r.active === 0 && r.style === '' && r.collapsed === true &&
        r.futureText === '收入 未发生' && r.hitHook === true && r.noCoord === true,
      note: '命中格=' + r.slots + ' 气泡=' + r.title + '/' + r.incomeText + '/' + r.expenseText +
        ' 高亮=' + r.active + ' 位置=' + r.style + ' 再点收起=' + r.collapsed +
        ' 未来=' + r.futureText + ' 钩子=' + r.hitHook + ' 坐标链路=' + r.noCoord,
    };
  },
});

must('P-99', 'T2 08/10 订单筛选条：admin 五格；点「待接」发 status=pending；旧筛选弹层退场', {
  run: async function () {
    state.handler = function (name, data) {
      if (data.action === 'list') {
        return { result: { ok: true, data: { scope: 'all', list: [], nextCursor: '', hasMore: false } } };
      }
      return { result: { ok: true, data: {} } };
    };
    state.app = trustedApp('admin');
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    page.onShow();
    const circles = (page.data.circles || []).map(function (c) {
      return c.label + '|' + c.key + '|' + (c.value || '');
    });
    const wxml = require('fs').readFileSync(
      require('path').join(wxMock.ROOT, 'pages/staff/requests/requests.wxml'), 'utf8'
    );

    await page.loadList();
    page.onPickCircle({ currentTarget: { dataset: { key: 'pending' } } });
    await new Promise(function (r) { setImmediate(r); });
    const listCalls = state.cloudCalls.filter(function (c) { return c.data.action === 'list'; });
    const last = listCalls[listCalls.length - 1] || { data: {} };

    return {
      circles: circles.join(' , '),
      count: circles.length,
      noSheet: wxml.indexOf("panel === 'more'") === -1,
      sentStatus: last.data.status || '',
      hasStatus: Object.prototype.hasOwnProperty.call(last.data, 'status'),
      circleKey: page.data.circleKey,
      statusFilter: page.data.statusFilter,
    };
  },
  check: function (r) {
    const wantCircles = '全部|all| , 待接|pending|pending , 已接|accepted|accepted , ' +
      '待确认|pendingConfirm|pendingConfirm , 已确认|confirmed|confirmed';
    return {
      pass:
        r.count === 5 && r.circles === wantCircles && r.noSheet === true &&
        r.hasStatus && r.sentStatus === 'pending' &&
        r.circleKey === 'pending' && r.statusFilter === 'pending',
      note: '筛选条=' + r.circles + ' 旧弹层已退=' + r.noSheet +
        ' ｜ 点待接发出 status=' + r.sentStatus + '（有该参数=' + r.hasStatus + '）选中=' + r.circleKey,
    };
  },
});

/** 第 18 轮：账面连续流水用例的公共搭台（两个月的数据是现造的，不依赖真实当月） */
function streamFixture() {
  const path = require('path');
  const ledgerUtil = require(path.join(wxMock.ROOT, 'utils', 'ledger.js'));
  const now = ledgerUtil.currentMonth();
  const months = [now];
  for (let i = 0; i < 4; i += 1) months.push(ledgerUtil.shiftMonth(months[months.length - 1], -1));
  return { ledgerUtil: ledgerUtil, now: now, months: months };
}

function streamHandler(calls, options) {
  const opts = options || {};
  return function (name, data) {
    calls.push(data.action + ':' + data.month + (data.cursor ? ':' + data.cursor : ''));
    if (data.action === 'overview') {
      return {
        result: {
          ok: true,
          data: {
            month: data.month, income: Number(data.month.slice(5)) * 100, expense: Number(data.month.slice(5)) * 10,
            balance: 0, pendingCount: 0, ranking: [],
          },
        },
      };
    }
    if (data.action === 'list') {
      if (opts.failMonth && data.month === opts.failMonth) {
        return { result: { ok: false, code: 'INTERNAL', message: '服务异常，请稍后重试' } };
      }
      return {
        result: {
          ok: true,
          data: {
            month: data.month, nextCursor: '', hasMore: false,
            list: [{
              id: 'row-' + data.month, source: 'ledger_entry', direction: 'income', amount: 100,
              occurred_at: new Date(data.month + '-05T04:00:00.000Z'), confirmed: true,
            }],
          },
        },
      };
    }
    return { result: { ok: true, data: {} } };
  };
}

/** 造一个"已经看完 now 月、手里只有一页"的账面页（不跑 onLoad，避免缓存干扰） */
function streamPage(fx, calls) {
  const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
  const now = fx.now;
  page.baseMonth = now;
  page.streamMonths = [now];
  page.monthCache = {};
  page.monthCache[now] = { month: now, income: 1000, expense: 100, balance: 900, pendingCount: 0, ranking: [] };
  page.entries = [{
    id: 'row-' + now, source: 'ledger_entry', direction: 'income', amount: 100,
    occurred_at: new Date(now + '-05T04:00:00.000Z'), confirmed: true,
  }];
  page.setData({
    month: now, baseMonth: now, monthText: fx.ledgerUtil.monthLabel(now),
    hasMore: false, streamScrollTop: 120, days: page.buildBlocks(),
  });
  // R5-D1：页面坐标下的视口与内容缓存（不跑 onLoad 的搭台页手动给；生产值由 applyMonthOffsets 缓存）
  page.navH = 0;
  page.windowHeight = 400;
  page.streamTopDoc = 0;
  page.streamContentHeight = 900;
  page.bottomArmed = true;
  page.currentStreamTop = 120; // 与 data.streamScrollTop 的种子值一致（页面滚动量的实例字段）
  return page;
}

/**
 * 第 19 轮微补丁 2（U-23）：上拉 prepend 的"虚拟屏幕布局"量测替身 ——
 * `createSelectorQuery().selectAll(选择器).boundingClientRect()` 按 `top = streamTop + 内容偏移 − scrollTop` 回结果。
 * 模型（可变对象）`{ streamTop, scrollTop, seps:[{offset}], days:[{offset}], placeholder, drift }`：
 *   · `placeholder`：混进内容偏移的"加载占位行"高度（收掉后置 0）；
 *   · `drift`：**每次量 `.ledger-month-sep` 时**给 `streamTop` 加多少 px —— 造"量不准/不收敛"用。
 * R5-D1：页面滚动走 `wx.pageScrollTo`（由 `trackLedgerScroll` 把写入同步进 `model.scrollTop`）。
 */
function stubLedgerLayout(model) {
  const log = { queries: 0, sepMeasure: 0, dayMeasure: 0, streamMeasure: 0 };
  const rectAt = function (offset, height) {
    const top = Number(model.streamTop || 0) + Number(offset || 0) +
      Number(model.placeholder || 0) - Number(model.scrollTop || 0);
    const h = Number(height) || 48;
    return { left: 0, right: 375, width: 375, height: h, top: top, bottom: top + h };
  };
  global.wx.createSelectorQuery = function () {
    log.queries += 1;
    const q = { __sel: '', __cb: null, __scroll: null };
    q.in = function () { return q; };
    q.select = function (sel) { q.__sel = sel; return q; };
    q.selectAll = function (sel) { q.__sel = sel; return q; };
    q.boundingClientRect = function (cb) { q.__cb = cb; return q; };
    q.scrollOffset = function (cb) { q.__scroll = cb; return q; };
    q.exec = function () {
      if (q.__sel === '.ledger-month-sep') {
        log.sepMeasure += 1;
        q.__cb((model.seps || []).map(function (row) {
          // 真机的 boundingClientRect 带回 dataset（表头跟随要靠 dataset.month）
          return Object.assign(rectAt(row.offset, 48), { dataset: { month: row.month } });
        }));
        return;
      }
      if (q.__sel === '.ledger-day') {
        log.dayMeasure += 1;
        q.__cb((model.days || []).map(function (row) { return rectAt(row.offset, 100); }));
        return;
      }
      if (q.__sel === '.ledger-stream') {
        log.streamMeasure += 1;
        // R5-D1：页面坐标 —— 文档顶偏移减去当前页面滚动量＝屏幕 top。
        const streamTop = Number(model.streamTop || 0) - Number(model.scrollTop || 0);
        const streamHeight = Number(model.streamHeight) || 400;
        q.__cb([{ left: 0, right: 375, width: 375, height: streamHeight, top: streamTop, bottom: streamTop + streamHeight }]);
        return;
      }
      q.__cb([]);
    };
    return q;
  };
  return log;
}

/**
 * R5-D1：把页面级滚动（`wx.pageScrollTo`）同步进虚拟布局 —— 记录每次写入的 top，
 * 可选地把每次写入喂一次 `onPageScroll`（模拟真机滚动事件），并保留 `days` 观察钩子。
 */
function trackLedgerScroll(page, model, hooks) {
  const opts = hooks || {};
  const tops = [];
  const prev = global.wx.pageScrollTo;
  global.wx.pageScrollTo = function (option) {
    const top = Math.max(0, Number(option && option.scrollTop) || 0);
    tops.push(top);
    model.scrollTop = top;
    page.currentStreamTop = top;
    if (opts.feedScroll) page.onPageScroll({ scrollTop: top });
  };
  page.__prevPageScrollTo = prev;
  const orig = page.setData;
  page.setData = function (patch) {
    const result = orig.call(page, patch);
    if (patch && patch.days && opts.onDays) opts.onDays(patch);
    if (opts.onPatch) opts.onPatch(patch);
    return result;
  };
  return tops;
}

/** 推 mock 的延迟队列（页面里的 `setTimeout` 都排在这儿）+ 微任务，直到 `probe()` 为真或到次数上限 */
async function pumpDeferred(probe, times) {
  const limit = Number(times) || 60;
  for (let index = 0; index < limit; index += 1) {
    await new Promise(function (r) { setImmediate(r); });
    wxMock.flushDeferred();
    if (typeof probe === 'function' && probe()) return true;
  }
  return typeof probe === 'function' ? probe() : true;
}

must('P-100', '第18轮跨月＝无缝追加：滑到底追加上一月（列表只增、不 reset、标题不动），到地板不再请求', {
  run: async function () {
    const fx = streamFixture();
    const calls = [];
    state.handler = streamHandler(calls);
    state.app = { globalData: { role: 'finance', openid: 'finance-r18' } };
    const page = streamPage(fx, calls);

    await page.onStreamEnd(); // 本页翻完 → 追加上一月
    const afterFirst = {
      rows: page.entries.map(function (e) { return e.id; }).join(','),
      months: page.streamMonths.join(','),
      blocks: page.data.days.length,
      seps: page.data.days.filter(function (d) { return d.type === 'month'; }).map(function (d) { return d.month; }).join(','),
      month: page.data.month,
      // R5-D1：页面滚动量记在实例字段（data.streamScrollTop 只作恢复种子）
      scrollTop: page.currentStreamTop,
      endText: page.data.endText,
    };
    await page.appendPreviousMonth(); // 再追一个月
    const afterSecond = { rows: page.entries.length, months: page.streamMonths.length, blocks: page.data.days.length };
    // 追到地板：earliestMonth 之前的那个月不许再请求
    const floor = CONFIG.ledger.earliestMonth;
    page.streamMonths = [fx.months[0], floor];
    page.setData({ endText: page.endTextOf() });
    const beforeFloor = calls.length;
    await page.appendPreviousMonth();
    const floorBlocked = { extra: calls.length - beforeFloor, endText: page.data.endText };

    return { now: fx.now, floor: floor, calls: calls.join(' '), afterFirst: afterFirst, afterSecond: afterSecond, floorBlocked: floorBlocked };
  },
  check: function (r) {
    const prev = r.calls.indexOf('list:' + r.afterFirst.months.split(',')[1]) !== -1;
    return {
      pass:
        prev &&
        // 追加：原来的行还在（只增），新月份接在后面，分隔行按月插好
        r.afterFirst.rows === 'row-' + r.now + ',row-' + r.afterFirst.months.split(',')[1] &&
        r.afterFirst.months.split(',').length === 2 &&
        r.afterFirst.blocks === 4 && // 分隔 + 日卡 × 2 个月
        r.afterFirst.seps === r.afterFirst.months &&
        // 不 reset、不跳顶、不切标题
        r.afterFirst.month === r.now && r.afterFirst.scrollTop === 120 &&
        r.afterFirst.endText === '' &&
        r.afterSecond.rows === 3 && r.afterSecond.months === 3 && r.afterSecond.blocks === 6 &&
        // 地板：不再发请求 + 尾巴文案
        r.floorBlocked.extra === 0 && r.floorBlocked.endText === '已到最早可查月份',
      note: '追加后：列表=' + r.afterFirst.rows + ' 已加载月=' + r.afterFirst.months +
        ' 块=' + r.afterFirst.blocks + '（分隔行 ' + r.afterFirst.seps + '）表头=' + r.afterFirst.month +
        ' scrollTop=' + r.afterFirst.scrollTop + ' ｜ 再追加=' + r.afterSecond.rows + '行/' + r.afterSecond.months + '月 | ' +
        '地板(' + r.floor + ')拦截：多发请求=' + r.floorBlocked.extra + ' 尾巴="' + r.floorBlocked.endText + '"',
    };
  },
});

must('P-101', 'T2 07/09 期间切换：hero 期间文字包在 picker 里（bindchange=onPickMonth）；年/月切换控件退场', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    const at = wxml.indexOf('bindchange="onPickMonth"');
    const block = wxml.slice(Math.max(0, at - 260), at + 260);
    return {
      picker: at !== -1 && block.indexOf('<picker') !== -1,
      monthText: block.indexOf('{{monthText}}') !== -1,
      noScope: wxml.indexOf("incomeScope === 'year' ? '本年结余' : '本月结余'") === -1 &&
        wxml.indexOf('切换为本年结余') === -1,
      noSwitchIcon: wxml.indexOf('icons.switch') === -1 &&
        wxml.indexOf('bindtap="onToggleIncomeScope"') === -1,
      rankSwitchStillThere: wxml.indexOf('aria-label="切换收入排行维度"') === -1 && wxml.indexOf('bindtap="onToggleRankBy"') === -1,
      jsHandler: fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.js'), 'utf8')
        .indexOf('onToggleIncomeScope()') !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.picker && r.monthText && r.noScope && r.noSwitchIcon && r.rankSwitchStillThere && r.jsHandler,
      note: '期间 picker=' + r.picker + ' monthText=' + r.monthText +
        ' 年/月切换UI退场=' + r.noScope + ' 拆掉图标=' + r.noSwitchIcon +
        ' JS能力保留=' + r.jsHandler +
        ' 排行切换图标仍在=' + r.rankSwitchStillThere,
    };
  },
});

must('P-102', 'T2 07/09 日卡：去掉头顶收/支合计；明细行=客户名＋分类·来源＋右对齐短金额（绿/红）', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    const rowAt = wxml.indexOf('jade-ledger-row ledger-entry');
    const row = wxml.slice(rowAt, rowAt + 900);
    const days = require(path.join(wxMock.ROOT, 'utils/ledger.js')).groupByDay([
      { id: 'i1', source: 'ledger_entry', direction: 'income', amount: 12345, occurred_at: new Date('2026-09-10T04:00:00.000Z'), confirmed: true },
      { id: 'e1', source: 'ledger_entry', direction: 'expense', amount: 980, occurred_at: new Date('2026-09-10T05:00:00.000Z'), confirmed: true },
    ]);
    const day = days[0] || {};
    return {
      noDayTotals: wxml.indexOf('ledger-day__totals') === -1,
      rowFields: row.indexOf('{{entry.rowTitle}}') !== -1 && row.indexOf('{{entry.rowSub}}') !== -1,
      entryStyleDriven: row.indexOf('style="{{entry.amountStyle}}"') !== -1 &&
        row.indexOf('{{entry.amountText}}') !== -1,
      incomeText: day.incomeText, expenseText: day.expenseText,
      incomeGreen: String(day.incomeStyle || '').indexOf(CONFIG.THEME.ledgerIncomeText) !== -1,
      expenseRed: String(day.expenseStyle || '').indexOf(CONFIG.THEME.ledgerExpenseText) !== -1,
      nowrap: String(day.incomeStyle || '').indexOf('nowrap') !== -1 && String(day.expenseStyle || '').indexOf('nowrap') !== -1,
    };
  },
  check: function (r) {
    return {
      pass:
        r.noDayTotals && r.rowFields && r.entryStyleDriven &&
        r.incomeText === '¥1.2万' && r.expenseText === '¥980' &&
        r.incomeGreen && r.expenseRed && r.nowrap,
      note: '无日合计=' + r.noDayTotals + ' 行字段=' + r.rowFields + ' 明细样式=' + r.entryStyleDriven +
        ' 金额=' + r.incomeText + '/' + r.expenseText +
        ' 绿/红=' + r.incomeGreen + '/' + r.expenseRed + ' nowrap=' + r.nowrap,
    };
  },
});

// ---------- 第 17 轮：年度页只留图 / 镜像柱 / 合计短金额 / 订单待接 ----------
must('P-103', 'R4 抬头→K→独行分段→双柱→构成→折叠口径；图内横滑，不内嵌纵滚', {
  run: function() {
 const w=r4Read('pages/finance/ledger-stats/ledger-stats.wxml'),j=JSON.parse(r4Read('pages/finance/ledger-stats/ledger-stats.json'));
 const order=['jade-main-hero','jade-kpi-row','stats-switches','money-trend','money-composition','stats-note'].map(x=>w.indexOf(x));
 return r4Result(order.every((x,i)=>x>=0&&(!i||x>order[i-1]))&&w.includes('moneyBarCanvas')&&w.includes('moneyPieCanvas')
   && !/scroll-y|refresher-|<pull-ball/.test(w)&&w.includes('scroll-x="{{true}}"')&&j.enablePullDownRefresh&&!j.initialRenderingCache);
},
  check: function(r) { return r; },
});

must('P-104', 'R4 G01–04 向上成对柱/共同0、真实桶max、未来及零不画、三档12px轴', {
  run: function() {
 const r=r4Geometry('year',300),g=r.geom;
 return r4Result(g.slots.length===6&&g.max===400&&g.bottom===116&&g.barWidth===10&&r.log.fills.length===8
   &&r.log.fills.every(f=>f.path.every(p=>p[1]<=116&&p[1]>=8))&&r.log.texts.length===9
   &&r.log.texts.every(t=>t.font==='12px sans-serif'),'max='+g.max+' fills='+r.log.fills.length);
},
  check: function(r) { return r; },
});

must('P-105', 'A05：金额摘要走千分位两位小数＋结余注明「收支差额」；当前待确认不得写成本月/本期', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    state.app = trustedApp('admin', 'admin-x');
    state.handler = function (name, data) {
      if (name === 'ledgerBook' && data.action === 'list') return { result: { ok: true, data: a05Books() } };
      if (name === 'statistics' && data.action === 'moneyOverview') {
        return {
          result: {
            ok: true,
            data: a05Money({ incomeCents: 1234567, expenseCents: 20000, balanceCents: 1214567, pendingCount: 1 }),
          },
        };
      }
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-stats/ledger-stats.js'));
    page.onLoad({ periodType: 'month', period: '2026-10' });
    await a05Tick();
    await a05Tick();
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/ledger-stats/ledger-stats.wxml'), 'utf8');
    const money = page.data.money.data || {};
    return {
      hero: page.data.heroValue,
      kpiValues: (page.data.kpis || []).map(function (k) { return k.value; }).join(','),
      noteOk: wxml.indexOf('收支差额，不是利润或银行余额') !== -1,
      pendingLabelOk: wxml.indexOf('当前待确认') !== -1 &&
        wxml.indexOf('本月待确认') === -1 && wxml.indexOf('本期待确认') === -1,
      noDoubleYuan: wxml.indexOf('¥¥') === -1 && wxml.indexOf('¥{{') === -1,
    };
  },
  check: function (r) {
    return {
      pass: r.hero === '¥12,145.67' && r.kpiValues === '12,345.67,200,500' &&
        r.noteOk === true && r.pendingLabelOk === true && r.noDoubleYuan === true,
      note: 'hero=' + r.hero + ' 胶囊=' + r.kpiValues +
        ' 结余注明=' + r.noteOk + ' 当前待确认文案=' + r.pendingLabelOk + ' 双币符=' + r.noDoubleYuan,
    };
  },
});

must('P-106', '第17轮订单「待接」端到端：发 status=pending、该圈高亮、空态文案跟着圈走、（有数据时）列表照常渲染', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/requests.wxml'), 'utf8');
    let payload = { list: [], nextCursor: '', hasMore: false };
    state.handler = function (name, data) {
      if (data.action === 'list') {
        // 只有 status=pending 才回一条：证明页面确实把圈转成了服务端参数
        const hit = data.status === 'pending';
        return {
          result: {
            ok: true,
            data: {
              scope: 'all', nextCursor: '', hasMore: false,
              list: hit ? [{
                _id: 'p1', amount: 10, status: 'pending', contact_name: 'A店',
                created_at: 1, status_logs: [], stateKey: 'pending', alertDebt: false, unfinished: true,
              }] : [],
            },
          },
        };
      }
      return { result: { ok: true, data: payload } };
    };
    state.app = { globalData: { role: 'admin' } };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    await page.loadList();
    const emptyAll = page.data.emptyText;
    page.onPickCircle({ currentTarget: { dataset: { key: 'pending' } } });
    await new Promise(function (r) { setImmediate(r); });
    const listCalls = state.cloudCalls.filter(function (c) { return c.data.action === 'list'; });
    const last = listCalls[listCalls.length - 1] || { data: {} };
    const rows = page.data.list || [];
    const circleAfterPick = page.data.circleKey;
    // R3：chips 行退场 —— 断言“三统计卡绑定筛选”取代旧的圈高亮绑定
    const statExpr = 'bindtap="onPickCircle"';

    // 换成空结果：文案该变成「没有待接订单」
    page.data.list = [];
    await page.loadList();
    const emptyPending = page.data.emptyText;
    // 再加一个关键词筛选：文案统一成「没有匹配的订单」
    page.patchFilters({ keyword: '不存在的店' });
    const emptyFiltered = page.data.emptyText;
    // 回「全部」圈 + 无筛选
    page.patchFilters({ keyword: '', circleKey: 'all', statusFilter: '' });
    const emptyAllAgain = page.data.emptyText;

    return {
      sentStatus: last.data.status || '',
      circleKey: circleAfterPick,
      chipBound: wxml.indexOf('class="jade-chip"') === -1 && wxml.indexOf(statExpr) !== -1,
      rendered: rows.length,
      rowStatus: rows[0] ? rows[0].status : '',
      emptyAll: emptyAll,
      emptyPending: emptyPending,
      emptyFiltered: emptyFiltered,
      emptyAllAgain: emptyAllAgain,
    };
  },
  check: function (r) {
    return {
      pass:
        r.sentStatus === 'pending' && r.circleKey === 'pending' && r.chipBound &&
        r.rendered === 1 && r.rowStatus === 'pending' &&
        r.emptyAll === '还没有订单' && r.emptyPending === '没有待接订单' &&
        r.emptyFiltered === '没有匹配的订单' && r.emptyAllAgain === '还没有订单',
      note: '发出 status=' + r.sentStatus + ' 选中圈=' + r.circleKey + ' 筛选卡接线=' + r.chipBound +
        ' ｜ 渲染=' + r.rendered + ' 条(状态=' + r.rowStatus + ')' +
        ' ｜ 空态：全部="' + r.emptyAll + '" 待接="' + r.emptyPending +
        '" 有筛选="' + r.emptyFiltered + '" 回到全部="' + r.emptyAllAgain + '"',
    };
  },
});

must('P-107', 'R4 G07/C12 图下完整读数/深字/分隔线，Canvas后命中层，无绝对浮层', {
  run: function() {
 const w=r4Read('pages/finance/ledger-stats/ledger-stats.wxml'),c=r4Read('pages/finance/ledger-stats/ledger-stats.wxss');
 const tip=(c.match(/\.jade-stats-tip \{[^}]*\}/)||[''])[0];
 return r4Result(w.indexOf('moneyBarCanvas')<w.indexOf('jade-stats-hits')&&w.indexOf('</scroll-view>')<w.indexOf('chartTip.title')
  &&tip.includes('border-top')&&!tip.includes('position: absolute')&&!c.includes('translateX'));
},
  check: function(r) { return r; },
});

must('P-108', 'R4 G07 最右桶未来读数完整、无浮层越卡技巧', {
  run: function() {
 const r=r4Geometry('year',300),p=r.page;p.onBarTap({currentTarget:{dataset:{index:5}}});
 return r4Result(p.data.activeIndex===5&&p.data.chartTip.title==='2025-06'&&p.data.chartTip.incomeText==='收入 未发生'
  &&!r4Read('pages/finance/ledger-stats/ledger-stats.wxss').includes('translateX'));
},
  check: function(r) { return r; },
});

must('P-109', '第18轮追加失败保持现状：列表 / 表头 / scrollTop 都不动，loadingMore 复位并有 toast', {
  run: async function () {
    const fx = streamFixture();
    const calls = [];
    const failMonth = fx.ledgerUtil.shiftMonth(fx.now, -1);
    state.handler = streamHandler(calls, { failMonth: failMonth });
    state.app = { globalData: { role: 'finance', openid: 'finance-r18' } };
    const page = streamPage(fx, calls);
    const before = {
      rows: page.entries.length, blocks: page.data.days.length,
      month: page.data.month, monthText: page.data.monthText, scrollTop: page.currentStreamTop,
      months: page.streamMonths.length,
    };
    const toastsBefore = state.toasts.length;
    await page.onStreamEnd();
    const after = {
      rows: page.entries.length, blocks: page.data.days.length,
      month: page.data.month, monthText: page.data.monthText, scrollTop: page.currentStreamTop,
      months: page.streamMonths.length,
      loadingMore: page.data.loadingMore,
      // R3：失败提示改走 jade toast（系统 toast 计数不再增长）
      toasted: page.data.jadeToastText !== '' && state.toasts.length === toastsBefore,
      asked: calls.join(' '),
    };
    return { before: before, after: after, failMonth: failMonth };
  },
  check: function (r) {
    const asked = r.after.asked.indexOf('list:' + r.failMonth) !== -1 && r.after.asked.indexOf('overview:' + r.failMonth) !== -1;
    return {
      pass:
        asked &&
        r.after.rows === r.before.rows && r.after.blocks === r.before.blocks &&
        r.after.month === r.before.month && r.after.monthText === r.before.monthText &&
        r.after.scrollTop === r.before.scrollTop && r.after.months === r.before.months &&
        r.after.loadingMore === false && r.after.toasted === true,
      note: '请求=' + r.after.asked + ' ｜ 失败后：列表=' + r.after.rows + '（前 ' + r.before.rows + '）块=' +
        r.after.blocks + '（前 ' + r.before.blocks + '）表头=' + r.after.monthText + ' scrollTop=' + r.after.scrollTop +
        ' 已加载月=' + r.after.months + ' loadingMore=' + r.after.loadingMore + ' toast=' + r.after.toasted,
    };
  },
});

must('P-110', '第18轮月份分隔行：每个月一行，左月份、右「总支出 … ・ 总入账 …」（shortMoney），数据用该月 overview', {
  run: async function () {
    const fx = streamFixture();
    const calls = [];
    state.handler = streamHandler(calls);
    state.app = { globalData: { role: 'finance', openid: 'finance-r18' } };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    page.setData({ month: fx.now, baseMonth: fx.now, monthText: fx.ledgerUtil.monthLabel(fx.now) });
    await page.loadAll();
    await page.appendPreviousMonth();

    const seps = page.data.days.filter(function (row) { return row.type === 'month'; });
    const days = page.data.days.filter(function (row) { return row.type === 'day'; });
    const wxml = require('fs').readFileSync(require('path').join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    return {
      sepCount: seps.length,
      dayCount: days.length,
      months: seps.map(function (s) { return s.month; }).join(','),
      first: seps[0] || {},
      summaryShape: (seps[0] || {}).summaryText || '',
      dataPart: wxml.indexOf('data-part="month-separator"') !== -1,
      dataMonth: wxml.indexOf('data-month="{{row.month}}"') !== -1,
    };
  },
  check: function (r) {
    const monthNo = Number(r.months.split(',')[0].slice(5));
    return {
      pass:
        r.sepCount === 2 && r.dayCount === 2 && r.dataPart && r.dataMonth &&
        r.first.monthText === (r.months.split(',')[0].slice(0, 4) + '年' + monthNo + '月') &&
        r.summaryShape === '总支出 ¥' + (monthNo * 10) + ' ・ 总入账 ¥' + (monthNo * 100),
      note: '分隔行=' + r.sepCount + '（' + r.months + '）日卡=' + r.dayCount +
        ' 第一行=' + JSON.stringify(r.first.monthText) + ' 汇总=' + JSON.stringify(r.summaryShape) +
        ' data-part=' + r.dataPart + ' data-month=' + r.dataMonth,
    };
  },
});

must('P-111', '第19轮表头跟视口（量"分隔行内容偏移"，弃 IntersectionObserver）：滚到旧月→表头/统计切过去、滚回→切回来；setData 不含 days / streamScrollTop', {
  run: async function () {
    const fx = streamFixture();
    const calls = [];
    state.handler = streamHandler(calls);
    state.app = { globalData: { role: 'finance', openid: 'finance-r18' } };
    const page = streamPage(fx, calls);
    await page.appendPreviousMonth(); // 两个月：now（新）+ older（旧）
    const older = page.streamMonths[1];

    // 造一个"量偏移"的替身（R5-D1 页面坐标）：分隔行屏幕 top = 文档顶 + 内容绝对偏移 − 页面滚动量
    const streamTop = 0; // `.ledger-stream` 的文档顶偏移（搭台页 navH=0 → 内容坐标滚动量＝页面滚动量）
    const absTop = {};
    absTop[fx.now] = 0;
    absTop[older] = 300;
    let scrollTop = 120; // 与 page.currentStreamTop 的种子一致（搭台页默认滚动量）
    let queries = 0;
    global.wx.createSelectorQuery = function () {
      queries += 1;
      const q = { __sel: '', __cb: null, __scroll: null };
      q.in = function () { return q; };
      q.select = function (sel) { q.__sel = sel; return q; };
      q.selectAll = function (sel) { q.__sel = sel; return q; };
      q.boundingClientRect = function (cb) { q.__cb = cb; return q; };
      q.exec = function () {
        if (q.__sel === '.ledger-month-sep') {
          q.__cb(Object.keys(absTop).map(function (month) {
            return { dataset: { month: month }, top: streamTop + absTop[month] - scrollTop, bottom: 0 };
          }));
          return;
        }
        if (q.__sel === '.ledger-stream') {
          const rectTop = streamTop - scrollTop;
          q.__cb({ left: 0, top: rectTop, width: 375, height: 900, bottom: rectTop + 900 });
          return;
        }
        q.__cb(null);
      };
      return q;
    };

    // R5-D1：两条独立 query（selectAll 分隔行 / 流水区方框）→ 换算成内容绝对偏移
    const queriesBefore = queries;
    page.measureMonthOffsets();
    const measured = Object.assign({}, page.monthOffsets);
    const measureQueries = queries - queriesBefore;

    // 记录每次 setData 的 key
    const keys = [];
    const origSetData = page.setData;
    page.setData = function (patch) {
      keys.push(Object.keys(patch || {}).join(','));
      return origSetData.call(page, patch);
    };

    // 滚到旧月：它的分隔行越过视口顶部（绝对偏移 300 ≤ 310 + 容差）
    scrollTop = 310;
    page.onPageScroll({ scrollTop: 310 });
    const atOlder = {
      month: page.data.month, monthText: page.data.monthText,
      income: page.data.overview.incomeText,
      scrollTop: page.currentStreamTop,
      days: page.data.days.length,
      keys: keys.join(' | '),
    };
    // 滑回顶部：旧月的分隔行回到视口下面 → 表头回到更新的那个月
    keys.length = 0;
    scrollTop = 0;
    page.onPageScroll({ scrollTop: 0 });
    const back = { month: page.data.month, monthText: page.data.monthText, keys: keys.join(' | ') };
    delete global.wx.createSelectorQuery;

    return {
      now: fx.now, older: older, measured: measured, measureQueries: measureQueries,
      atOlder: atOlder, back: back,
    };
  },
  check: function (r) {
    const noDaysNoScroll = function (keys) {
      return keys.indexOf('days') === -1 && keys.indexOf('streamScrollTop') === -1;
    };
    const groupMoney = function (value) {
      const num = Number(value);
      if (!isFinite(num)) return '0';
      const negative = num < 0;
      const parts = Math.abs(num).toFixed(2).replace(/\.?0+$/, '').split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return (negative ? '−' : '') + parts.join('.');
    };
    return {
      pass:
        // 量偏移：两条独立 query（分隔行 + 方框）算出 0 / 300
        r.measureQueries === 2 && r.measured[r.now] === 0 && r.measured[r.older] === 300 &&
        r.atOlder.month === r.older &&
        r.atOlder.monthText === (r.older.slice(0, 4) + '年' + Number(r.older.slice(5)) + '月') &&
        r.atOlder.income === groupMoney(Number(r.older.slice(5)) * 100) &&
        r.atOlder.scrollTop === 310 && r.atOlder.days === 4 &&
        noDaysNoScroll(r.atOlder.keys) && r.atOlder.keys.indexOf('month') !== -1 &&
        r.back.month === r.now && noDaysNoScroll(r.back.keys),
      note: '量偏移=' + JSON.stringify(r.measured) + '（' + r.measureQueries + ' 条独立 query）｜ 切到 ' +
        r.atOlder.monthText + '：统计=' + r.atOlder.income + ' scrollTop=' + r.atOlder.scrollTop +
        ' 列表块=' + r.atOlder.days + ' setData keys=[' + r.atOlder.keys + ']' +
        ' ｜ 滑回=' + r.back.month + '（' + r.back.monthText + '）keys=[' + r.back.keys + ']',
    };
  },
});

must('P-112', '第18轮到最早可查月份：不再请求 + 尾部「已到最早可查月份」', {
  run: async function () {
    const fx = streamFixture();
    const calls = [];
    state.handler = streamHandler(calls);
    state.app = { globalData: { role: 'finance', openid: 'finance-r18' } };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    page.setData({ month: CONFIG.ledger.earliestMonth, baseMonth: CONFIG.ledger.earliestMonth, monthText: fx.ledgerUtil.monthLabel(CONFIG.ledger.earliestMonth) });
    await page.loadAll();
    const endText = page.data.endText;
    const before = calls.length;
    await page.onStreamEnd(); // 已经在地板：不许再发
    await page.appendPreviousMonth();
    return { endText: endText, extraCalls: calls.length - before, calls: calls.join(' ') };
  },
  check: function (r) {
    return {
      pass: r.endText === '已到最早可查月份' && r.extraCalls === 0,
      note: '尾部文案="' + r.endText + '" 地板后再发请求=' + r.extraCalls + ' 次（' + r.calls + '）',
    };
  },
});

must('P-113', 'R4 G07 命中与柱桶一一对应，左轴38，一点选一桶/再点收起', {
  run: function() {
 const r=r4Geometry('month',303),p=r.page,slots=p.data.barSlots;p.onBarTap({currentTarget:{dataset:{index:1}}});const one=p.data.activeIndex===1;
 p.onBarTap({currentTarget:{dataset:{index:1}}});
 return r4Result(slots.length===6&&slots[0].hitStyle.startsWith('left:38px;')&&one&&p.data.activeIndex===-1&&p.data.chartTip===null
  &&r4Read('pages/finance/ledger-stats/ledger-stats.wxml').includes('data-index="{{item.index}}"'));
},
  check: function(r) { return r; },
});

must('P-114', 'A05：折叠摘要条退场（统计页无 statsCollapsed）；图例/排行金额 nowrap；账面既有 nowrap 不回退', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const base = path.join(wxMock.ROOT, 'pages/finance/ledger-stats/ledger-stats');
    const wxml = fs.readFileSync(base + '.wxml', 'utf8');
    const js = fs.readFileSync(base + '.js', 'utf8');
    const wxss = fs.readFileSync(base + '.wxss', 'utf8');
    const jade = fs.readFileSync(path.join(wxMock.ROOT, 'styles/jade.wxss'), 'utf8');
    return {
      collapsedGone: wxml.indexOf('statsCollapsed') === -1 && js.indexOf('statsCollapsed') === -1,
      legendNowrap: /\.jade-stats-legend__amount\s*\{[^}]*white-space:\s*nowrap/.test(wxss),
      rankNowrap: /\.jade-stats-rank__amount\s*\{[^}]*white-space:\s*nowrap/.test(wxss),
      ledgerRowNowrap: /\.jade \.jade-ledger-row__amount \{[^}]*white-space: nowrap/.test(jade),
      ledgerCardNowrap: /\.jade \.jade-ledger-card__value \{[^}]*white-space: nowrap/.test(jade),
    };
  },
  check: function (r) {
    return {
      pass: r.collapsedGone === true && r.legendNowrap === true && r.rankNowrap === true &&
        r.ledgerRowNowrap === true && r.ledgerCardNowrap === true,
      note: '折叠条退场=' + r.collapsedGone + ' 图例/排行 nowrap=' + r.legendNowrap + '/' + r.rankNowrap +
        ' 账面明细/统计卡 nowrap=' + r.ledgerRowNowrap + '/' + r.ledgerCardNowrap,
    };
  },
});

must('P-115', 'R4 G10/14 环表同源，选中/中心/准确金额/二点及空白收起', {
  run: function() {
 const r=r4Geometry('month'),p=r.page,stats=require(require('path').join(wxMock.ROOT,'utils/statistics'));
 const rows=stats.adaptMoney(a05Money()).incomeSplitRows.filter(x=>x.amountCents>0);p.setData({pieRows:rows,activeCategory:-1});p.drawPie(r.ctx,98,98);
 const g=p.pieGeom,s=g.slices[0],radius=(g.radius+g.innerRadius)/2;p.applyPieHit(g.cx+Math.cos(s.midAngle)*radius,g.cy+Math.sin(s.midAngle)*radius);
 const tip=p.data.pieTip,hit=p.data.activeCategory===0&&p.data.legend[0].active&&p.data.pieCenterShare==='100.0%';
 p.applyPieHitCenter(0);const closed=p.data.pieTip===null;p.applyPieHitCenter(0);p.applyPieHit(0,0);
 return r4Result(hit&&tip.text==='¥500.00（100.0%）'&&closed&&p.data.pieTip===null);
},
  check: function(r) { return r; },
});

must('P-116', 'R4 G03 柱顶8/140画布/24横轴，完整读数在图外不遮柱', {
  run: function() {
 const r=r4Geometry('month'),g=r.geom,w=r4Read('pages/finance/ledger-stats/ledger-stats.wxml');
 return r4Result(g.top===8&&g.bottom===116&&g.slots.every(s=>s.incomeHeight<=108&&s.expenseHeight<=108)
  &&w.indexOf('</scroll-view>')<w.indexOf('chartTip.title'));
},
  check: function(r) { return r; },
});

must('P-117', 'R4 G10 环外98内70、圆心49/49，非旧下移全宽圆', {
  run: function() {
 const r=r4Geometry('month'),p=r.page;p.setData({pieRows:[{key:'orderReceipt',amountCents:1}]});p.drawPie(r.ctx,98,98);
 const g=p.pieGeom;return r4Result(g.cx===49&&g.cy===49&&g.radius===49&&g.innerRadius===35);
},
  check: function(r) { return r; },
});

must('P-118', 'A05：环图坐标兜底四种输入命中同一扇区；洞里/圆外收起；无坐标不进处理', {
  run: async function () {
    // 环图画布在页面里位于 (400, 300)：页面坐标那条要减掉这个左上角
    stubCanvas({ '#moneyBarCanvas': { width: 300, height: 220 },
      '#moneyPieCanvas': { width: 300, height: 190, left: 400, top: 300 } });
    state.app = trustedApp('admin', 'admin-x');
    state.handler = function (name, data) {
      if (name === 'ledgerBook' && data.action === 'list') return { result: { ok: true, data: a05Books() } };
      if (name === 'statistics' && data.action === 'moneyOverview') return { result: { ok: true, data: a05Money() } };
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-stats/ledger-stats.js'));
    page.onLoad({ periodType: 'month', period: '2026-10' });
    await a05Tick();
    await a05Tick();
    wxMock.flushDeferred();
    const geom = page.pieGeom || {};
    const slice = (geom.slices || [])[0] || {};
    const x = geom.cx + Math.cos(slice.midAngle) * (geom.radius + geom.innerRadius) / 2;
    const y = geom.cy + Math.sin(slice.midAngle) * (geom.radius + geom.innerRadius) / 2;
    const size = page.pieSize || { width: 300, height: 190 };
    const reset = function () { page.setData({ activeCategory: -1, pieTip: null, pieTipStyle: '' }); };
    const hits = [];
    reset(); page.onPieTap({ detail: { x: x, y: y } }); hits.push(page.data.activeCategory);
    reset(); page.onPieTap({ touches: [{ x: x, y: y }] }); hits.push(page.data.activeCategory);
    reset(); page.onPieTap({ changedTouches: [{ x: x, y: y }] }); hits.push(page.data.activeCategory);
    reset(); page.onPieTap({ detail: { x: 400 + x, y: 300 + y } }); hits.push(page.data.activeCategory);
    reset(); page.applyPieHit(geom.cx, geom.cy);
    const hole = page.data.activeCategory === -1 && page.data.pieTip === null;
    reset(); page.applyPieHit(2, 2);
    const outside = page.data.activeCategory === -1 && page.data.pieTip === null;
    reset(); page.onPieTap({});
    const noPoint = page.data.activeCategory === -1 && page.data.pieTip === null;
    unstubCanvas();
    return {
      hits: hits.join(','), hole: hole, outside: outside, noPoint: noPoint,
      innerRatio: geom.innerRadius / geom.radius,
    };
  },
  check: function (r) {
    return {
      pass: r.hits === '0,0,0,0' && r.hole === true && r.outside === true && r.noPoint === true &&
        Math.abs(r.innerRatio - 70 / 98) < 0.001,
      note: '四种输入=' + r.hits + ' 洞里=' + r.hole + ' 圆外=' + r.outside +
        ' 无坐标=' + r.noPoint + ' 内径比=' + r.innerRatio,
    };
  },
});

must('P-119', '第19轮上拉加载更新的月份：prepend 后 entries 只增、头部月变新、屏幕锚点闭环把 scrollTop 补回原位；已是最新月不再请求', {
  run: async function () {
    const path = require('path');
    const ledgerUtil = require(path.join(wxMock.ROOT, 'utils', 'ledger.js'));
    const fx = streamFixture();
    const calls = [];
    state.handler = streamHandler(calls);
    state.app = { globalData: { role: 'finance', openid: 'finance-r19' } };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    // 造一个"用户翻到两个月前、又往下滚过"的页面（头部月 = older，不是当前真实月）
    const older = fx.months[2];
    const newer = fx.months[1];
    page.baseMonth = older;
    page.streamMonths = [older];
    page.monthCache = {};
    page.monthCache[older] = { month: older, income: 100, expense: 10, balance: 0, pendingCount: 0, ranking: [] };
    page.entries = [{
      id: 'row-' + older, source: 'ledger_entry', direction: 'income', amount: 100,
      occurred_at: new Date(older + '-05T04:00:00.000Z'), confirmed: true,
    }];
    page.setData({
      month: older, baseMonth: older, monthText: ledgerUtil.monthLabel(older),
      hasMore: false, streamScrollTop: 120, days: page.buildBlocks(),
    });
    page.currentStreamTop = 120;
    page.streamHeight = 400;
    page.streamMoved = true; // 确实滚动过（上拉的门槛）

    // 虚拟屏幕布局（U-23）：内容偏移 0 的分隔行在 scrollTop=120 时已经滚过顶，锚点会落到第一张日卡上；
    // prepend 后老内容整体下移 140（新月份插在前面）→ 闭环校正把 scrollTop 从 120 补到 260。
    const model = {
      streamTop: 100, scrollTop: 120, placeholder: 0, drift: 0,
      seps: [{ offset: 0, month: older }], days: [{ offset: 60 }],
    };
    stubLedgerLayout(model);
    trackLedgerScroll(page, model, {
      onDays: function () {
        model.seps = [{ offset: 0, month: newer }, { offset: 140, month: older }];
        model.days = [{ offset: 60 }, { offset: 200 }];
      },
    });
    const before = { entries: page.entries.length, months: page.streamMonths.join(','), head: page.streamMonths[0] };
    const pending = page.onStreamTop(); // 头部月不是当前真实月 → prepend
    let loop = null;
    if (pending && typeof pending.then === 'function') pending.then(function (value) { loop = value; });
    await pumpDeferred(function () { return loop !== null; });
    if (loop === null) loop = await Promise.race([
      pending, new Promise(function (r) { setImmediate(function () { r(null); }); }),
    ]);
    const after = {
      entries: page.entries.length,
      months: page.streamMonths.join(','),
      head: page.streamMonths[0],
      scrollTop: page.currentStreamTop,
      days: page.data.days.length,
      calls: calls.join(' '),
      loop: loop,
    };
    // 已经到当前真实月：再上拉 → 什么都不做（第 25 轮起不再出「已是最新月份」）
    page.streamMonths = [fx.now];
    page.monthCache[fx.now] = { month: fx.now, income: 1, expense: 0, balance: 0, pendingCount: 0, ranking: [] };
    page.setData({ month: fx.now, monthText: ledgerUtil.monthLabel(fx.now) });
    const callsBeforeStop = calls.length;
    page.onStreamTop();
    await new Promise(function (r) { setImmediate(r); });
    const fs = require('fs');
    const summaryJs = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.js'), 'utf8');
    const stop = {
      topText: page.data.topText,
      newCalls: calls.length - callsBeforeStop,
      noTopTextSource: summaryJs.indexOf('已是最新月份') === -1,
    };
    delete global.wx.createSelectorQuery;

    return { now: fx.now, older: older, newer: newer, before: before, after: after, stop: stop };
  },
  check: function (r) {
    return {
      pass:
        r.after.head === r.newer && r.after.entries === r.before.entries + 1 &&
        r.after.months === r.newer + ',' + r.older &&
        // 位置不跳：锚点（日卡）原来在屏幕 40，插了 140px 内容 → scrollTop 由 120 补到 260，锚点回到 40
        r.after.scrollTop === 260 &&
        r.after.loop && r.after.loop.ok === true && r.after.loop.rounds <= 2 &&
        Math.abs(r.after.loop.delta) <= 1 &&
        // 请求的是**更新的**那个月（overview + list 各一次），不是更旧的
        r.after.calls.split('overview:' + r.newer).length === 2 &&
        r.after.calls.indexOf('overview:' + r.older) === -1 &&
        // 已是最新月：零请求、无「已是最新月份」字段 / 文案（B25-5.6）
        r.stop.topText === undefined && r.stop.newCalls === 0 && r.stop.noTopTextSource === true,
      note: 'prepend ' + r.newer + '：entries ' + r.before.entries + '→' + r.after.entries +
        '、月份=' + r.after.months + '、scrollTop 120→' + r.after.scrollTop + '、列表块=' + r.after.days +
        ' ｜ 闭环=' + JSON.stringify(r.after.loop) + ' ｜ 请求=' + r.after.calls +
        ' ｜ 到顶：新增请求=' + r.stop.newCalls + ' 无 topText=' + (r.stop.topText === undefined) +
        ' 源码无"已是最新月份"=' + r.stop.noTopTextSource,
    };
  },
});

must('P-120', '第19轮柱状图中线下移：mid = height × barMidRatio(0.62)、收入侧可用高变大（同数据柱子更高）、柱顶仍 ≥ 读数带', {
  run: async function () {
    const path = require('path');
    const ledgerUtil = require(path.join(wxMock.ROOT, 'utils', 'ledger.js'));
    const band = Number(CONFIG.ledger.chartReadBandPx);
    const months = [];
    for (let index = 1; index <= 12; index += 1) {
      months.push({ month: '2026-' + String(index).padStart(2, '0'), income: index * 1000, expense: index * 500 });
    }
    const height = 240;
    const geom = ledgerUtil.barLayout(months, 300, height, 48 * 375 / 750);
    // 改动前的算法（中线在正中）：收入侧可用高 = height/2 − 读数带 − 12
    const oldMid = height / 2;
    const oldIncomeUsable = Math.max(20, oldMid - band - 12);
    const incomeHeights = geom.slots.map(function (slot) { return slot.incomeHeight; });
    const expenseHeights = geom.slots.map(function (slot) { return slot.expenseHeight; });
    // 换成"中线在正中"的同一份数据：最高那根的旧高度（只按旧可用高算，比例一致）
    const oldTallest = Math.min(oldMid - band, oldIncomeUsable);
    const midRatio = Number(CONFIG.ledger.barMidRatio);
    return {
      midRatio: midRatio,
      mid: geom.mid,
      expectedMid: height * midRatio,
      incomeUsable: geom.incomeUsable,
      oldIncomeUsable: oldIncomeUsable,
      expenseUsable: geom.expenseUsable,
      expectedExpenseUsable: height - geom.mid - 12,
      tallestIncome: Math.max.apply(null, incomeHeights),
      oldTallest: oldTallest,
      minTop: Math.min.apply(null, geom.slots.map(function (slot) { return slot.top; })),
      band: band,
      // 零数据格仍在中线上
      zeroTop: ledgerUtil.barLayout([{ income: 0, expense: 0 }], 300, height, 24).slots[0].top,
    };
  },
  check: function (r) {
    return {
      pass:
        Math.abs(r.midRatio - 0.62) < 0.001 &&
        Math.abs(r.mid - r.expectedMid) < 0.001 &&
        r.incomeUsable > r.oldIncomeUsable &&
        Math.abs(r.tallestIncome - r.incomeUsable) < 0.001 &&
        r.tallestIncome > r.oldTallest &&
        Math.abs(r.expenseUsable - r.expectedExpenseUsable) < 0.001 &&
        r.minTop >= r.band &&
        Math.abs(r.zeroTop - r.mid) < 0.001,
      note: 'mid=' + r.mid.toFixed(1) + '（=240×' + r.midRatio + '；改动前 120）｜ 收入侧可用高 ' +
        r.oldIncomeUsable.toFixed(1) + '→' + r.incomeUsable.toFixed(1) + '、最高收入柱 ' +
        r.oldTallest.toFixed(1) + '→' + r.tallestIncome.toFixed(1) + ' ｜ 支出侧=' + r.expenseUsable.toFixed(1) +
        ' ｜ 柱顶最小=' + r.minTop.toFixed(1) + '（读数带 ' + r.band + '）｜ 零数据格 top=' + r.zeroTop,
    };
  },
});

must('P-121', 'R3 第 3 项＋U-23：折叠退场后 prepend 锚定仍把 scrollTop 补回原位（锚点位移 ≤4px），滚动不再翻转统计区', {
  run: async function () {
    const path = require('path');
    const ledgerUtil = require(path.join(wxMock.ROOT, 'utils', 'ledger.js'));
    const fx = streamFixture();
    const calls = [];
    state.handler = streamHandler(calls);
    state.app = { globalData: { role: 'finance', openid: 'finance-r19b2' } };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    // 用户翻到两个月前、又往下滚过（头 = older），此时统计区是**展开**的
    const older = fx.months[2];
    const newer = fx.months[1];
    page.baseMonth = older;
    page.streamMonths = [older];
    page.monthCache = {};
    page.monthCache[older] = { month: older, income: 100, expense: 10, balance: 0, pendingCount: 0, ranking: [] };
    page.entries = [{
      id: 'row-' + older, source: 'ledger_entry', direction: 'income', amount: 100,
      occurred_at: new Date(older + '-05T04:00:00.000Z'), confirmed: true,
    }];
    page.setData({
      month: older, baseMonth: older, monthText: ledgerUtil.monthLabel(older),
      hasMore: false, streamScrollTop: 120, days: page.buildBlocks(),
    });
    page.currentStreamTop = 120;
    page.streamHeight = 400;
    page.streamMoved = true;
    // 分隔行偏移：newer 在 0、older 在 300（锚定后滚到 400 应当切到 older）
    page.monthOffsets = {};
    page.monthOffsets[newer] = 0;
    page.monthOffsets[older] = 300;

    // 虚拟屏幕布局（U-23）：与 P-119 同一套几何 —— 锚点落在日卡上，prepend 让老内容下移 140px
    const model = {
      streamTop: 100, scrollTop: 120, placeholder: 0, drift: 0,
      seps: [{ offset: 0, month: older }], days: [{ offset: 60 }],
    };
    stubLedgerLayout(model);
    // 真机时序：程序化改 scrollTop 之后马上会来 scroll 事件 —— 抑制窗开着时把它喂回去（挡不住就会折叠）
    const programmaticTops = trackLedgerScroll(page, model, {
      feedScroll: true,
      onDays: function () {
        model.seps = [{ offset: 0, month: newer }, { offset: 140, month: older }];
        model.days = [{ offset: 60 }, { offset: 200 }];
      },
    });
    const oldScrollTop = page.data.streamScrollTop;   // 120
    const pending = page.onStreamTop();               // 头部月不是当前真实月 → prepend
    let loop = null;
    if (pending && typeof pending.then === 'function') pending.then(function (value) { loop = value; });
    await pumpDeferred(function () { return loop !== null; });
    if (loop === null) loop = await Promise.race([
      pending, new Promise(function (r) { setImmediate(function () { r(null); }); }),
    ]);
    const during = { collapsed: page.data.statsCollapsed, scrollTop: page.currentStreamTop };
    // 锚定到位后的落点（260）——在下面再喂 400/500 的用户滚动之前先记下来
    const afterWindow = { scrollTop: page.currentStreamTop };
    const programmaticTopsBeforeUser = programmaticTops.join(',');
    // R3：折叠已退场 —— 滚到旧月那段表头照常跟随，统计区没有可翻转的字段
    page.onPageScroll({ scrollTop: 400 });
    const windowHeader = page.data.month;
    const windowCollapsed = page.data.statsCollapsed;
    // 再滚一次：同样不存在折叠字段（旧的“窗外照常折叠”口径随折叠一起退场）
    page.onPageScroll({ scrollTop: 500 });
    const userCollapsed = page.data.statsCollapsed;
    delete global.wx.createSelectorQuery;

    return {
      older: older, newer: newer, oldScrollTop: oldScrollTop, delta: 140,
      during: during,
      programmaticTops: programmaticTopsBeforeUser, programmaticTopsAll: programmaticTops.join(','),
      windowHeader: windowHeader, windowCollapsed: windowCollapsed,
      afterWindow: afterWindow, userCollapsed: userCollapsed,
      calls: calls.join(' '), loop: loop,
    };
  },
  check: function (r) {
    // 锚点的屏幕位移：锚定后 scrollTop（260）− 上面插入的高度（140）应当仍是原来的 120 → 位移 0px
    const shift = (r.afterWindow.scrollTop - r.delta) - r.oldScrollTop;
    return {
      pass:
        // R5-D1：锚定走 wx.pageScrollTo（单次到位；旧“先 −1 再 +1”随 scroll-view 退场）
        r.programmaticTops === '260' && r.programmaticTopsAll === '260' &&
        r.during.collapsed === undefined && r.during.scrollTop === 260 &&
        r.loop && r.loop.ok === true && r.loop.rounds <= 2 && Math.abs(r.loop.delta) <= 1 &&
        // 表头照常跟随（切到 older）；统计区没有可翻转字段
        r.windowHeader === r.older && r.windowCollapsed === undefined &&
        // 位置停在 260、锚点位移 0px（≤ 4px 就算"不跳"）
        r.afterWindow.scrollTop === 260 &&
        Math.abs(shift) <= 4 &&
        r.userCollapsed === undefined &&
        // ⚠️ 第 22 轮 B2：地板放宽到 2026-01 后，feedScroll 带出的**尾部预取**会多问一个月
        // （older 的上一个月仍在地板之上）—— 这里只要求"prepend 取的是更新那个月、没去取更旧的"。
        r.calls.indexOf('overview:' + r.newer) === 0 &&
        r.calls.indexOf('overview:' + r.older) === -1,
      note: 'prepend ' + r.newer + '：折叠字段始终=' + r.during.collapsed + '（400px 处=' + r.windowCollapsed +
        '、500px 处=' + r.userCollapsed + '）' +
        ' ｜ 程序化写 scrollTop=[' + r.programmaticTops + ']、到位 ' + r.afterWindow.scrollTop +
        '（上面插入 ' + r.delta + '）→ 锚点位移 ' + shift.toFixed(1) + 'px' +
        ' ｜ 闭环=' + JSON.stringify(r.loop) +
        ' ｜ 窗内表头=' + r.windowHeader + '（期望 ' + r.older + '）｜ 请求=' + r.calls,
    };
  },
});

must('P-122', '第19轮微补丁 2 U-23：prepend 的屏幕坐标闭环锚定 —— 锚点前后屏幕 top 差 ≤1px、最多补 2 次；量不准时不硬凑（如实返回差值）', {
  run: async function () {
    const path = require('path');
    const ledgerUtil = require(path.join(wxMock.ROOT, 'utils', 'ledger.js'));
    const fx = streamFixture();
    const newer = fx.months[1];
    const older = fx.months[2];

    const buildPage = function () {
      state.app = { globalData: { role: 'finance', openid: 'finance-r19b3' } };
      const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
      page.baseMonth = older;
      page.streamMonths = [older];
      page.monthCache = {};
      page.monthCache[older] = { month: older, income: 100, expense: 10, balance: 0, pendingCount: 0, ranking: [] };
      page.entries = [{
        id: 'row-' + older, source: 'ledger_entry', direction: 'income', amount: 100,
        occurred_at: new Date(older + '-05T04:00:00.000Z'), confirmed: true,
      }];
      page.setData({
        month: older, baseMonth: older, monthText: ledgerUtil.monthLabel(older),
        hasMore: false, statsCollapsed: false, streamScrollTop: 0, days: page.buildBlocks(),
      });
      page.currentStreamTop = 0;
      page.streamHeight = 400;
      page.streamMoved = true;
      page.collapseAtPx = 80;
      page.expandAtPx = 36;
      return page;
    };

    // 跑一次"上拉 prepend"，返回闭环结果与结束时的布局
    const runPrepend = async function (model) {
      const calls = [];
      state.handler = streamHandler(calls);
      const page = buildPage();
      stubLedgerLayout(model);
      // 每次"补一下"之后改布局：① 只剩一次就长满（抬头卡分两帧）；② 每次都漂（量不准）
      const origApply = page.applyStreamTop;
      page.applyStreamTop = function (next) {
        const result = origApply.call(page, next);
        if (Number(model.settleAfterCorrections) > 0) {
          model.settleAfterCorrections = Number(model.settleAfterCorrections) - 1;
          if (model.settleAfterCorrections === 0 && model.streamTopSettled !== undefined) {
            model.streamTop = Number(model.streamTopSettled);
          }
        }
        if (model.driftPerCorrection) model.streamTop = Number(model.streamTop || 0) + Number(model.driftPerCorrection);
        return result;
      };
      trackLedgerScroll(page, model, {
        onDays: function () {
          model.seps = model.sepsAfter;
          model.days = model.daysAfter;
          if (model.streamTopAfter !== undefined) model.streamTop = model.streamTopAfter;
        },
      });
      let loop = null;
      const pending = page.onStreamTop();
      if (pending && typeof pending.then === 'function') pending.then(function (value) { loop = value; });
      await pumpDeferred(function () { return loop !== null; });
      if (loop === null) {
        loop = await Promise.race([
          pending, new Promise(function (r) { setImmediate(function () { r(null); }); }),
        ]);
      }
      delete global.wx.createSelectorQuery;
      return { loop: loop, model: model, calls: calls.join(' ') };
    };

    // ① X 实测那一场景：抬头卡换月长高 +92.3px（374.2→466.5）、9 月分隔行在屏幕 427.2
    const modelA = {
      streamTop: 374.2, scrollTop: 0, placeholder: 0,
      seps: [{ offset: 53, month: older }], days: [{ offset: 200 }],
      sepsAfter: [{ offset: 0, month: newer }, { offset: 313, month: older }],
      daysAfter: [{ offset: 100 }, { offset: 413 }],
      // 抬头卡换月后长高 +92.3px，但**补一下之后**才长满 → 第一轮量到的是旧高度，逼出第二轮
      streamTopSettled: 466.5, settleAfterCorrections: 1,
    };
    const anchorTopA = modelA.streamTop + modelA.seps[0].offset; // 427.2
    const a = await runPrepend(modelA);
    const finalTopA = modelA.streamTop + modelA.seps[1].offset + modelA.placeholder - modelA.scrollTop;

    // ② 量不准（每次都漂 30px）→ 补满 2 次也收不住：必须 ok=false 且**如实**回报差值
    const modelB = {
      streamTop: 300, scrollTop: 0, placeholder: 0, driftPerCorrection: 30,
      seps: [{ offset: 0, month: older }], days: [{ offset: 80 }],
      sepsAfter: [{ offset: 0, month: newer }, { offset: 200, month: older }],
      daysAfter: [{ offset: 80 }, { offset: 280 }],
    };
    const b = await runPrepend(modelB);

    return {
      older: older, newer: newer,
      anchorTopA: anchorTopA, finalTopA: finalTopA, a: a,
      b: b,
    };
  },
  check: function (r) {
    const driftA = Math.abs(r.finalTopA - r.anchorTopA);
    return {
      pass:
        // ① 收敛：锚点前后屏幕 top 差 ≤ 1px；补了 2 次（≤2）；按"同一元素"找（原 0 号 + 新增 1 行 = 1 号）
        r.a.loop && r.a.loop.ok === true && r.a.loop.rounds === 2 &&
        Math.abs(r.a.loop.delta) <= 1 && driftA <= 1 &&
        r.a.loop.sel === '.ledger-month-sep' && r.a.loop.index === 1 &&
        // ② 不收敛：不硬凑 —— ok=false、补了 2 次就停、差值原样回报（30px > 4px 线）
        r.b.loop && r.b.loop.ok === false && r.b.loop.rounds === 2 &&
        Math.abs(r.b.loop.delta - 30) < 0.001,
      note: '① 抬头卡分帧长高 +92.3px（374.2→466.5）：锚点 9 月分隔行 ' + r.anchorTopA.toFixed(1) +
        ' → ' + r.finalTopA.toFixed(1) + '（差 ' + driftA.toFixed(1) + 'px）' +
        '，闭环=' + JSON.stringify(r.a.loop) + '，请求=' + r.a.calls +
        ' ｜ ② 每量一次漂 30px：闭环=' + JSON.stringify(r.b.loop) + '（如实回报，不硬凑）',
    };
  },
});

// ================= 第 20 轮（B20-1 ~ B20-4）=================
must('P-123', '第20轮 B20-1 抬头改版：大数字=本月/本年结余（切年取 balance）；三小项=本月收入/本月支出/待确认；折叠条与排行入口不动', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    state.app = { globalData: { role: 'finance', openid: 'finance-r20a' } };
    state.handler = function (name, data) {
      if (data.action === 'annualOverview') {
        return { result: { ok: true, data: { year: data.year, income: 5600, expense: 2100, balance: 3500, months: [], categoryBreakdown: [] } } };
      }
      if (data.action === 'overview') {
        return { result: { ok: true, data: { month: data.month, income: 570, expense: 70, balance: 500, pendingCount: 2, ranking: [{ label: '加油', amount: 340 }] } } };
      }
      return { result: { ok: true, data: { month: data.month, list: [], nextCursor: '', hasMore: false } } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    page.onLoad();
    await tick();
    await tick();
    const monthView = {
      scope: page.data.incomeScope,
      balance: page.data.overview.balanceText,
      income: page.data.overview.incomeText,
      expense: page.data.overview.expenseText,
      pending: page.data.overview.pendingText,
      ranking: page.data.overview.ranking.length,
    };
    page.onToggleIncomeScope();
    await tick();
    await tick();
    const yearView = {
      scope: page.data.incomeScope,
      balance: page.data.annualBalanceText,
      income: page.data.annualIncomeText,
      // 切年只换大数字：三小项仍是"本月"口径（不能被年度数字污染）
      expense: page.data.overview.expenseText,
      year: page.data.annualYear,
    };
    const metrics = wxml.slice(wxml.indexOf('<view class="jade-kpi-row'), wxml.indexOf('class="jade-pending-entry'));
    const foldAt = wxml.indexOf('class="jade-ledger-summary');
    const foldBar = foldAt === -1 ? '' : wxml.slice(foldAt, foldAt + 400);
    return {
      monthView: monthView,
      yearView: yearView,
      noScopeUi: wxml.indexOf("incomeScope === 'year' ? '本年结余'") === -1 &&
        wxml.indexOf('切换为本年结余') === -1,
      staticCards: metrics.indexOf('>收入<') !== -1 && metrics.indexOf('>支出<') !== -1 &&
        metrics.indexOf('>结余<') !== -1 && metrics.indexOf('overview.incomeText') !== -1 &&
        metrics.indexOf('overview.expenseText') !== -1 && metrics.indexOf('overview.balanceText') !== -1,
      // R3 第 3 项：折叠摘要条（本月结余 / 入 出 待）整块退场
      collapsedBar: wxml.indexOf('class="jade-ledger-summary') === -1 &&
        wxml.indexOf('本月结余') === -1 && foldBar === '',
      rankEntry: wxml.indexOf('bindtap="onOpenPending"') !== -1 &&
        wxml.indexOf('aria-label="查看年度统计图"') === -1 && wxml.indexOf('bindtap="onToggleRankBy"') === -1,
      jsHandler: require('fs').readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.js'), 'utf8')
        .indexOf('onToggleIncomeScope()') !== -1,
    };
  },
  check: function (r) {
    return {
      pass:
        r.monthView.scope === 'month' && r.monthView.balance === '500' && r.monthView.income === '570' &&
        r.monthView.expense === '70' && r.monthView.pending === '2' && r.monthView.ranking === 1 &&
        r.yearView.scope === 'year' && r.yearView.balance === '¥3,500' && r.yearView.income === '5,600' &&
        r.yearView.expense === '70' && r.yearView.year === '2026' &&
        r.noScopeUi && r.staticCards && r.collapsedBar && r.rankEntry && r.jsHandler,
      note: '本月：结余=' + r.monthView.balance + ' 收/支/待=' + r.monthView.income + '/' + r.monthView.expense + '/' + r.monthView.pending +
        '（排行 ' + r.monthView.ranking + ' 行）｜ 本年：结余=' + r.yearView.balance + ' 收入=' + r.yearView.income +
        '（三小项仍是月：' + r.yearView.expense + '，年=' + r.yearView.year + '）' +
        ' ｜ 无年切换UI=' + r.noScopeUi + ' 静态三卡=' + r.staticCards +
        ' 折叠条已退场=' + r.collapsedBar + ' 分析入口已撤=' + r.rankEntry + ' JS能力=' + r.jsHandler,
    };
  },
});

must('P-124', 'R4 G03/04/06 12px muted轴居中、真实月，日≤4/万元换算', {
  run: function() {
 const y=r4Geometry('year'),m=r4Geometry('month'),t=y.log.texts.slice(3),d=m.log.texts.slice(3);
 return r4Result(t.length===6&&t.map(x=>x.text).join(',')==='2025/1,2月,3月,4月,5月,6月'
  &&t.every((x,i)=>x.font==='12px sans-serif'&&x.color===CONFIG.THEME.jade.muted&&x.align==='center'&&x.x===y.geom.slots[i].center)
  &&d.length===4&&y.log.texts[0].text==='0.04'&&m.log.texts[0].text==='400');
},
  check: function(r) { return r; },
});

must('P-125', '第20轮 B20-3 账面长按删账：弹窗带金额+用途、取消零请求；确认后调 remove 并重拉当月 + toast 已删除', {
  run: async function () {
    const path = require('path');
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const ledgerUtil = require(path.join(wxMock.ROOT, 'utils', 'ledger.js'));
    const calls = [];
    state.app = { globalData: { role: 'finance', openid: 'finance-r20c' } };
    state.handler = function (name, data) {
      calls.push(data.action + (data.action === 'remove' ? ':' + data.source + ':' + data.id : ''));
      if (data.action === 'remove') {
        return { result: { ok: true, data: { removed: true, source: data.source, id: data.id } } };
      }
      if (data.action === 'overview') {
        return { result: { ok: true, data: { month: data.month, income: 500, expense: 0, balance: 500, pendingCount: 0, ranking: [] } } };
      }
      return { result: { ok: true, data: { month: data.month, list: [], nextCursor: '', hasMore: false } } };
    };
    const month = '2026-10';
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    page.baseMonth = month;
    page.streamMonths = [month];
    page.monthCache = {};
    page.monthCache[month] = { month: month, income: 570, expense: 70, balance: 500, pendingCount: 0, ranking: [] };
    page.entries = [{
      id: 'm-1', source: 'ledger_entry', direction: 'expense', category_key: 'reimbursement',
      category_text: '报销', amount: 70, occurred_at: new Date('2026-10-05T04:00:00.000Z'),
      confirmed: true, deleted: false, store_name_snapshot: '未关联门店', remark: '',
    }];
    page.setData({
      month: month, baseMonth: month, monthText: ledgerUtil.monthLabel(month),
      hasMore: false, days: page.buildBlocks(),
    });

    // ① 取消：jade danger 确认层照出（带金额 + 用途），一个请求都不发
    page.__dialogAnswer = false;
    await page.onEntryLongPress({ currentTarget: { dataset: { id: 'm-1', source: 'ledger_entry' } } });
    const dlg = (page.__dialogs || [])[0] || {};
    const dlgText = String(dlg.title || '') + ' ' + String(dlg.subject || '') + ' ' + String(dlg.message || '');
    const cancel = {
      calls: calls.length,
      confirmText: dlg.confirmText || '',
      danger: dlg.danger === true,
      hasUse: dlgText.indexOf('报销') !== -1,
      hasAmount: dlgText.indexOf('−¥70') !== -1,
    };

    // ② 确认：remove → 重拉当月（overview + list）→ toast 已删除
    page.__dialogAnswer = true;
    await page.onEntryLongPress({ currentTarget: { dataset: { id: 'm-1', source: 'ledger_entry' } } });
    await tick();
    await tick();
    await tick();
    const removeCall = state.cloudCalls.filter(function (c) { return c.data.action === 'remove'; })[0] || { data: {} };
    return {
      cancel: cancel,
      calls: calls.join(' '),
      removePayload: JSON.stringify(removeCall.data),
      openidLeak: /openid/i.test(JSON.stringify(removeCall.data)),
      toast: page.data.jadeToastText === '已删除' && state.toasts.length === 0,
    };
  },
  check: function (r) {
    return {
      pass:
        r.cancel.calls === 0 && r.cancel.confirmText === '删除' && r.cancel.danger === true &&
        r.cancel.hasUse && r.cancel.hasAmount &&
        r.calls === 'remove:ledger_entry:m-1 overview list' &&
        r.removePayload.indexOf('"source":"ledger_entry"') !== -1 && r.removePayload.indexOf('"id":"m-1"') !== -1 &&
        r.openidLeak === false && r.toast === true,
      note: '取消：请求=' + r.cancel.calls + ' 确认键="' + r.cancel.confirmText + '" danger=' + r.cancel.danger + ' 文案含用途/金额=' +
        r.cancel.hasUse + '/' + r.cancel.hasAmount +
        ' ｜ 确认后调用链=' + r.calls + ' payload=' + r.removePayload +
        ' openid 泄漏=' + r.openidLeak + ' toast="' + r.toast + '"',
    };
  },
});

must('P-126', '第21轮 B21-1 完成浮层：组件只回抛 input/pick/cancel/confirm（不校验不发请求）；两页填写同源；校验前零请求、失败留浮层可重试', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };

    // ① 组件本体：input / pick / confirm / cancel 只回抛事件；submitting 期间确认 / 取消都不再触发
    const cfg = wxMock.loadComponent('components/complete-sheet/complete-sheet.js');
    const comp = wxMock.instantiateComponent(cfg, {
      visible: true, submitting: false,
      profile: [{ label: '客户', value: 'A店' }],
      fields: [{ key: 'amount', label: '本次加油量（升）', placeholder: '必填', type: 'digit', value: '' }],
      payOptions: [{ value: 'cash', label: '现金' }],
      rows: [{ label: '油量', value: '—' }],
    });
    const events = [];
    const payloads = [];
    comp.triggerEvent = function (name, detail) {
      events.push(name);
      payloads.push(name + ':' + JSON.stringify(detail || {}));
    };
    comp.onInput({ currentTarget: { dataset: { field: 'amount' } }, detail: { value: '180' } });
    comp.onPickPay({ currentTarget: { dataset: { value: 'cash' } } });
    comp.onConfirm();
    comp.onCancel();
    const eventsBeforeSubmitting = events.length;
    comp.setData({ submitting: true });
    comp.onConfirm();
    comp.onCancel();
    const eventsWhileSubmitting = events.length - eventsBeforeSubmitting;
    const componentCalls = state.cloudCalls.length;
    const compWxml = fs.readFileSync(path.join(wxMock.ROOT, 'components/complete-sheet/complete-sheet.wxml'), 'utf8');
    // T2 22：组件 = 页面内表单块（无遮罩/无内嵌按钮），只保留 input / pick 回抛。
    const componentWired = compWxml.indexOf('complete-sheet__mask') === -1 &&
      compWxml.indexOf('complete-sheet__card') !== -1 &&
      compWxml.indexOf('实际发生') !== -1 && compWxml.indexOf('收款方式') !== -1 &&
      compWxml.indexOf('bindinput="onInput"') !== -1 &&
      compWxml.indexOf('bindtap="onPickPay"') !== -1 &&
      compWxml.indexOf('取消') === -1 && compWxml.indexOf('确认完成并记账') === -1;

    // ② 列表页：点完成 = 开浮层（零请求）→ 取消（零请求）→ 再开 → 填写 → 确认失败（留浮层）→ 重试成功（收浮层）
    let mode = 'ok';
    const seen = [];
    state.app = { globalData: { role: 'staff', openid: 'staff-r20' } };
    state.handler = function (name, data) {
      if (data.action === 'list') {
        return {
          result: {
            ok: true,
            data: { list: [{ _id: 'r1', amount: 100, status: 'accepted', contact_name: 'A店', created_at: 1, status_logs: [] }], scope: 'all' },
          },
        };
      }
      seen.push({ name: name, data: data });
      if (mode === 'fail') return { result: { ok: false, code: 'INTERNAL', message: '服务异常，请稍后重试' } };
      return { result: { ok: true, data: { recordId: 'rec1', requestId: data.requestId, requestStatus: 'done' } } };
    };
    const listPage = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    // R2：loadList 的后台 stats 是独立 Promise。等原方法真实完成后才切详情 handler，
    // 不改 shared mock 时钟、不丢弃意外写请求，也不把生产 loadList 改成阻塞统计。
    let listStats;
    const originalLoadStats = listPage.loadStats;
    listPage.loadStats = function () { listStats = originalLoadStats.apply(this, arguments); return listStats; };
    await listPage.loadList();
    await listStats;
    const listBoundary = { statsStarted: !!listStats, statsDone: listPage.statsFetching === false,
      actions: state.cloudCalls.map(function (c) { return c.name + ':' + c.data.action; }).join(',') };
    const listCallsBefore = seen.length;
    listPage.onComplete({ currentTarget: { dataset: { id: 'r1', name: 'A店' } } });
    const listUrl = state.redirects[state.redirects.length - 1] || '';
    const listOpenNoCall = seen.length === listCallsBefore;

    // ③ 详情页：同一组输入 → 同一份摘要（两页同源）；开浮层零请求、确认后收浮层
    const seenDetail = [];
    const detailBoundary = [];
    state.app = { globalData: { role: 'staff', openid: 'staff-r20' } };
    state.handler = function (name, data) {
      detailBoundary.push(name + ':' + data.action);
      if (data.action === 'list' && data.requestId) {
        return {
          result: {
            ok: true,
            data: {
              request: {
                _id: 'r1', contact_name: 'A店', amount: 100, status: 'accepted',
                status_logs: [], created_at: 1, updated_at: 1,
                paid_amount: 300, debt_amount: 200, remark: '货已到',
              },
            },
          },
        };
      }
      if (data.action === 'detailV2') {
        return detailV2Reply({
          _id: 'r1', contact_name: 'A店', amount: 100, status: 'accepted',
          status_logs: [], created_at: 1, updated_at: 1,
          paid_amount: 300, debt_amount: 200, remark: '货已到',
        }, { canComplete: true });
      }
      seenDetail.push({ name: name, data: data });
      if (mode === 'fail') return { result: { ok: false, code: 'INTERNAL', message: '服务异常，请稍后重试' } };
      return { result: { ok: true, data: { recordId: 'rec2' } } };
    };
    const detailPage = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/detail.js'));
    detailPage.onLoad({ id: 'r1', mode: 'complete' });
    await tick();
    detailPage.onSheetInput({ detail: { field: 'amount', value: '180' } });
    detailPage.onSheetInput({ detail: { field: 'receivable', value: '500' } });
    detailPage.onSheetInput({ detail: { field: 'paid', value: '300' } });
    detailPage.onSheetPickPay({ detail: { value: 'transfer' } });
    const detailRows = (detailPage.data.sheetSummary || []).map(function (row) { return row.label + '=' + row.value; }).join('|');
    const backAtOpen = state.back;
    mode = 'fail';
    await detailPage.onCompleteSheetConfirm();
    const detailFail = {
      mode: detailPage.data.mode,
      // R3：失败提示走 jade toast（系统 toast 不再出现）
      toast: detailPage.data.jadeToastText,
      systemToasts: state.toasts.length,
      calls: seenDetail.length,
      back: state.back - backAtOpen,
    };
    mode = 'ok';
    await detailPage.onCompleteSheetConfirm();
    await tick();
    wxMock.flushDeferred(); // 跑掉完成成功后的 redirectTo(300ms)
    const detailOk = {
      calls: seenDetail.length,
      action: (seenDetail[0] || { data: {} }).data.action || '',
      back: state.back - backAtOpen,
      redirect: state.redirects.at(-1) || '',
    };

    return {
      events: events.join(','),
      eventsWhileSubmitting: eventsWhileSubmitting,
      componentCalls: componentCalls,
      listBoundary: listBoundary,
      detailBoundary: detailBoundary.join(','),
      payloads: payloads.join(' | '),
      componentWired: componentWired,
      detailRows: detailRows,
      listUrl: listUrl,
      listOpenNoCall: listOpenNoCall,
      detailFail: detailFail,
      detailOk: detailOk,
    };
  },
  check: function (r) {
    const expectRows = '应收=¥500|实收=¥300|券=¥0|本单欠款=¥200';
    return {
      pass:
        r.events === 'input,pick,confirm,cancel' && r.eventsWhileSubmitting === 0 && r.componentWired && r.componentCalls === 0 &&
        r.listBoundary.statsStarted && r.listBoundary.statsDone && r.listBoundary.actions === 'oilRequest:list,oilRequest:stats' &&
        r.detailBoundary === 'oilRequest:detailV2,oilRecord:completeV2,oilRecord:completeV2' &&
        r.payloads.indexOf('input:{"field":"amount","value":"180"}') !== -1 &&
        r.payloads.indexOf('pick:{"value":"cash"}') !== -1 &&
        r.detailRows === expectRows &&
        r.listUrl === '/pages/staff/requests/detail?id=r1&mode=complete' && r.listOpenNoCall === true &&
        r.detailFail.mode === 'complete' && r.detailFail.toast === '服务异常，请稍后重试' &&
        r.detailFail.systemToasts === 0 &&
        r.detailFail.calls === 1 && r.detailFail.back === 0 &&
        r.detailOk.calls === 2 && r.detailOk.action === 'completeV2' &&
        r.detailOk.back === 0 && r.detailOk.redirect === '/pages/staff/requests/detail?id=r1',
      note: '组件事件=' + r.events + '（提交中不再触发）结构齐=' + r.componentWired +
        ' 回抛=' + r.payloads +
        ' ｜ 全页摘要=' + r.detailRows +
        ' ｜ 列表入口=' + r.listUrl + '/零写请求=' + r.listOpenNoCall +
        ' ｜ 失败留页=' + JSON.stringify(r.detailFail) + ' 重试成功=' + JSON.stringify(r.detailOk) +
        ' ｜ 请求边界=' + JSON.stringify(r.listBoundary) + '/' + r.detailBoundary,
    };
  },
});

must('P-127', '第20轮 B20-4 返回键：栈深=1 不渲染、栈深>1 渲染（canBack 由 getCurrentPages 判，组件级规则）', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const src = fs.readFileSync(path.join(wxMock.ROOT, 'components/top-nav/top-nav.js'), 'utf8');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'components/top-nav/top-nav.wxml'), 'utf8');
    const cfg = wxMock.loadComponent('components/top-nav/top-nav.js');
    state.pageStackLength = 1;
    const alone = wxMock.instantiateComponent(cfg, { title: '订单', showBack: true });
    alone.attached();
    const aloneBack = alone.data.canBack;
    state.pageStackLength = 3;
    const pushed = wxMock.instantiateComponent(cfg, { title: '订单', showBack: true });
    pushed.attached();
    const pushedBack = pushed.data.canBack;
    return {
      aloneBack: aloneBack,
      pushedBack: pushedBack,
      condition: wxml.indexOf('wx:if="{{showBack && canBack}}"') !== -1,
      usesStack: src.indexOf('getCurrentPages().length') !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.aloneBack === false && r.pushedBack === true && r.condition === true && r.usesStack === true,
      note: '栈深=1 → canBack=' + r.aloneBack + '；栈深=3 → canBack=' + r.pushedBack +
        ' WXML 条件=' + r.condition + ' 判据=getCurrentPages()=' + r.usesStack,
    };
  },
});

must('P-128', '第21轮 B21-2 订单行长按终止：finance 弹确认（带客户+状态、确认键「终止」）、取消零请求、确认后调用+刷新+toast；staff 长按不响应', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const seen = [];
    state.handler = function (name, data) {
      // R6-D2：进页面会顺带取一次全量 stats —— 本用例只数"终止"链路的写请求
      if (data.action === 'stats') {
        return { result: { ok: true, data: { pending: 0, accepted: 1, booked: 0, pendingConfirm: 0 } } };
      }
      if (data.action === 'list') {
        return {
          result: {
            ok: true,
            data: {
              list: [{ _id: 'r1', amount: 100, status: 'accepted', contact_name: 'A店', created_at: 1, status_logs: [] }],
              scope: 'all',
            },
          },
        };
      }
      seen.push(data);
      return { result: { ok: true, data: { request: {} } } };
    };

    // ① staff：长按**不响应**（零弹窗、零请求 —— 真拦截在云函数）
    trustedV2App('staff', 'staff-r21');
    let page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    page.onShow();
    const staffCan = page.data.canTerminate;
    page.onOrderLongPress({ currentTarget: { dataset: { id: 'r1', name: 'A店', status: '进行中' } } });
    await tick();
    const staff = { dialogs: (page.__dialogs || []).length, modal: state.modalCount, calls: seen.length };

    // ② finance：长按 → danger 确认层（客户名·当前状态）→ 取消 → 零请求
    trustedV2App('finance', 'finance-r21');
    page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    page.onShow();
    await page.loadList();
    await tick();
    const financeCan = page.data.canTerminate;
    page.__dialogAnswer = false;
    await page.onOrderLongPress({ currentTarget: { dataset: { id: 'r1', name: 'A店', status: '进行中' } } });
    const dlg = (page.__dialogs || [])[0] || {};
    const subject = String(dlg.subject || '');
    const cancel = {
      calls: seen.length,
      confirmText: dlg.confirmText || '',
      danger: dlg.danger === true,
      title: dlg.title || '',
      hasName: subject.indexOf('A店') !== -1,
      hasStatus: subject.indexOf('进行中') !== -1,
    };

    // ③ finance：确认 → updateStatus terminated（带作废说明）→ 重拉列表 + toast「已终止」
    page.__dialogAnswer = true;
    await page.onOrderLongPress({ currentTarget: { dataset: { id: 'r1', name: 'A店', status: '进行中' } } });
    await tick();
    const sent = seen[0] || {};
    const result = {
      staffCan: staffCan,
      financeCan: financeCan,
      staff: staff,
      cancel: cancel,
      sent: sent.action + '|' + sent.requestId + '|' + sent.status + '|' + (sent.note || ''),
      calls: seen.length,
      toast: page.data.jadeToastText === '已终止' && state.toasts.length === 0,
    };
    restoreTrustedV2App();
    return result;
  },
  check: function (r) {
    return {
      pass:
        r.staffCan === false && r.financeCan === true &&
        r.staff.modal === 0 && r.staff.dialogs === 0 && r.staff.calls === 0 &&
        r.cancel.calls === 0 && r.cancel.danger === true && r.cancel.title === '确认终止订单？' &&
        r.cancel.confirmText === '确认终止订单' && r.cancel.hasName && r.cancel.hasStatus &&
        r.sent === 'updateStatus|r1|terminated|管理端终止（作废）' && r.calls === 1 &&
        r.toast === true,
      note: 'staff 可终止=' + r.staffCan + '（长按：确认层 ' + r.staff.dialogs + '/系统弹窗 ' + r.staff.modal + ' / 请求 ' + r.staff.calls + '）' +
        ' finance 可终止=' + r.financeCan +
        ' ｜ 取消：请求=' + r.cancel.calls + ' danger=' + r.cancel.danger + ' 标题="' + r.cancel.title + '" 确认键="' + r.cancel.confirmText + '" 对象含客户/状态=' +
        r.cancel.hasName + '/' + r.cancel.hasStatus +
        ' ｜ 确认：' + r.sent + '（共 ' + r.calls + ' 条请求）toast="' + r.toast + '"',
    };
  },
});

must('P-129', '第21轮 B21-3 往下跳空月：触底跳过 overview 全 0 的月份、不出现空月分隔行，直接落到再上一个有数据的月', {
  run: async function () {
    const fx = streamFixture();
    const empty = fx.months[1]; // 上一个月：空月
    const older = fx.months[2]; // 再上一个月：有数据
    const calls = [];
    const rowOf = function (month) {
      return {
        id: 'row-' + month, source: 'ledger_entry', direction: 'income', amount: 100,
        occurred_at: new Date(month + '-05T04:00:00.000Z'), confirmed: true,
      };
    };
    state.handler = function (name, data) {
      calls.push(data.action + ':' + data.month);
      if (data.action === 'overview') {
        const isEmpty = data.month === empty;
        return {
          result: {
            ok: true,
            data: {
              month: data.month,
              income: isEmpty ? 0 : Number(data.month.slice(5)) * 100,
              expense: isEmpty ? 0 : Number(data.month.slice(5)) * 10,
              balance: 0, pendingCount: 0, ranking: [],
            },
          },
        };
      }
      return {
        result: {
          ok: true,
          data: {
            month: data.month, nextCursor: '', hasMore: false,
            list: data.month === empty ? [] : [rowOf(data.month)],
          },
        },
      };
    };
    state.app = { globalData: { role: 'finance', openid: 'finance-r21' } };
    const page = streamPage(fx, calls);
    await page.appendPreviousMonth();
    const seps = page.data.days.filter(function (row) { return row.type === 'month'; })
      .map(function (row) { return row.month; });
    return {
      now: fx.now,
      empty: empty,
      older: older,
      months: page.streamMonths.join(','),
      seps: seps.join(','),
      hasEmptySep: seps.indexOf(empty) !== -1,
      asked: calls.join(' '),
      endText: page.data.endText,
      days: page.data.days.length,
    };
  },
  check: function (r) {
    const askedEmpty = r.asked.indexOf('overview:' + r.empty) !== -1 && r.asked.indexOf('list:' + r.empty) !== -1;
    const askedOlder = r.asked.indexOf('overview:' + r.older) !== -1;
    return {
      pass:
        askedEmpty && askedOlder &&
        r.months === r.now + ',' + r.older &&
        r.seps.split(',').length === 2 && r.hasEmptySep === false &&
        // 第 22 轮 B2：地板放宽到 2026-01 后，落点 2026-08 **不再是地板** → 尾文案为空
        // （地板文案由 P-112 / P-138 守）
        r.endText === '',
      note: '空月=' + r.empty + ' 从 ' + r.now + ' 直落 ' + r.older + ' 已加载月=' + r.months + ' 分隔行=' + r.seps +
        '（含空月=' + r.hasEmptySep + '）请求=' + r.asked +
        ' 块=' + r.days + ' 尾文案="' + r.endText + '"',
    };
  },
});

must('P-130', '第21轮 B21-3 往上跳空月：prepend 跳过空月落到有数据的月；顺序（新→旧）不变', {
  run: async function () {
    const fx = streamFixture();
    const head = fx.months[2];  // 列表头：now-2
    const empty = fx.months[1]; // now-1：空月
    const newest = fx.now;      // now：有数据
    const calls = [];
    state.handler = function (name, data) {
      calls.push(data.action + ':' + data.month);
      if (data.action === 'overview') {
        const isEmpty = data.month === empty;
        return {
          result: {
            ok: true,
            data: {
              month: data.month,
              income: isEmpty ? 0 : Number(data.month.slice(5)) * 100,
              expense: isEmpty ? 0 : Number(data.month.slice(5)) * 10,
              balance: 0, pendingCount: 0, ranking: [],
            },
          },
        };
      }
      return {
        result: {
          ok: true,
          data: {
            month: data.month, nextCursor: '', hasMore: false,
            list: [{
              id: 'row-' + data.month, source: 'ledger_entry', direction: 'income', amount: 100,
              occurred_at: new Date(data.month + '-05T04:00:00.000Z'), confirmed: true,
            }],
          },
        },
      };
    };
    state.app = { globalData: { role: 'finance', openid: 'finance-r21' } };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    page.baseMonth = head;
    page.streamMonths = [head];
    page.monthCache = {};
    page.monthCache[head] = { month: head, income: 100, expense: 10, balance: 90, pendingCount: 0, ranking: [] };
    page.entries = [{
      id: 'row-' + head, source: 'ledger_entry', direction: 'income', amount: 100,
      occurred_at: new Date(head + '-05T04:00:00.000Z'), confirmed: true,
    }];
    page.setData({
      month: head, baseMonth: head, monthText: fx.ledgerUtil.monthLabel(head),
      hasMore: false, days: page.buildBlocks(),
    });
    await page.prependNextMonth();
    const seps = page.data.days.filter(function (row) { return row.type === 'month'; })
      .map(function (row) { return row.month; });
    return {
      head: head, empty: empty, newest: newest,
      months: page.streamMonths.join(','),
      seps: seps.join(','),
      hasEmptySep: seps.indexOf(empty) !== -1,
      asked: calls.join(' '),
      calls: calls.length,
    };
  },
  check: function (r) {
    const askedEmpty = r.asked.indexOf('overview:' + r.empty) !== -1 && r.asked.indexOf('list:' + r.empty) !== -1;
    const askedNewest = r.asked.indexOf('overview:' + r.newest) !== -1 && r.asked.indexOf('list:' + r.newest) !== -1;
    return {
      pass:
        askedEmpty && askedNewest &&
        r.months === r.newest + ',' + r.head &&
        r.seps === r.newest + ',' + r.head && r.hasEmptySep === false &&
        r.calls === 4,
      note: '空月=' + r.empty + ' 已加载月=' + r.months + ' 分隔行=' + r.seps +
        '（含空月=' + r.hasEmptySep + '）请求=' + r.asked +
        '（4 次 = 空月 2 + 落点 2；锚定口径由 P-121/P-122 原样守着）',
    };
  },
});

must('P-131', '第21轮 B21-3 空月判定按 overview（有账但被筛空 → 不许跳）+ 连取上限 12 个月（不谎报地板）', {
  run: async function () {
    const fx = streamFixture();
    const now = fx.now;
    const filtered = fx.months[1]; // 上一个月：overview 有账（900），但当前筛选下列表为空
    const calls = [];
    state.handler = function (name, data) {
      calls.push(data.action + ':' + data.month);
      if (data.action === 'overview') {
        const hasData = data.month === filtered;
        return {
          result: {
            ok: true,
            data: {
              month: data.month,
              income: hasData ? 900 : Number(data.month.slice(5)) * 100,
              expense: 0, balance: 0, pendingCount: 0, ranking: [],
            },
          },
        };
      }
      return {
        result: {
          ok: true,
          data: {
            month: data.month, nextCursor: '', hasMore: false,
            list: data.month === filtered ? [] : [],
          },
        },
      };
    };
    state.app = { globalData: { role: 'finance', openid: 'finance-r21' } };
    const page = streamPage(fx, calls);
    await page.appendPreviousMonth();
    const seps = page.data.days.filter(function (row) { return row.type === 'month'; })
      .map(function (row) { return row.month; });
    const filteredRendered = seps.indexOf(filtered) !== -1;
    const filteredSummary = (page.data.days.filter(function (row) {
      return row.type === 'month' && row.month === filtered;
    })[0] || {}).summaryText || '';

    // 连取上限：尾巴月放到很远的未来、往后全是空月 → 单次最多连取 12 个月就停（不谎报地板）
    const capCalls = [];
    state.handler = function (name, data) {
      capCalls.push(data.action + ':' + data.month);
      if (data.action === 'overview') {
        return { result: { ok: true, data: { month: data.month, income: 0, expense: 0, balance: 0, pendingCount: 0, ranking: [] } } };
      }
      return { result: { ok: true, data: { month: data.month, nextCursor: '', hasMore: false, list: [] } } };
    };
    const capPage = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    capPage.baseMonth = '2031-12';
    capPage.streamMonths = ['2031-12'];
    capPage.monthCache = { '2031-12': { month: '2031-12', income: 1, expense: 0, pendingCount: 0, balance: 1, ranking: [] } };
    capPage.entries = [];
    capPage.setData({ month: '2031-12', baseMonth: '2031-12', monthText: '2031年12月', hasMore: false, days: capPage.buildBlocks() });
    await capPage.appendPreviousMonth();
    const firstWalk = capCalls.filter(function (a) { return a.indexOf('overview:') === 0; })
      .map(function (a) { return a.slice('overview:'.length); });
    const afterFirst = capCalls.length;
    // 再触底一次：续扫游标让它**接着往下 12 个月**，不是原地重走
    await capPage.appendPreviousMonth();
    const secondWalk = capCalls.slice(afterFirst)
      .filter(function (a) { return a.indexOf('overview:') === 0; })
      .map(function (a) { return a.slice('overview:'.length); });
    const overlap = firstWalk.filter(function (m) { return secondWalk.indexOf(m) !== -1; });
    return {
      now: now, filtered: filtered, older: fx.months[2],
      filteredRendered: filteredRendered, filteredSummary: filteredSummary,
      months: page.streamMonths.join(','),
      seps: seps.join(','),
      asked: calls.join(' '),
      partACalls: calls.length,
      capFirstMonths: firstWalk.length,
      capSecondMonths: secondWalk.length,
      capOverlap: overlap.length,
      capCalls: capCalls.length,
      capEndText: capPage.data.endText,
      capMonthsKept: capPage.streamMonths.join(','),
      walkMax: CONFIG.ledger.emptyMonthWalkMax,
    };
  },
  check: function (r) {
    return {
      pass:
        // ① overview 有数据（900）→ **不许跳**：链路就停在这个月，绝不去取更旧的月
        r.months === r.now + ',' + r.filtered && r.partACalls === 2 &&
        r.asked.indexOf('overview:' + r.filtered) !== -1 &&
        r.asked.indexOf('overview:' + r.older) === -1 &&
        // 该月在当前筛选下没有任何行可渲染 → 不出现它的分隔行（这是筛选的自然结果，不是"跳空月"）
        r.filteredRendered === false && r.filteredSummary === '' && r.seps === r.now &&
        // ② 连取上限 = 12：每次触发只扫 12 个月（12 overview + 12 list）、没有 append、也不谎报地板；
        //    再触底一次**续扫**下 12 个月（两段不重叠）—— 不会超过 12 个空月就卡死在原地
        r.walkMax === 12 && r.capFirstMonths === 12 && r.capSecondMonths === 12 && r.capOverlap === 0 &&
        r.capCalls === 48 &&
        r.capEndText === '' && r.capMonthsKept === '2031-12',
      note: '有账被筛空=' + r.filtered + '：链路停在它（已加载月=' + r.months + '，请求=' + r.partACalls +
        ' 次、没去取 ' + r.older + '）｜ 分隔行=' + r.seps + '（该月没有行 → 无分隔行）' +
        ' ｜ 连取上限=' + r.walkMax + '：两次触底各扫 ' + r.capFirstMonths + '/' + r.capSecondMonths +
        ' 个月（重叠 ' + r.capOverlap + '）共 ' + r.capCalls + ' 次请求尾文案="' + r.capEndText +
        '" 已加载月=' + r.capMonthsKept,
    };
  },
});

must('P-132', '第21轮 B21-3 预取同规则跳空月：prefetchStreamTail 跳过空月落到有数据的月，append 直接吃这份缓存（不重复发）', {
  run: async function () {
    const fx = streamFixture();
    const now = fx.now;
    const empty = fx.months[1]; // 空月
    const older = fx.months[2]; // 有数据（预取落点）
    const calls = [];
    state.handler = function (name, data) {
      calls.push(data.action + ':' + data.month);
      if (data.action === 'overview') {
        const isEmpty = data.month === empty;
        return {
          result: {
            ok: true,
            data: {
              month: data.month,
              income: isEmpty ? 0 : Number(data.month.slice(5)) * 100,
              expense: isEmpty ? 0 : Number(data.month.slice(5)) * 10,
              balance: 0, pendingCount: 0, ranking: [],
            },
          },
        };
      }
      return {
        result: {
          ok: true,
          data: {
            month: data.month, nextCursor: '', hasMore: false,
            list: data.month === empty ? [] : [{
              id: 'row-' + data.month, source: 'ledger_entry', direction: 'income', amount: 100,
              occurred_at: new Date(data.month + '-05T04:00:00.000Z'), confirmed: true,
            }],
          },
        },
      };
    };
    state.app = { globalData: { role: 'finance', openid: 'finance-r21' } };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    page.baseMonth = now;
    page.streamMonths = [now];
    page.monthCache = {};
    page.monthCache[now] = { month: now, income: 1000, expense: 100, balance: 900, pendingCount: 0, ranking: [] };
    page.entries = [{
      id: 'row-' + now, source: 'ledger_entry', direction: 'income', amount: 100,
      occurred_at: new Date(now + '-05T04:00:00.000Z'), confirmed: true,
    }];
    page.setData({
      month: now, baseMonth: now, monthText: fx.ledgerUtil.monthLabel(now),
      hasMore: false, days: page.buildBlocks(),
    });

    await page.prefetchStreamTail();
    const afterPrefetch = calls.length;
    const cached = page.streamPrefetch || {};
    const cacheKey = cached.key || '';
    const cacheMonth = cached.overviewRaw ? cached.overviewRaw.month : '';

    await page.appendPreviousMonth();
    return {
      now: now, empty: empty, older: older,
      prefetchCalls: calls.slice(0, afterPrefetch).join(' '),
      afterPrefetch: afterPrefetch,
      cacheMonth: cacheMonth,
      cacheKeyHasOlder: cacheKey.indexOf(older) !== -1,
      appendedMonths: page.streamMonths.join(','),
      appendAdded: calls.length - afterPrefetch,
      appendCalls: calls.slice(afterPrefetch).join(' '),
    };
  },
  check: function (r) {
    const prefetchTouchedEmpty = r.prefetchCalls.indexOf('overview:' + r.empty) !== -1 &&
      r.prefetchCalls.indexOf('list:' + r.empty) !== -1;
    const prefetchTouchedOlder = r.prefetchCalls.indexOf('overview:' + r.older) !== -1 &&
      r.prefetchCalls.indexOf('list:' + r.older) !== -1;
    return {
      pass:
        // ① 预取按同一规则：先问空月（09），再落到有数据的 08 —— 缓存 key / 数据都指向 08
        r.afterPrefetch === 4 && prefetchTouchedEmpty && prefetchTouchedOlder &&
        r.cacheMonth === r.older && r.cacheKeyHasOlder === true &&
        // ② append 复用缓存：只再问一次空月（2 次请求），落点月**不重复发**（命中 30s 缓存）
        r.appendAdded === 2 && r.appendCalls === 'overview:' + r.empty + ' list:' + r.empty &&
        r.appendedMonths === r.now + ',' + r.older,
      note: '预取请求=' + r.prefetchCalls + ' → 缓存落点=' + r.cacheMonth + '（key 含 ' + r.older + '=' + r.cacheKeyHasOlder + '）' +
        ' ｜ append 额外请求=' + r.appendAdded + '（' + r.appendCalls + '）已加载月=' + r.appendedMonths,
    };
  },
});

must('P-133', '第23轮 B23-3：代理码解析 —— 认纯码 / `c=` / `?scene=c%3D…` / `?c=`；旧门店码与 `?t=&s=` 一律忽略；启动只暂存不写库', {
  run: function () {
    const path = require('path');
    const inv = require(path.join(wxMock.ROOT, 'utils', 'invite.js'));
    const parsed = {
      plain: inv.parseAgentCode('ZZZZZZ'),
      lower: inv.parseAgentCode('zzzzzz'),
      scene: inv.parseAgentCode('pages/index/index?scene=c%3DZZZZZZ'),
      sceneRaw: inv.parseAgentCode('c=ZZZZZZ'),
      link: inv.parseAgentCode('https://example.com/join?c=zzzzzz'),
      customText: inv.parseAgentCode('代理码 ZZZZZZ'),
      oldScene: inv.parseAgentCode('t_leicheng__s_a1'),
      oldSceneTail: inv.parseAgentCode('t_leicheng__s_a1&x'),
      badShort: inv.parseAgentCode('ZZZ'),
      badLong: inv.parseAgentCode('ZZZZZZZ'),
      tokenQuery: JSON.stringify(inv.inviteFromLaunch({ query: { c: 'zzzzzz', referralToken: 'tok_A-1' } })),
      badToken: JSON.stringify(inv.inviteFromLaunch({ query: { c: 'zzzzzz', referralToken: 'bad token!' } })),
      sceneSales: JSON.stringify(inv.inviteFromLaunch({ query: { scene: 'c%3DZZZZZZ%26s%3Dv1AbCdEfGhIjKlMnOp' } })),
    };
    // app.onLaunch：小程序码走 query.scene（URL 编码一层，必须 decodeURIComponent）；旧 t/s 不认
    const appPath = path.join(wxMock.ROOT, 'app.js');
    delete require.cache[require.resolve(appPath)];
    require(appPath);
    const appCfg = state.appConfig;
    state.app = { globalData: {} };
    appCfg.onLaunch({ query: { scene: 'c%3DZZZZZZ' } });
    const storedNew = JSON.stringify(state.storage['agent_code'] || null);
    const globalNew = state.app.globalData.agentCode || '';
    state.storage = {};
    state.app = { globalData: {} };
    appCfg.onLaunch({ query: { scene: 'c%3DZZZZZZ%26s%3Dv1AbCdEfGhIjKlMnOp' } });
    const storedSales = JSON.stringify(state.storage['agent_code'] || null);
    const globalSales = JSON.stringify(state.app.globalData.inviteReferral || null);
    state.storage = {};
    state.app = { globalData: {} };
    appCfg.onLaunch({ query: { t: 'leicheng', s: 'a1', scene: 't_leicheng__s_a1' } });
    const storedOld = state.storage['agent_code'] || null;
    const globalOld = state.app.globalData.agentCode || '';
    return {
      parsed: parsed,
      launches: {
        newScene: JSON.stringify(inv.inviteFromLaunch({ query: { scene: 'c%3DZZZZZZ' } })),
        sceneSales: JSON.stringify(inv.inviteFromLaunch({ query: { scene: 'c%3DZZZZZZ%26s%3Dv1AbCdEfGhIjKlMnOp' } })),
        newQuery: JSON.stringify(inv.inviteFromLaunch({ query: { c: 'zzzzzz' } })),
        oldStore: JSON.stringify(inv.inviteFromLaunch({ query: { t: 'leicheng', s: 'a1' } })),
        oldScene: JSON.stringify(inv.inviteFromLaunch({ query: { scene: 't_leicheng__s_a1' } })),
      },
      storedNew: storedNew, globalNew: globalNew, storedSales: storedSales, globalSales: globalSales,
      storedOld: String(storedOld), globalOld: globalOld,
      cloudCalls: state.cloudCalls.length,
    };
  },
  check: function (r) {
    const parseJson = function (s) { try { return JSON.parse(s); } catch (e) { return null; } };
    const newQuery = parseJson(r.launches.newQuery);
    const stored = parseJson(r.storedNew);
    const tokenQuery = parseJson(r.parsed.tokenQuery);
    const badToken = parseJson(r.parsed.badToken);
    const sceneSales = parseJson(r.launches.sceneSales);
    const storedSales = parseJson(r.storedSales);
    const globalSales = parseJson(r.globalSales);
    return {
      pass:
        r.parsed.plain === 'ZZZZZZ' && r.parsed.lower === 'ZZZZZZ' &&
        r.parsed.scene === 'ZZZZZZ' && r.parsed.sceneRaw === 'ZZZZZZ' &&
        r.parsed.link === 'ZZZZZZ' && r.parsed.customText === 'ZZZZZZ' &&
        r.parsed.oldScene === '' && r.parsed.oldSceneTail === '' &&
        r.parsed.badShort === '' && r.parsed.badLong === '' &&
        r.launches.newScene === '{"code":"ZZZZZZ"}' &&
        newQuery && newQuery.code === 'ZZZZZZ' && !Object.prototype.hasOwnProperty.call(newQuery, 'referralToken') &&
        tokenQuery && tokenQuery.code === 'ZZZZZZ' && tokenQuery.referralToken === 'tok_A-1' &&
        badToken && !Object.prototype.hasOwnProperty.call(badToken, 'referralToken') &&
        sceneSales && sceneSales.code === 'ZZZZZZ' && sceneSales.salesRef === 'v1AbCdEfGhIjKlMnOp' &&
        storedSales && storedSales.code === 'ZZZZZZ' && storedSales.salesRef === 'v1AbCdEfGhIjKlMnOp' &&
        globalSales && globalSales.code === 'ZZZZZZ' && globalSales.salesRef === 'v1AbCdEfGhIjKlMnOp' &&
        r.launches.oldStore === 'null' && r.launches.oldScene === 'null' &&
        stored && stored.code === 'ZZZZZZ' && !stored.referralToken && r.globalNew === 'ZZZZZZ' &&
        r.storedOld === 'null' && r.globalOld === '' && r.cloudCalls === 0,
      note: '解析=' + JSON.stringify(r.parsed) + ' 启动=' + JSON.stringify(r.launches) +
        ' 暂存=' + r.storedNew + '/' + r.globalNew + ' 旧码未存=' + (r.storedOld === 'null' && r.globalOld === '') +
        ' 启动零云调用=' + (r.cloudCalls === 0),
    };
  },
});

must('P-134', 'R4 实际绑定页：解析只读、归属回显、过期给原因并保码；输入不写归属', {
  run: async function () {
    const f = a02Fixture('user', true); await f.auth();
    require('../../utils/invite').saveInvite({ code: 'ZZZZZZ' });
    const page = await f.page('pages/account/bind/bind.js');
    try {
      const valid = { input: page.data.codeInput, checked: page.data.resolved.checked, tenant: page.data.resolved.tenantName,
        draftReady: page.data.draftReady, shop: page.data.savedShopName, calls: f.actions() };
      const beforeExpired = f.actions().length;
      f.resolve = code => ({ valid: false, reason: 'EXPIRED', code, tenantId: '', tenantName: '' });
      page.onCodeInput({ detail: { value: 'expire' } }); await a05Tick();
      const savedDraft = () => ({ ready: page.data.draftReady, shop: page.data.savedShopName, address: page.data.savedAddress, phone: page.data.savedContactPhone });
      const autoExpired = { input: page.data.codeInput, error: page.data.errorMessage, draft: savedDraft() };
      await page.onConfirm(); // invalid/expired explicit confirmation must still not write.
      const expired = { input: page.data.codeInput, valid: page.data.resolved.valid, reason: page.data.resolved.reason,
        error: page.data.errorMessage, calls: f.actions().slice(beforeExpired) };
      const confirmedDraft = savedDraft();
      f.resolve = code => ({ valid: true, reason: '', code, tenantId: 'leicheng', tenantName: '莆田' });
      const beforeShort = f.actions().length;
      page.onCodeInput({ detail: { value: 'zzz' } }); await a05Tick();
      const shortCalls = f.actions().length - beforeShort;
      page.onCodeInput({ detail: { value: 'zzzzzz' } }); await a05Tick();
      const fullCalls = f.actions().slice(beforeShort);
      const beforeUnknown = f.actions().length;
      f.resolve = code => ({ valid: false, reason: 'UNTRUSTED_SERVER_TEXT', message: 'UNTRUSTED_SERVER_TEXT', code });
      page.onCodeInput({ detail: { value: 'BAD001' } }); await a05Tick();
      const unknownAuto = page.data.errorMessage; await page.onConfirm();
      const unknown = { input: page.data.codeInput, automatic: unknownAuto, confirmed: page.data.errorMessage, calls: f.actions().slice(beforeUnknown), draft: savedDraft() };
      const beforeNetwork = f.actions().length;
      f.resolve = () => { throw Object.assign(Error('NETWORK_UNAVAILABLE'), { code: 'NETWORK_ERROR' }); };
      page.onCodeInput({ detail: { value: 'NET001' } }); await a05Tick();
      const networkAuto = page.data.errorMessage; await page.onConfirm();
      const network = { input: page.data.codeInput, automatic: networkAuto, confirmed: page.data.errorMessage, calls: f.actions().slice(beforeNetwork), draft: savedDraft() };
      const wxml = require('fs').readFileSync(require('path').join(wxMock.ROOT, 'pages/account/bind/bind.wxml'), 'utf8');
      return { valid, expired, autoExpired, confirmedDraft, unknown, network, shortCalls, fullCalls, all: f.actions(),
        binds: state.cloudCalls.filter(c => /^bind(?:V2)?$/.test(c.data.action)).length,
        line: wxml.includes('resolved.tenantName'), confirm: wxml.includes('bindtap="onConfirm"') && wxml.includes("'确认绑定'") && !wxml.includes('确认注册并绑定'),
        noOldHint: !wxml.includes('邀请码无效') && !wxml.includes('onPick') };
    } finally { page.onUnload(); f.cleanup(); }
  },
  check: function (r) {
    const prelude = 'authAccount:loginOrRegister,authAccount:enableDeviceResume,authAccount:resumeDevice,authAccount:refreshContext,authAccount:getOnboarding,agentCode:resolve';
    return { pass: r.valid.input === 'ZZZZZZ' && r.valid.checked && r.valid.tenant === '莆田' && r.valid.draftReady && r.valid.shop === '已存门店' &&
      r.valid.calls.join(',') === prelude && r.expired.input === 'EXPIRE' && r.expired.valid === false && r.expired.reason === 'EXPIRED' &&
      r.expired.error.indexOf('已过期') !== -1 && r.expired.calls.join(',') === 'agentCode:resolve,agentCode:resolve' &&
      r.shortCalls === 0 && r.fullCalls.join(',') === 'agentCode:resolve' && r.binds === 0 && r.line && r.confirm && r.noOldHint &&
      r.autoExpired.input === 'EXPIRE' && r.autoExpired.error.includes('已过期') &&
      JSON.stringify(r.autoExpired.draft) === JSON.stringify({ ready: true, shop: '已存门店', address: '已存地址', phone: '' }) &&
      JSON.stringify(r.confirmedDraft) === JSON.stringify(r.autoExpired.draft) &&
      r.unknown.input === 'BAD001' && r.unknown.automatic === '这个码现在不能用，请核对后重填' && r.unknown.confirmed === r.unknown.automatic &&
      r.unknown.calls.join(',') === 'agentCode:resolve,agentCode:resolve' && JSON.stringify(r.unknown.draft) === JSON.stringify(r.autoExpired.draft) &&
      r.network.input === 'NET001' && r.network.automatic.includes('核对失败') && r.network.confirmed === r.network.automatic &&
      r.network.calls.join(',') === 'agentCode:resolve,agentCode:resolve' && JSON.stringify(r.network.draft) === JSON.stringify(r.autoExpired.draft),
      note: JSON.stringify(r) };
  },
});

must('P-135', '第23轮 §三：选店页入口已撤 —— app.json 不再挂 store 页、页面层没有一处跳它；store 文件保留并标废弃', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const appJson = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'app.json'), 'utf8'));
    const routeHasStore = (appJson.pages || []).indexOf('pages/user/store/store') !== -1;

    // 扫 pages 目录里还有没有跳 store 页的入口（store 自己的文件不算入口；宁严勿松）
    const hits = [];
    const walk = function (dir) {
      fs.readdirSync(dir, { withFileTypes: true }).forEach(function (entry) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) { walk(full); return; }
        if (!/\.(js|wxml|json)$/.test(entry.name)) return;
        const rel = path.relative(wxMock.ROOT, full).split(path.sep).join('/');
        if (rel.indexOf('pages/user/store/') === 0) return; // 文件本身保留
        const text = fs.readFileSync(full, 'utf8');
        if (text.indexOf('/pages/user/store/store') !== -1) hits.push(rel);
      });
    };
    walk(path.join(wxMock.ROOT, 'pages'));

    const regJs = fs.readFileSync(path.join(wxMock.ROOT, 'pages/register/register.js'), 'utf8');
    const storeJs = fs.readFileSync(path.join(wxMock.ROOT, 'pages/user/store/store.js'), 'utf8');
    const storeWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/user/store/store.wxml'), 'utf8');
    return {
      routeHasStore: routeHasStore,
      hits: hits.join(','),
      regCallsStores: regJs.indexOf('listStores') !== -1 || regJs.indexOf('pickStore') !== -1,
      storeKept: storeJs.indexOf('第 23 轮起废弃') !== -1,
      storeWxmlKept: storeWxml.indexOf('第 23 轮起**废弃**') !== -1,
    };
  },
  check: function (r) {
    return {
      pass:
        r.routeHasStore === false && r.hits === '' && r.regCallsStores === false &&
        r.storeKept === true && r.storeWxmlKept === true,
      note: 'app.json 挂 store=' + r.routeHasStore + ' 页面层跳它=' + (r.hits || '无') +
        ' 注册页碰 listStores/pickStore=' + r.regCallsStores +
        ' 文件保留标废弃=' + r.storeKept + '/' + r.storeWxmlKept,
    };
  },
});

must('P-136', '第24轮 B24-2.1：管理端"改归属（门店）"入口已撤 —— 页面无 setStore/listStores 调用链；云函数两个动作保留不动', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/users/users.js'), 'utf8');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/users/users.wxml'), 'utf8');
    const loginJs = fs.readFileSync(path.join(wxMock.ROOT, 'cloudfunctions/login/index.js'), 'utf8');
    const userListJs = fs.readFileSync(path.join(wxMock.ROOT, 'cloudfunctions/userList/index.js'), 'utf8');
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/users/users.js'));
    return {
      pageSetStore: js.indexOf('setStore') !== -1 || wxml.indexOf('onChangeStore') !== -1,
      pageListStores: js.indexOf('listStores') !== -1 || js.indexOf('loadStores') !== -1,
      pageStoresData: Object.prototype.hasOwnProperty.call(page.data, 'stores'),
      oldButton: wxml.indexOf('>改归属<') === -1 ? false : true,
      cloudSetStore: userListJs.indexOf("action === 'setStore'") !== -1,
      cloudListStores: loginJs.indexOf("action === 'listStores'") !== -1,
    };
  },
  check: function (r) {
    return {
      pass:
        r.pageSetStore === false && r.pageListStores === false && r.pageStoresData === false &&
        r.oldButton === false && r.cloudSetStore === true && r.cloudListStores === true,
      note: '页面 setStore=' + r.pageSetStore + ' 页面 listStores/loadStores=' + r.pageListStores +
        ' data.stores=' + r.pageStoresData + ' 旧按钮=' + r.oldButton +
        ' 云函数 setStore/listStores 保留=' + r.cloudSetStore + '/' + r.cloudListStores,
    };
  },
});

must('P-137', '客户可转为员工岗位（职位为技术人员/业务员/财务）；员工详情可改回客户', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const usersWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/users/users.wxml'), 'utf8');
    const detailWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/user-detail/user-detail.wxml'), 'utf8');
    const staffJs = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/staff-detail/staff-detail.js'), 'utf8');
    state.app = { globalData: { role: 'admin', openid: 'admin-x' } };
    state.handler = function (name, data) {
      if (name === 'userList' && data.action === 'detail') {
        return { result: { ok: true, data: { user: { nick_name: '老李', role: 'user', is_active: true, phone_masked: '', store_name: '', created_at: 1, total_debt: 0, debt_settled_total: 0, debt_unlock_until: 0, isSelf: false }, recent: [] } } };
      }
      if (name === 'userList' && data.action === 'setRole') return { result: { ok: true, data: { role: data.role, memberId: 'role-member', changed: true } } };
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
    page.setData({ id: 'doc_u1' });
    await page.loadDetail();

    // ① 开弹层：零请求、零原生弹窗；当前 user 不在可选经营岗位中
    const before = state.cloudCalls.length;
    page.onOpenRoleSheet();
    const opened = { show: page.data.roleSheetShow, pick: page.data.roleSheetPick, calls: state.cloudCalls.length - before, modals: state.modalCount };

    // ② 取消（遮罩）→ 关掉、零请求
    page.onRoleSheetClose();
    const closed = { show: page.data.roleSheetShow, calls: state.cloudCalls.length - before };

    // ③ 重开 → 选财务 → 保存 → setRole
    page.onOpenRoleSheet();
    page.onRolePick({ currentTarget: { dataset: { value: 'finance' } } });
    await page.onRoleSave();
    const sent = (state.cloudCalls.filter(function (c) { return c.data.action === 'setRole'; })[0] || { data: {} }).data;
    return {
      opened: opened, closed: closed,
      sent: JSON.stringify(sent), toast: page.data.jadeToastText || '',
      redirect: (state.navCalls.filter(function (c) { return c.type === 'redirectTo'; }).slice(-1)[0] || {}).url || '',
      systemToasts: state.toasts.length,
      sheetAfter: page.data.roleSheetShow,
      labels: (page.data.roleOptions || []).map(function (r) { return r.label; }).join(','),
      values: (page.data.roleOptions || []).map(function (r) { return r.value; }).join(','),
      noNative: state.actionSheetCount === 0,
      usersInlined: usersWxml.indexOf('onChangeRole') === -1 && usersWxml.indexOf('sheet-mask') === -1,
      usersDbltap: usersWxml.indexOf('bind:dbltap="onUserDblTap"') !== -1,
      detailSheet: detailWxml.indexOf('class="sheet-mask"') !== -1 &&
        detailWxml.indexOf('bindtap="onRoleSave"') !== -1 && detailWxml.indexOf('sheet__row--on') !== -1 &&
        detailWxml.indexOf('仍保留同一账号和历史账务') !== -1,
      staffLoading: staffJs.indexOf("this.jadeLoading(action === 'setEmployeeRoleV2' ? '保存中' : '处理中')") !== -1 &&
        staffJs.indexOf('this.jadeLoadingHide()') !== -1,
      staffOptions: staffJs.indexOf("{ value: 'user', label: '客户' }") !== -1 &&
        staffJs.indexOf("{ value: 'staff', label: '技术人员' }") !== -1 &&
        staffJs.indexOf("patch.newRole === 'user'") !== -1 &&
        staffJs.indexOf('/pages/admin/customer-list/customer-list') !== -1,
      adminOnly: usersWxml.indexOf('state="forbidden"') !== -1 &&
        usersWxml.indexOf('bind:action="onStateAction"') !== -1 &&
        (function () {
          const usersJs = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/users/users.js'), 'utf8');
          // X 迁移（A03-D2）：manager 守卫由精确串改 guardManager()，行为等价且覆盖 finance。
          return usersJs.indexOf("roleOf('admin') === CONFIG.ROLE.ADMIN") !== -1 ||
            (usersJs.indexOf('guardManager()') !== -1 && usersJs.indexOf('CONFIG.ROLE.FINANCE') !== -1);
        })(),
    };
  },
  check: function (r) {
    return {
      pass:
        r.opened.show === true && r.opened.pick === '' && r.opened.calls === 0 && r.opened.modals === 0 &&
        r.closed.show === false && r.closed.calls === 0 &&
        r.sent === '{"action":"setRole","userId":"doc_u1","role":"finance"}' && r.toast === '已改岗位' &&
        r.redirect.indexOf('/pages/admin/staff-detail/staff-detail?employeeRef=') === 0 &&
        r.systemToasts === 0 &&
        r.sheetAfter === false &&
        r.labels === '技术人员,业务员,财务' && r.values === 'staff,sales,finance' &&
        r.noNative === true && r.usersInlined === true && r.usersDbltap === true &&
        r.detailSheet === true && r.staffOptions === true && r.staffLoading === true && r.adminOnly === true,
      note: '开弹层=' + JSON.stringify(r.opened) + ' 取消=' + JSON.stringify(r.closed) +
        ' 保存=' + r.sent + ' toast=' + r.toast + ' 弹层关闭=' + r.sheetAfter +
        ' ｜ 3 岗位=' + r.labels + '（' + r.values + '）跳员工详情=' + r.redirect + ' 零原生弹窗=' + r.noNative +
        ' 员工详情可改客户=' + r.staffOptions + ' 保存加载圈=' + r.staffLoading + ' 用户页已收编=' + r.usersInlined + ' 双击接线=' + r.usersDbltap +
        ' 详情弹层=' + r.detailSheet,
    };
  },
});

must('P-138', '第22轮 B2：地板放宽到 2026-01 —— 空月连扫到 2026-01 停手、绝不请求 2025-12，尾文案「已到最早可查月份」', {
  run: async function () {
    const ledgerUtil = require(require('path').join(wxMock.ROOT, 'utils', 'ledger.js'));
    const calls = [];
    state.handler = function (name, data) {
      calls.push(data.action + ':' + data.month);
      if (data.action === 'overview') {
        return { result: { ok: true, data: { month: data.month, income: 0, expense: 0, balance: 0, pendingCount: 0, ranking: [] } } };
      }
      return { result: { ok: true, data: { month: data.month, nextCursor: '', hasMore: false, list: [] } } };
    };
    state.app = { globalData: { role: 'finance', openid: 'finance-r22b' } };
    const tail = '2026-08';
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    page.baseMonth = tail;
    page.streamMonths = [tail];
    page.monthCache = {};
    page.monthCache[tail] = { month: tail, income: 100, expense: 0, balance: 100, pendingCount: 0, ranking: [] };
    page.entries = [{
      id: 'row-' + tail, source: 'ledger_entry', direction: 'income', amount: 100,
      occurred_at: new Date(tail + '-05T04:00:00.000Z'), confirmed: true,
    }];
    page.setData({ month: tail, baseMonth: tail, monthText: ledgerUtil.monthLabel(tail), hasMore: false, days: page.buildBlocks() });

    await page.appendPreviousMonth();
    const asked = calls.join(' ');
    return {
      floor: CONFIG.ledger.earliestMonth,
      endText: page.data.endText,
      touchedFloor: asked.indexOf('overview:2026-01') !== -1 && asked.indexOf('list:2026-01') !== -1,
      touchedBelow: asked.indexOf('2025-12') !== -1,
      months: page.streamMonths.join(','),
      walkMonths: calls.filter(function (a) { return a.indexOf('overview:') === 0; }).length,
      blocks: page.data.days.length,
    };
  },
  check: function (r) {
    return {
      pass:
        r.floor === '2026-01' && r.touchedFloor === true && r.touchedBelow === false &&
        r.endText === '已到最早可查月份' && r.months === '2026-08' && r.walkMonths === 7 && r.blocks === 2,
      note: '地板=' + r.floor + ' 扫到 2026-01=' + r.touchedFloor + ' 碰到 2025-12=' + r.touchedBelow +
        ' 尾文案="' + r.endText + '" 已加载月=' + r.months + '（扫 ' + r.walkMonths + ' 个月，块=' + r.blocks + '）',
    };
  },
});

// ---------- 第 23 轮：代理码前端接线（码卡 / 扫码 / 换代理 / 契约）----------
must('P-139', '第24轮 B24-2.3：用户管理页代理码 = 一行入口 → 跳里页；本页不再调 status/image（数据只在里页取）', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/users/users.wxml'), 'utf8');
    const appJson = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'app.json'), 'utf8'));
    state.app = { globalData: { role: 'admin', openid: 'admin-x' } };
    state.handler = function (name, data) {
      if (name === 'userList' && data.action === 'list') return { result: { ok: true, data: { list: [], total: 0, page: 1, pageSize: 20 } } };
      if (name === 'userList' && data.action === 'summary') return { result: { ok: true, data: {} } };
      if (name === 'agentCode' && data.action === 'pendingChanges') return { result: { ok: true, data: { list: [] } } };
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/users/users.js'));
    page.onLoad();
    await tick();
    await tick();
    const agentCalls = state.cloudCalls.filter(function (c) {
      return c.name === 'agentCode' && (c.data.action === 'status' || c.data.action === 'image');
    }).length;
    page.onOpenAgentCode();
    const nav = state.navCalls[state.navCalls.length - 1] || {};
    return {
      agentCalls: agentCalls,
      dataAgentCode: Object.prototype.hasOwnProperty.call(page.data, 'agentCode'),
      nav: JSON.stringify(nav),
      entry: wxml.indexOf('data-part="agent-code-entry"') !== -1 &&
        wxml.indexOf('bindtap="onOpenAgentCode"') !== -1,
      decor: wxml.indexOf('icons.qr') === -1,
      route: (appJson.pages || []).indexOf('pages/admin/agent-code/agent-code') !== -1,
    };
  },
  check: function (r) {
    return {
      pass:
        r.agentCalls === 0 && r.dataAgentCode === false &&
        r.nav === '{"type":"navigateTo","url":"/pages/admin/agent-code/agent-code"}' &&
        r.entry === true && r.decor === true && r.route === true,
      note: '本页 status/image 调用=' + r.agentCalls + ' data.agentCode 还在=' + r.dataAgentCode +
        ' 跳转=' + r.nav + ' 入口行/图标=' + r.entry + ' 路由已注册=' + r.route,
    };
  },
});

must('P-140', 'R6：记录页代理码改为纯文字入口 → 跳里页；本页不再调 status/image、不渲染装饰图标', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/record/record.wxml'), 'utf8');
    state.app = { globalData: { role: 'staff', openid: 'staff-x' } };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/record/record.js'));
    page.onShow();
    const calls = state.cloudCalls.length;
    page.onOpenAgentCode();
    const nav = state.navCalls[state.navCalls.length - 1] || {};
    return {
      calls: calls,
      nav: JSON.stringify(nav),
      hook: wxml.indexOf('data-part="record-agent-code"') !== -1 &&
        wxml.indexOf('bindtap="onOpenAgentCode"') !== -1 &&
        wxml.indexOf('icons.qr') === -1 && wxml.indexOf('icons.tool') === -1 &&
        wxml.indexOf('jade-records__entry-icon') === -1,
    };
  },
  check: function (r) {
    return {
      pass:
        r.calls === 0 &&
        r.nav === '{"type":"navigateTo","url":"/pages/admin/agent-code/agent-code"}' &&
        r.hook === true,
      note: 'onShow 云调用=' + r.calls + ' 跳转=' + r.nav + ' 入口行/无装饰图标=' + r.hook,
    };
  },
});

must('P-141', '第23轮 B23-4：主页申请换代理 —— 输码/扫码只填码，提交才 requestChange；pending 文案与接受后的归属刷新', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/user/home/home.wxml'), 'utf8');
    const calls = [];
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    state.app = trustedApp('user', 'u1');
    state.handler = function (name, data) {
      calls.push(name + ':' + data.action);
      if (name === 'agentCode' && data.action === 'resolve') {
        return { result: { ok: true, data: { valid: true, reason: '', code: data.code, tenantId: 'yincheng', tenantName: '银城' } } };
      }
      if (name === 'agentCode' && data.action === 'requestChange') {
        return { result: { ok: true, data: { requested: true, toTenantId: 'yincheng', toTenantName: '银城' } } };
      }
      if (name === 'login' && data.action === 'login') {
        return { result: { ok: true, data: { openid: 'u1', role: 'user', isRegistered: true, profile: { _id: 'doc_u1' }, attribution: { tenantId: 'leicheng', tenantName: '莆田' } } } };
      }
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/user/home/home.js'));

    // ① 非法码：零请求
    page.setData({ 'changeForm.code': 'ZZ' });
    await page.onSubmitChange();
    const bad = { calls: calls.length, toast: state.toasts[state.toasts.length - 1] || '' };

    // ② 扫码：只自动填码并做只读核对，不发写请求
    state.scanResult = { path: 'pages/index/index?scene=c%3Dbbbbbb' };
    const beforeScan = calls.length;
    page.onScanChangeCode();
    await tick();
    const scanned = { code: page.data.changeForm.code,
      resolve: calls.slice(beforeScan).filter(function (c) { return c === 'agentCode:resolve'; }).length,
      writes: calls.slice(beforeScan).filter(function (c) { return c.indexOf('agentCode:') === 0 && c !== 'agentCode:resolve'; }).length,
      resolved: page.data.changeResolved.valid };

    // ③ 提交：requestChange（码统一大写），进 pending 文案
    await page.onSubmitChange();
    const sent = JSON.stringify((state.cloudCalls.filter(function (c) { return c.data.action === 'requestChange'; })[0] || { data: {} }).data);
    const submitted = { sent: sent, state: page.data.changeState, to: page.data.pendingToText, show: page.data.changeForm.show };

    // ④ 被接受后：onShow 的 refreshAttribution 看到新归属、pending 消失
    state.handler = function (name, data) {
      if (name === 'login' && data.action === 'login') {
        return { result: { ok: true, data: { openid: 'u1', role: 'user', isRegistered: true, profile: { _id: 'doc_u1' }, attribution: { tenantId: 'yincheng', tenantName: '银城' } } } };
      }
      return { result: { ok: true, data: {} } };
    };
    await page.refreshAttribution();
    const accepted = { tenant: page.data.tenantText, state: page.data.changeState };

    // ⑤ 还没被接受：归属不变，显示「等待 XX 代理接受」
    state.handler = function (name, data) {
      if (name === 'login' && data.action === 'login') {
        return { result: { ok: true, data: { openid: 'u1', role: 'user', isRegistered: true, profile: { _id: 'doc_u1', tenant_change_request: { status: 'pending', to_tenant_id: 'yincheng' } }, attribution: { tenantId: 'leicheng', tenantName: '莆田' } } } };
      }
      return { result: { ok: true, data: {} } };
    };
    await page.refreshAttribution();
    const pending = { tenant: page.data.tenantText, state: page.data.changeState, to: page.data.pendingToText };
    return {
      bad: bad, scanned: scanned, submitted: submitted, accepted: accepted, pending: pending,
      hook: wxml.indexOf('data-part="home-attribution"') !== -1 &&
        wxml.indexOf('等待 {{pendingToText}} 代理接受') !== -1 &&
        wxml.indexOf('bindtap="onScanChangeCode"') !== -1,
    };
  },
  check: function (r) {
    return {
      pass:
        r.bad.calls === 0 && r.bad.toast.indexOf('6 位代理码') !== -1 &&
        r.scanned.code === 'BBBBBB' && r.scanned.resolve === 1 && r.scanned.writes === 0 && r.scanned.resolved === true &&
        r.submitted.sent === '{"action":"requestChange","code":"BBBBBB"}' &&
        r.submitted.state === 'pending' && r.submitted.to === '银城' && r.submitted.show === false &&
        r.accepted.tenant === '银城' && r.accepted.state === '' &&
        r.pending.tenant === '莆田' && r.pending.state === 'pending' && r.pending.to === '目标代理' &&
        r.hook === true,
      note: '非法码=' + JSON.stringify(r.bad) + ' 扫码=' + JSON.stringify(r.scanned) +
        ' 提交=' + JSON.stringify(r.submitted) + ' 接受后=' + JSON.stringify(r.accepted) +
        ' pending=' + JSON.stringify(r.pending) + ' 钩子=' + r.hook,
    };
  },
});

must('P-142', '第23轮 B23-4：管理端换代理申请 —— 列出「昵称 · 来自 X」；接受/拒绝确认后走 acceptChange/rejectChange，取消零请求', {
  run: async function () {
    // 用完整 R2 管理身份，不以缺 tenant 的旧 fixture 绕过/放松 roleOf。
    idxWithResume();
    state.handler = idxChain('admin');
    await sessionState.ensureContext();
    const managerReady = navUtil.roleOf('') === 'admin' && state.app.globalData.auth.tenant.tenantId === 'leicheng';
    const calls = [];
    state.handler = function (name, data) {
      calls.push(name + ':' + data.action);
      if (name === 'agentCode' && data.action === 'pendingChanges') {
        return { result: { ok: true, data: { list: [{ id: 'doc_u1', nick: '老李', from: '莆田', code: 'BBBBBB' }] } } };
      }
      if (name === 'agentCode' && data.action === 'acceptChange') {
        return { result: { ok: true, data: { accepted: true, userId: data.userId } } };
      }
      if (name === 'agentCode' && data.action === 'rejectChange') {
        return { result: { ok: true, data: { rejected: true } } };
      }
      if (name === 'userList' && data.action === 'employeesV2') {
        return { result: { ok: true, data: { complete: true, items: [], total: 0, scopeVersion: 'sv-142', nextCursor: null } } };
      }
      throw new Error('P-142 unexpected request ' + name + ':' + data.action);
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/users/users.js'));
    const pendingReads = [];
    ['loadEmployees', 'loadPendingChanges'].forEach(function (method) {
      const original = page[method];
      page[method] = function () { const flight = original.apply(this, arguments); pendingReads.push(flight); return flight; };
    });
    const finishReads = async function () { await Promise.all(pendingReads.splice(0)); };
    await page.loadPendingChanges();
    await finishReads();
    const listed = page.data.pendingChanges.map(function (x) { return x.nick + '·' + x.from + '·' + x.code; }).join('|');

    // ① 拒绝但点"取消"（jade 确认层）：零请求
    page.__dialogAnswer = false;
    let before = calls.length;
    await page.onRejectChange({ currentTarget: { dataset: { id: 'doc_u1', nick: '老李' } } });
    await page.onAcceptChange({ currentTarget: { dataset: { id: 'doc_u1', nick: '老李' } } });
    const cancelled = calls.length - before;

    // ② 接受：确认后 acceptChange（userId），并刷新 pending + 列表
    page.__dialogAnswer = true;
    await page.onAcceptChange({ currentTarget: { dataset: { id: 'doc_u1', nick: '老李' } } });
    await finishReads();
    const acceptPayload = JSON.stringify((state.cloudCalls.filter(function (c) { return c.data.action === 'acceptChange'; })[0] || { data: {} }).data);
    const acceptDialog = (page.__dialogs[page.__dialogs.length - 1] || {});
    const acceptToast = page.data.jadeToastText || '';
    const acceptReloaded = calls.filter(function (c) { return c === 'agentCode:pendingChanges'; }).length;

    // ③ 拒绝：确认后 rejectChange
    page.__dialogAnswer = true;
    await page.onRejectChange({ currentTarget: { dataset: { id: 'doc_u1', nick: '老李' } } });
    await finishReads();
    const rejectPayload = JSON.stringify((state.cloudCalls.filter(function (c) { return c.data.action === 'rejectChange'; })[0] || { data: {} }).data);
    const rejectToast = page.data.jadeToastText || '';
    const rejectDialog = page.__dialogs[page.__dialogs.length - 1] || {};
    const writes = calls.filter(function (c) { return c === 'agentCode:acceptChange' || c === 'agentCode:rejectChange'; }).join(',');
    const employeesValid = page.data.employeesFailed === false && page.data.employeesLoading === false && page.data.employeesTotal === 0;
    const denied = [];
    for (const role of ['missingTenant', 'finance', 'staff', 'sales', 'user']) {
      state.app = role === 'missingTenant' ? { globalData: { role: 'admin', openid: 'admin-no-tenant' } } : trustedApp(role);
      const blocked = wxMock.instantiate(wxMock.loadPage('pages/admin/users/users.js'));
      blocked.setData({ isAdminRole: true }); // 即使页面旧标记为真，仍须按实时身份拒绝。
      const beforeDenied = state.cloudCalls.length, beforeDialogs = blocked.__dialogs.length;
      await blocked.onAcceptChange({ currentTarget: { dataset: { id: 'doc_u1', nick: '老李' } } });
      await blocked.onRejectChange({ currentTarget: { dataset: { id: 'doc_u1', nick: '老李' } } });
      const deniedCalls = state.cloudCalls.slice(beforeDenied);
      denied.push({ role: role, calls: deniedCalls.length, dialogs: blocked.__dialogs.length - beforeDialogs,
        writes: deniedCalls.filter(function (entry) { return entry.data && ['acceptChange', 'rejectChange'].includes(entry.data.action); }).length,
        names: deniedCalls.map(function (entry) { return entry.name + ':' + entry.data.action; }) });
    }
    return {
      listed: listed, cancelled: cancelled, acceptPayload: acceptPayload,
      acceptDialog: acceptDialog, acceptToast: acceptToast, acceptReloaded: acceptReloaded,
      rejectPayload: rejectPayload, rejectToast: rejectToast,
      rejectDialog: rejectDialog, managerReady: managerReady, writes: writes, employeesValid: employeesValid, denied: denied,
      modals: state.modalCount,
    };
  },
  check: function (r) {
    return {
      pass:
        r.managerReady && r.employeesValid && r.listed === '老李·莆田·BBBBBB' && r.cancelled === 0 &&
        r.writes === 'agentCode:acceptChange,agentCode:rejectChange' &&
        r.acceptPayload === '{"action":"acceptChange","userId":"doc_u1"}' &&
        String(r.acceptDialog.subject || '').indexOf('老李') !== -1 &&
        String(r.acceptDialog.message || '').indexOf('历史单据不动') !== -1 &&
        r.acceptToast === '已接受' && r.acceptReloaded >= 2 &&
        r.rejectPayload === '{"action":"rejectChange","userId":"doc_u1"}' && r.rejectToast === '已拒绝' &&
        String(r.rejectDialog.subject || '').indexOf('老李') !== -1 && String(r.rejectDialog.message || '').indexOf('归属不变') !== -1 &&
        r.denied.length === 5 && r.denied.every(function (x) { return x.writes === 0 && x.dialogs === 0; }) &&
        r.modals === 0,
      note: '列表=' + r.listed + ' 取消请求=' + r.cancelled + ' 接受=' + r.acceptPayload +
        '（jade 层含人=' + (String(r.acceptDialog.subject || '').indexOf('老李') !== -1) +
        ' toast=' + r.acceptToast + ' 重拉=' + r.acceptReloaded + ' 系统 modal=' + r.modals + '）' +
        ' 拒绝=' + r.rejectPayload + '（toast=' + r.rejectToast + '）' + ' 写序列=' + r.writes + ' 拒绝边界=' + JSON.stringify(r.denied),
    };
  },
});

must('P-143', 'R4 实际绑定页扫码只填码/解析；确认唯一写入口，失败保码同键重试，成功刷新才进入', {
  run: async function () {
    const f = a02Fixture('user', true), assert = f.assert; await f.auth();
    const page = await f.page('pages/account/bind/bind.js');
    try {
      assert(page.data.draftReady && page.data.savedShopName === '已存门店');
      const prelude = f.actions();
      state.scanResult = { path: 'pages/index/index?scene=c%3DZZZZZZ' };
      page.onScanCode(); await a05Tick();
      const afterScan = { input: page.data.codeInput, valid: page.data.resolved.valid, calls: f.actions().slice(prelude.length) };
      assert.deepStrictEqual(afterScan, { input: 'ZZZZZZ', valid: true, calls: ['agentCode:resolve'] });
      const beforeBad = f.actions().length;
      state.scanResult = { result: 'https://example.com/not-a-code' }; page.onScanCode(); await a05Tick();
      assert.strictEqual(f.actions().length, beforeBad); assert.strictEqual(page.data.codeInput, 'ZZZZZZ');
      assert(state.toasts.at(-1).includes('没认出代理码'));
      assert.strictEqual(state.cloudCalls.filter(c => /^bind(?:V2)?$/.test(c.data.action)).length, 0);
      assert.strictEqual(state.app.globalData.role, '');
      const payloads = [], success = f.bind;
      f.bind = d => { payloads.push(structuredClone(d)); throw Object.assign(Error('offline'), { code: 'NETWORK_ERROR' }); };
      await page.onConfirm();
      assert(page.data.pending && !page.data.binding && !page.data.bound && page.data.errorMessage);
      assert.strictEqual(page.data.codeInput, 'ZZZZZZ');
      const failed = { input: page.data.codeInput, pending: page.data.pending, calls: f.actions() };
      page.onCodeInput({ detail: { value: 'CHANGE' } }); assert.strictEqual(page.data.codeInput, 'ZZZZZZ');
      const beforePendingScan = state.scanCalls; page.onScanCode(); assert.strictEqual(state.scanCalls, beforePendingScan);
      assert.strictEqual(state.cloudCalls.filter(c => c.data.action === 'switchIdentity').length, 0);
      f.bind = d => { payloads.push(structuredClone(d)); return success(d); };
      await page.onConfirm();
      assert.deepStrictEqual(payloads[0], payloads[1], '失败只手动原键原载荷重试');
      assert.strictEqual(payloads[0].publicCode, 'ZZZZZZ'); assert.strictEqual(payloads[0].expectedBindingVersion, 1);
      assert.strictEqual(page.data.bound, true); assert.strictEqual(page.data.binding, false);
      assert.strictEqual(state.redirects.at(-1), '/pages/user/request/request');
      assert.strictEqual(state.app.globalData.role, 'user'); assert.strictEqual(state.app.globalData.attribution.tenantId, 'leicheng');
      assert.deepStrictEqual(f.actions(), ['authAccount:loginOrRegister', 'authAccount:enableDeviceResume', 'authAccount:resumeDevice', 'authAccount:refreshContext',
        'authAccount:getOnboarding', 'agentCode:resolve', 'agentCode:bindV2', 'agentCode:bindV2', 'authAccount:switchIdentity',
        'authAccount:resumeDevice', 'authAccount:resumeDevice']);
      return { pass: true, note: JSON.stringify({ prelude, afterScan, failed, retrySameKey: true, all: f.actions(), destination: state.redirects.at(-1) }) };
    } finally { page.onUnload(); f.cleanup(); }
  },
  check: function (r) { return r.__threw ? { pass: false, note: r.__threw } : r; },
});

must('P-144', '契约兼容与当前 agentCode 接线：bindV2 关联实际载荷，后台/未知动作拒绝，无 store 且路由完整', {
  run: function () {
    const fs = require('fs'), path = require('path'), assert = require('assert');
    const docs = fs.readFileSync(path.join(wxMock.ROOT, 'docs/10-tech-design.md'), 'utf8');
    const start = docs.indexOf('### 4.9'), next = docs.indexOf('\n### ', start + 5);
    const section = docs.slice(start, next === -1 ? start + 4000 : next);
    const allowed = ['resolve', 'bind', 'status', 'image', 'requestChange', 'pendingChanges', 'acceptChange', 'rejectChange'];
    const v2Allowed = ['referralCode', 'planStatus', 'bindV2'], backendOnly = ['issue', 'renew', 'disable', 'seed'];
    const required = ['resolve', 'bindV2', 'status', 'image', 'requestChange', 'pendingChanges', 'acceptChange', 'rejectChange'];

    // Local conservative lexical scan: literals/comments are tokens, not fake call sites.
    // Payload definitions must precede the call in the same/enclosing brace scope.
    function scan(text) {
      const re = /\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|===|!==|=>|\|\||&&|\?\?|==|!=|<=|>=|[^\s]/g;
      const t = [...text.matchAll(re)].filter(m => !m[0].startsWith('//') && !m[0].startsWith('/*')).map(m => ({ v: m[0], at: m.index }));
      const pair = new Map(), parents = [], braces = [], stack = [];
      t.forEach((x, i) => {
        parents[i] = braces.slice();
        if (['(', '[', '{'].includes(x.v)) { stack.push(i); if (x.v === '{') braces.push(i); }
        if ([')', ']', '}'].includes(x.v)) { const open = stack.pop(); pair.set(open, i); if (x.v === '}') braces.pop(); }
      });
      const literal = v => /^['"]/.test(v || '') ? v.slice(1, -1) : /^\d/.test(v || '') ? v : null;
      const ref = (a, b) => { const v = t.slice(a, b).map(x => x.v).join(''); return /^(?:[A-Za-z_$][\w$]*)(?:\.[A-Za-z_$][\w$]*)*$/.test(v) ? v : ''; };
      const definitions = [];
      function expressionEnd(a, limit) { let i = a; for (; i < limit; i++) { if ([';', ','].includes(t[i].v)) break; if (pair.has(i)) i = pair.get(i); } return i; }
      function action(a, b, at, depth) {
        if (depth > 8 || a >= b) return { action: '?unresolved' };
        if (t[a].v === '{' && pair.get(a) === b - 1) {
          for (let i = a + 1; i < b - 1; i++) {
            if ((t[i].v === 'action' || literal(t[i].v) === 'action') && t[i + 1] && t[i + 1].v === ':') {
              const v = t[i + 2] && literal(t[i + 2].v);
              return { action: v === null ? '?unresolved' : v, definitionOffset: t[a].at };
            }
            if (pair.has(i)) i = pair.get(i);
          }
          return { action: '?missing-action' };
        }
        const name = ref(a, b);
        if (name) {
          const d = definitions.slice().reverse().find(x => x.name === name && x.at < at && (x.scope === undefined || parents[at].includes(x.scope)));
          if (!d) return { action: '?unresolved', reference: name };
          return Object.assign(action(d.a, d.b, d.at, depth + 1), { reference: name });
        }
        // Frozen request objects may reuse the previous identical payload (x = x || {...}).
        for (let i = a; i < b; i++) {
          if (['||', '??'].includes(t[i].v) && ref(a, i)) {
            const assignment = definitions.find(d => d.at === at);
            if (!assignment || ref(a, i) !== assignment.name) return { action: '?unresolved' };
            return action(i + 1, b, at, depth + 1);
          }
          if (pair.has(i)) i = pair.get(i);
        }
        return { action: '?unresolved' };
      }
      const calls = [];
      t.forEach((x, i) => {
        if (x.v === '=') {
          let a = i - 1; while (a >= 2 && t[a - 1].v === '.') a -= 2;
          const name = ref(a, i), end = expressionEnd(i + 1, t.length);
          if (name) definitions.push({ name, a: i + 1, b: end, at: i, scope: parents[i].at(-1) });
        }
        if (x.v === 'call' && t[i + 1] && t[i + 1].v === '(' && t[i + 2] && literal(t[i + 2].v) === 'agentCode' && t[i + 3] && t[i + 3].v === ',') {
          const end = expressionEnd(i + 4, pair.get(i + 1));
          calls.push(Object.assign(action(i + 4, end, i, 0), { callOffset: x.at }));
        }
      });
      return calls;
    }
    const sources = [];
    function walk(dir) { fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (/\.js$/.test(e.name)) sources.push({ path: path.relative(wxMock.ROOT, full).split(path.sep).join('/'), text: fs.readFileSync(full, 'utf8') });
    }); }
    walk(path.join(wxMock.ROOT, 'pages'));
    function policy(calls) {
      const unique = [...new Set(calls.map(c => c.action))].sort();
      return { found: unique.join(','), unknown: unique.filter(a => !allowed.concat(v2Allowed).includes(a)).join(','),
        missingWiring: required.filter(a => !unique.includes(a)).join(','), backendCalled: unique.filter(a => backendOnly.includes(a)).join(',') };
    }
    const collect = list => list.flatMap(s => scan(s.text).map(c => Object.assign({ path: s.path }, c)));
    const linked = collect(sources), actual = policy(linked);
    const bind = sources.find(s => s.path === 'pages/account/bind/bind.js');
    const replaceBind = text => sources.map(s => s === bind ? Object.assign({}, s, { text }) : s);
    const probes = [];
    function probe(id, pass, value) { probes.push({ id, pass, actual: value }); }
    const real = scan(bind.text);
    probe('actual-bindV2-definition-and-call', real.some(c => c.action === 'bindV2' && c.reference && Number.isInteger(c.definitionOffset) && c.definitionOffset < c.callOffset), real);
    for (const bad of ['issue', 'unknownAction2']) {
      const text = bind.text.replace(/action:\s*(['"])bindV2\1/, "action: '" + bad + "'");
      assert.notStrictEqual(text, bind.text);
      const p = policy(collect(replaceBind(text)));
      probe('reject-' + bad, p.missingWiring.includes('bindV2') && p.unknown.includes(bad) && (bad !== 'issue' || p.backendCalled.includes('issue')), p);
    }
    const detached = bind.text.replace(/call\(\s*(['"])agentCode\1\s*,\s*this\._bindPayload\s*\)/, 'Promise.resolve({})');
    assert.notStrictEqual(detached, bind.text);
    const removed = policy(collect(replaceBind(detached)));
    probe('reject-definition-without-actual-call', removed.missingWiring.includes('bindV2'), removed);
    for (const [id, text, expected] of [
      ['numeric-suffix-inline', "call('agentCode', { action: 'bindV2' });", 'bindV2'],
      ['variable-payload', "const payload = { action: 'bindV2' }; call('agentCode', payload);", 'bindV2'],
      ['wrong-payload-reference', "const payload = { action: 'bindV2' }; call('agentCode', missing);", '?unresolved'],
      ['other-function-definition', "function a(){ const payload={action:'bindV2'}; } function b(){call('agentCode',payload);}", '?unresolved'],
      ['other-payload-not-hidden-by-fallback', "const unsafe={action:'issue'}; const payload=unsafe||{action:'bindV2'}; call('agentCode',payload);", '?unresolved'],
      ['numeric-action-is-unknown', "call('agentCode', { action: 123 });", '123'],
    ]) { const found = scan(text).map(c => c.action); probe(id, found.length === 1 && found[0] === expected, found); }
    probe('comments-and-string-are-not-calls', scan("// call('agentCode', {action:'issue'});\nconst text=\"call('agentCode', {action:'seed'})\";").length === 0, []);
    const appJson = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'app.json'), 'utf8'));
    return Object.assign(actual, { sectionFound: start !== -1 && allowed.every(a => section.includes(a)),
      backendOnlyDoc: backendOnly.every(a => section.includes(a)) && section.includes('不做页面'),
      routeHasStore: appJson.pages.includes('pages/user/store/store'),
      missingRoute: appJson.pages.filter(p => !fs.existsSync(path.join(wxMock.ROOT, p + '.js'))).length, probes, linked });
  },
  check: function (r) {
    return { pass: r.sectionFound === true && r.backendOnlyDoc === true && r.unknown === '' && r.backendCalled === '' && r.missingWiring === '' &&
      r.routeHasStore === false && r.missingRoute === 0 && r.probes.every(p => p.pass),
      note: '页面调用=' + r.found + ' 未知动作=' + (r.unknown || '无') + ' 缺接线=' + (r.missingWiring || '无') +
        ' 后台动作=' + (r.backendCalled || '无') + ' store=' + r.routeHasStore + ' 缺路由=' + r.missingRoute + ' 隔离=' + JSON.stringify(r.probes) };
  },
});

// ---------- 第 24 轮：用户管理 v2 / 代理码里页 / 待确认两处入口 ----------
must('P-145', 'V2.1：代理码里页 —— 明确刷新按钮＋下拉刷新复位；image 失败如实说明、公开码不轮换', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/agent-code/agent-code.wxml'), 'utf8');
    const json = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/agent-code/agent-code.json'), 'utf8'));
    state.app = { globalData: {} };
    sessionState.beginRuntime(state.app);
    const fixtureNow = Date.now();
    const fixtureContext = { accountId: 'admin-x', nextIdentity: 'owner', identity: 'owner', role: 'admin', routeState: 'ready',
      tenant: { tenantId: 'leicheng', memberId: null }, bindingVersion: 1, contextVersion: 1, contextToken: 'ctx-1',
      sessionExpiresAt: fixtureNow + 3600000, expiresAt: fixtureNow + 3600000, contextExpiresAt: fixtureNow + 300000 };
    sessionState.applyContext(Object.assign({}, fixtureContext, { sessionToken: 's-1' }));
    sessionState.updateSession({ openid: 'admin-x', role: 'admin', profile: { tenant_id: 'leicheng', is_active: true, deleted: false }, attribution: { tenantId: 'leicheng', tenantDisplayName: '磊城' } });
    state.handler = function (name, data) {
      if (name !== 'authAccount' || data.action !== 'refreshContext' || data.sessionToken !== 's-1') throw new Error('P-145 unexpected preparation action');
      const now = Date.now();
      return { result: { code: 0, data: Object.assign({}, fixtureContext, { serverNowMs: now,
        sessionExpiresAt: now + 3600000, expiresAt: now + 3600000, contextExpiresAt: now + 300000 }) } };
    };
    await sessionState.ensureContext();
    if (JSON.stringify(state.cloudCalls.map(c => c.name + ':' + c.data.action)) !== JSON.stringify(['authAccount:refreshContext'])) throw new Error('P-145 preparation must have no business writes or switchIdentity');
    let failImage = false;
    state.handler = function (name, data) {
      if (name === 'agentCode' && data.action === 'planStatus') {
        return { result: { code: 0, data: { code: { code: 'ZZZZZZ', infinite: true, expired: false, daysLeft: 0 },
          plan: { planCode: 'free', planName: '免费版', memberLimit: 10, activeMemberCount: 1, remaining: 9, periodEndAt: null } } } };
      }
      if (name === 'agentCode' && data.action === 'image') {
        return failImage
          ? { result: { ok: false, code: 'INTERNAL', message: '未发布' } }
          : { result: { ok: true, data: { code: 'ZZZZZZ', image: 'data:image/png;base64,QQQ' } } };
      }
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/agent-code/agent-code.js'));
    await page.onLoad();
    await tick();
    console.log('TRACE F1 P-145 loaded=' + JSON.stringify({ role: page.data.role, loading: page.data.loading, hasCode: !!page.data.agentCode, error: page.data.errorText, actions: state.cloudCalls.map(c => c.name + ':' + c.data.action) }));
    const shown = {
      code: page.data.agentCode.code, text: page.data.agentCode.expiresText,
      image: page.data.agentCodeImage, note: page.data.agentCodeNote,
    };
    // ① 明确刷新：image 失败 → 如实说明；公开码不变（不轮换）
    failImage = true;
    await page.onRefresh();
    await tick();
    const imageFail = { image: page.data.agentCodeImage, note: page.data.agentCodeNote, code: page.data.agentCode.code };
    // ② 下拉刷新（页面级兜底）：复位一次
    state.stopPullDownCalls = 0;
    state.handler = function () { return { result: { ok: false, code: 'FORBIDDEN', message: '没有权限执行该操作' } }; };
    await page.onPullDownRefresh();
    await tick();
    const failed = { image: page.data.agentCodeImage, note: page.data.agentCodeNote, stop: state.stopPullDownCalls };
    const completeActions = state.cloudCalls.map(c => c.name + ':' + c.data.action);
    const expectedActions = ['authAccount:refreshContext', 'agentCode:planStatus', 'agentCode:image',
      'agentCode:planStatus', 'agentCode:image', 'agentCode:planStatus'];
    if (JSON.stringify(completeActions) !== JSON.stringify(expectedActions)) throw new Error('P-145 unexpected complete action sequence: ' + JSON.stringify(completeActions));
    console.log('TRACE F1 P-145 actions=' + JSON.stringify(completeActions));
    return {
      shown: shown, imageFail: imageFail, failed: failed,
      hooks: wxml.indexOf('data-part="agent-code-page"') !== -1 &&
        wxml.indexOf('bindtap="onRefresh"') !== -1 && wxml.indexOf('bindtap="onPageTap"') === -1 &&
        wxml.indexOf('刷新只重新获取二维码，不改变公开代理码') !== -1 &&
        wxml.indexOf('agent-code-image') !== -1,
      jsonHooks: json.navigationStyle === 'custom' && json.enablePullDownRefresh === true &&
        !!(json.usingComponents && json.usingComponents['top-nav']),
    };
  },
  check: function (r) {
    return {
      pass:
        r.shown.code === 'ZZZZZZ' && r.shown.text === '无限期' &&
        r.shown.image === 'data:image/png;base64,QQQ' && r.shown.note === '' &&
        r.imageFail.note.indexOf('二维码暂不可用') !== -1 && r.imageFail.code === 'ZZZZZZ' &&
        r.failed.image === '' && r.failed.note.indexOf('当前没有可证明有效的二维码') !== -1 && r.failed.stop === 1 &&
        r.hooks === true && r.jsonHooks === true,
      note: '展示=' + JSON.stringify(r.shown) + ' 图失败=' + JSON.stringify(r.imageFail) +
        ' 下拉复位=' + r.failed.stop + ' WXML/JSON 钩子=' + r.hooks + '/' + r.jsonHooks,
    };
  },
});

must('P-146', 'T2 08/10 + R8：老板订单页 admin-only「核对」；单击→详情、done 长按→双版本冲账；操作按钮退出触摸组件', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/requests.wxml'), 'utf8');
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/requests.js'), 'utf8');
    trustedV2App('admin', 'admin-x');
    const record = {
      _id: 'req-9', status: 'done', confirmed: false, contact_name: 'A店', shop_address: 'A店地址',
      amount: 10, paid_amount: 100, debt_amount: 0, created_at: 1, version: 3,
    };
    state.handler = function (name, data) {
      if (name === 'oilRequest' && data.action === 'list') return { result: { ok: true, data: { list: [record] } } };
      if (name === 'oilRequest' && data.action === 'detailV2') {
        return { result: { code: 0, data: Object.assign({}, record, {
          orderId: 'req-9', version: 4, recordVersion: 2,
          capabilities: { canVoidCompleted: true, canTerminate: false },
        }) } };
      }
      if (name === 'oilRecord' && data.action === 'voidCompletedV2') {
        return { result: { code: 0, data: { orderStatus: 'terminated' } } };
      }
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    page.onLoad();
    page.onShow(); // isAdmin / canTerminate 在 onShow 里按真实角色算
    await tick();

    // ① T2 10：admin-only「核对」（requestId 走 userList.confirmRecord）；不是旧"确认入账"块
    const confirmEntry = wxml.indexOf('catchtap="onConfirmRecord"') !== -1 &&
      wxml.indexOf('item.canConfirm && isAdmin') !== -1 &&
      js.indexOf('confirmRecord') !== -1 && wxml.indexOf('>确认入账<') === -1;

    // ② R3：单击卡 → 详情（activate）
    page.onOrderTap({ currentTarget: { dataset: { id: 'req-9' } } });
    const nav = state.navCalls[state.navCalls.length - 1] || {};

    // ③ 长按 → detailV2 取双版本 → voidCompletedV2 原子冲账
    page.__dialogAnswer = true;
    await page.onOrderLongPress({ currentTarget: { dataset: { id: 'req-9', name: 'A店', status: '待确认' } } });
    await tick();
    const terminate = (state.cloudCalls.filter(function (c) { return c.data.action === 'voidCompletedV2'; })[0] || { data: {} }).data;

    // ④ 下拉刷新：再拉一次列表并复位
    const before = state.cloudCalls.filter(function (c) { return c.data.action === 'list'; }).length;
    page.onPullDownRefresh();
    await tick();
    const after = state.cloudCalls.filter(function (c) { return c.data.action === 'list'; }).length;
    const result = {
      confirmEntry: confirmEntry,
      nav: JSON.stringify(nav),
      terminate: terminate.action + '|' + terminate.orderId + '|' + terminate.expectedOrderVersion + '|' +
        terminate.expectedRecordVersion + '|' + terminate.note + '|' +
        (/^[A-Za-z0-9_-]{16,128}$/.test(String(terminate.clientRequestId || '')) ? 'KEY' : ''),
      refreshDelta: after - before,
      stopPullDown: state.stopPullDownCalls,
      hooks: wxml.indexOf('bind:activate="onOrderTap"') !== -1 &&
        wxml.indexOf('bind:longpress="onOrderLongPress"') !== -1 &&
        wxml.indexOf('data-tap-stop="{{true}}"') !== -1 &&
        wxml.indexOf('catchtouchstart="onOperationTouch"') === -1,
    };
    restoreTrustedV2App();
    return result;
  },
  check: function (r) {
    return {
      pass:
        r.confirmEntry === true &&
        r.nav === '{"type":"navigateTo","url":"/pages/staff/requests/detail?id=req-9"}' &&
        r.terminate === 'voidCompletedV2|req-9|4|2|管理端终止（作废）|KEY' &&
        r.refreshDelta === 1 && r.stopPullDown === 1 && r.hooks === true,
      note: 'admin核对入口=' + r.confirmEntry + ' 单击→' + r.nav + ' 长按→' + r.terminate +
        ' 下拉新增列表请求=' + r.refreshDelta + ' 复位=' + r.stopPullDown + ' 手势接线=' + r.hooks,
    };
  },
});

must('P-147', 'T2 07/22＋R5-D1：主列表只取 confirmed；待确认走独立小页；确认仅 admin；下拉改页面级（stopPullDownRefresh 恰 1 次、回顶清零）', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const fs = require('fs');
    const path = require('path');
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.js'), 'utf8');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    // 注释里会写「refresher-*/pull-ball/已刷新 已退场」——静态检查只看标签本体。
    const body = wxml.replace(/<!--[\s\S]*?-->/g, '');
    const json = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.json'), 'utf8'));
    state.app = { globalData: { role: 'finance', openid: 'fin-x' } };
    state.handler = function (name, data) {
      if (name === 'userList' && data.action === 'confirmRecord') return { result: { ok: true, data: { confirmed: true } } };
      if (name === 'ledgerList' && data.action === 'overview') {
        return { result: { ok: true, data: { month: '2026-10', income: 100, expense: 0, balance: 100, pendingCount: 1, ranking: [] } } };
      }
      if (name === 'ledgerList' && data.action === 'list') {
        return { result: { ok: true, data: { month: '2026-10', list: [], nextCursor: '', hasMore: false } } };
      }
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));

    // 手工建最小运行态（用例不走 onLoad；saveCache/loadList 会用到这几个容器）
    page.monthCache = {};
    page.streamMonths = [];
    page.monthFetching = {};
    page.monthOffsets = {};

    // ① T2 07：默认主列表 = 服务端 'confirmed'；UI-22 小页 = 'pending'
    page.setData({ confirmState: 'confirmed' });
    const defaultParam = page.serverConfirmState();
    page.setData({ confirmState: 'pending' });
    const pendingParam = page.serverConfirmState();
    const serverCalls = (js.match(/confirmState: this\.serverConfirmState\(\)/g) || []).length;

    // ② 日卡合计不含待确认；待确认行仍带黄色标签文案
    page.setData({ confirmState: 'confirmed' });
    page.entries = [
      { id: 'r1', source: 'oil_record', direction: 'income', amount: 100, occurred_at: new Date('2026-10-05T04:00:00.000Z'), confirmed: true },
      { id: 'r2', source: 'oil_record', direction: 'income', amount: 50, occurred_at: new Date('2026-10-05T05:00:00.000Z'), confirmed: false },
    ];
    const blocks = page.buildBlocks();
    const day = blocks.filter(function (b) { return b.type === 'day'; })[0] || { entries: [] };
    const pendingEntry = (day.entries || []).filter(function (e) { return e.pendingText; })[0] || {};
    const daySum = {
      income: day.income, expense: day.expense,
      pending: (day.entries || []).filter(function (e) { return e.pendingText; }).length,
      pendingStyle: pendingEntry.pendingStyle || '',
    };

    // ③ finance 点确认：页面守卫拦下；admin 确认 → recordId
    page.data.isAdmin = false;
    let before = state.cloudCalls.length;
    await page.onConfirmEntry({ currentTarget: { dataset: { id: 'r2' } } });
    const financeBlocked = state.cloudCalls.length - before;
    page.data.isAdmin = true;
    page.__dialogAnswer = true; // R3：确认入账走 jade 确认层
    await page.onConfirmEntry({ currentTarget: { dataset: { id: 'r2' } } });
    await tick();
    const sent = JSON.stringify((state.cloudCalls.filter(function (c) { return c.data.action === 'confirmRecord'; })[0] || { data: {} }).data);
    const toast = page.data.jadeToastText;

    // ④ R5-D1：页面级下拉刷新（已是最新月 → 重置标准视图）＋ stopPullDownRefresh 恰 1 次
    const current = require(path.join(wxMock.ROOT, 'utils', 'ledger.js')).currentMonth();
    page.baseMonth = current;
    page.streamMonths = [current];
    page.setData({ month: current, baseMonth: current, streamScrollTop: 300 });
    page.currentStreamTop = 300;
    const stopCalls = [];
    const prevStop = global.wx.stopPullDownRefresh;
    global.wx.stopPullDownRefresh = function () { stopCalls.push(1); };
    const listBefore = state.cloudCalls.filter(function (c) { return c.data.action === 'list'; }).length;
    try {
      await page.onPullDownRefresh();
    } finally {
      if (prevStop === undefined) delete global.wx.stopPullDownRefresh; else global.wx.stopPullDownRefresh = prevStop;
    }
    const refresh = {
      listDelta: state.cloudCalls.filter(function (c) { return c.data.action === 'list'; }).length - listBefore,
      stopCalls: stopCalls.length,
      dataScrollTop: page.data.streamScrollTop,
      currentScrollTop: page.currentStreamTop,
    };

    return {
      defaultParam: defaultParam, pendingParam: pendingParam, serverCalls: serverCalls,
      daySum: daySum,
      financeBlocked: financeBlocked, sent: sent, toast: toast, refresh: refresh,
      hooks: body.indexOf('data-part="pending-orders"') === -1 &&
        !(body.match(/<scroll-view[^>]*scroll-y/g) || []).length &&
        body.indexOf('class="ledger-stream" data-part="ledger-stream"') !== -1 &&
        body.indexOf('refresher-') === -1 &&
        body.indexOf('<pull-ball') === -1 &&
        body.indexOf('已刷新') === -1 &&
        js.indexOf('async onPullDownRefresh()') !== -1 &&
        js.indexOf('wx.stopPullDownRefresh()') !== -1 &&
        js.indexOf('await this.prependNextMonth()') !== -1 &&
        wxml.indexOf('bindtap="onConfirmEntry"') !== -1 &&
        wxml.indexOf('{{entry.rowSub}}') !== -1 &&
        wxml.indexOf('{{pendingView}}') !== -1 &&
        wxml.indexOf('最新待确认') !== -1 && wxml.indexOf('其余待确认') !== -1 &&
        wxml.indexOf('bind:activate="onEntryTap"') !== -1 &&
        wxml.indexOf('已是最新月份') === -1,
      jsonHook: json.enablePullDownRefresh === true &&
        !(json.usingComponents && json.usingComponents['pull-ball']),
    };
  },
  check: function (r) {
    return {
      pass:
        r.defaultParam === 'confirmed' && r.pendingParam === 'pending' && r.serverCalls >= 3 &&
        r.daySum.income === 100 && r.daySum.expense === 0 && r.daySum.pending === 1 &&
        r.daySum.pendingStyle.indexOf(CONFIG.THEME.statusPending) !== -1 &&
        r.financeBlocked === 0 &&
        r.sent === '{"action":"confirmRecord","recordId":"r2"}' && r.toast === '已确认入账' &&
        r.refresh.listDelta === 1 && r.refresh.stopCalls === 1 &&
        r.refresh.dataScrollTop === 0 && r.refresh.currentScrollTop === 0 &&
        r.hooks === true && r.jsonHook === true,
      note: '默认/待确认参数=' + r.defaultParam + '/' + r.pendingParam + '（3 处调用=' + r.serverCalls + '）' +
        ' 日卡=' + JSON.stringify(r.daySum) + ' finance 确认拦截=' + r.financeBlocked +
        ' admin 确认=' + r.sent + ' toast=' + r.toast + ' 下拉=' + JSON.stringify(r.refresh) +
        ' WXML/JSON 钩子=' + r.hooks + '/' + r.jsonHook,
    };
  },
});

must('P-148', '第25轮 B25-6/B25-7：用户行已收编（无操作按钮、双击进详情）；用户详情·自己禁用、注销=单个 showModal→deleteUser、取消零请求', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const usersWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/users/users.wxml'), 'utf8');
    const detailWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/user-detail/user-detail.wxml'), 'utf8');
    state.app = { globalData: { role: 'admin', openid: 'admin-x' } };
    state.handler = function (name, data) {
      if (name === 'userList' && data.action === 'detail') {
        return {
          result: {
            ok: true,
            data: {
              user: { nick_name: '王老板', role: 'admin', is_active: true, phone_masked: '', store_name: '', created_at: 1, total_debt: 0, debt_settled_total: 0, debt_unlock_until: 0, isSelf: true },
              recent: [],
            },
          },
        };
      }
      if (name === 'userList' && data.action === 'deleteUser') return { result: { ok: true, data: { deleted: true } } };
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
    page.setData({ id: 'doc_self' });
    await page.loadDetail();

    // ① 自己的三个动作：jade toast + 零请求
    const before = state.cloudCalls.length;
    page.onOpenRoleSheet();
    await page.onToggleActive();
    await page.onDelete();
    const self = {
      calls: state.cloudCalls.length - before,
      toast: page.data.jadeToastText || '',
      sheet: page.data.roleSheetShow,
    };

    // ② 非自己注销：取消 → 零请求；确认 → 单个 jade danger 层 + deleteUser
    page.setData({ user: { nick_name: '老李', is_active: true, isSelf: false } });
    page.__dialogAnswer = false;
    let count = state.cloudCalls.length;
    await page.onDelete();
    const cancelled = state.cloudCalls.length - count;
    page.__dialogAnswer = true;
    const modalsBefore = state.modalCount;
    await page.onDelete();
    const sent = JSON.stringify((state.cloudCalls.filter(function (c) { return c.data.action === 'deleteUser'; })[0] || { data: {} }).data);
    const delDialog = page.__dialogs[page.__dialogs.length - 1] || {};
    return {
      self: self, cancelled: cancelled, modals: state.modalCount - modalsBefore,
      sent: sent, toast: page.data.jadeToastText || '',
      dialogDanger: delDialog.danger === true,
      dialogMessage: String(delDialog.message || ''),
      dialogSubject: String(delDialog.subject || ''),
      usersRow: usersWxml.indexOf('>注销<') === -1 && usersWxml.indexOf('onToggleActive') === -1 &&
        usersWxml.indexOf('onChangeRole') === -1 && usersWxml.indexOf('bind:dbltap="onUserDblTap"') !== -1 &&
        usersWxml.indexOf('>›<') !== -1,
      detailOps: detailWxml.indexOf('onDelete') !== -1 && detailWxml.indexOf('onToggleActive') !== -1 &&
        detailWxml.indexOf('onOpenRoleSheet') !== -1 &&
        detailWxml.indexOf('不能执行管理操作') !== -1 &&
        fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/user-detail/user-detail.js'), 'utf8')
          .indexOf("jadeToast('不能对自己操作'") !== -1,
    };
  },
  check: function (r) {
    return {
      pass:
        r.self.calls === 0 && r.self.toast === '不能对自己操作' && r.self.sheet === false &&
        r.cancelled === 0 && r.modals === 0 &&
        r.sent === '{"action":"deleteUser","userId":"doc_self"}' && r.toast === '已注销' &&
        r.dialogDanger === true && r.dialogSubject.indexOf('老李') !== -1 &&
        r.dialogMessage.indexOf('软删除当前用户记录') !== -1 &&
        r.usersRow === true && r.detailOps === true,
      note: '自己行=' + JSON.stringify(r.self) + ' 取消=' + r.cancelled + ' 确认弹窗数=' + r.modals +
        ' 注销=' + r.sent + ' toast=' + r.toast + ' danger=' + r.dialogDanger +
        ' 用户行已收编/详情有操作=' + r.usersRow + '/' + r.detailOps,
    };
  },
});

// ---------- 第 25 轮：交互底座 / 用户详情 / 下拉刷新 ----------
must('P-149', 'R3 第 7/8/9 项：tap-feedback —— 区内松开=activate＋dbltap 别名、移出取消、移回仍算、长按只一次且不发 activate、disabled 透传 press、tap-stop 跳过', {
  run: function () {
    const cfg = wxMock.loadComponent('components/tap-feedback/tap-feedback.js');
    const comp = wxMock.instantiateComponent(cfg, { index: 2, itemId: 'row-9' });
    const events = [];
    comp.triggerEvent = function (name, detail) { events.push(name + ':' + JSON.stringify(detail)); };
    const touch = function (x, y, mark) {
      return {
        touches: [{ clientX: x, clientY: y }],
        changedTouches: [{ clientX: x, clientY: y }],
        target: { dataset: {} },
        mark: mark || {},
      };
    };

    // ① 区内按下-松开：activate + dbltap（同刻同 payload）；按下时整条灰、松开复位
    comp.onTouchStart(touch(10, 10));
    const pressedActive = comp.data.active;
    comp.onTouchEnd(touch(10, 10));
    const single = { events: events.slice(), pressedActive: pressedActive, active: comp.data.active };

    // ② 移出判定区再松开：灰态取消、零事件
    events.length = 0;
    comp.onTouchStart(touch(10, 10));
    comp.onTouchMove(touch(50, 60));
    const outsideActive = comp.data.active;
    comp.onTouchEnd(touch(50, 60));
    const movedOut = { events: events.slice(), outsideActive: outsideActive };

    // ③ 移出后**移回**再松开：仍算触发（灰态恢复）
    events.length = 0;
    comp.onTouchStart(touch(10, 10));
    comp.onTouchMove(touch(60, 60));
    comp.onTouchMove(touch(12, 12));
    const backActive = comp.data.active;
    comp.onTouchEnd(touch(12, 12));
    const movedBack = { events: events.slice(), backActive: backActive };

    // ④ 长按：震动 + **一次** longpress；不再发 activate/dbltap；touchend 也不补发
    events.length = 0;
    const vibrateBefore = state.vibrateCalls;
    comp.onTouchStart(touch(20, 20));
    wxMock.flushDeferred();
    wxMock.flushDeferred(); // 再跑一轮计时器：证明不会二次触发
    const long = {
      events: events.slice(), vibrate: state.vibrateCalls - vibrateBefore, active: comp.data.active,
    };
    comp.onTouchEnd(touch(20, 20));
    const afterLong = events.slice();

    // ⑤ disabled：只透传 press，不产生灰态
    events.length = 0;
    comp.setData({ disabled: true });
    comp.onTouchStart(touch(5, 5));
    const disabledActive = comp.data.active;
    comp.onTouchEnd(touch(5, 5));
    const disabled = { events: events.slice(), active: disabledActive };

    // ⑥ 行内按钮（data-tap-stop）：整段手势跳过
    events.length = 0;
    comp.setData({ disabled: false });
    comp.onTouchStart(touch(6, 6));
    const stopEvent = touch(6, 6);
    stopEvent.target = { dataset: { tapStop: true } };
    comp.onTouchEnd(stopEvent);
    const tapStop = events.slice();

    // ⑦ 跨组件 mark-only：真机命中内部 <text>/<image>、target.dataset 为空时仍须跳过行手势
    events.length = 0;
    comp.onTouchStart(touch(7, 7, { tapStop: true }));
    const markActive = comp.data.active;
    comp.onTouchEnd(touch(7, 7, { tapStop: true }));
    const markStop = { events: events.slice(), active: markActive, stopped: comp.tapStopped };

    // ⑦b 真机 mark 可能保留连字符键名：同样不得启动行手势。
    events.length = 0;
    comp.onTouchStart(touch(7, 7, { 'tap-stop': true }));
    const hyphenStopped = comp.tapStopped;
    const hyphenActive = comp.gestureActive;
    comp.onTouchEnd(touch(7, 7, { 'tap-stop': true }));
    const hyphenMarkStop = { events: events.slice(), stopped: hyphenStopped, active: hyphenActive };

    // ⑧ 上一次 touchstart 后的 touchend 丢失：旧 tapStopped 必须在下一击前清除
    events.length = 0;
    comp.onTouchStart(touch(8, 8));
    comp.onTouchStart(touch(9, 9));
    comp.onTouchEnd(touch(9, 9));
    const afterLostEnd = events.slice();
    return {
      single: single, movedOut: movedOut, movedBack: movedBack, long: long,
      afterLong: afterLong, disabled: disabled, tapStop: tapStop, markStop: markStop, hyphenMarkStop: hyphenMarkStop,
      afterLostEnd: afterLostEnd,
    };
  },
  check: function (r) {
    const detail = '{"index":2,"itemId":"row-9"}';
    return {
      pass:
        r.single.pressedActive === true &&
        r.single.events.join(',') === 'activate:' + detail + ',dbltap:' + detail &&
        r.single.active === false &&
        r.movedOut.events.length === 0 && r.movedOut.outsideActive === false &&
        r.movedBack.events.join(',') === 'activate:' + detail + ',dbltap:' + detail &&
        r.movedBack.backActive === true &&
        r.long.events.join(',') === 'longpress:' + detail && r.long.vibrate === 1 &&
        r.long.active === false && r.afterLong.length === 1 &&
        r.disabled.events.join(',') === 'press:' + detail && r.disabled.active === false &&
        r.tapStop.length === 0 &&
        r.markStop.events.length === 0 && r.markStop.active === false && r.markStop.stopped === false &&
        r.hyphenMarkStop.events.length === 0 && r.hyphenMarkStop.active === false && r.hyphenMarkStop.stopped === true &&
        r.afterLostEnd.join(',') === 'activate:' + detail + ',dbltap:' + detail,
      note: '区内=' + JSON.stringify(r.single) + ' 移出=' + JSON.stringify(r.movedOut) +
        ' 移回=' + JSON.stringify(r.movedBack) + ' 长按=' + JSON.stringify(r.long) +
        ' 长按后 touchend 事件数=' + r.afterLong.length +
        ' 禁用=' + JSON.stringify(r.disabled) + ' tap-stop=' + r.tapStop.length +
        ' mark-stop=' + JSON.stringify(r.markStop) + ' 丢失结束后的下一击=' + JSON.stringify(r.afterLostEnd),
    };
  },
});

must('P-150', '第25轮 B25-2：pull-ball —— 5 个状态文案映射 + 未知状态回退 idle；WXML 钩子齐全', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const cfg = wxMock.loadComponent('components/pull-ball/pull-ball.js');
    const comp = wxMock.instantiateComponent(cfg);
    const textOf = function (status) {
      comp.setData({ status: status });
      return comp.data.text;
    };
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'components/pull-ball/pull-ball.wxml'), 'utf8');
    return {
      idle: textOf('idle'), pulling: textOf('pulling'), canRefresh: textOf('canRefresh'),
      refreshing: textOf('refreshing'), done: textOf('done'), unknown: textOf('weird'),
      hooks: wxml.indexOf('data-status="{{status}}"') !== -1 && wxml.indexOf('fs-32') !== -1 &&
        wxml.indexOf('{{text}}') !== -1,
    };
  },
  check: function (r) {
    return {
      pass:
        r.idle === '下拉刷新' && r.pulling === '下拉刷新' && r.canRefresh === '松手刷新' &&
        r.refreshing === '正在刷新…' && r.done === '已刷新' && r.unknown === '下拉刷新' &&
        r.hooks === true,
      note: 'idle/pulling/canRefresh/refreshing/done/unknown=' +
        [r.idle, r.pulling, r.canRefresh, r.refreshing, r.done, r.unknown].join('/') + ' WXML 钩子=' + r.hooks,
    };
  },
});

must('P-151', '第25轮 B25-2/B25-10：无 scroll-view 的数据页都接页面级下拉兜底；home/账目详情下拉触发各自刷新', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const fs = require('fs');
    const path = require('path');
    const pages = [
      ['pages/admin/users/users', 'users'],
      ['pages/admin/user-detail/user-detail', 'user-detail'],
      ['pages/staff/requests/requests', 'orders'],
      ['pages/staff/requests/detail', 'order-detail'],
      ['pages/staff/record/record', 'record'],
      ['pages/admin/agent-code/agent-code', 'agent-code'],
      ['pages/finance/ledger-detail/ledger-detail', 'ledger-detail'],
      ['pages/user/home/home', 'home'],
    ];
    const missing = pages.filter(function (pair) {
      const json = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, pair[0] + '.json'), 'utf8'));
      const js = fs.readFileSync(path.join(wxMock.ROOT, pair[0] + '.js'), 'utf8');
      return json.enablePullDownRefresh !== true || js.indexOf('onPullDownRefresh(') === -1;
    }).map(function (pair) { return pair[1]; }).join(',');

    // home：下拉 = 记录 + 归属，各自一次请求 + 复位
    state.app = trustedApp('user', 'u1');
    state.handler = function (name, data) {
      if (name === 'oilRecord' && data.action === 'list') return { result: { ok: true, data: { list: [] } } };
      if (name === 'login' && data.action === 'login') return { result: { ok: true, data: { openid: 'u1', role: 'user', isRegistered: true, profile: {}, attribution: { tenantId: 'leicheng', tenantName: '莆田' } } } };
      return { result: { ok: true, data: {} } };
    };
    const home = wxMock.instantiate(wxMock.loadPage('pages/user/home/home.js'));
    await home.onPullDownRefresh();
    const homeCalls = state.cloudCalls.map(function (c) { return c.name + ':' + c.data.action; }).join(',').split(',');

    // 账目详情：下拉 = loadDetail + 复位
    state.cloudCalls.length = 0;
    state.handler = function (name, data) {
      if (name === 'ledgerList' && data.action === 'detail') {
        return { result: { ok: true, data: { entry: { id: 'x', source: 'manual', amount: 1, direction: 'income', confirmed: true }, allowed: {} } } };
      }
      return { result: { ok: true, data: {} } };
    };
    const detail = wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-detail/ledger-detail.js'));
    detail.setData({ id: 'x', source: 'manual' });
    await detail.onPullDownRefresh();
    await tick();
    const detailCalls = state.cloudCalls.map(function (c) { return c.name + ':' + c.data.action; }).join(',');
    return { missing: missing, homeCalls: homeCalls.join(','), detailCalls: detailCalls, stop: state.stopPullDownCalls };
  },
  check: function (r) {
    return {
      pass:
        r.missing === '' && r.homeCalls.indexOf('oilRecord:list') !== -1 && r.homeCalls.indexOf('login:login') !== -1 &&
        r.detailCalls.indexOf('ledgerList:detail') !== -1 && r.stop >= 2,
      note: '缺下拉兜底=' + (r.missing || '无') + ' home=' + r.homeCalls + ' 账目详情=' + r.detailCalls + ' 复位=' + r.stop,
    };
  },
});

// X 迁移（A03-D2）：员工行双击→员工详情；下拉刷新 employeesV2+pendingChanges 并复位。
must('P-152', 'A03-D2/V2.1：员工行双击→员工详情（employeeRef）；页面下拉刷新（employeesV2+pendingChanges）并复位', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    state.app = trustedApp('admin', 'admin-x');
    sessionState.updateSession({ openid: 'admin-x', role: 'admin', profile: { tenant_id: 'leicheng', is_active: true, deleted: false }, attribution: { tenantId: 'leicheng' } });
    state.handler = function (name, data) {
      if (name === 'userList' && data.action === 'employeesV2') {
        return { result: { ok: true, data: { complete: true, scopeVersion: 'sv-1', total: 1, nextCursor: null, items: [
          { employeeRef: { kind: 'member', id: 'doc_u1' }, memberId: 'doc_u1', displayName: '小王', role: 'staff', isActive: true, syncState: 'ready', version: 1 },
        ] } } };
      }
      if (name === 'agentCode' && data.action === 'pendingChanges') return { result: { ok: true, data: { list: [] } } };
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/users/users.js'));
    page.setData({ identityReady: true, isAdminRole: true });
    await page.loadEmployees();
    const rowKey = JSON.stringify({ kind: 'member', id: 'doc_u1' });
    page.onUserDblTap({ detail: { itemId: rowKey } });
    const nav = state.navCalls[state.navCalls.length - 1] || {};
    const before = state.cloudCalls.length;
    await page.onPullDownRefresh();
    await tick();
    await tick();
    const calls = state.cloudCalls.slice(before).map(function (c) { return c.name + ':' + c.data.action; }).join(',');
    return {
      nav: JSON.stringify(nav),
      expectUrl: '/pages/admin/staff-detail/staff-detail?employeeRef=' + encodeURIComponent(rowKey),
      calls: calls, stop: state.stopPullDownCalls,
    };
  },
  check: function (r) {
    return {
      pass:
        JSON.parse(r.nav).url === r.expectUrl &&
        r.calls.indexOf('userList:employeesV2') !== -1 &&
        r.calls.indexOf('agentCode:pendingChanges') !== -1 && r.stop === 1,
      note: '双击=' + r.nav + ' 下拉请求=' + r.calls + ' 复位=' + r.stop,
    };
  },
});

must('P-153', '第25轮 B25-7：用户详情数据 —— 资料/欠款/最近记录映射、手机号脱敏、角色中文、isSelf 提示位', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    state.app = trustedApp('admin', 'admin-x');
    state.handler = function (name, data) {
      if (name === 'userList' && data.action === 'detail') {
        return {
          result: {
            ok: true,
            data: {
              user: {
                nick_name: '老李', phone_masked: '138****8000', role: 'user', is_active: true,
                store_name: 'A一号店', created_at: 1, total_debt: 45, debt_settled_total: 10,
                debt_unlock_until: 0, isSelf: false,
              },
              recent: [{ id: 'd-1', amount: 10, paid_amount: 100, debt_amount: 5, confirmed: false, recorded_at: 1, category_text: '加油' }],
            },
          },
        };
      }
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
    page.onLoad({ id: 'doc_u1' });
    await tick();
    const user = page.data.user || {};
    const row = page.data.recent[0] || {};
    return {
      user: [user.nick_name, user.phoneText, user.roleText, user.activeText, user.storeText, user.debtText, user.settledText].join('|'),
      canSettle: user.canSettle, canUnlock: user.canUnlock,
      row: [row.id, row.categoryText, row.amountText, row.paidText, row.debtText, row.confirmedText].join('|'),
    };
  },
  check: function (r) {
    return {
      pass:
        r.user === '老李|138****8000|客户|已启用|A一号店|45|10' &&
        r.canSettle === true && r.canUnlock === false &&
        r.row === 'd-1|加油|10|100|5|待确认',
      note: '资料=' + r.user + ' 结清/解开=' + r.canSettle + '/' + r.canUnlock + ' 最近=' + r.row,
    };
  },
});

must('P-154', 'T2 20/21/22：详情默认 view；edit/complete 为独立小页；FAB 与常显保存条全删；下拉兜底保留', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const fs = require('fs');
    const path = require('path');
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/detail.js'), 'utf8');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/detail.wxml'), 'utf8');
    const json = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/detail.json'), 'utf8'));
    state.app = { globalData: { role: 'staff', openid: 'staff-x' } };
    state.handler = function () { return { result: { ok: true, data: { request: null } } }; };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/detail.js'));
    page.onLoad({ id: 'req-9' });
    await tick();
    const before = state.cloudCalls.length;
    page.onPullDownRefresh();
    await tick();
    return {
      mode: page.data.mode,
      noFab: js.indexOf('onFab') === -1 && js.indexOf('showFab') === -1 && js.indexOf('FAB_STYLE') === -1 &&
        wxml.indexOf('class="fab"') === -1 && wxml.indexOf('bindtap="onFab"') === -1,
      noSavebar: wxml.indexOf('savebar') === -1,
      threeModes: wxml.indexOf("mode === 'view'") !== -1 && wxml.indexOf("mode === 'edit'") !== -1 &&
        wxml.indexOf("mode === 'complete'") !== -1,
      pullDown: json.enablePullDownRefresh === true && state.cloudCalls.length - before === 1,
      stop: state.stopPullDownCalls,
    };
  },
  check: function (r) {
    return {
      pass: r.mode === 'view' && r.noFab === true && r.noSavebar === true && r.threeModes === true &&
        r.pullDown === true && r.stop === 1,
      note: '默认形态=' + r.mode + ' FAB 已删=' + r.noFab + ' 保存条已删=' + r.noSavebar +
        ' 三态=' + r.threeModes +
        ' 下拉请求/复位=' + r.pullDown + '/' + r.stop,
    };
  },
});

// X 迁移（A03-D4）：记录页备忘行双击→note-edit；下拉走 staffNote 列表并复位。
must('P-155', 'A03-D4：记录页备忘行双击→note-edit；页面级下拉走 staffNote 列表并复位', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/record/record.wxml'), 'utf8');
    const json = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/record/record.json'), 'utf8'));
    state.app = trustedApp('staff', 'staff-x'); state.app.globalData.auth = { contextToken: 'ctx-t' };
    state.handler = function (name, data) {
      if (name === 'staffNote' && data.action === 'list') return { result: { ok: true, data: { items: [], total: 0, nextCursor: null } } };
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/record/record.js'));
    page.onOpenNote({ currentTarget: { dataset: { id: 'n1' } } });
    const nav = state.navCalls[state.navCalls.length - 1] || {};
    const before = state.cloudCalls.length;
    await page.onPullDownRefresh();
    const calls = state.cloudCalls.slice(before).map(function (c) { return c.name + ':' + c.data.action; }).join(',');
    return {
      nav: JSON.stringify(nav),
      hooks: wxml.indexOf('bind:dbltap="onOpenNote"') !== -1 && wxml.indexOf('tap-feedback') !== -1,
      jsonHook: json.enablePullDownRefresh === true && !!(json.usingComponents && json.usingComponents['tap-feedback']),
      calls: calls, stop: state.stopPullDownCalls,
    };
  },
  check: function (r) {
    return {
      pass:
        r.nav === '{"type":"navigateTo","url":"/pages/staff/note-edit/note-edit?noteId=n1"}' &&
        r.hooks === true && r.jsonHook === true &&
        r.calls.indexOf('staffNote:list') !== -1 && r.stop === 1,
      note: '双击=' + r.nav + ' WXML/JSON 钩子=' + r.hooks + '/' + r.jsonHook + ' 下拉=' + r.calls + ' 复位=' + r.stop,
    };
  },
});

must('P-156', 'A05（R5 同款）：统计页 json 开页面级下拉、无 initialRenderingCache/pull-ball/refresher；下拉重取当前模式并恰一次 stop；返回可恢复', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const base = path.join(wxMock.ROOT, 'pages/finance/ledger-stats/ledger-stats');
    const json = JSON.parse(fs.readFileSync(base + '.json', 'utf8'));
    const wxml = fs.readFileSync(base + '.wxml', 'utf8');
    const js = fs.readFileSync(base + '.js', 'utf8');
    let moneyCalls = 0;
    state.app = trustedApp('admin', 'admin-x');
    state.handler = function (name, data) {
      if (name === 'ledgerBook' && data.action === 'list') return { result: { ok: true, data: a05Books() } };
      if (name === 'statistics' && data.action === 'moneyOverview') {
        moneyCalls += 1;
        return { result: { ok: true, data: a05Money() } };
      }
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-stats/ledger-stats.js'));
    page.onLoad({ periodType: 'month', period: '2026-10' });
    await a05Tick();
    await a05Tick();
    await a05Tick();
    const before = moneyCalls;
    await page.onPullDownRefresh();
    await a05Tick();
    return {
      jsonOk: json.enablePullDownRefresh === true &&
        json.initialRenderingCache === undefined &&
        !(json.usingComponents && json.usingComponents['pull-ball']),
      wxmlClean: !(wxml.match(/<scroll-view[^>]*scroll-y/g) || []).length && wxml.indexOf('refresher-') === -1 &&
        wxml.indexOf('<pull-ball') === -1 && wxml.indexOf('已刷新') === -1,
      jsHooks: js.indexOf('async onPullDownRefresh()') !== -1 &&
        (js.match(/wx\.stopPullDownRefresh\(\)/g) || []).length >= 1 &&
        js.indexOf('session.restorePageScroll') !== -1 && js.indexOf('onPageScroll') !== -1,
      before: before, after: moneyCalls, stop: state.stopPullDownCalls,
    };
  },
  check: function (r) {
    return {
      pass: r.jsonOk === true && r.wxmlClean === true && r.jsHooks === true &&
        r.before === 1 && r.after === 2 && r.stop === 1,
      note: 'json=' + r.jsonOk + ' wxml=' + r.wxmlClean + ' js=' + r.jsHooks +
        ' 下拉前/后请求=' + r.before + '/' + r.after + ' stop=' + r.stop + ' THREW=' + (r.__threw || '—'),
    };
  },
});

// ---------- runner ----------
must('P-157', 'DEV-06缺字段兼容：overview/annualOverview不含分析字段时账面可用且小计只由标量算', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    state.app = { globalData: { role: 'finance', openid: 'f-devd06' } };
    state.handler = function (name, data) {
      if (data.action === 'overview') {
        return { result: { ok: true, data: { month: data.month, income: 100, expense: 20, balance: 80, pendingCount: 3 } } };
      }
      if (data.action === 'annualOverview') {
        return { result: { ok: true, data: { year: data.year, income: 1000, expense: 200, balance: 800 } } };
      }
      return { result: { ok: true, data: { month: data.month, list: [], nextCursor: '', hasMore: false } } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    page.onLoad();
    await tick(); await tick();
    const month = {
      income: page.data.overview.incomeText, expense: page.data.overview.expenseText,
      balance: page.data.overview.balanceText, pending: page.data.overview.pendingText,
      ranking: page.data.overview.ranking.length,
    };
    page.onToggleIncomeScope();
    await tick(); await tick();
    const year = { scope: page.data.incomeScope, balance: page.data.annualBalanceText, year: page.data.annualYear };
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    return {
      month: month, year: year,
      noAnalysisUI: wxml.indexOf('收入排行') === -1 && wxml.indexOf('onToggleRankBy') === -1 &&
        wxml.indexOf('onOpenAnnualStats') === -1 && wxml.indexOf('class="ledger-rank"') === -1,
    };
  },
  check: function (r) {
    return {
      pass: r.month.income === '100' && r.month.expense === '20' && r.month.balance === '80' &&
        r.month.pending === '3' && r.month.ranking === 0 &&
        r.year.scope === 'year' && r.year.balance === '¥800' && r.year.year === '2026' && r.noAnalysisUI,
      note: '月 收/支/结/待=' + r.month.income + '/' + r.month.expense + '/' + r.month.balance + '/' + r.month.pending +
        ' 排行=' + r.month.ranking + ' ｜ 年 ' + r.year.year + ' 结余=' + r.year.balance +
        ' 分析入口已撤=' + r.noAnalysisUI,
    };
  },
});

must('P-158', 'A03八面静态：订单条目单层、账面无分析区、唯一FAB、详情/账目/完成浮层墨玉结构在位', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const read = function (rel) { return fs.readFileSync(path.join(wxMock.ROOT, rel), 'utf8'); };
    const list = read('pages/staff/requests/requests.wxml');
    const summary = read('pages/finance/summary/summary.wxml');
    const detail = read('pages/staff/requests/detail.wxml');
    const ledgerDetail = read('pages/finance/ledger-detail/ledger-detail.wxml');
    const sheet = read('components/complete-sheet/complete-sheet.wxml');
    return {
      listJade: list.indexOf('jade--manage') !== -1 && list.indexOf('jade-main-hero') !== -1 &&
        list.indexOf('jade-orders-search') !== -1 && list.indexOf('jade-section-title') !== -1,
      rowLite: list.indexOf('{{item.volumeText}}') !== -1 && list.indexOf('{{item.timeLine}}') !== -1 &&
        list.indexOf('{{item.barStyle}}') !== -1 && list.indexOf('{{item.statusTextStyle}}') !== -1 &&
        list.indexOf('实时累计欠款') === -1,
      summaryJade: summary.indexOf('jade-kpi-row') !== -1 && summary.indexOf('jade-pending-entry') !== -1 &&
        summary.indexOf('jade-main-title') !== -1,
      noRank: summary.indexOf('onToggleRankBy') === -1 && summary.indexOf('onOpenAnnualStats') === -1,
      fabOnce: (summary.match(/data-part="ledger-fab"/g) || []).length === 1 &&
        (summary.match(/bindtap="onAddEntry"/g) || []).length === 1,
      detailJade: detail.indexOf('jade-order-detail') !== -1 && detail.indexOf('onToggleRecord') !== -1 &&
        detail.indexOf('show-back="{{true}}"') !== -1,
      ledgerDetailJade: ledgerDetail.indexOf('jade-ledger-detail') !== -1 && ledgerDetail.indexOf('jade-main-title') !== -1,
      sheetJade: sheet.indexOf('complete-sheet__card') !== -1 && sheet.indexOf('实际发生') !== -1 &&
        sheet.indexOf('收款方式') !== -1 && sheet.indexOf('complete-sheet__mask') === -1,
    };
  },
  check: function (r) {
    return {
      pass: r.listJade && r.rowLite && r.summaryJade && r.noRank && r.fabOnce && r.detailJade && r.ledgerDetailJade && r.sheetJade,
      note: '订单框=' + r.listJade + ' 条目单层=' + r.rowLite + ' 账面框=' + r.summaryJade + ' 无分析=' + r.noRank +
        ' 唯一FAB=' + r.fabOnce + ' 详情=' + r.detailJade + ' 账目=' + r.ledgerDetailJade + ' 浮层=' + r.sheetJade,
    };
  },
});

must('P-159', 'A03-R1详情终止显示：admin/finance可见、staff不可见；确认入账仍仅admin', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const fs = require('fs');
    const path = require('path');
    const order = {
      _id: 'r1', contact_name: '老李饭店', shop_address: '城东大道 1 号', amount: 500,
      status: 'pending', confirmed: true, expect_at: '今天上午', remark: '请从后门进入',
      paid_amount: null, debt_amount: null, owner_debt: 0, created_at: 1801641600000,
      updated_at: 1801645200000, status_logs: [],
    };
    state.handler = function (name, data) {
      if (data.action === 'detailV2') {
        const current = (state.app && state.app.globalData && state.app.globalData.role) || '';
        const manager = current === 'admin' || current === 'finance';
        return detailV2Reply(order, { canAccept: true, canTerminate: manager });
      }
      if (data.action === 'list' && data.requestId) {
        return { result: { ok: true, data: { scope: 'all', request: order } } };
      }
      if (data.action === 'list') return { result: { ok: true, data: { scope: 'all', list: [] } } };
      return { result: { ok: true, data: {} } };
    };
    const matrix = {};
    for (const role of ['admin', 'finance', 'staff']) {
      state.app = trustedApp(role);
      const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/detail.js'));
      page.onLoad({ id: 'r1' });
      await tick(); await tick();
      matrix[role] = { canTerminate: page.data.canTerminate, isAdmin: page.data.isAdmin, canAccept: page.data.canAccept };
    }
    const summaryWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    return {
      matrix: matrix,
      confirmAdminOnly: summaryWxml.indexOf('isAdmin && pendingLatest.canConfirm') !== -1 &&
        summaryWxml.indexOf('bindtap="onConfirmEntry"') !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.matrix.admin.canTerminate === true && r.matrix.finance.canTerminate === true &&
        r.matrix.staff.canTerminate === false &&
        r.matrix.admin.isAdmin === true && r.matrix.finance.isAdmin === false && r.matrix.staff.isAdmin === false &&
        r.matrix.admin.canAccept === true && r.matrix.finance.canAccept === true && r.matrix.staff.canAccept === true &&
        r.confirmAdminOnly === true,
      note: '终止 admin/finance/staff=' + r.matrix.admin.canTerminate + '/' + r.matrix.finance.canTerminate + '/' + r.matrix.staff.canTerminate +
        ' isAdmin=' + r.matrix.admin.isAdmin + '/' + r.matrix.finance.isAdmin + '/' + r.matrix.staff.isAdmin +
        ' 接单=' + r.matrix.admin.canAccept + '/' + r.matrix.finance.canAccept + '/' + r.matrix.staff.canAccept +
        ' 确认入账仅admin=' + r.confirmAdminOnly,
    };
  },
});

must('P-160', 'A03-R2a D1/D2：页数据数组 .length 条件全改派生布尔；正/负两态可判', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const read = function (rel) { return fs.readFileSync(path.join(wxMock.ROOT, rel), 'utf8'); };
    const summaryW = read('pages/finance/summary/summary.wxml');
    const requestsW = read('pages/staff/requests/requests.wxml');
    const detailW = read('pages/staff/requests/detail.wxml');
    const ledgerW = read('pages/finance/ledger-detail/ledger-detail.wxml');
    const sheetW = read('components/complete-sheet/complete-sheet.wxml');
    const noPageLength =
      summaryW.indexOf('pendingRest.length') === -1 && summaryW.indexOf('days.length') === -1 &&
      requestsW.indexOf('list.length') === -1 &&
      detailW.indexOf('req.remarks.length') === -1 && detailW.indexOf('req.items.length') === -1 &&
      ledgerW.indexOf('entry.logs.length') === -1;
    const derived =
      ['hasPendingRest', 'showDaysLoading', 'showDaysEmpty'].every(function (k) { return summaryW.indexOf(k) !== -1; }) &&
      ['showListLoading', 'showListEmpty'].every(function (k) { return requestsW.indexOf(k) !== -1; }) &&
      detailW.indexOf('req.hasNotes') !== -1 && ledgerW.indexOf('entry.hasLogs') !== -1;
    // A04 补充 01 迁移（X）：chips 可见性条件改 hasPayOptions 派生布尔（组件属性 .length 清零）；
    // 意图（组件属性派生条件在位）保留并反向禁止旧串，两态运行证据见 run-coupon-pages F-JH15-02。
    const compPropKept = sheetW.indexOf('hasPayOptions') !== -1 && sheetW.indexOf('payOptions.length') === -1;

    state.handler = function (name, data) {
      if (data.action === 'detailV2') {
        return detailV2Reply({
          _id: 'r1', status: 'accepted', contact_name: 'A店', created_at: 1, status_logs: [],
          remarks: [{ by_name: '小王', at: 1, text: '备注' }], items: [{ label: '联系人', value: '经理' }],
        }, {});
      }
      if (data.action === 'list' && data.requestId) {
        return { result: { ok: true, data: { request: {
          _id: 'r1', status: 'accepted', contact_name: 'A店', created_at: 1, status_logs: [],
          remarks: [{ by_name: '小王', at: 1, text: '备注' }], items: [{ label: '联系人', value: '经理' }],
        } } } };
      }
      if (data.action === 'list') return { result: { ok: true, data: { scope: 'all', list: [], hasMore: false } } };
      if (data.action === 'detail') {
        const logs = data.id === 'log1'
          ? [{ field: 'remark', at: 1, by_name: '小王', from: 'a', to: 'b' }] : [];
        return { result: { ok: true, data: {
          entry: { id: 'm1', source: 'ledger_entry', source_type: 'manual', direction: 'income',
            amount: 1, occurred_at: 1, confirmed: true, change_logs: logs },
          allowed: { edit: true, fields: [], confirm: false },
        } } };
      }
      return { result: { ok: true, data: {} } };
    };
    state.app = trustedApp('staff');
    const orders = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    const lfLoading = orders.listFlags(true, []);
    const lfEmpty = orders.listFlags(false, []);
    const lfRows = orders.listFlags(false, [{}]);
    await orders.loadList();
    const listEmptyAfterLoad = orders.data.showListEmpty;

    const detail = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/detail.js'));
    detail.onLoad({ id: 'r1' });
    await tick(); await tick();
    const hasNotesTrue = detail.data.req.hasNotes;

    const pending = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    pending.setData({ pendingView: true });
    pending.entries = [{ id: 'a' }, { id: 'b' }];
    pending.refreshPendingView();
    const hasRest2 = pending.data.hasPendingRest;
    pending.entries = [{ id: 'a' }];
    pending.refreshPendingView();
    const hasRest1 = pending.data.hasPendingRest;
    const dfLoading = pending.dayFlags(true, []);
    const dfEmpty = pending.dayFlags(false, []);
    const dfRows = pending.dayFlags(false, [{}]);

    const led1 = wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-detail/ledger-detail.js'));
    led1.onLoad({ source: 'ledger_entry', id: 'log1' });
    await tick(); await tick();
    const hasLogsTrue = !!led1.data.entry.hasLogs;
    const led2 = wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-detail/ledger-detail.js'));
    led2.onLoad({ source: 'ledger_entry', id: 'nolog' });
    await tick(); await tick();
    const hasLogsFalse = !!led2.data.entry.hasLogs;

    return {
      noPageLength: noPageLength, derived: derived, compPropKept: compPropKept,
      lfLoading: lfLoading.showListLoading + '/' + lfLoading.showListEmpty,
      lfEmpty: lfEmpty.showListLoading + '/' + lfEmpty.showListEmpty,
      lfRows: lfRows.showListLoading + '/' + lfRows.showListEmpty,
      listEmptyAfterLoad: listEmptyAfterLoad,
      hasNotesTrue: hasNotesTrue,
      hasRest2: hasRest2, hasRest1: hasRest1,
      dfLoading: dfLoading.showDaysLoading + '/' + dfLoading.showDaysEmpty,
      dfEmpty: dfEmpty.showDaysLoading + '/' + dfEmpty.showDaysEmpty,
      dfRows: dfRows.showDaysLoading + '/' + dfRows.showDaysEmpty,
      hasLogsTrue: hasLogsTrue, hasLogsFalse: hasLogsFalse,
    };
  },
  check: function (r) {
    return {
      pass:
        r.noPageLength === true && r.derived === true && r.compPropKept === true &&
        r.lfLoading === 'true/false' && r.lfEmpty === 'false/true' && r.lfRows === 'false/false' &&
        r.listEmptyAfterLoad === true &&
        r.hasNotesTrue === true && r.hasRest2 === true && r.hasRest1 === false &&
        r.dfLoading === 'true/false' && r.dfEmpty === 'false/true' && r.dfRows === 'false/false' &&
        r.hasLogsTrue === true && r.hasLogsFalse === false,
      note: '无页数据.length=' + r.noPageLength + ' 派生布尔=' + r.derived + ' 组件属性保留=' + r.compPropKept +
        ' | 订单 flags ' + r.lfLoading + ' / ' + r.lfEmpty + ' / ' + r.lfRows + '（空载后empty=' + r.listEmptyAfterLoad + '）' +
        ' | 备注=' + r.hasNotesTrue + ' 其余待确认=' + r.hasRest2 + '/' + r.hasRest1 +
        ' | 流水 flags ' + r.dfLoading + ' / ' + r.dfEmpty + ' / ' + r.dfRows +
        ' | 修改记录=' + r.hasLogsTrue + '/' + r.hasLogsFalse,
    };
  },
});

must('P-161', 'A03-R2a D3：老板待确认「看订单」+「确认入账」并排；财务看订单全宽', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    const wxss = fs.readFileSync(path.join(wxMock.ROOT, 'styles/jade.wxss'), 'utf8');
    const actionsAt = wxml.indexOf('class="jade-pending-actions"');
    const block = actionsAt === -1 ? '' : wxml.slice(actionsAt, actionsAt + 520);
    return {
      actions: actionsAt !== -1,
      bothInside: block.indexOf('>看订单</view>') !== -1 && block.indexOf('>确认入账</view>') !== -1,
      adminGate: wxml.indexOf('isAdmin && pendingLatest.canConfirm') !== -1,
      financeFullWidth: wxml.indexOf('wx:elif="{{pendingLatest.canOpen}}"') !== -1 &&
        wxml.indexOf('jade-ghost-btn jade-primary-btn--block') !== -1,
      css: wxss.indexOf('.jade .jade-pending-actions { display: flex;') !== -1 &&
        wxss.indexOf('.jade .jade-pending-actions > view { flex: 1 1 0;') !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.actions && r.bothInside && r.adminGate && r.financeFullWidth && r.css,
      note: '并排容器=' + r.actions + ' 双按钮=' + r.bothInside + ' admin门=' + r.adminGate +
        ' 财务全宽=' + r.financeFullWidth + ' CSS=' + r.css,
    };
  },
});

must('P-162', 'A03-R2b D1-D4：¥¥清零/金额千分位口径/搜索标签/代理名取数', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const read = function (rel) { return fs.readFileSync(path.join(wxMock.ROOT, rel), 'utf8'); };
    state.handler = function (name, data) {
      if (data.action === 'detailV2') {
        return detailV2Reply({ _id: 'r1', status: 'accepted', contact_name: 'A店', created_at: 1, status_logs: [], paid_amount: 3000, debt_amount: 0 }, { canComplete: true });
      }
      if (data.action === 'overview') {
        return { result: { ok: true, data: { month: data.month, income: 128600, expense: 42180, balance: 86420, pendingCount: 3, ranking: [] } } };
      }
      if (data.action === 'list' && data.requestId) {
        return { result: { ok: true, data: { request: {
          _id: 'r1', status: 'accepted', contact_name: 'A店', created_at: 1, status_logs: [],
          paid_amount: 3000, debt_amount: 0,
        } } } };
      }
      if (data.action === 'list' && data.confirmState === 'pending') {
        return { result: { ok: true, data: { month: data.month, list: [{
          id: 'p1', source: 'oil_record', source_type: 'order', direction: 'income', amount: 960,
          occurred_at: 1801641600000, confirmed: false, store_name_snapshot: '阿陈面馆',
          oil_amount: 200, debt_amount: 240, request_id: 'fs-done',
        }], nextCursor: '', hasMore: false } } };
      }
      if (data.action === 'list') {
        return { result: { ok: true, data: { month: data.month, scope: 'all', nextCursor: '', hasMore: false,
          list: [
            { _id: 'i1', source: 'ledger_entry', direction: 'income', amount: 3000, occurred_at: 1801641600000, confirmed: true },
            { _id: 'e1', source: 'ledger_entry', direction: 'expense', amount: 280, occurred_at: 1801641600000, confirmed: true },
          ] } } };
      }
      if (data.action === 'detail') {
        return { result: { ok: true, data: {
          entry: { id: 'le-1', source: 'ledger_entry', source_type: 'manual', direction: 'income', amount: 3000,
            occurred_at: 1801641600000, confirmed: true, store_name_snapshot: '老李饭店', change_logs: [] },
          allowed: { edit: true, fields: [], confirm: false },
        } } };
      }
      return { result: { ok: true, data: {} } };
    };
    state.app = trustedApp('finance');
    state.app.globalData.attribution.tenantName = '磊城';

    const summary = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    summary.onLoad();
    await tick(); await tick();
    const cards = summary.data.overview;
    const dayEntries = [];
    (summary.data.days || []).forEach(function (b) {
      if (b.type === 'day') (b.entries || []).forEach(function (e) { dayEntries.push(e); });
    });
    const pendingView = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    pendingView.setData({ pendingView: true });
    pendingView.entries = [{
      id: 'p1', source: 'oil_record', source_type: 'order', direction: 'income', amount: 960,
      occurred_at: 1801641600000, confirmed: false, store_name_snapshot: '阿陈面馆', oil_amount: 200,
      debt_amount: 240, request_id: 'fs-done',
    }];
    pendingView.refreshPendingView();

    const led = wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-detail/ledger-detail.js'));
    led.onLoad({ source: 'ledger_entry', id: 'le-1' });
    await tick(); await tick();

    const complete = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/detail.js'));
    complete.onLoad({ id: 'r1', mode: 'complete' });
    await tick(); await tick();

    const orders = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    orders.onShow(); // 代理名取数回退（session.agentName 仅 user 放行）
    const agentSession = require(path.join(wxMock.ROOT, 'utils', 'session-state.js'));
    const sessionAgent = agentSession.agentName();
    const searchW = read('pages/staff/requests/requests.wxml');
    const summaryW = read('pages/finance/summary/summary.wxml');
    const detailW = read('pages/staff/requests/detail.wxml');
    const ledgerW = read('pages/finance/ledger-detail/ledger-detail.wxml');
    const requestsW = searchW;
    return {
      cards: [cards.incomeText, cards.expenseText, cards.balanceText].join('|'),
      day: dayEntries.map(function (e) { return e.amountText; }).join('|'),
      pendingPaid: pendingView.data.pendingLatest.paidText,
      pendingDebt: pendingView.data.pendingLatest.debtText,
      ledAmount: led.data.entry.amountText,
      completeRows: (complete.data.sheetSummary || []).map(function (r) { return r.label + '=' + r.value; }).join('|'),
      sessionAgent: sessionAgent,
      pageAgent: orders.data.agentName,
      roleLine: orders.data.roleLine,
      searchLabel: searchW.indexOf('搜索门店或备注') !== -1 && searchW.indexOf('jade-orders-search-label') !== -1,
      singleYuan: summaryW.indexOf('¥{{pendingLatest.paidText}}') !== -1 &&
        summaryW.indexOf('¥{{pendingLatest.debtText}}') !== -1 &&
        ledgerW.indexOf('¥{{entry.amountText}}') !== -1 &&
        requestsW.indexOf('欠 ¥{{item.debtText}}') !== -1,
      statsNoYuan: summaryW.indexOf('¥{{overview.incomeText}}') === -1 &&
        summaryW.indexOf('¥{{overview.balanceText}}') === -1,
      dayNoYuan: dayEntries.every(function (e) { return e.amountText.indexOf('¥') === -1; }),
    };
  },
  check: function (r) {
    return {
      pass:
        r.cards === '128,600|42,180|86,420' &&
        r.day === '+3,000|−280' &&
        r.pendingPaid === '960' && r.pendingDebt === '240' &&
        r.ledAmount === '3,000' &&
        r.completeRows === '应收=¥3,000|实收=¥3,000|券=¥0|本单欠款=¥0' &&
        r.sessionAgent === '磊城' && r.pageAgent === '磊城' && r.roleLine.indexOf('磊城') === 0 &&
        r.searchLabel === true && r.singleYuan === true && r.statsNoYuan === true && r.dayNoYuan === true,
      note: '三卡=' + r.cards + ' 流水=' + r.day + ' 待确认=' + r.pendingPaid + '/' + r.pendingDebt +
        ' 账目hero=' + r.ledAmount + ' 完成摘要=' + r.completeRows +
        ' 代理名 session/页面=' + r.sessionAgent + '/' + r.pageAgent + ' 副题=' + r.roleLine +
        ' 搜索标签=' + r.searchLabel + ' 单¥符=' + r.singleYuan + ' 卡无¥=' + r.statsNoYuan + ' 流水无¥=' + r.dayNoYuan,
    };
  },
});

must('P-163', 'R3 第 5 项：点统计卡＝服务端筛选＋滚到列表全屏位（nav 下沿）；再点同一张卡＝取消且不滚动', {
  run: async function () {
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const scrollCalls = [];
    const prevScroll = global.wx.pageScrollTo;
    const prevQuery = global.wx.createSelectorQuery;
    const prevInfo = global.wx.getSystemInfoSync;
    global.wx.pageScrollTo = function (opts) { scrollCalls.push(opts); };
    global.wx.createSelectorQuery = function () {
      return {
        select: function () { return this; },
        boundingClientRect: function (cb) { cb({ top: 300, left: 0, width: 375, height: 600 }); return this; },
        exec: function (cb) { if (cb) cb([]); },
      };
    };
    global.wx.getSystemInfoSync = function () { return { windowWidth: 375, pixelRatio: 1, statusBarHeight: 20 }; };
    try {
      state.handler = function (name, data) {
        if (data.action === 'list') return { result: { ok: true, data: { scope: 'all', list: [], hasMore: false } } };
        return { result: { ok: true, data: {} } };
      };
      state.app = trustedApp('admin', 'admin-r3');
      const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
      page.onShow();
      await page.loadList();
      page.pageScrollTop = 40;

      // R4-D4：onPickCircle 现在 await 重载完成后再滚（pageScrollTop 先置目标位、200ms 动画）
      await page.onPickCircle({ currentTarget: { dataset: { key: 'accepted' } } });
      await tick();
      const lastScroll = scrollCalls.length ? scrollCalls[scrollCalls.length - 1] : {};
      const afterPick = {
        status: (state.cloudCalls[state.cloudCalls.length - 1].data || {}).status,
        key: page.data.circleKey,
        scrollTop: scrollCalls.length ? lastScroll.scrollTop : null,
        duration: lastScroll.duration,
        calls: scrollCalls.length,
        pageScrollTop: page.pageScrollTop,
        style: page.__dialogs ? '' : '',
      };
      // 选中态：卡片 class + inline 底色（THEME.jade.action）
      const selectedStyle = page.data.statOn;

      const scrollsBefore = scrollCalls.length;
      await page.onPickCircle({ currentTarget: { dataset: { key: 'accepted' } } });
      await tick();
      const afterCancel = {
        cancelStatus: (state.cloudCalls[state.cloudCalls.length - 1].data || {}).status,
        key: page.data.circleKey,
        extraScrolls: scrollCalls.length - scrollsBefore,
      };
      return {
        afterPick: afterPick, afterCancel: afterCancel, selectedStyle: selectedStyle,
        expectedTop: 300 + 40 - (20 + 44),
      };
    } finally {
      if (prevScroll === undefined) delete global.wx.pageScrollTo; else global.wx.pageScrollTo = prevScroll;
      if (prevQuery === undefined) delete global.wx.createSelectorQuery; else global.wx.createSelectorQuery = prevQuery;
      if (prevInfo === undefined) delete global.wx.getSystemInfoSync; else global.wx.getSystemInfoSync = prevInfo;
    }
  },
  check: function (r) {
    return {
      pass:
        r.afterPick.status === 'accepted' && r.afterPick.key === 'accepted' &&
        r.afterPick.scrollTop === r.expectedTop && r.afterPick.duration === 200 &&
        r.afterPick.calls === 1 && r.afterPick.pageScrollTop === r.expectedTop &&
        r.selectedStyle.indexOf('background:#2D6A55') !== -1 &&
        r.afterCancel.cancelStatus === undefined && r.afterCancel.key === 'all' &&
        r.afterCancel.extraScrolls === 0,
      note: '选中：status=' + r.afterPick.status + ' key=' + r.afterPick.key +
        ' 滚动目标=' + r.afterPick.scrollTop + '（期望 ' + r.expectedTop + '，duration=' + r.afterPick.duration +
        '，调用=' + r.afterPick.calls + '，pageScrollTop=' + r.afterPick.pageScrollTop + '）样式=' + r.selectedStyle +
        ' ｜ 再点取消：status=' + r.afterCancel.cancelStatus + ' key=' + r.afterCancel.key +
        ' 额外滚动=' + r.afterCancel.extraScrolls,
    };
  },
});

must('P-164', 'R3 第 10 项：jade-state 五态默认文案照目标稿原句（欠款句=请联系管理员核实）＋三态图标（X 入库两张）', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const crypto = require('crypto');
    const cfg = wxMock.loadComponent('components/jade-state/jade-state.js');
    const views = {};
    ['empty', 'loading', 'error', 'forbidden', 'debt'].forEach(function (key) {
      const comp = wxMock.instantiateComponent(cfg, { state: key });
      comp.resolve();
      const v = comp.data.view || {};
      views[key] = {
        title: v.title, message: v.message, actionText: v.actionText,
        actionKind: v.actionKind, icon: v.icon, note: v.note,
      };
    });
    const fileOf = function (rel) {
      const full = path.join(wxMock.ROOT, rel);
      return {
        size: fs.existsSync(full) ? fs.statSync(full).size : 0,
        hash: fs.existsSync(full) ? crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex').toUpperCase() : '',
      };
    };
    return {
      views: views,
      wifi: fileOf('images/jade/active/state-wifi-off.png'),
      shield: fileOf('images/jade/active/state-shield-check.png'),
      clipboard: fileOf('images/jade/active/clipboard-list.png'),
    };
  },
  check: function (r) {
    const v = r.views;
    return {
      pass:
        v.empty.title === '还没有订单' && v.empty.message === '有新的补油申报时，会显示在这里。' &&
        v.empty.actionText === '刷新' && v.empty.actionKind === 'ghost' &&
        v.empty.icon === '/images/jade/active/clipboard-list.png' &&
        v.loading.message === '正在读取订单…' && v.loading.icon === '' &&
        v.error.title === '暂时没能加载' && v.error.message === '已填写的内容仍保留，请检查网络后重试。' &&
        v.error.actionText === '重新加载' && v.error.actionKind === 'primary' &&
        v.error.icon === '/images/jade/active/state-wifi-off.png' &&
        v.forbidden.title === '当前身份无法查看' && v.forbidden.message === '请联系管理员核实权限。' &&
        v.forbidden.actionText === '回到我的页面' && v.forbidden.actionKind === 'primary' &&
        v.forbidden.icon === '/images/jade/active/state-shield-check.png' &&
        v.debt.title === '暂不能提交新申报' &&
        v.debt.message === '当前欠款已触发申报限制。请联系管理员核实；本页不提供在线还款。' &&
        v.debt.note === '已填写的内容仍保留' &&
        r.wifi.size === 1911 && r.wifi.hash === 'CC5C60AAF53085E50B33AC40551B0E66F5602AEDDA39C14EA9C8F50EC48E21CC' &&
        r.shield.size === 2069 && r.shield.hash === 'A162258EB555BA13E163544CDBCB6F880ACA89BA2A11B4FF96010AB26ED7E7EB',
      note: 'empty=' + v.empty.title + '/' + v.empty.actionText + ' loading="' + v.loading.message + '"' +
        ' error=' + v.error.title + '/' + v.error.actionText + ' forbidden=' + v.forbidden.title + '/' + v.forbidden.actionText +
        ' debt=' + v.debt.title + '/' + v.debt.note + ' 图标=' + r.wifi.size + '+' + r.shield.size,
    };
  },
});

must('P-165', 'R3 第 10 项：jade-dialog danger 三预设原句（全角？/先不操作）＋ openDialog 返回 {confirm,content}', {
  run: async function () {
    const path = require('path');
    const mixin = require(path.join(wxMock.ROOT, 'components', 'jade-feedback', 'dialog-mixin.js'));
    const def = mixin.mix({ data: {} });
    const host = {
      data: Object.assign({}, def.data),
      setData: function (patch) {
        Object.keys(patch || {}).forEach(function (k) {
          if (k.indexOf('.') === -1) { this.data[k] = patch[k]; return; }
          const parts = k.split('.');
          let cur = this.data;
          for (let i = 0; i < parts.length - 1; i += 1) cur = cur[parts[i]];
          cur[parts[parts.length - 1]] = patch[k];
        }, this);
      },
    };
    Object.keys(def).forEach(function (k) { if (typeof def[k] === 'function') host[k] = def[k]; });

    const terminate = mixin.dangerPreset('terminate', { subject: 'A店 · 待接' });
    const disable = mixin.dangerPreset('disable', {});
    const remove = mixin.dangerPreset('delete', {});

    const pending = host.openDialog(Object.assign({ mode: 'input', value: 'v1' }, terminate));
    const opened = Object.assign({}, host.data.jadeDialog);
    host.onJadeDialogConfirm({ detail: { value: 'v2' } });
    const res = await pending;

    const cancelPending = host.openDialog({ title: '再开一次' });
    const reopenedVisible = host.data.jadeDialog.visible;
    host.onJadeDialogCancel();
    const cancelled = await cancelPending;

    return {
      terminate: terminate, disable: disable, remove: remove,
      opened: opened, res: res, reopenedVisible: reopenedVisible, cancelled: cancelled,
      visibleAfter: host.data.jadeDialog.visible,
      visibleAfterRaw: host.data['jadeDialog.visible'],
    };
  },
  check: function (r) {
    return {
      pass:
        r.terminate.danger === true && r.terminate.title === '确认终止订单？' &&
        r.terminate.subject === 'A店 · 待接' &&
        r.terminate.message === '停止后续流程，不重写已经发生的账务。' &&
        r.terminate.confirmText === '确认终止订单' && r.terminate.cancelText === '先不操作' &&
        r.disable.title === '确认停用账号？' && r.disable.subject === '老李饭店' &&
        r.disable.message === '账号将不能继续正常使用；历史记录保留。' &&
        r.remove.title === '确认注销用户？' &&
        r.remove.message === '软删除当前用户记录；该微信号之后可重新注册。' &&
        r.opened.visible === true && r.opened.mode === 'input' && r.opened.value === 'v1' &&
        r.res.confirm === true && r.res.content === 'v2' &&
        r.reopenedVisible === true && r.cancelled.confirm === false && r.visibleAfter === false,
      note: '终止=' + r.terminate.title + '/' + r.terminate.subject + '/' + r.terminate.cancelText +
        ' 停用=' + r.disable.title + ' 注销=' + r.remove.title +
        ' openDialog=' + r.opened.mode + '/' + r.opened.value + ' → ' + JSON.stringify(r.res) +
        ' cancel=' + JSON.stringify(r.cancelled),
    };
  },
});

must('P-166', 'R3 第 10 项：八面无 wx.show* 静默残留 —— 四页 + complete-sheet 清零；bottom-nav 仅 jade 分支外保留旧通道', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const showRe = /wx\.(showToast|showModal|showLoading|hideLoading)/g;
    const clean = [
      'pages/staff/requests/requests.js', 'pages/staff/requests/detail.js',
      'pages/finance/summary/summary.js', 'pages/finance/ledger-detail/ledger-detail.js',
      'components/complete-sheet/complete-sheet.js',
    ];
    const leftovers = {};
    clean.forEach(function (rel) {
      const js = fs.readFileSync(path.join(wxMock.ROOT, rel), 'utf8');
      leftovers[rel] = (js.match(showRe) || []).length;
    });
    const navJs = fs.readFileSync(path.join(wxMock.ROOT, 'components/bottom-nav/bottom-nav.js'), 'utf8');
    const navHits = (navJs.match(showRe) || []).length;
    const navLegacyOnly = navJs.indexOf("if (this.data.jade) this.showJadeToast('打开失败');") !== -1 &&
      navJs.indexOf("else wx.showToast({ title: '打开失败', icon: 'none' });") !== -1;
    const navWxml = fs.readFileSync(path.join(wxMock.ROOT, 'components/bottom-nav/bottom-nav.wxml'), 'utf8');
    const nodes = {};
    [['pages/staff/requests/requests', 'onListStateAction', 'onJadeDialogConfirm'],
      ['pages/staff/requests/detail', 'onLoadStateAction', 'onJadeDialogConfirm'],
      ['pages/finance/summary/summary', 'onStreamStateAction', 'onJadeDialogConfirm'],
      ['pages/finance/ledger-detail/ledger-detail', 'onLoadStateAction', 'onJadeDialogConfirm']].forEach(function (row) {
      const base = path.join(wxMock.ROOT, row[0]);
      const wxml = fs.readFileSync(base + '.wxml', 'utf8');
      const json = JSON.parse(fs.readFileSync(base + '.json', 'utf8'));
      nodes[row[0]] = {
        feedback: wxml.indexOf('<jade-feedback') !== -1 && wxml.indexOf('toast-visible="{{jadeToastVisible}}"') !== -1,
        dialog: wxml.indexOf('<jade-dialog') !== -1 && wxml.indexOf('bind:confirm="' + row[2] + '"') !== -1,
        stateAction: wxml.indexOf('bind:action="' + row[1] + '"') !== -1,
        registered: !!(json.usingComponents && json.usingComponents['jade-state'] &&
          json.usingComponents['jade-dialog'] && json.usingComponents['jade-feedback']),
      };
    });
    return {
      leftovers: leftovers, navHits: navHits, navLegacyOnly: navLegacyOnly,
      navToastNode: navWxml.indexOf('<jade-feedback') !== -1 &&
        navWxml.indexOf('toast-visible="{{jadeToastVisible}}"') !== -1,
      nodes: nodes,
    };
  },
  check: function (r) {
    const keys = Object.keys(r.leftovers);
    const allClean = keys.every(function (k) { return r.leftovers[k] === 0; });
    const allWired = Object.keys(r.nodes).every(function (k) {
      const n = r.nodes[k];
      return n.feedback && n.dialog && n.stateAction && n.registered;
    });
    return {
      pass: allClean && r.navHits === 1 && r.navLegacyOnly === true && r.navToastNode === true && allWired,
      note: '静态残留=' + JSON.stringify(r.leftovers) + ' bottom-nav=' + r.navHits +
        '（旧分支唯一）=' + r.navLegacyOnly + ' 底栏toast节点=' + r.navToastNode +
        ' 四页接线=' + JSON.stringify(r.nodes),
    };
  },
});

must('P-167', 'R3 第 1/2/4/5/6 项：jade.wxss 量值（重叠 -17.5px / 硬角 0 / chips 44-15-13-10 / 金额 nowrap / 选中态）＋THEME 金额色', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const css = fs.readFileSync(path.join(wxMock.ROOT, 'styles', 'jade.wxss'), 'utf8');
    const requestsJs = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/requests.js'), 'utf8');
    const summaryJs = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.js'), 'utf8');
    const requestsWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/requests/requests.wxml'), 'utf8');
    const summaryWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.wxml'), 'utf8');
    const t = CONFIG.THEME;
    return {
      overlap: /\.jade\.jade--manage \.jade-r4-work \{[^}]*margin-top: -18px/.test(css),
      hardCorner: /\.jade \.jade-order-row \{[^}]*border-radius: 0/.test(css),
      chips: /\.jade \.jade-chip \{[^}]*min-height: 44px[^}]*padding: 0 13px[^}]*border-radius: 10px[^}]*font-size: 15px/.test(css),
      nowrapRows: /\.jade \.jade-ledger-row__amount \{[^}]*white-space: nowrap/.test(css),
      nowrapCard: /\.jade \.jade-ledger-card__value \{[^}]*white-space: nowrap/.test(css),
      statSelected: /\.jade \.jade-stat--selected \.jade-stat__value \{ color: #FFFFFF; \}/.test(css) &&
        /\.jade \.jade-ledger-card--selected \.jade-ledger-card__value \{ color: #FFFFFF; \}/.test(css),
      statOnAction: requestsJs.indexOf("statOn: 'background:' + JADE.action") !== -1 &&
        summaryJs.indexOf("statOn: 'background:' + CONFIG.THEME.jade.action") !== -1,
      noChipsRow: requestsWxml.indexOf('class="jade-chip"') === -1 &&
        requestsWxml.indexOf('jade-chips') === -1 &&
        summaryWxml.indexOf('jade-chips') === -1 && summaryWxml.indexOf('jade-filter-link') === -1,
      theme: {
        action: t.jade.action, income: t.ledgerIncomeText, expense: t.ledgerExpenseText, debt: t.jade.debt,
      },
    };
  },
  check: function (r) {
    return {
      pass:
        r.overlap && r.hardCorner && r.chips && r.nowrapRows && r.nowrapCard && r.statSelected &&
        r.statOnAction && r.noChipsRow &&
        r.theme.action === '#2D6A55' && r.theme.income === '#203129' &&
        r.theme.expense === '#426B80' && r.theme.debt === '#C5221F',
      note: '重叠=' + r.overlap + ' 硬角=' + r.hardCorner + ' chips=' + r.chips +
        ' nowrap明细/卡=' + r.nowrapRows + '/' + r.nowrapCard + ' 选中反色=' + r.statSelected +
        ' 卡底色走 THEME=' + r.statOnAction + ' chips已撤=' + r.noChipsRow +
        ' 令牌=' + JSON.stringify(r.theme),
    };
  },
});

must('P-168', 'R3 第 10 项：五态在各面接线 —— 订单/账面/待确认/详情/账目 loading 文案与空态名词按页替换', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const read = function (rel) { return fs.readFileSync(path.join(wxMock.ROOT, rel), 'utf8'); };
    const requests = read('pages/staff/requests/requests.wxml');
    const requestsJs = read('pages/staff/requests/requests.js');
    const detail = read('pages/staff/requests/detail.wxml');
    const summary = read('pages/finance/summary/summary.wxml');
    const ledger = read('pages/finance/ledger-detail/ledger-detail.wxml');
    return {
      orders: requests.indexOf('state="loading" message="正在读取订单…"') !== -1 &&
        requests.indexOf('bind:action="onListStateAction"') !== -1 &&
        // 空态文案按「圈 + 是否筛选」动态给（B17-8）：原句在 JS 里
        requestsJs.indexOf('有新的补油申报时，会显示在这里。') !== -1,
      detailLoading: detail.indexOf('state="loading" message="正在读取订单…"') !== -1 &&
        detail.indexOf('state="forbidden"') !== -1 && detail.indexOf('state="error"') !== -1,
      ledgerStream: summary.indexOf('state="loading" message="正在读取流水…"') !== -1 &&
        summary.indexOf('message="有新的账目时，会显示在这里。"') !== -1,
      pending: summary.indexOf('state="loading" message="正在读取待确认…"') !== -1 &&
        summary.indexOf('message="有新的待确认时，会显示在这里。"') !== -1,
      account: ledger.indexOf('state="loading" message="正在读取账目…"') !== -1 &&
        ledger.indexOf('state="forbidden"') !== -1 && ledger.indexOf('state="error"') !== -1,
      debtVariantInComponent: read('components/jade-state/jade-state.js').indexOf('暂不能提交新申报') !== -1 &&
        requests.indexOf('state="debt"') === -1 && summary.indexOf('state="debt"') === -1,
    };
  },
  check: function (r) {
    return {
      pass: r.orders && r.detailLoading && r.ledgerStream && r.pending && r.account && r.debtVariantInComponent,
      note: '订单=' + r.orders + ' 详情=' + r.detailLoading + ' 流水=' + r.ledgerStream +
        ' 待确认=' + r.pending + ' 账目=' + r.account +
        ' 欠款变体（只组件不接页面）=' + r.debtVariantInComponent,
    };
  },
});

must('P-169', 'R3-R1：jade-state 图标直渲（无命名 slot；扩展点＝页面传 icon 属性）—— 防“图标块空白”回归', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'components/jade-state/jade-state.wxml'), 'utf8');
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'components/jade-state/jade-state.js'), 'utf8');
    const css = fs.readFileSync(path.join(wxMock.ROOT, 'components/jade-state/jade-state.wxss'), 'utf8');
    return {
      noSlot: wxml.indexOf('<slot') === -1,
      bareImage: wxml.indexOf('<image class="jade-state__icon-img" src="{{view.icon}}"') !== -1,
      noMultipleSlots: js.indexOf('multipleSlots') === -1,
      threeIcons: ['clipboard-list', 'state-wifi-off', 'state-shield-check'].every(function (name) {
        return js.indexOf('/images/jade/active/' + name + '.png') !== -1;
      }),
      iconClassStyled: css.indexOf('.jade-state__icon-img') !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.noSlot && r.bareImage && r.noMultipleSlots && r.threeIcons && r.iconClassStyled,
      note: '无slot=' + r.noSlot + ' 裸image=' + r.bareImage + ' 未开multipleSlots=' + r.noMultipleSlots +
        ' 三路径在=' + r.threeIcons + ' 类有样式=' + r.iconClassStyled,
    };
  },
});

must('P-170', 'R4-D1：大标题全站 700（含用户侧），字号 27/23/24 与其余字重口径不动', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const css = fs.readFileSync(path.join(wxMock.ROOT, 'styles', 'jade.wxss'), 'utf8');
    return {
      base: /\.jade \.jade-main-title \{ font-weight: 700; line-height: 1\.3; \}/.test(css),
      layer: /\.jade\.jade--layer \.jade-main-title \{ font-size: 27px; \}/.test(css),
      order: /\.jade\.jade--order \.jade-main-title \{ font-size: 23px; \}/.test(css),
      focus: /\.jade\.jade--focus \.jade-main-title \{ font-size: 24px; \}/.test(css),
      manage: /\.jade\.jade--manage \.jade-main-title \{ font-size: 27px; \}/.test(css),
      navTitle: /\.jade \.jade-nav-title \{ font-size: 13px; font-weight: 500/.test(css),
      noStroke: css.indexOf('-webkit-text-stroke') === -1,
    };
  },
  check: function (r) {
    return {
      pass: r.base && r.layer && r.order && r.focus && r.manage && r.navTitle && r.noStroke,
      note: '基类700=' + r.base + ' 字号27/23/24=' + [r.layer, r.order, r.focus].join('/') +
        ' 管理27=' + r.manage + ' navTitle13/500=' + r.navTitle + ' 无描边=' + r.noStroke,
    };
  },
});

must('P-171', 'R4-D2：账单页三卡压入 hero 17.5px（与订单页同口径）', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const css = fs.readFileSync(path.join(wxMock.ROOT, 'pages', 'finance', 'summary', 'summary.wxss'), 'utf8');
    const hero = fs.readFileSync(path.join(wxMock.ROOT, 'styles', 'jade.wxss'), 'utf8');
    return {
      stats: /\.ledger-stats \{[^}]*margin-top: -18px/.test(css),
      heroPad: /\.jade\.jade--manage \.jade-main-hero \{ padding: 10px 16px 34px; \}/.test(hero),
    };
  },
  check: function (r) {
    return { pass: r.stats && r.heroPad, note: '三卡负边距=' + r.stats + ' hero下内距34px=' + r.heroPad };
  },
});

must('P-172', 'R5-D1：账单 hero＋三卡在 `.ledger-stream`（普通 view，整页滚动）内；内嵌 scroll-view/refresher/pull-ball 全清；内边距下沉 .ledger-stream-body', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages', 'finance', 'summary', 'summary.wxml'), 'utf8');
    const css = fs.readFileSync(path.join(wxMock.ROOT, 'pages', 'finance', 'summary', 'summary.wxss'), 'utf8');
    // 注释里会写「refresher-*/pull-ball/已刷新 已退场」——静态检查只看标签本体。
    const body = wxml.replace(/<!--[\s\S]*?-->/g, '');
    // R5-D1：滚动载体改成普通 view —— 取最后一个 `.ledger-stream` 的开标签位置。
    const scrollAt = wxml.lastIndexOf('<view class="ledger-stream"');
    return {
      heroInScroll: scrollAt !== -1 && wxml.indexOf('class="jade-main-hero jade-header"', scrollAt) !== -1,
      statsInScroll: scrollAt !== -1 && wxml.indexOf('class="ledger-stats"', scrollAt) !== -1,
      noEmbeddedScroll: !(body.match(/<scroll-view[^>]*scroll-y/g) || []).length && body.indexOf('refresher-') === -1 &&
        body.indexOf('<pull-ball') === -1 && body.indexOf('已刷新') === -1,
      bodyWrap: wxml.indexOf('class="ledger-stream-body"') !== -1,
      streamPad: /\.ledger-stream \{[\s\S]*?padding: 0 0 20rpx/.test(css),
      bodyPad: /\.ledger-stream-body \{ padding: 0 18px; \}/.test(css),
      // 只查规则本体（注释里会提到这条已删规则的名字，不算残留）
      oldRuleGone: !/\.ledger-page > \.jade-main-hero \{/.test(css),
    };
  },
  check: function (r) {
    return {
      pass: r.heroInScroll && r.statsInScroll && r.noEmbeddedScroll && r.bodyWrap && r.streamPad && r.bodyPad && r.oldRuleGone,
      note: 'hero在内=' + r.heroInScroll + ' 三卡在内=' + r.statsInScroll + ' 无内嵌滚动=' + r.noEmbeddedScroll +
        ' body层=' + r.bodyWrap +
        ' 滚动区padding=' + r.streamPad + ' body内距=' + r.bodyPad + ' 旧规则已删=' + r.oldRuleGone,
    };
  },
});

must('P-173', 'R4-D4：点卡滚动在重载后执行（await＋cardScrollPending 跳过 restore）＋200ms 动画＋先记目标位', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'pages', 'staff', 'requests', 'requests.js'), 'utf8');
    return {
      pending: js.indexOf('this.cardScrollPending = true;') !== -1 &&
        js.indexOf('await this.loadList();') !== -1 &&
        js.indexOf('this.cardScrollPending = false;') !== -1,
      guard: js.indexOf('if (!this.cardScrollPending) session.restorePageScroll(this.pageScrollTop);') !== -1,
      animation: js.indexOf('wx.pageScrollTo({ scrollTop: top, duration: 200 })') !== -1,
      rememberTop: js.indexOf('self.pageScrollTop = top;') !== -1,
      cancelNoScroll: /if \(this\.data\.circleKey === key && this\.data\.statusFilter === value\) \{[\s\S]*?this\.loadList\(\);[\s\S]*?return;/.test(js),
    };
  },
  check: function (r) {
    return {
      pass: r.pending && r.guard && r.animation && r.rememberTop && r.cancelNoScroll,
      note: 'await链路=' + r.pending + ' 跳过restore=' + r.guard + ' 200ms=' + r.animation +
        ' 先记位=' + r.rememberTop + ' 取消不滚=' + r.cancelNoScroll,
    };
  },
});

must('P-174', 'A05：summary 与 ledger-stats 两页都去 initialRenderingCache；账面单次恢复不回退；统计页走页面级滚动＋页面级下拉', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const summaryJson = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.json'), 'utf8'));
    const statsJson = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/ledger-stats/ledger-stats.json'), 'utf8'));
    const summaryJs = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/summary/summary.js'), 'utf8');
    const statsJs = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/ledger-stats/ledger-stats.js'), 'utf8');
    const statsWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/ledger-stats/ledger-stats.wxml'), 'utf8');
    return {
      summaryNoCache: summaryJson.initialRenderingCache === undefined,
      statsNoCache: statsJson.initialRenderingCache === undefined,
      summarySingle: summaryJs.indexOf('restoreStreamScroll') !== -1 &&
        summaryJs.indexOf('wx.pageScrollTo({ scrollTop: top, duration: 0 })') !== -1,
      statsPageLevel: !(statsWxml.match(/<scroll-view[^>]*scroll-y/g) || []).length &&
        statsJson.enablePullDownRefresh === true &&
        statsJs.indexOf('session.restorePageScroll') !== -1 &&
        statsJs.indexOf('onPageScroll') !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.summaryNoCache === true && r.statsNoCache === true &&
        r.summarySingle === true && r.statsPageLevel === true,
      note: '去静态缓存 summary/stats=' + r.summaryNoCache + '/' + r.statsNoCache +
        ' 账面单次恢复=' + r.summarySingle + ' 统计页级滚动/下拉=' + r.statsPageLevel,
    };
  },
});

must('P-175', 'R4-D6/D7：hero 小字 manage 域 13px/400；用户「查看进度」右对齐规则在位', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const css = fs.readFileSync(path.join(wxMock.ROOT, 'styles', 'jade.wxss'), 'utf8');
    return {
      eyebrow: /\.jade\.jade--manage \.jade-main-eyebrow \{ font-size: 13px; font-weight: 400; \}/.test(css),
      sub: /\.jade\.jade--manage \.jade-main-sub \{ font-size: 13px; font-weight: 400; \}/.test(css),
      note: /\.jade \.jade-header-note \{ color: #C3D6CA; \}/.test(css),
      linkRight: /\.jade \.jade-latest-actions \.jade-main-link \{ text-align: right; \}/.test(css),
      userSmallUntouched: /\.jade \.jade-main-note \{ font-size: 14px/.test(css),
    };
  },
  check: function (r) {
    return {
      pass: r.eyebrow && r.sub && r.note && r.linkRight && r.userSmallUntouched,
      note: 'eyebrow/sub 13/400=' + r.eyebrow + '/' + r.sub + ' 小字色=' + r.note +
        ' 查看进度右对齐=' + r.linkRight + ' 用户侧14px未动=' + r.userSmallUntouched,
    };
  },
});

must('P-176', 'R5-D1 静态：账面默认分支无内嵌 scroll-view / refresher-* / pull-ball / 「已刷新」；json 开页面级下拉且不注册 pull-ball', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages', 'finance', 'summary', 'summary.wxml'), 'utf8');
    const body = wxml.replace(/<!--[\s\S]*?-->/g, '');
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'pages', 'finance', 'summary', 'summary.js'), 'utf8');
    const code = js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const json = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'pages', 'finance', 'summary', 'summary.json'), 'utf8'));
    return {
      noScrollView: !(body.match(/<scroll-view[^>]*scroll-y/g) || []).length,
      noRefresher: body.indexOf('refresher-') === -1,
      noBall: body.indexOf('<pull-ball') === -1,
      noDoneText: body.indexOf('已刷新') === -1,
      streamView: body.indexOf('class="ledger-stream" data-part="ledger-stream"') !== -1,
      jsonPull: json.enablePullDownRefresh === true &&
        !(json.usingComponents && json.usingComponents['pull-ball']),
      codeClean: code.indexOf('refresher') === -1 && code.indexOf('refreshTriggered') === -1 &&
        code.indexOf('refreshStatus') === -1 && code.indexOf('onRefreshStatus') === -1,
      handlers: code.indexOf('async onPullDownRefresh()') !== -1 &&
        code.indexOf('onPageScroll(e)') !== -1 && code.indexOf('wx.stopPullDownRefresh()') !== -1 &&
        code.indexOf('typeof wx.pageScrollTo === \'function\'') !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.noScrollView && r.noRefresher && r.noBall && r.noDoneText && r.streamView &&
        r.jsonPull && r.codeClean && r.handlers,
      note: '无scroll-view=' + r.noScrollView + ' 无refresher=' + r.noRefresher + ' 无pull-ball=' + r.noBall +
        ' 无「已刷新」=' + r.noDoneText + ' 普通view挂点=' + r.streamView + ' json页面级下拉=' + r.jsonPull +
        ' 代码已清=' + r.codeClean + ' 三个处理器在位=' + r.handlers,
    };
  },
});

must('P-177', 'R5-D1 刷新语义：头部月<当前月→补更新的月份（不重置）；否则回当月＋回顶；成功/失败都恰一次 stopPullDownRefresh', {
  run: async function () {
    const path = require('path');
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const ledgerUtil = require(path.join(wxMock.ROOT, 'utils', 'ledger.js'));
    const current = ledgerUtil.currentMonth();
    const older = ledgerUtil.shiftMonth(current, -2);
    const calls = [];
    let mode = 'ok';
    state.handler = function (name, data) {
      calls.push(data.action + ':' + data.month);
      if (mode === 'fail') return { result: { ok: false, code: 'INTERNAL', message: '服务异常，请稍后重试' } };
      if (data.action === 'overview') {
        return { result: { ok: true, data: { month: data.month, income: 1, expense: 0, balance: 0, pendingCount: 0, ranking: [] } } };
      }
      return { result: { ok: true, data: { month: data.month, list: [], nextCursor: '', hasMore: false } } };
    };
    state.app = { globalData: { role: 'finance', openid: 'fin-r5-refresh' } };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    page.navH = 0; page.windowHeight = 400; page.streamTopDoc = 0; page.streamContentHeight = 900;
    page.baseMonth = older;
    page.streamMonths = [older];
    page.monthCache = {};
    page.monthCache[older] = { month: older, income: 1, expense: 0, balance: 0, pendingCount: 0, ranking: [] };
    page.entries = [{
      id: 'row-' + older, source: 'ledger_entry', direction: 'income', amount: 1,
      occurred_at: new Date(older + '-05T04:00:00.000Z'), confirmed: true,
    }];
    page.setData({
      month: older, baseMonth: older, monthText: ledgerUtil.monthLabel(older),
      hasMore: false, streamScrollTop: 0, days: page.buildBlocks(),
    });
    const stops = [];
    const prevStop = global.wx.stopPullDownRefresh;
    global.wx.stopPullDownRefresh = function () { stops.push(1); };
    try {
      // ① 头部月 < 当前月 → 补更新的月份（不重置）
      await page.onPullDownRefresh();
      await tick();
      const prepend = { months: page.streamMonths.join(','), stops: stops.length, resets: page.data.month === current };
      // ② 失败路径 → 仍然恰一次 stop，且列表不动
      mode = 'fail';
      page.streamMonths = [older];
      const rowsBeforeFail = page.entries.length;
      await page.onPullDownRefresh();
      await tick();
      const failed = { stops: stops.length, rowsUnchanged: page.entries.length === rowsBeforeFail };
      // ③ 头部月 == 当前月 → 回当月标准视图＋回顶（data 与实例字段同时清零）
      mode = 'ok';
      page.baseMonth = current;
      page.streamMonths = [current];
      page.monthCache[current] = { month: current, income: 1, expense: 0, balance: 0, pendingCount: 0, ranking: [] };
      page.setData({ month: current, baseMonth: current, monthText: ledgerUtil.monthLabel(current), streamScrollTop: 300 });
      page.currentStreamTop = 300;
      const listBefore = calls.filter(function (c) { return c.indexOf('list:') === 0; }).length;
      await page.onPullDownRefresh();
      await tick();
      const reset = {
        listDelta: calls.filter(function (c) { return c.indexOf('list:') === 0; }).length - listBefore,
        dataScrollTop: page.data.streamScrollTop,
        currentScrollTop: page.currentStreamTop,
        stops: stops.length,
      };
      return {
        prepend: prepend, failed: failed, reset: reset,
        current: current, older: older, next: ledgerUtil.shiftMonth(older, 1), calls: calls.join(' '),
      };
    } finally {
      if (prevStop === undefined) delete global.wx.stopPullDownRefresh; else global.wx.stopPullDownRefresh = prevStop;
    }
  },
  check: function (r) {
    return {
      pass:
        r.prepend.months === r.next + ',' + r.older &&
        r.prepend.stops === 1 && r.prepend.resets === false &&
        r.failed.stops === 2 && r.failed.rowsUnchanged === true &&
        r.reset.listDelta === 1 && r.reset.dataScrollTop === 0 && r.reset.currentScrollTop === 0 &&
        r.reset.stops === 3,
      note: 'prepend=' + JSON.stringify(r.prepend) + ' 失败=' + JSON.stringify(r.failed) +
        ' 重置=' + JSON.stringify(r.reset) + ' 请求=' + r.calls,
    };
  },
});

must('P-178', 'R5-D1 到顶正反例：streamMoved=true 时 onPageScroll(0) 触发 prepend；未滚动过（streamMoved=false）不触发', {
  run: async function () {
    const path = require('path');
    const tick = function () { return new Promise(function (r) { setImmediate(r); }); };
    const ledgerUtil = require(path.join(wxMock.ROOT, 'utils', 'ledger.js'));
    const current = ledgerUtil.currentMonth();
    const older = ledgerUtil.shiftMonth(current, -2);
    const calls = [];
    state.handler = function (name, data) {
      calls.push(data.action + ':' + data.month);
      if (data.action === 'overview') {
        return { result: { ok: true, data: { month: data.month, income: 1, expense: 0, balance: 0, pendingCount: 0, ranking: [] } } };
      }
      return { result: { ok: true, data: { month: data.month, list: [], nextCursor: '', hasMore: false } } };
    };
    state.app = { globalData: { role: 'finance', openid: 'fin-r5-top' } };
    const build = function (moved) {
      const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
      page.navH = 0; page.windowHeight = 400; page.streamTopDoc = 0; page.streamContentHeight = 900;
      page.baseMonth = older; page.streamMonths = [older];
      page.monthCache = {};
      page.monthCache[older] = { month: older, income: 1, expense: 0, balance: 0, pendingCount: 0, ranking: [] };
      page.entries = [{
        id: 'row-' + older, source: 'ledger_entry', direction: 'income', amount: 1,
        occurred_at: new Date(older + '-05T04:00:00.000Z'), confirmed: true,
      }];
      page.setData({ month: older, baseMonth: older, monthText: ledgerUtil.monthLabel(older), hasMore: false, days: page.buildBlocks() });
      page.streamMoved = moved;
      return page;
    };
    // 正例：确实滚动过 → 到顶触发 prepend（补更新的月份）
    const movedPage = build(true);
    const beforeMoved = calls.length;
    movedPage.onPageScroll({ scrollTop: 0 });
    await tick();
    await tick();
    const moved = {
      newCalls: calls.length - beforeMoved,
      months: movedPage.streamMonths.join(','),
    };
    // 负例：刚进页面（没滚动过）→ 到顶什么都不做
    const freshPage = build(false);
    const beforeFresh = calls.length;
    freshPage.onPageScroll({ scrollTop: 0 });
    await tick();
    await tick();
    const fresh = { newCalls: calls.length - beforeFresh, months: freshPage.streamMonths.join(',') };
    return { moved: moved, fresh: fresh, older: older, current: current, next: ledgerUtil.shiftMonth(older, 1) };
  },
  check: function (r) {
    return {
      pass: r.moved.newCalls > 0 && r.moved.months === r.next + ',' + r.older &&
        r.fresh.newCalls === 0 && r.fresh.months === r.older,
      note: '滚动过：新请求=' + r.moved.newCalls + ' 月份=' + r.moved.months +
        ' ｜ 未滚动：新请求=' + r.fresh.newCalls + ' 月份=' + r.fresh.months,
    };
  },
});

must('P-179', 'R6-D2：三卡数字取自 `oilRequest {action:stats}`（只带 action）；无缓存先显示 `—`；staff/finance 映射按角色', {
  run: async function () {
    const calls = [];
    state.handler = function (name, data) {
      calls.push({ name: name, data: data });
      if (data.action === 'stats') {
        return { result: { ok: true, data: { pending: 7, accepted: 3, booked: 2, pendingConfirm: 5 } } };
      }
      if (data.action === 'list') return { result: { ok: true, data: { scope: 'all', list: [] } } };
      return { result: { ok: true, data: {} } };
    };
    state.app = trustedApp('staff', 'staff-r6');
    const staff = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    const beforeAny = (staff.data.stats || []).map(function (c) { return c.key + ':' + c.value; }).join(',');
    await staff.loadStats();
    const staffCards = (staff.data.stats || []).map(function (c) { return c.key + ':' + c.value; }).join(',');
    const statsCall = calls.filter(function (c) { return c.data.action === 'stats'; })[0] || { name: '', data: {} };
    const onlyAction = Object.keys(statsCall.data).join(',') === 'action' && statsCall.name === 'oilRequest';
    state.app = trustedApp('finance', 'fin-r6');
    const finance = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    finance.onShow();
    await finance.loadStats();
    const financeCards = (finance.data.stats || []).map(function (c) { return c.key + ':' + c.value; }).join(',');
    return { beforeAny: beforeAny, staffCards: staffCards, financeCards: financeCards, onlyAction: onlyAction };
  },
  check: function (r) {
    return {
      pass:
        r.beforeAny === 'pending:—,accepted:—,booked:—' &&
        r.staffCards === 'pending:7,accepted:3,booked:2' &&
        r.financeCards === 'pending:7,accepted:3,pendingConfirm:5' &&
        r.onlyAction === true,
      note: '无缓存=' + r.beforeAny + ' ｜ staff=' + r.staffCards + ' ｜ finance=' + r.financeCards +
        ' ｜ stats 入参只带 action=' + r.onlyAction,
    };
  },
});

must('P-180', 'R6-D2：筛选期不重取 stats —— 数字保持上一次全量值（变的是列表，不是数字）', {
  run: async function () {
    const calls = [];
    let statsPayload = { pending: 7, accepted: 3, booked: 2, pendingConfirm: 0 };
    state.handler = function (name, data) {
      calls.push({ name: name, data: data });
      if (data.action === 'stats') return { result: { ok: true, data: statsPayload } };
      if (data.action === 'list') return { result: { ok: true, data: { scope: 'all', list: [] } } };
      return { result: { ok: true, data: {} } };
    };
    state.app = trustedApp('staff', 'staff-r6-hold');
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    page.onShow();
    await page.loadStats();
    const first = (page.data.stats || []).map(function (c) { return c.value; }).join(',');
    const statsBefore = calls.filter(function (c) { return c.data.action === 'stats'; }).length;
    // 点「待接」筛选（clean=false）→ 列表重拉，但 stats 不重取、数字不变
    await page.onPickCircle({ currentTarget: { dataset: { key: 'pending' } } });
    const statsAfter = calls.filter(function (c) { return c.data.action === 'stats'; }).length;
    const held = (page.data.stats || []).map(function (c) { return c.value; }).join(',');
    // 服务端数字变了也没关系：筛选期不取 → 仍显示旧值
    statsPayload = { pending: 9, accepted: 4, booked: 6, pendingConfirm: 0 };
    await page.loadList();
    const stillHeld = (page.data.stats || []).map(function (c) { return c.value; }).join(',');
    return { first: first, held: held, stillHeld: stillHeld, statsBefore: statsBefore, statsAfter: statsAfter };
  },
  check: function (r) {
    return {
      pass: r.first === '7,3,2' && r.held === '7,3,2' && r.stillHeld === '7,3,2' && r.statsAfter === r.statsBefore,
      note: '首次=' + r.first + ' 筛选后=' + r.held + ' 再拉一次=' + r.stillHeld +
        ' ｜ stats 调用 ' + r.statsBefore + '→' + r.statsAfter,
    };
  },
});

must('P-181', 'R6-D2：下拉刷新重取 stats；取消筛选回「全部」（clean 重拉）也重取', {
  run: async function () {
    const calls = [];
    let statsPayload = { pending: 7, accepted: 3, booked: 2, pendingConfirm: 0 };
    state.handler = function (name, data) {
      calls.push({ name: name, data: data });
      if (data.action === 'stats') return { result: { ok: true, data: statsPayload } };
      if (data.action === 'list') return { result: { ok: true, data: { scope: 'all', list: [] } } };
      return { result: { ok: true, data: {} } };
    };
    const countStats = function () { return calls.filter(function (c) { return c.data.action === 'stats'; }).length; };
    state.app = trustedApp('staff', 'staff-r6-refresh');
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    page.onShow();
    await page.loadStats();
    const afterEntry = countStats();
    // ① 下拉刷新 → 并行重取
    statsPayload = { pending: 8, accepted: 3, booked: 2, pendingConfirm: 0 };
    await page.onPullDownRefresh();
    await new Promise(function (r) { setImmediate(r); });
    const afterPull = { stats: countStats(), values: (page.data.stats || []).map(function (c) { return c.value; }).join(',') };
    // ② 先筛选再取消 → 回「全部」的 clean 重拉再取一次
    await page.onPickCircle({ currentTarget: { dataset: { key: 'pending' } } });
    const filtered = countStats();
    statsPayload = { pending: 11, accepted: 3, booked: 2, pendingConfirm: 0 };
    await page.onPickCircle({ currentTarget: { dataset: { key: 'pending' } } }); // 取消回全部
    await new Promise(function (r) { setImmediate(r); });
    const afterCancel = { stats: countStats(), values: (page.data.stats || []).map(function (c) { return c.value; }).join(',') };
    return { afterEntry: afterEntry, afterPull: afterPull, filtered: filtered, afterCancel: afterCancel };
  },
  check: function (r) {
    return {
      pass:
        // 下拉：刷新主体(时机③) + 其后的 clean 全量重拉(时机④) —— 1~2 次都在 X 裁定内
        r.afterPull.stats > r.afterEntry && r.afterPull.stats <= r.afterEntry + 2 && r.afterPull.values === '8,3,2' &&
        r.filtered === r.afterPull.stats &&
        r.afterCancel.stats > r.filtered && r.afterCancel.stats <= r.filtered + 2 && r.afterCancel.values === '11,3,2',
      note: '进入=' + r.afterEntry + ' 下拉后=' + JSON.stringify(r.afterPull) +
        ' 筛选期=' + r.filtered + ' 取消回全部后=' + JSON.stringify(r.afterCancel),
    };
  },
});

must('P-182', 'R6-D2：stats 失败静默保持上次值（不清零/不造假/不弹 toast），列表不受影响', {
  run: async function () {
    let mode = 'ok';
    const calls = [];
    state.handler = function (name, data) {
      calls.push({ name: name, data: data });
      if (data.action === 'stats') {
        if (mode === 'fail') return { result: { ok: false, code: 'INTERNAL', message: '服务异常' } };
        return { result: { ok: true, data: { pending: 7, accepted: 3, booked: 2, pendingConfirm: 0 } } };
      }
      if (data.action === 'list') {
        return { result: { ok: true, data: { scope: 'all', list: [{ _id: 'r1', amount: 10, status: 'pending', contact_name: 'A店', created_at: 1, status_logs: [] }] } } };
      }
      return { result: { ok: true, data: {} } };
    };
    state.app = trustedApp('staff', 'staff-r6-fail');
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/requests/requests.js'));
    page.onShow();
    await page.loadStats();
    const before = (page.data.stats || []).map(function (c) { return c.value; }).join(',');
    const toastsBefore = state.toasts.length;
    mode = 'fail';
    await page.loadStats();
    const afterFail = {
      values: (page.data.stats || []).map(function (c) { return c.value; }).join(','),
      toasts: state.toasts.length - toastsBefore,
      jadeToast: page.data.jadeToastText,
      fetching: page.statsFetching,
    };
    // 列表照常（失败不影响列表链）
    await page.loadList();
    const listOk = (page.data.list || []).length === 1 && page.data.loading === false;
    return { before: before, afterFail: afterFail, listOk: listOk };
  },
  check: function (r) {
    return {
      pass: r.before === '7,3,2' && r.afterFail.values === '7,3,2' &&
        r.afterFail.toasts === 0 && !r.afterFail.jadeToast && r.afterFail.fetching === false && r.listOk === true,
      note: '失败前=' + r.before + ' 失败后=' + JSON.stringify(r.afterFail) + ' 列表可用=' + r.listOk,
    };
  },
});

must('P-183', 'R6 静态：本地计数与 statsReliable 全退场；cache 带 statsV:2；booked 走本地常量（不动 config.STATUS_VIEW）', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const raw = fs.readFileSync(path.join(wxMock.ROOT, 'pages', 'staff', 'requests', 'requests.js'), 'utf8');
    const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const config = fs.readFileSync(path.join(wxMock.ROOT, 'utils', 'config.js'), 'utf8');
    return {
      noStatsReliable: code.indexOf('statsReliable') === -1,
      noLocalCounting: code.indexOf('statsOf(') === -1 && code.indexOf('rows.filter(') === -1,
      statCards: code.indexOf('function statCardsOf(') !== -1 && code.indexOf('loadStats()') !== -1,
      cacheVersion: code.indexOf("statsV: 2") !== -1 && code.indexOf('entry.data.statsV === 2') !== -1,
      bookedConst: code.indexOf("const BOOKED_VIEW = 'booked';") !== -1 &&
        code.indexOf("if (key === 'booked') return BOOKED_VIEW;") !== -1 &&
        code.indexOf("if (key === 'booked') return;") === -1,
      configUntouched: config.indexOf("booked") === -1 &&
        fs.readFileSync(path.join(wxMock.ROOT, 'utils', 'config.js'), 'utf8').indexOf('STATUS_VIEW') !== -1,
      emptyBooked: code.indexOf("return '没有预约订单';") !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.noStatsReliable && r.noLocalCounting && r.statCards && r.cacheVersion &&
        r.bookedConst && r.configUntouched && r.emptyBooked,
      note: 'statsReliable 清零=' + r.noStatsReliable + ' 本地计数清零=' + r.noLocalCounting +
        ' statCardsOf/loadStats=' + r.statCards + ' 缓存版本位=' + r.cacheVersion +
        ' booked 本地常量=' + r.bookedConst + ' config 未动=' + r.configUntouched + ' 空态=' + r.emptyBooked,
    };
  },
});

must('P-184', 'A05：底栏 admin 3→4（账单/订单/统计/客户）；stats 图标走既有五色调，其它角色三组不变', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const icons = CONFIG.NAV.jade.icons;
    const tones = ['active', 'brand', 'default', 'inactive', 'inverse'];
    const missing = tones.filter(function (tone) {
      return !fs.existsSync(path.join(wxMock.ROOT, 'images/jade/' + tone + '/' + icons.stats + '.png'));
    });
    return {
      admin: CONFIG.NAV.byRole.admin.join(','),
      userKeys: CONFIG.NAV.byRole.user.join(','),
      staff: CONFIG.NAV.byRole.staff.join(','),
      finance: CONFIG.NAV.byRole.finance.join(','),
      statsItem: [CONFIG.NAV.items.stats.label, CONFIG.NAV.items.stats.icon, CONFIG.NAV.items.stats.url].join('|'),
      statsIcon: icons.stats,
      missing: missing.join(','),
      financeNoStats: CONFIG.NAV.byRole.finance.indexOf('stats') === -1 && CONFIG.NAV.byRole.finance.indexOf('user') === -1,
    };
  },
  check: function (r) {
    return {
      pass: r.admin === 'ledger,order,stats,user' && r.userKeys === 'fuel,progress,about,home' &&
        r.staff === 'order,record' && r.finance === 'ledger,order' &&
        r.statsItem === '统计|stats|/pages/finance/ledger-stats/ledger-stats' &&
        r.statsIcon === 'chart-no-axes-combined' && r.missing === '' && r.financeNoStats === true,
      note: 'admin=' + r.admin + ' user/staff/finance=' + r.userKeys + '/' + r.staff + '/' + r.finance +
        ' stats=' + r.statsItem + ' 图标=' + r.statsIcon + ' 缺色调=' + (r.missing || '无') +
        ' 财务无统计/客户=' + r.financeNoStats,
    };
  },
});

must('P-185', 'A05：四条 statistics 请求字面量落在页面 JS（selfcheck 第 11 项机器证据）；三页零系统弹层、零 call-loading', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const stats = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/ledger-stats/ledger-stats.js'), 'utf8');
    const detail = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/user-detail/user-detail.js'), 'utf8');
    const users = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/users/users.js'), 'utf8');
    const literal = function (source, action) {
      const re = new RegExp("call\\(\\s*'statistics'[\\s\\S]{0,200}?action:\\s*'" + action + "'");
      return re.test(source);
    };
    const sysPopup = /wx\.(showToast|showModal|showLoading|hideLoading)/;
    const loadingOption = /\bcall\([\s\S]{0,160}?loading:\s*true/;
    const json = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/ledger-stats/ledger-stats.json'), 'utf8'));
    return {
      money: literal(stats, 'moneyOverview'),
      overview: literal(stats, 'customerOverview'),
      ranking: literal(stats, 'ranking') || literal(stats, 'customerRanking'),
      detail: literal(detail, 'customerDetail'),
      noPopup: !sysPopup.test(stats) && !sysPopup.test(detail) && !sysPopup.test(users),
      noLoadingOption: !loadingOption.test(stats) && !loadingOption.test(detail) && !loadingOption.test(users),
      jsonOk: json.enablePullDownRefresh === true && json.initialRenderingCache === undefined &&
        !(json.usingComponents && json.usingComponents['pull-ball']),
    };
  },
  check: function (r) {
    return {
      pass: r.money && r.overview && r.ranking && r.detail && r.noPopup && r.noLoadingOption && r.jsonOk,
      note: '四条字面量=' + [r.money, r.overview, r.ranking, r.detail].join('/') +
        ' 零系统弹层=' + r.noPopup + ' 零 call-loading=' + r.noLoadingOption + ' json=' + r.jsonOk,
    };
  },
});

must('P-186', 'R4 默认本月金额/人数；日期文字热区、独行模式及完整口径', {
  run: function() {
 const p=a05StatsPage(),w=r4Read('pages/finance/ledger-stats/ledger-stats.wxml');
 return r4Result(p.data.mode==='money'&&p.data.periodType==='month'&&p.data.customerMetric==='people'
  &&p.data.modes.map(x=>x.label).join(',')==='金额统计,客户统计'&&w.includes('bindtap="onToggleGranularity"')
  &&!w.includes('wx:for="{{periodTypes}}"')&&['当前待确认','收支差额，不是利润或银行余额','客户消费含原始欠款，与实收分开',
   '人数为服务端去重值，不能把各日/各月桶人数相加当期间总数','当前欠款是当前时点值，不属于所选期间'].every(x=>w.includes(x)));
},
  check: function(r) { return r; },
});

must('P-187', 'R2：排行 5/7 折叠展开；游标过期保留原图和7行、自动重放0；显式重载再翻页9行；历史不可点、空期不编行', {
  run: async function () {
    const first = [];
    for (let index = 1; index <= 7; index += 1) {
      first.push({
        rank: index, customerId: 'u-' + index, displayName: '客户' + index, detailAvailable: index !== 6,
        consumptionCents: 80000 - index * 1000, orderCount: 1, orderVolumeLitres: 10,
      });
    }
    const second = [
      { rank: 8, customerId: 'u-8', displayName: '客户8', detailAvailable: true, consumptionCents: 1000, orderCount: 1, orderVolumeLitres: 5 },
      { rank: 9, customerId: 'u-9', displayName: '客户9', detailAvailable: true, consumptionCents: 900, orderCount: 1, orderVolumeLitres: 4 },
    ];
    let rankCalls = 0;
    let emptyPeriod = false;
    const rankRequests = [];
    state.app = trustedApp('admin', 'admin-x');
    state.handler = function (name, data) {
      if (name === 'ledgerBook' && data.action === 'list') return { result: { ok: true, data: a05Books() } };
      if (name === 'statistics' && data.action === 'moneyOverview') return { result: { ok: true, data: a05Money() } };
      if (name === 'statistics' && data.action === 'customerOverview') return { result: { ok: true, data: a05Customers() } };
      if (name === 'statistics' && data.action === 'customerRanking') {
        rankCalls += 1;
        rankRequests.push({ cursor: data.cursor, period: data.period, periodType: data.periodType });
        if (emptyPeriod) return { result: { ok: true, data: a05Ranking([], { hasMore: false, nextCursor: null }) } };
        if (rankCalls === 1) return { result: { ok: true, data: a05Ranking(first, { hasMore: true, nextCursor: 'c1' }) } };
        if (rankCalls === 2) return { result: { ok: false, code: 'CURSOR_EXPIRED', message: '排行数据已更新' } };
        if (rankCalls === 3) return { result: { ok: true, data: a05Ranking(first, { hasMore: true, nextCursor: 'c1' }) } };
        return { result: { ok: true, data: a05Ranking(second, { hasMore: false, nextCursor: null }) } };
      }
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-stats/ledger-stats.js'));
    page.onLoad({ periodType: 'month', period: '2026-10' });
    await a05Tick();
    await a05Tick();
    page.onPickMode({ currentTarget: { dataset: { mode: 'customer' } } });
    await a05Tick();
    await a05Tick();
    const folded = page.data.rankVisible.length;
    page.onRankExpand();
    const expanded = page.data.rankVisible.length;
    const historyOpen = (page.data.rankVisible.filter(function (row) { return row.canOpen; }).length);
    const beforeMore = { calls: rankCalls, cursor: page.data.ranking.nextCursor, items: JSON.stringify(page.data.ranking.items),
      visible: JSON.stringify(page.data.rankVisible), expanded: page.data.ranking.expanded };
    const chartSnapshot = function () { return JSON.stringify({ money: page.data.money.data, bars: page.data.barRows,
      customers: page.data.customers.data, metric: page.data.customerMetric, selected: page.data.selectedBucket }); };
    const chartBefore = chartSnapshot();
    page.onRankMore();
    await a05Tick();
    await a05Tick();
    const afterExpired = { toast: page.data.jadeToastText, error: page.data.ranking.errorText, failed: page.data.ranking.failed,
      items: page.data.ranking.items.length, expanded: page.data.ranking.expanded, calls: rankCalls, cursor: page.data.ranking.nextCursor,
      sameItems: JSON.stringify(page.data.ranking.items) === beforeMore.items,
      sameVisible: JSON.stringify(page.data.rankVisible) === beforeMore.visible, sameChart: chartSnapshot() === chartBefore };
    await a05Tick();
    page.onShow();
    await a05Tick();
    await a05Tick();
    const automaticCalls = rankCalls - afterExpired.calls;
    const beforeRetry = rankCalls;
    page.onRetryRanking(); // 唯一新第一页请求必须来自用户明确重新加载。
    await a05Tick();
    await a05Tick();
    const reloaded = { newCalls: rankCalls - beforeRetry, calls: rankCalls, cursor: rankRequests[beforeRetry].cursor,
      folded: page.data.rankVisible.length, items: page.data.ranking.items.length, expanded: page.data.ranking.expanded,
      failed: page.data.ranking.failed, error: page.data.ranking.errorText };
    page.onRankExpand();
    const expandedAgain = page.data.rankVisible.length;
    page.onRankMore();
    await a05Tick();
    await a05Tick();
    const appended = page.data.ranking.items.length;
    const appendedCalls = rankCalls;
    const beforeHistoryNav = state.navCalls.length;
    const historical = page.data.rankVisible.find(function (row) { return row.customerId === 'u-6'; });
    page.onRankTap({ currentTarget: { dataset: { customerId: historical.customerId, canOpen: historical.canOpen } } });
    const historicalNavigation = state.navCalls.length - beforeHistoryNav;
    emptyPeriod = true;
    page.onRetryRanking();
    await a05Tick();
    await a05Tick();
    const empty = { rows: page.data.ranking.items.length, visible: page.data.rankVisible.length, hasRows: page.data.hasRankVisible, calls: rankCalls };
    return {
      folded: folded, expanded: expanded, appended: appended,
      historyOpen: historyOpen, rankCalls: rankCalls, beforeMore: beforeMore, expandedAgain: expandedAgain,
      afterExpired: afterExpired, automaticCalls: automaticCalls, reloaded: reloaded,
      appendedCalls: appendedCalls, rankRequests: rankRequests, historicalNavigation: historicalNavigation, empty: empty,
    };
  },
  check: function (r) {
    return {
      pass: r.folded === 5 && r.expanded === 7 && r.appended === 9 &&
        r.historyOpen === 6 && r.afterExpired.toast === '排行数据已更新' &&
        r.beforeMore.calls === 1 && r.beforeMore.cursor === 'c1' && r.beforeMore.expanded === true &&
        r.afterExpired.items === 7 && r.afterExpired.expanded === true && r.afterExpired.calls === 2 && r.afterExpired.cursor === 'c1' &&
        r.afterExpired.failed === true && r.afterExpired.error === '排行数据已更新' &&
        r.afterExpired.sameItems && r.afterExpired.sameVisible && r.afterExpired.sameChart && r.automaticCalls === 0 &&
        r.reloaded.newCalls === 1 && r.reloaded.calls === 3 && r.reloaded.cursor === null && r.reloaded.folded === 5 &&
        r.reloaded.items === 7 && r.reloaded.expanded === false && r.reloaded.failed === false && r.reloaded.error === '' &&
        r.expandedAgain === 7 && r.appendedCalls === 4 && r.historicalNavigation === 0 &&
        r.rankRequests.map(function (x) { return x.cursor === null ? 'null' : x.cursor; }).join(',') === 'null,c1,null,c1,null' &&
        r.empty.rows === 0 && r.empty.visible === 0 && r.empty.hasRows === false && r.empty.calls === 5,
      note: '首屏折叠=' + r.folded + ' 展开=' + r.expanded + ' 翻页后=' + r.appended +
        ' 可点行=' + r.historyOpen + '（历史导航=' + r.historicalNavigation + '）失败保留=' + JSON.stringify(r.afterExpired) +
        ' 自动新发=' + r.automaticCalls + ' 显式重载=' + JSON.stringify(r.reloaded) + ' 游标=' + JSON.stringify(r.rankRequests) + ' 空期=' + JSON.stringify(r.empty),
    };
  },
});

// X 迁移（A03-D2）：搜索/排序/筛选移入 customer-list；本页＝品牌→管理工具→员工列表。
must('P-188', 'A03-D2：客户主页顺序（品牌→管理工具→员工列表）；空态/失败态；员工行进 staff-detail；工具含客户列表+归属申请+代理码', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const base = path.join(wxMock.ROOT, 'pages/admin/users/users');
    const wxml = fs.readFileSync(base + '.wxml', 'utf8');
    const at = function (needle) { return wxml.indexOf(needle); };
    const order = [at('jade-main-hero'), at('data-part="customer-tools"'), at('data-part="staff-list"')];
    state.app = trustedApp('admin', 'admin-x');
    state.handler = fail('INTERNAL', '读取失败');
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/users/users.js'));
    page.setData({ identityReady: true, isAdminRole: true });
    await page.loadEmployees();
    const failed = { failed: page.data.employeesFailed, errorText: page.data.errorText };
    state.handler = ok({ complete: true, scopeVersion: 'sv-1', nextCursor: null, items: [{ employeeRef: { kind: 'member', id: 'm-1' }, memberId: 'm-1', displayName: '陈师傅', role: 'staff', isActive: true, syncState: 'ready', version: 1 }], total: 6 });
    await page.loadEmployees();
    const rowKey = JSON.stringify({ kind: 'member', id: 'm-1' });
    page.onUserDblTap({ detail: { itemId: rowKey } });
    const nav = state.navCalls[state.navCalls.length - 1] || {};
    return {
      orderOk: order[0] !== -1 && order.every(function (value, index) { return index === 0 || value > order[index - 1]; }),
      emptyCopy: wxml.indexOf('暂无员工') !== -1,
      failed: failed, rows: page.data.employees.length,
      rowFields: ['roleText', 'statusText', 'jade-customers-row__name', 'jade-customers-status']
        .every(function (key) { return wxml.indexOf(key) !== -1; }),
      rowClick: JSON.stringify(nav),
      expectUrl: '/pages/admin/staff-detail/staff-detail?employeeRef=' + encodeURIComponent(rowKey),
      tools: wxml.indexOf('客户列表') !== -1 && wxml.indexOf('代理码') !== -1 && wxml.indexOf('归属申请') !== -1,
      listCount: wxml.indexOf('员工列表（{{employeesTotal}}）') !== -1,
      noPopup: !/wx\.(showToast|showModal|showLoading|hideLoading)/.test(fs.readFileSync(base + '.js', 'utf8')),
    };
  },
  check: function (r) {
    return {
      pass: r.orderOk === true && r.emptyCopy === true && r.failed.failed === true && r.failed.errorText !== '' &&
        r.rows === 1 && r.rowFields === true &&
        r.rowClick === JSON.stringify({ type: 'navigateTo', url: r.expectUrl }) &&
        r.tools === true && r.listCount === true && r.noPopup === true,
      note: '顺序=' + r.orderOk + ' 空态=' + r.emptyCopy + ' 失败=' + JSON.stringify(r.failed) +
        ' 行字段=' + r.rowFields + ' 行点击=' + r.rowClick + ' 工具=' + r.tools +
        ' 列表/人数=' + r.listCount + ' 零系统弹层=' + r.noPopup,
    };
  },
});

must('P-189', 'A05：UI-23 顺序＋customerDetail 期间统计＋「当前」欠款；UI-25 只五项既有许可＋danger 预设；零消费显示 0', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    const base = path.join(wxMock.ROOT, 'pages/admin/user-detail/user-detail');
    const wxml = fs.readFileSync(base + '.wxml', 'utf8');
    const js = fs.readFileSync(base + '.js', 'utf8');
    const at = function (needle) { return wxml.indexOf(needle); };
    const order = [at('data-part="detail-identity"'), at('data-part="detail-stats"'), at('data-part="detail-trend"'),
      at('data-part="detail-profile"'), at('data-part="detail-recent"'), at('data-part="detail-manage"')];
    state.app = trustedApp('admin', 'admin-x');
    state.handler = function (name, data) {
      if (name === 'userList' && data.action === 'detail') {
        return {
          result: {
            ok: true,
            data: {
              user: { nick_name: '老李', role: 'user', is_active: true, phone_masked: '138****8000', store_name: 'A店',
                created_at: 1, total_debt: 0, debt_settled_total: 0, debt_unlock_until: 0, isSelf: false },
              recent: [],
            },
          },
        };
      }
      if (name === 'statistics' && data.action === 'customerDetail') {
        return { result: { ok: true, data: a05Detail({ consumptionCents: 0, actualReceiptsCents: 0, originalDebtCents: 0, couponCents: 0, orderCount: 0, actualLitres: 0, currentDebtCents: 0 }) } };
      }
      if (name === 'userList' && data.action === 'customerDetailV2') {
        return { result: { ok: true, data: { profile: { displayName: '老李', phoneMasked: '138****8000', registeredAt: '2026-08-01T02:00:00.000Z' }, internalCode: 'VIP-1', version: 1, assignedSalesId: '', capabilities: { canUpdate: true, canAssign: true } } } };
      }
      return { result: { ok: true, data: {} } };
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
    page.onLoad({ id: 'doc_u1', periodType: 'month', period: '2026-10' });
    await a05Tick();
    await a05Tick();
    const stats = page.data.stats.data || {};
    const actions = ['settleDebt', 'unlockDebt', 'setRole', 'setActive', 'deleteUser'];
    const actionHits = actions.filter(function (action) { return js.indexOf("action: '" + action + "'") !== -1; });
    const foreign = ['setStore', 'listStores', 'pendingRecords', 'acceptChange'].filter(function (action) { return js.indexOf(action) !== -1; });
    return {
      orderOk: order[0] !== -1 && order.every(function (value, index) { return index === 0 || value > order[index - 1]; }),
      zeroText: stats.consumptionText || '',
      currentDebt: wxml.indexOf('当前欠款') !== -1 && wxml.indexOf('不属于所选期间') !== -1,
      actionHits: actionHits.join(','), foreign: foreign.join(','),
      danger: js.indexOf("dangerPreset('disable'") !== -1 && js.indexOf("dangerPreset('delete'") !== -1,
      fiveEntries: ['标记欠款结清', '临时解开', '修改角色', '停用账号', '注销用户']
        .every(function (text) { return wxml.indexOf(text) !== -1; }),
      detailCall: /call\(\s*'statistics'[\s\S]{0,200}?action:\s*'customerDetail'/.test(js),
      noPopup: !/wx\.(showToast|showModal|showLoading|hideLoading)/.test(js),
    };
  },
  check: function (r) {
    return {
      pass: r.orderOk === true && r.zeroText === '¥0.00' && r.currentDebt === true &&
        r.actionHits === 'settleDebt,unlockDebt,setRole,setActive,deleteUser' && r.foreign === '' &&
        r.danger === true && r.fiveEntries === true && r.detailCall === true && r.noPopup === true,
      note: '顺序=' + r.orderOk + ' 零消费=' + r.zeroText + ' 当前欠款标注=' + r.currentDebt +
        ' 既有五项=' + r.actionHits + '（越界=' + (r.foreign || '无') + '）danger=' + r.danger +
        ' 五项入口=' + r.fiveEntries + ' customerDetail字面量=' + r.detailCall + ' 零系统弹层=' + r.noPopup,
    };
  },
});

must('P-190', 'R4 H06/07/T 日期独立44热区、模式52轨道44项15字号；取消旧双大按钮', {
  run: function() {
 const c=r4Read('pages/finance/ledger-stats/ledger-stats.wxss'),w=r4Read('pages/finance/ledger-stats/ledger-stats.wxml'),s=r4Read('styles/jade.wxss');
 return r4Result((w.match(/role="tablist"/g)||[]).length===1&&w.includes('fields="{{periodType ===')&&w.includes('role="tab"')
  &&c.includes('height: 52px; padding: 4px')&&c.includes('height: 44px;')&&c.includes('background: #DFEBE4')
  &&s.includes('font-size: 15px; font-weight: 500')&&!w.includes('wx:for="{{periodTypes}}"'));
},
  check: function(r) { return r; },
});

must('P-191', 'R4 H05/K10 在册抬头人单位，三K摘要/消费金额无币符，源保留两位', {
  run: function() {
 const p=a05StatsPage(),st=require(require('path').join(wxMock.ROOT,'utils/statistics'));
 p.setData({mode:'customer',customers:{data:st.adaptCustomers(a05Customers())}});p.syncPresentation();
 return r4Result(p.data.heroValue==='48'&&p.data.heroUnit==='人'&&p.data.heroLabel==='当前在册客户'
  &&p.data.kpis.map(x=>x.value).join(',')==='4,2,700'&&p.data.kpis.map(x=>x.label).join(',')==='消费客户,新增注册,消费合计·元'
  &&p.data.customers.data.consumptionText==='¥700.00');
},
  check: function(r) { return r; },
});

must('P-192', 'R4 G12 0项环表同时剔除，极小非零保留并明示小于0.1%', {
  run: function() {
 const st=require(require('path').join(wxMock.ROOT,'utils/statistics')),v=st.adaptMoney(a05Money({incomeCents:1000000,actualReceiptsCents:999900,couponIncomeCents:100})),p=a05StatsPage(),rows=v.incomeSplitRows.filter(x=>x.amountCents>0);
 p.setData({pieRows:rows});p.applyPieHitCenter(1);
 return r4Result(rows.length===2&&rows[1].shareText==='<0.1%'&&p.data.legend.length===2
  &&p.data.legend[1].active&&p.data.pieTip.text==='¥1.00（<0.1%）');
},
  check: function(r) { return r; },
});

must('P-193', 'A05-R2 D3：图表颜色迁移 ART-02；统计页/趋势组件零非令牌色、零旧盘引用、零 #2E3338', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const files = [
      'pages/finance/ledger-stats/ledger-stats.js',
      'pages/finance/ledger-stats/ledger-stats.wxss',
      'pages/finance/ledger-stats/ledger-stats.wxml',
      'components/customer-trend/customer-trend.js',
      'components/customer-trend/customer-trend.wxss',
      'components/customer-trend/customer-trend.wxml',
    ];
    const TOKENS = ['#173E32', '#103027', '#2D6A55', '#F1F5F2', '#FFFFFF', '#DFEBE4', '#203129',
      '#5D7066', '#C3D6CA', '#D7E2DA', '#84988C', '#B79A63', '#80612F', '#F4ECDD', '#936321',
      '#FFF1D9', '#426B80', '#E9F1F5', '#896142', '#C5221F', '#FCEBEA', '#54665B', '#E9EDEB'];
    const bad = [];
    let hexCount = 0;
    files.forEach(function (rel) {
      const src = fs.readFileSync(path.join(wxMock.ROOT, rel), 'utf8');
      const hits = src.match(/#[0-9A-Fa-f]{6}\b/g) || [];
      hexCount += hits.length;
      hits.forEach(function (color) {
        if (TOKENS.indexOf(color.toUpperCase()) === -1) bad.push(rel + ':' + color.toUpperCase());
      });
    });
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'pages/finance/ledger-stats/ledger-stats.js'), 'utf8');
    const comp = fs.readFileSync(path.join(wxMock.ROOT, 'components/customer-trend/customer-trend.js'), 'utf8');
    return {
      hexCount: hexCount,
      bad: Array.from(new Set(bad)).join(','),
      noOldPalette: js.indexOf('chartPalette') === -1 && js.indexOf('chartIncomeColor') === -1 &&
        js.indexOf('chartExpenseColor') === -1 && js.indexOf('chartAxisTextColor') === -1,
      tokenPalette: js.indexOf('INCOME_COLORS') !== -1 && js.indexOf('JADE.action') !== -1 &&
        js.indexOf('JADE.expense') !== -1,
      noOldGrey: comp.indexOf('#2E3338') === -1 && js.indexOf('#2E3338') === -1,
      componentTokens: comp.indexOf('THEME.divider') !== -1 && comp.indexOf('THEME.muted') !== -1,
    };
  },
  check: function (r) {
    return {
      pass: r.bad === '' && r.noOldPalette === true && r.tokenPalette === true &&
        r.noOldGrey === true && r.componentTokens === true,
      note: '十六进制=' + r.hexCount + ' 非令牌=[' + r.bad + '] 旧盘清除=' + r.noOldPalette +
        ' 令牌板=' + r.tokenPalette + ' #2E3338 清除=' + r.noOldGrey + ' 组件令牌=' + r.componentTokens,
    };
  },
});

must('P-194', 'A03：员工列表已加载≠全量、employeesTotal 用服务端 total；pendingCount 派生；dbltap保留', {
  run: async function() {
    state.app = trustedApp('admin', 'admin-x');
    state.handler=function(name,data){
      if(name==='userList'&&data.action==='employeesV2')return {result:{ok:true,data:{complete:true,scopeVersion:'sv-1',nextCursor:null,items:[{employeeRef:{kind:'member',id:'a'},memberId:'a',displayName:'甲',role:'staff',isActive:true,syncState:'ready',version:1}],total:40}}};
      if(name==='agentCode'&&data.action==='pendingChanges')return {result:{ok:true,data:{list:[]}}};
      return {result:{ok:true,data:{}}};
    };
    const p=wxMock.instantiate(wxMock.loadPage('pages/admin/users/users.js'));
    p.setData({identityReady:true,isAdminRole:true});
    await p.loadEmployees();await p.loadPendingChanges();
    const zero=p.data.pendingCount===0&&p.data.employees.length===1&&p.data.employeesTotal===40;
    state.handler=function(name,data){
      if(name==='userList'&&data.action==='employeesV2')return {result:{ok:true,data:{complete:true,scopeVersion:'sv-1',nextCursor:null,items:[{employeeRef:{kind:'member',id:'a'},memberId:'a',displayName:'甲',role:'staff',isActive:true,syncState:'ready',version:1}],total:40}}};
      if(name==='agentCode'&&data.action==='pendingChanges')return {result:{ok:true,data:{list:[{id:'b'}]}}};
      return {result:{ok:true,data:{}}};
    };
    await p.loadPendingChanges();const w=r4Read('pages/admin/users/users.wxml');
    return r4Result(zero&&p.data.pendingCount===1&&w.includes('员工列表（{{employeesTotal}}）')
      &&w.includes('pendingCount > 0')&&w.includes('pendingCount === 0')&&w.includes('bind:dbltap="onUserDblTap"'),
      'loaded='+p.data.employees.length+'/'+p.data.employeesTotal+' pending='+p.data.pendingCount);
  },
  check: function(r) { return r; },
});

must('P-195', 'R4-X03 详情新类等价恢复完整19px声明，欠款红仍覆盖且页级font禁令保留', {
  run: function() {
    const css=r4Read('styles/jade.wxss'),body=(css.match(/\.jade \.jade-cd-cell__value\s*\{([^}]+)\}/)||[])[1]||'';
    const wanted=['margin-top: 8px','font-size: 19px','font-weight: 600','line-height: 1.3','color: #203129',
      'font-variant-numeric: tabular-nums','white-space: nowrap'];
    return r4Result(wanted.every(x=>body.includes(x))&&css.includes('.jade .jade-cd-cell__value--debt { color: #C5221F; }')
      &&!r4Read('pages/admin/user-detail/user-detail.wxml').includes('jade-stat__')
      &&!/(?:font-size|font-weight)\s*:/.test(r4Read('pages/admin/user-detail/user-detail.wxss')),'新值规则='+body);
  },check:function(r){return r;},
});

// X 迁移（A03-D2）：搜索/排序/筛选搬到 customer-list；筛选改为服务端参数，样式 token 在页面 wxss。
must('P-196', 'A03 customer-list：搜索→排序/筛选 chips 卡内排布；44px/圆角10/窄屏换行；加载更多仍可达', {
  run:function(){
    const w=r4Read('pages/admin/customer-list/customer-list.wxml'),c=r4Read('pages/admin/customer-list/customer-list.wxss');
    const search=w.indexOf('jcl-search'),sortChips=w.indexOf('data-sort="nameAsc"'),filterChips=w.indexOf('data-filter="all"'),rows=w.indexOf('data-part="customer-rows"');
    const more=w.indexOf('aria-label="加载更多"');
    return r4Result(search!==-1&&sortChips>search&&filterChips>sortChips&&rows>filterChips&&more>rows
      &&['all','debt','new'].every(f=>w.includes('data-filter="'+f+'"'))
      &&w.includes('bind:dbltap="onOpenDetail"')
      &&c.includes('flex-wrap: wrap')&&c.includes('min-height: 44px')&&c.includes('border-radius: 10px')
      &&!/(?:font-size|font-weight)\s*:/.test(c),
      '顺序='+[search,sortChips,filterChips,rows,more].join('<')+' 换行='+c.includes('flex-wrap: wrap')+' 44='+c.includes('min-height: 44px'));
  },check:function(r){return r;},
});

must('P-197', 'R4-R2 统计页底栏走 cover-view 原生覆盖层：盖住 canvas 且与 view 分支几何/绑定同源，其余页不换层', {
  run:function(){
    const statsW=r4Read('pages/finance/ledger-stats/ledger-stats.wxml'),navW=r4Read('components/bottom-nav/bottom-nav.wxml');
    state.app=trustedApp('admin');
    const cfg=wxMock.loadComponent('components/bottom-nav/bottom-nav.js');
    const covered=wxMock.instantiateComponent(cfg,{role:'admin',active:'stats',jade:true,cover:true});covered.attached();
    const plain=wxMock.instantiateComponent(cfg,{role:'admin',active:'stats',jade:true,cover:false});plain.attached();
    const same=function(key){return JSON.stringify(covered.data[key])===JSON.stringify(plain.data[key]);};
    const keys=(covered.data.items||[]).map(function(i){return i.key;}).join(',');
    if(cfg.lifetimes&&cfg.lifetimes.detached){cfg.lifetimes.detached.call(covered);cfg.lifetimes.detached.call(plain);}
    const pass=statsW.includes('cover="{{true}}"')
      &&!r4Read('pages/finance/summary/summary.wxml').includes('cover="{{true}}"')
      &&!r4Read('pages/staff/requests/requests.wxml').includes('cover="{{true}}"')
      &&navW.includes('<cover-view')&&navW.includes('<cover-image')
      &&navW.includes('wx:if="{{jade && cover}}"')&&navW.includes('<view wx:else')
      &&navW.includes('bindtap="onTap"')&&navW.includes('data-key="{{item.key}}"')
      &&navW.includes('wx:if="{{jade && item.selected}}"')
      &&covered.data.lineStyle.includes('height:1px')&&covered.data.lineStyle.includes('#D7E2DA')
      &&plain.data.lineStyle===''
      &&!covered.data.barStyle.includes('border-top')&&plain.data.barStyle.includes('border-top:1rpx solid')
      &&keys==='ledger,order,stats,user'
      &&same('items')&&same('spacerStyle')&&same('iconStyle')&&same('labelStyle')&&same('markerStyle');
    return r4Result(pass,'optIn='+(statsW.includes('cover="{{true}}"'))+' keys='+keys
      +' 分支='+[navW.includes('<cover-view'),navW.includes('<cover-image'),navW.includes('<view wx:else')].join('/')
      +' line='+(covered.data.lineStyle?'1px 有':'无')+'/'+(plain.data.lineStyle?'有':'无')
      +' 几何同源='+[same('items'),same('spacerStyle'),same('iconStyle'),same('labelStyle'),same('markerStyle')].join('/'));
  },check:function(r){return r;},
});

must('P-198', 'R4-R3 统计页接线：抬头两态文案＋期间热区、支出环结构、as-of 说明、两图 touch 三绑定、点读区无第二框', {
  run:function(){
    const statsW=r4Read('pages/finance/ledger-stats/ledger-stats.wxml'),statsCss=r4Read('pages/finance/ledger-stats/ledger-stats.wxss');
    const trendW=r4Read('components/customer-trend/customer-trend.wxml');
    const page=wxMock.instantiate(wxMock.loadPage('pages/finance/ledger-stats/ledger-stats.js'));
    page.setupPeriod('month','2026-10');
    const month=page.data.headerPeriodText==='2026年10月'&&page.data.granularityLabel==='按日/切换日月';
    page.setupPeriod('year','2026');
    const year=page.data.headerPeriodText==='2026年'&&page.data.granularityLabel==='按月/切换日月'&&page.data.periodGran==='按月';
    const textRule=(statsCss.match(/\.jade-stats-period__text\s*\{([^}]+)\}/)||[])[1]||'';
    const hotZone=13*1.55+24>=44&&textRule.includes('padding: 12px 0')&&textRule.includes('margin: -12px 0')&&!textRule.includes('min-height');
    const pass=month&&year&&hotZone
      &&statsW.includes('{{granularityLabel}}')&&statsW.includes('aria-label="切换按日与按月"')
      &&statsW.includes('id="expensePieCanvas"')&&statsW.includes('bindtap="onExpensePieTap"')
      &&statsW.includes('bindtap="onExpenseLegendTap"')&&statsW.includes('{{expenseCenterShare}}')
      &&statsW.includes('as-of-text="{{asOfText}}"')
      &&statsW.includes('bindtouchstart="onBarTouchStart"')&&statsW.includes('bindtouchmove="onBarTouchMove"')&&statsW.includes('bindtouchend="onBarTouchEnd"')
      &&trendW.includes('bindtouchstart="onCanvasTouchStart"')&&trendW.includes('bindtouchmove="onCanvasTouchMove"')&&trendW.includes('bindtouchend="onCanvasTouchEnd"')
      &&!trendW.includes('customer-trend__tip')
      &&trendW.includes('customer-trend__readout-label')&&trendW.includes('customer-trend__selector')
      &&trendW.includes('customer-trend__readout')&&trendW.includes('customer-trend__note')
      &&!/catchtouch(start|move|end)/.test(statsW+trendW);
    return r4Result(pass,'月文案='+month+' 年文案='+year+' 热区44.15='+hotZone
      +' 支出环='+statsW.includes('id="expensePieCanvas"')+' touch='+[statsW.includes('bindtouchstart="onBarTouchStart"'),trendW.includes('bindtouchstart="onCanvasTouchStart"')].join('/')
      +' 无第二框='+(!trendW.includes('customer-trend__tip')));
  },check:function(r){return r;},
});

must('P-199', 'R4-R4 B01/B02 + V2.1 贴边：期间行触顶接替（不重建 days）＋月条精确金额（¥2,002.23/¥11,027）＋几何 left/right/圆角/阴影 0、内距 18px', {
  run:function(){
    const summaryJs=r4Read('pages/finance/summary/summary.js');
    const wxml=r4Read('pages/finance/summary/summary.wxml'),css=r4Read('pages/finance/summary/summary.wxss');
    const common=r4Read('styles/jade.wxss');
    const page=wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    page.entries=[
      {id:'r1',source:'ledger_entry',direction:'income',amount:11027,occurred_at:new Date('2026-10-02T04:00:00Z'),confirmed:true},
      {id:'r2',source:'ledger_entry',direction:'expense',amount:2002.23,occurred_at:new Date('2026-10-02T05:00:00Z'),confirmed:true},
    ];
    page.streamMonths=['2026-10','2026-09'];
    page.monthCache={
      '2026-10':{income:11027,expense:2002.23,balance:9024.77,pendingCount:2,ranking:[]},
      '2026-09':{income:1,expense:2,balance:-1,pendingCount:0,ranking:[]},
    };
    const days=page.buildBlocks();
    const months=days.filter(function(b){return b.type==='month';});
    page.navH=91;page.streamTopDoc=103;page.periodSlotTopDoc=400;
    page.refreshNavBottomStyle();
    page.setData({month:'2026-10',baseMonth:'2026-10',monthText:'2026年10月',days:days});
    const first=months[0]||{};
    const threshold=page.monthBarThresholdPx();
    const keys=[];const orig=page.setData.bind(page);
    page.setData=function(p){keys.push(Object.keys(p||{}).join(','));return orig(p);};
    page.onPageScroll({scrollTop:299});
    const shown={visible:page.data.monthBarVisible,style:page.data.monthBarStyle,month:page.data.monthBarMonthText,
      expense:page.data.monthBarExpenseText,income:page.data.monthBarIncomeText,keys:keys.join(' | ')};
    keys.length=0;
    page.onPageScroll({scrollTop:520});
    const deep={visible:page.data.monthBarVisible,keys:keys.join(' | ')};
    keys.length=0;
    page.onPageScroll({scrollTop:295});
    const hidden={visible:page.data.monthBarVisible,keys:keys.join(' | ')};
    const staticOk=wxml.includes('data-part="period-slot"')&&wxml.includes('data-part="month-bar"')
      &&wxml.includes('{{row.expenseText}}')&&wxml.includes('{{row.incomeText}}')
      &&wxml.indexOf('row.summaryText')===-1
      &&css.includes('.ledger-month-bar')
      // V2.1 贴边横条：几何左/右/圆角/阴影 0，内部横距 18px；底色与内部字号类不在本次变化面。
      &&/\.ledger-month-bar \{[^}]*left: 0;[^}]*right: 0;[^}]*padding: 8px 18px;[^}]*border-radius: 0;[^}]*box-shadow: none;/.test(css)
      &&css.includes('background: #173E32')
      &&css.includes('.ledger-month-sep')&&css.includes('background: #DFEBE4')&&css.includes('border-radius: 10px')
      &&common.includes('.jade .jade-month-sep__month { font-size: 13px')
      &&common.includes('.jade .jade-month-sep__amount { font-size: 12px')
      &&summaryJs.includes('MONTH_BAR_HYSTERESIS_PX')&&summaryJs.includes("select('.ledger-period-slot')")
      &&summaryJs.includes('periodSlotTopDoc')&&summaryJs.includes('updateMonthBar');
    const pass=first.expenseText==='¥2,002.23'&&first.incomeText==='¥11,027'&&first.monthText==='2026年10月'
      &&threshold===297&&shown.visible===true&&shown.style==='top:103px;'&&shown.month==='2026年10月'
      &&shown.expense==='¥2,002.23'&&shown.income==='¥11,027'
      &&deep.visible===true&&deep.keys.indexOf('days')===-1
      &&hidden.visible===false&&hidden.keys.indexOf('days')===-1
      &&page.data.days.length===days.length&&staticOk;
    return r4Result(pass,'阈值='+threshold+' 月条='+first.expenseText+'/'+first.incomeText+' 接替='+shown.visible+'/'+shown.style
      +' 深滚='+deep.visible+' 反滚='+hidden.visible+' 不重建='+(deep.keys.indexOf('days')===-1)
      +' 静态='+staticOk);
  },check:function(r){return r;},
});

// X 迁移（A03-D2）：客户全量查询移入 customer-list（服务端 query/sort/filter/cursor）；筛选必发新请求。
must('P-200', 'A03 customer-list：搜索→排序→筛选→列表；筛选走服务端新请求；行→user-detail；零系统弹层', {
  run:async function(){
    const wxml=r4Read('pages/admin/customer-list/customer-list.wxml');
    const search=wxml.indexOf('jcl-search'),sortC=wxml.indexOf('data-sort="nameAsc"'),filterC=wxml.indexOf('data-filter="all"'),rows=wxml.indexOf('data-part="customer-rows"');
    const staticOk=search!==-1&&sortC>search&&filterC>sortC&&rows>filterC
      &&wxml.includes('bind:dbltap="onOpenDetail"')
      &&wxml.includes('data-filter="debt"')&&wxml.includes('data-sort="registeredAsc"');
    const calls=[];
    state.app=trustedApp('admin','admin-x'); state.app.globalData.auth={contextToken:'ctx-t'};
    state.handler=function(name,data){
      calls.push(name+':'+(data&&data.action||''));
      if(name==='userList'&&data.action==='customersV2')return {result:{ok:true,data:{items:[
        {customerId:'c-1',displayName:'老李饭店',registeredAt:Date.now(),currentDebtCents:4500},
      ],total:1,nextCursor:null}}};
      return {result:{ok:true,data:{}}};
    };
    const page=wxMock.instantiate(wxMock.loadPage('pages/admin/customer-list/customer-list.js'));
    await page.loadPage(null,true);
    const first=page.data.items[0]||{};
    const before=calls.length;
    page.onFilterTap({currentTarget:{dataset:{filter:'debt'}}});
    await new Promise(function(r){setImmediate(r);});
    const filterCall=calls.slice(before).join(',');
    const filtered=page.data.filter==='debt'&&filterCall.indexOf('userList:customersV2')!==-1;
    page.onOpenDetail({currentTarget:{dataset:{id:'c-1'}}});
    const nav=state.navCalls[state.navCalls.length-1]||{};
    return r4Result(staticOk&&first.debtText==='45.00'&&filtered
      &&JSON.stringify(nav)==='{"type":"navigateTo","url":"/pages/admin/user-detail/user-detail?id=c-1"}',
      '静态='+staticOk+' 欠款='+first.debtText+' 筛选请求='+filterCall+' 行点击='+JSON.stringify(nav));
  },check:function(r){return r;},
});

must('P-201', 'R4-R4 C01：统计页三态真值表/非法回 people/父页按 series 重算（不信任子传绝对值）/切换保留选中桶', {
  run:function(){
    const js=r4Read('pages/finance/ledger-stats/ledger-stats.js');
    const statistics3=require(require('path').join(wxMock.ROOT,'utils','statistics.js'));
    const page=a05StatsPage();
    page.setData({customerMetric:'people',trendMode:'people',selectedBucket:'2026-10-02'});
    const step=function(detail){page.onTrendModeChange({detail:detail});return page.data.customerMetric;};
    const seq=[step({series:'consumption',mode:'both'}),step({series:'people',mode:'consumption'}),
      step({series:'people',mode:'both'}),step({series:'consumption',mode:'people'})];
    const bucketKept=page.data.selectedBucket==='2026-10-02';
    const forged=step({series:'people',mode:'consumption'}); // 当前 people＋点人数：父页按 series 重算=people，不接受伪造 mode
    page.setData({customerMetric:'consumption'});
    const invalid=step({mode:'x'});
    const cacheOk=statistics3.normalizeCustomerMode('people')==='people'
      &&statistics3.normalizeCustomerMode('consumption')==='consumption'
      &&statistics3.normalizeCustomerMode('both')==='both'
      &&statistics3.normalizeCustomerMode('x')==='people'
      &&statistics3.nextCustomerMode('people','consumption')==='both'
      &&statistics3.nextCustomerMode('both','people')==='consumption'
      &&statistics3.nextCustomerMode('consumption','consumption')==='consumption';
    const staticOk=js.includes("statistics.normalizeCustomerMode(restored.trendMode)")
      &&js.includes('trendMode: this.data.customerMetric')
      &&js.includes("detail.series === 'people'")
      &&(js.match(/onTrendModeChange\(e\)\s*\{[\s\S]*?\n  \},/)||[''])[0].indexOf('selectedBucket')===-1;
    return r4Result(seq.join('>')==='both>consumption>both>people'&&bucketKept&&forged==='people'&&invalid==='people'
      &&cacheOk&&staticOk,'真值表='+seq.join('>')+' 保留桶='+bucketKept+' 伪造mode='+forged+' 非法='+invalid+' 缓存='+cacheOk+' 静态='+staticOk);
  },check:function(r){return r;},
});

must('P-202', 'R4-R4 D01：客户详情按 S42/S49 重排（墨玉抬头→三卡→趋势→期间说明→资料折叠→最近记录→管理折叠）＋期间两项切换', {
  run:async function(){
    const wxml=r4Read('pages/admin/user-detail/user-detail.wxml'),js=r4Read('pages/admin/user-detail/user-detail.js');
    const at=function(n){return wxml.indexOf(n);};
    const order=[at('data-part="detail-identity"'),at('data-part="detail-stats"'),at('data-part="detail-trend"'),
      at('data-part="detail-period"'),at('data-part="detail-profile"'),at('data-part="detail-recent"'),at('data-part="detail-manage"')];
    const orderOk=order[0]!==-1&&order.every(function(v,i){return i===0||v>order[i-1];});
    const staticOk=orderOk&&wxml.includes('jade-cd-hero-label')&&wxml.includes('jade-cd-hero-value')
      &&wxml.includes('消费笔数')&&wxml.includes('订单加油量')&&wxml.includes('当前欠款')
      &&wxml.includes('jade-kpi__value--debt')&&wxml.includes('jade-cd-choice')
      &&wxml.includes('data-type="month"')&&wxml.includes('data-type="year"')&&wxml.includes('monthChipText')
      &&wxml.includes('消费＝实收＋原始欠款＋券')&&wxml.includes('当前欠款是当前时点值，不归所选期间')
      &&wxml.includes('onToggleProfile')&&wxml.includes('onToggleManage')
      &&wxml.includes('bindtouchmove="onCanvasTouchMove"')===false // 组件内已在位，页面只传参
      &&wxml.includes('as-of-text="{{stats.data.asOfText}}"')&&wxml.includes('selected-bucket="{{selectedBucket}}"');
    const calls=[];
    state.app=trustedApp('admin','admin-x');
    state.handler=function(name,data){
      if(data.action==='detail'){
        return {result:{ok:true,data:{user:{nick_name:'老李',role:'user',is_active:true,phone_masked:'138****8000',
          store_name:'A店',created_at:1,total_debt:0,debt_settled_total:0,debt_unlock_until:0,isSelf:false},
          recent:[{id:'r-1',category_text:'加油',recorded_at:1,amount:600,paid_amount:0,debt_amount:45,confirmed:true}]}}};
      }
      if(data.action==='customerDetail'){
        calls.push('customerDetail:'+data.customerId+':'+data.periodType+':'+data.period);
        return {result:{ok:true,data:a05Detail({periodType:data.periodType,period:data.period,consumptionCents:0,actualReceiptsCents:0,originalDebtCents:0,couponCents:0,orderCount:0,actualLitres:0,currentDebtCents:0})}};
      }
      if(data.action==='customerDetailV2'){
        return {result:{ok:true,data:{profile:{displayName:'老李',phoneMasked:'138****8000',registeredAt:'2026-08-01T02:00:00.000Z'},internalCode:'VIP-1',version:1,assignedSalesId:'',capabilities:{canUpdate:true,canAssign:true}}}};
      }
      return {result:{ok:true,data:{}}};
    };
    const page=wxMock.instantiate(wxMock.loadPage('pages/admin/user-detail/user-detail.js'));
    page.onLoad({id:'doc_u1',periodType:'month',period:'2026-10'});
    await a05Tick();await a05Tick();
    const chips={month:page.data.monthChipText,year:page.data.yearChipText};
    const collapsed=page.data.profileOpen===false&&page.data.manageOpen===false;
    const recent=page.data.recent[0]||{};
    page.onPickPeriodType({currentTarget:{dataset:{type:'year'}}});
    await a05Tick();await a05Tick();
    const switched=page.data.periodType==='year'&&page.data.period==='2026'&&page.data.yearChipText.indexOf('2026年')===0;
    const sameUser=calls.length===2&&calls[0]===calls[1].replace('year','month').replace(':2026',':2026-10');
    const pass=staticOk&&chips.month==='2026年10月 · 按日'&&chips.year==='2026年 · 按月'&&collapsed
      &&recent.hasPaid===true&&recent.paidYuanText==='¥0'&&recent.hasDebt===true
      &&page.data.stats.data.consumptionText==='¥0.00'&&switched&&calls.join(' ').indexOf('customerDetail:doc_u1:year:2026')!==-1&&sameUser;
    return r4Result(pass,'顺序='+orderOk+' 静态='+staticOk+' 两项='+chips.month+'/'+chips.year+' 收起='+collapsed
      +' 记录='+recent.paidYuanText+'/'+recent.hasDebt+' 切换='+switched+' 调用='+calls.join(' '));
  },check:function(r){return r;},
});

must('P-203', 'R4-R4 T08：cover 分支安全区几何保持＋runner 只读底栏几何探针在位（运行归 X，未关闭不冒充达标）', {
  run:function(){
    const navJs=r4Read('components/bottom-nav/bottom-nav.js');
    const runner=r4Read('tools/local-test/run-jade-user.js');
    const navWxml=r4Read('components/bottom-nav/bottom-nav.wxml');
    const cfg=wxMock.loadComponent('components/bottom-nav/bottom-nav.js');
    const covered=wxMock.instantiateComponent(cfg,{role:'admin',active:'stats',jade:true,cover:true});covered.attached();
    if(cfg.lifetimes&&cfg.lifetimes.detached)cfg.lifetimes.detached.call(covered);
    const geometryOk=covered.data.barStyle.indexOf('padding-bottom:env(safe-area-inset-bottom)')!==-1
      &&covered.data.spacerStyle.indexOf('calc(72px + env(safe-area-inset-bottom))')!==-1
      &&navWxml.indexOf('<cover-view')!==-1;
    const probeOk=runner.includes("components\\\\/bottom-nav\\\\/bottom-nav")
      &&runner.includes('spacerHeight')&&runner.includes('barTopDerived')
      &&runner.includes('15b-nav-geometry')&&runner.includes('13-both-nav');
    return r4Result(geometryOk&&probeOk,'cover几何='+geometryOk+'（bar/spacer env 同源） runner探针='+probeOk);
  },check:function(r){return r;},
});

must('P-204', 'X02-F2：概览未知/失败显示—，真实零保留0；失败不显示记一笔，重试成功恢复', {
  run: async function () {
    state.app = trustedApp('admin', 'entry-admin');
    const page = wxMock.instantiate(wxMock.loadPage('pages/finance/summary/summary.js'));
    const unknown = ['incomeText', 'expenseText', 'balanceText', 'pendingText'].every(k => page.data.overview[k] === '—');
    const wxml = r4Read('pages/finance/summary/summary.wxml');
    const guardedFab = /<view[^>]+wx:if="\{\{!loading && !loadFailed && !loadForbidden\}\}"[^>]+data-part="ledger-fab"/.test(wxml);
    // 只屏蔽布局量测/缓存副作用；仍运行真实loadAll和错误/重试状态转换。
    page.buildBlocks = () => [];
    page.endTextOf = () => '';
    page.refreshPendingView = page.saveCache = page.scheduleMonthOffsets = page.restoreStreamScroll = () => {};
    state.handler = fail('NETWORK_ERROR', 'offline');
    await page.loadAll();
    const failed = page.data.loadFailed && !page.data.loading && page.data.overview.incomeText === '—';
    state.handler = function (name, data) {
      return { result: { ok: true, data: data.action === 'overview'
        ? { income: 0, expense: 0, balance: 0, pendingCount: 0 }
        : { list: [], hasMore: false } } };
    };
    await page.loadAll();
    const recovered = !page.data.loadFailed && !page.data.loading && !page.data.loadForbidden
      && ['incomeText', 'expenseText', 'balanceText', 'pendingText'].every(k => page.data.overview[k] === '0');
    state.handler = fail('NETWORK_ERROR', 'offline-again');
    await page.loadAll();
    const staleCleared = page.data.overview.incomeText === '—';
    return r4Result(unknown && guardedFab && failed && recovered && staleCleared,
      '未知=' + unknown + ' FAB守卫=' + guardedFab + ' 失败=' + failed + ' 真零恢复=' + recovered + ' 旧值清除=' + staleCleared);
  }, check: function (r) { return r; },
});

must('P-205', 'X02-F2：员工数在未知/失败时为—，真实空列表为0，已有员工刷新失败不显示旧数', {
  run: async function () {
    state.app = trustedApp('admin', 'entry-admin');
    const page = wxMock.instantiate(wxMock.loadPage('pages/admin/users/users.js'));
    const unknown = page.data.employeesTotal === '—';
    state.handler = fail('INVALID_PARAM', '请求参数不正确');
    await page.loadEmployees();
    const failed = page.data.employeesFailed && page.data.employeesTotal === '—';
    state.handler = ok({ complete: true, scopeVersion: 'sv-1', nextCursor: null, items: [], total: 0 });
    await page.loadEmployees();
    const zero = page.data.employeesTotal === 0 && !page.data.employeesFailed;
    state.handler = ok({ complete: true, scopeVersion: 'sv-1', nextCursor: null, items: [{ employeeRef: { kind: 'member', id: 'm1' }, memberId: 'm1', displayName: '员工', role: 'staff', isActive: true, syncState: 'ready', version: 1 }], total: 4 });
    await page.loadEmployees();
    const count = page.data.employeesTotal === 4;
    state.handler = fail('NETWORK_ERROR', 'offline');
    await page.loadEmployees();
    return r4Result(unknown && failed && zero && count && page.data.employeesTotal === '—',
      '未知=' + unknown + ' 失败=' + failed + ' 真零=' + zero + ' 已有数量=' + count);
  }, check: function (r) { return r; },
});

must('P-206', '记录页按墨玉主模板重做：品牌抬头、工作工具、私有搜索、统一状态与置顶列表同页', {
  run: function () {
    const fs = require('fs');
    const path = require('path');
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/record/record.wxml'), 'utf8');
    const wxss = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/record/record.wxss'), 'utf8');
    const js = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/record/record.js'), 'utf8');
    const json = JSON.parse(fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/record/record.json'), 'utf8'));
    const agent = wxml.indexOf('data-part="record-agent-code"');
    const mine = wxml.indexOf('data-part="record-mine"');
    const search = wxml.indexOf('搜索本人备忘');
    const tools = wxml.indexOf('工作工具');
    const list = wxml.indexOf('data-part="record-note-list"');
    const orderOk = agent >= 0 && mine > agent && search > mine && tools >= 0 && list > tools;
    const heroOk = wxml.indexOf('jade jade--manage jade-records') !== -1
      && wxml.indexOf('show-brand="{{true}}"') !== -1
      && wxml.indexOf('agent-name="{{agentName}}"') !== -1
      && wxml.indexOf('jade-main-hero jade-header') !== -1
      && wxml.indexOf('jade-main-gold') !== -1
      && wxml.indexOf('jade-main-title">记录') !== -1;
    const stateOk = (wxml.match(/<jade-state\b/g) || []).length >= 3
      && wxml.indexOf('state="loading"') !== -1
      && wxml.indexOf('state="error"') !== -1
      && wxml.indexOf('state="empty"') !== -1
      && wxml.indexOf('state="forbidden"') !== -1;
    const rowsOk = wxml.indexOf('row-class="jade-records__touch"') !== -1
      && wxml.indexOf('row-layout="{{true}}"') !== -1
      && wxml.indexOf('bind:dbltap="onOpenNote"') !== -1
      && wxml.indexOf('置顶在前') !== -1
      && wxml.indexOf('jade-records__pin') !== -1;
    const navCount = (wxml.match(/<bottom-nav\b/g) || []).length;
    const componentsOk = json.usingComponents
      && json.usingComponents['jade-state'] === '/components/jade-state/jade-state'
      && json.usingComponents['resume-notice'] === '/components/resume-notice/resume-notice';
    const dataOk = js.indexOf('agentNameOf()') !== -1
      && js.indexOf('formatUpdatedAt(item.updatedAt)') !== -1
      && js.indexOf('updatedText:') !== -1
      && js.indexOf("call('userList'") === -1
      && js.indexOf('listFlags(') !== -1
      && wxml.indexOf('items.length') === -1
      && wxml.indexOf('showInitialLoading') !== -1
      && wxml.indexOf('showLoadError') !== -1
      && wxml.indexOf('showEmpty') !== -1
      && wxml.indexOf('hasItems') !== -1;
    const cssOk = !/font-(?:size|weight)\s*:/i.test(wxss)
      && wxss.indexOf('.jade-records__touch') !== -1
      && wxss.indexOf('min-height: 48px') !== -1
      && wxss.indexOf('.jade-records.jade--night') !== -1
      && wxss.indexOf('@media (max-width: 340px)') !== -1;
    const searchField = wxml.indexOf('class="jade-records__search-field"');
    const searchButton = wxml.indexOf('class="jade-records__search-button"');
    const searchIcon = wxml.indexOf('class="jade-records__search-icon"');
    const searchControlOk = searchField >= 0 && searchButton > searchField && searchIcon > searchButton
      && wxml.indexOf('>搜索</view>') === -1
      && wxss.indexOf('flex: 0 0 48px') !== -1;
    const iconsOk = wxml.indexOf('icons.qr') === -1
      && wxml.indexOf('icons.tool') === -1
      && wxml.indexOf('jade-records__entry-icon') === -1
      && wxss.indexOf('.jade-records__entry-icon') === -1;
    const toolsTitle = wxml.indexOf('工作工具');
    const toolsPanel = wxml.indexOf('jade-main-panel jade-records__tools');
    const toolsCode = wxml.indexOf('data-part="record-agent-code"');
    const toolsTitleOk = toolsPanel >= 0 && toolsTitle > toolsPanel && toolsCode > toolsTitle
      && wxml.indexOf('jade-main-section-title fw-700">工作工具') !== -1
      && wxss.indexOf('.jade-records__section-head--tools') !== -1;
    const toolsSizeOk = wxml.indexOf('jade-records__entry-title fs-32">{{codeEntryTitle}}') !== -1
      && wxml.indexOf('jade-records__entry-title fs-32">我的') !== -1;
    const salesCustomersWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/sales/customers/customers.wxml'), 'utf8');
    const salesCustomersJs = fs.readFileSync(path.join(wxMock.ROOT, 'pages/sales/customers/customers.js'), 'utf8');
    const agentCodeWxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/admin/agent-code/agent-code.wxml'), 'utf8');
    const agentCodeJs = fs.readFileSync(path.join(wxMock.ROOT, 'cloudfunctions/agentCode/index.js'), 'utf8');
    const codeMergeOk = js.indexOf('codeEntryOf') !== -1
      && wxml.indexOf('{{codeEntryTitle}}') !== -1
      && wxml.indexOf('{{codeEntryNote}}') !== -1
      && js.indexOf("codeEntryTitle: '推广码'") !== -1
      && agentCodeWxml.indexOf("title=\"{{role === 'sales' ? '推广码' : '代理码'}}\"") !== -1
      && agentCodeWxml.indexOf("{{role === 'sales' ? '推广码' : '代理码'}}") !== -1
      && agentCodeJs.indexOf("scene: 'c=' + String(view.code) + '&s=' + salesRef") !== -1
      && agentCodeJs.indexOf("qrFileId = 'data:image/png;base64,'") !== -1
      && salesCustomersWxml.indexOf('sales-referral-entry') === -1
      && salesCustomersJs.indexOf('onOpenReferral') === -1;
    const copyOk = wxml.indexOf('账目') === -1;
    return r4Result(orderOk && heroOk && stateOk && rowsOk && navCount === 1
      && componentsOk && dataOk && cssOk && searchControlOk && iconsOk && toolsTitleOk && toolsSizeOk && codeMergeOk && copyOk,
    '顺序=' + orderOk + ' Hero=' + heroOk + ' 状态=' + stateOk + ' 行=' + rowsOk
      + ' 底栏=' + navCount + ' 组件=' + !!componentsOk + ' 数据=' + dataOk
      + ' 样式=' + cssOk + ' 搜索按钮=' + searchControlOk + ' 工具无图标=' + iconsOk
      + ' 工具抬头=' + toolsTitleOk + ' 工具字号=' + toolsSizeOk + ' 码入口合并=' + codeMergeOk
      + ' 记录页无账目=' + copyOk);
  },
  check: function (r) { return r; },
});

must('P-207', '置顶双向切换：已置顶备忘可在编辑页取消，服务端不再拦截 pin=false', {
  run: async function () {
    const fs = require('fs');
    const path = require('path');
    state.app = trustedApp('staff', 'staff-pin');
    state.app.globalData.auth = { contextToken: 'ctx-pin' };
    state.handler = function (name, data) {
      if (name === 'staffNote' && data.action === 'detail') {
        return { result: { ok: true, data: { noteId: 'n-pin', title: '已置顶备忘', body: '正文', isPinned: true, version: 3 } } };
      }
      throw new Error('P-207 unexpected action ' + name + ':' + data.action);
    };
    const page = wxMock.instantiate(wxMock.loadPage('pages/staff/note-edit/note-edit.js'));
    page.setData({ mode: 'edit', noteId: 'n-pin' });
    await page.loadDetail(true);
    const loaded = {
      pinned: page.data.pinned,
      savedPinned: page.data.savedPinned,
      version: page.data.version,
    };
    const callsBefore = state.cloudCalls.length;
    page.onTogglePin();
    const toggleAllowed = page.data.pinned === false && state.cloudCalls.length === callsBefore;
    const wxml = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/note-edit/note-edit.wxml'), 'utf8');
    const wxss = fs.readFileSync(path.join(wxMock.ROOT, 'pages/staff/note-edit/note-edit.wxss'), 'utf8');
    const cloudJs = fs.readFileSync(path.join(wxMock.ROOT, 'cloudfunctions/staffNote/index.js'), 'utf8');
    const uiOk = wxml.indexOf('role="switch"') !== -1
      && wxml.indexOf('pinLocked') === -1
      && wxml.indexOf('已锁定') === -1
      && wxss.indexOf('.jne-pin--locked') === -1;
    const serverOk = cloudJs.indexOf('PIN_LOCKED') === -1
      && cloudJs.indexOf("note.isPinned === true && event.isPinned === false") === -1;
    return r4Result(loaded.pinned === true && loaded.savedPinned === true
      && loaded.version === 3 && toggleAllowed && uiOk && serverOk,
    '加载=' + JSON.stringify(loaded) + ' 点击后取消置顶/零请求=' + toggleAllowed
      + ' 原生开关UI=' + uiOk + ' 服务端无锁=' + serverOk);
  },
  check: function (r) { return r; },
});

async function main() {
  let pass = 0;
  let fail = 0;

  console.log('case   result  detail');
  console.log('-----  ------  ------------------------------------------');

  for (const c of CASES) {
    wxMock.reset();
    let actual;
    try {
      actual = await c.run();
    } catch (err) {
      actual = { __threw: String((err && err.message) || err) };
    }
    let verdict;
    try {
      verdict = c.check(actual);
    } catch (err) {
      verdict = { pass: false, note: 'checker threw: ' + ((err && err.message) || err) };
    }
    if (verdict.pass) { pass += 1; } else { fail += 1; }
    console.log([c.id.padEnd(5), (verdict.pass ? 'PASS' : 'FAIL').padEnd(6), c.desc + ' -> ' + verdict.note].join('  '));
  }

  console.log('');
  console.log('========================================');
  console.log('PAGE PASS=' + pass + '  FAIL=' + fail + '  (total ' + CASES.length + ')');
  console.log('LIMIT: mock runtime. Does not render WXML or reproduce dataset coercion.');
  process.exitCode = fail > 0 ? 1 : 0;
}

main();
