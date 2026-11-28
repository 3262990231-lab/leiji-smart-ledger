/**
 * 订单详情大页（第 7 轮新增）。
 *
 * 路由：`/pages/staff/requests/detail?id=<订单 _id>[&edit=1]`
 * 数据：`oilRequest.list` 的 **requestId 单条查询**（服务端鉴权与列表同一条纪律）。
 *
 * 页面显示：用量 / 收款 / 欠款 / 状态时间线 / 订单备注 / 自定义信息项 /
 *          修改记录（字段级 diff） / 经手人。
 * 编辑模式（右下角加号进入，按钮变"退出"）：改 ① 备注 ② 信息项（增/删）③ 收款 / 欠款金额，
 *          走 `oilRequest.updateOrder`（白名单 + 每次保存写 diff）。
 *          **改不了状态**，也**没有任何"确认入账"**入口（那是第二阶段账面页的事）。
 *
 * 第 12 / 13 轮改了几处口径：
 *   ① **卡片底色 + 左边竖条**跟着云函数下发的 `stateKey` / `alertDebt` 走（与列表页同一套）：
 *      待接 = 浅蓝底 · 进行中 = 蓝底 · 待确认 = 黄底 · 已确认 = 绿底 · 已取消/终止 = 灰底
 *      （**五档统一深色字，不做白字**）；
 *      边条默认和底色同一支主色、深一档且看得见，**只有欠款（该客户实时欠款 > 0）才变红条**（底色不动）；
 *      欠款判据只看实时欠款，与"未完成"解耦（`unfinished` 是另一个字段，只给列表页筛选用）；
 *   ② 老板在详情页也能**终止（作废）**（B12-4/B12-5）：待接 / 已接 / **已完成**都能作废，
 *      作废只改状态、**不入账**（不写 oil_records、不动欠款）。
 *   ③ 第 20 轮（B20-4）浮层建成；**第 21 轮（B21-1）**：「完成并记账」= **直接开半屏浮层**，
 *      填写（加油量 / 收款 / 欠款 / 收款方式 / 备注）搬进浮层 —— 旧的页内填写卡（连同它的「保存」按钮）
 *      与 `onSaveFill` 一并删除，**全页只有一个填写入口**；浮层里确认前先校验（不过 → 留在浮层、零请求），
 *      过了才 `oilRecord.add`；失败留在浮层里 toast 原文，成功才收起并回读。与列表页共用同一个组件与摘要口径。
 *
 * JADE-V2.1-A02（I07）：
 *   · 读面改 `oilRequest.detailV2`（orderId 直取；返回 recordRef/recordVersion、金额分字段与按状态 capabilities）；
 *     接单/完成/终止/修改/核对入账/查看账目/更正 全部按服务端能力显示（前端不再自拼状态规则）。
 *   · 视图顺序：客户/状态 → 申报原单位（yuan→元、litre→升、旧无单位→升）→ 实加升数（有则显示，未知「—」）
 *     → 实收/原始欠款/券/消费（消费含券；实收=实际收款）→ 备注/证据 → 操作区。
 *   · 核对入账跳 P-confirm 并带 recordId（N36 直取，不从前 50 条找单）；修改/更正跳账目详情统一面板。
 *
 * 返回列表时保留筛选：这里不直接操作列表页，只在真的保存成功后把
 * `app.globalData.ordersDirty` 置 true —— 列表页 onShow 看到标记才刷新。
 */

const { call } = require('../../../utils/cloud');
const { formatDateTime, formatNumber } = require('../../../utils/format');
const {
  statusText,
  orderStatusText,
  orderCardStyle,
  orderFieldText,
  stateKeyOf,
} = require('../../../utils/status');
const CONFIG = require('../../../utils/config');
const { roleOf, landingUrl } = require('../../../utils/nav');
const cache = require('../../../utils/cache');
const imagePreview = require('../../../utils/image-preview');
const feedback = require('../../../components/jade-feedback/feedback-mixin');
const dialog = require('../../../components/jade-feedback/dialog-mixin');

const ORDER = CONFIG.order;

/** A02-I07：detailV2 信封的 contextToken（与 ledger-detail/summary 同一取法）。 */
function contextTokenOf() {
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    const auth = (app && app.globalData && app.globalData.auth) || {};
    return String(auth.contextToken || '');
  } catch (err) {
    return '';
  }
}

/** 金额镜像 → 显示串：缺字段 = `—`（不许当 0） */
function moneyText(value) {
  if (value === null || value === undefined || value === '') return '—';
  return formatNumber(Number(value));
}

function mirrorOf(value) {
  if (value === null || value === undefined || value === '') return null;
  return Number(value);
}

/** JADE-02-A03-R2b（D2）：完成并记账摘要 = ¥＋千分位（T2 22 的 ¥3,000 口径）。 */
function groupMoney(value) {
  const num = Number(value);
  if (!isFinite(num)) return '0';
  const neg = num < 0;
  const parts = Math.abs(num).toFixed(2).replace(/\.?0+$/, '').split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '−' : '') + parts.join('.');
}

function referencePriceText(fenPerLitre) {
  const fen = Number(fenPerLitre);
  if (!Number.isInteger(fen) || fen <= 0) return '未设置';
  return '¥' + groupMoney(fen / 100) + '/升';
}

function autoReceivableText(litresText, referenceFenPerLitre) {
  const litres = parseLitresInput(litresText);
  const fen = Number(referenceFenPerLitre);
  if (litres === null || !Number.isInteger(fen) || fen <= 0) return '';
  const cents = Math.round(litres * fen);
  if (!Number.isSafeInteger(cents) || cents < 0 || cents > ORDER.moneyMax * 100) return '';
  return groupMoney(cents / 100);
}

// ===== JADE-V2-A04：完成并记账（completeV2）的本地校验与请求 ID =====

function newReqId(prefix) {
  let rand = '';
  for (let i = 0; i < 4; i += 1) rand += Math.random().toString(36).slice(2);
  return ((prefix || 'cp') + Date.now().toString(36) + rand).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
}

function stableActionId(page, slot, signature, prefix) {
  page._r8ActionIds = page._r8ActionIds || {};
  const previous = page._r8ActionIds[slot];
  if (!previous || previous.signature !== signature) {
    page._r8ActionIds[slot] = { signature: signature, id: newReqId(prefix) };
  }
  return page._r8ActionIds[slot].id;
}

function clearActionId(page, slot) {
  if (page._r8ActionIds) delete page._r8ActionIds[slot];
}

function countCodePoints(text) {
  return Array.from(String(text == null ? '' : text)).length;
}

/** 实加升数：0 < n ≤ 10000，最多三位小数。 */
function parseLitresInput(text) {
  const s = String(text == null ? '' : text).trim();
  if (!/^\d{1,5}(\.\d{1,3})?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 && n <= 10000 ? n : null;
}

/** 元金额（空 → 0）→ 整数分；两位小数内；非法返回 null。 */
function emptyToZeroCents(text) {
  const s = String(text == null ? '' : text).trim();
  if (s === '') return 0;
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return null;
  const parts = s.split('.');
  return Number(parts[0]) * 100 + Number(((parts[1] || '') + '00').slice(0, 2));
}

/** 纸券面额（元）→ 整数分（必须 >0，两位小数内）。 */
function parseFaceCents(text) {
  const cents = emptyToZeroCents(text);
  return cents !== null && cents > 0 ? cents : null;
}

/** 一份订单 → 页面展示形态（时间线 / 备注 / 信息项 / 修改记录全部在这里格式化） */
function detailOf(raw) {
  const confirmed = raw.confirmed !== false;
  // 第 12 轮：红档 = 该客户实时欠款 > 0（alertDebt 是新字段名；alert 是第 7~11 轮的老名，兼容老云函数）
  const alertDebt = raw.alertDebt === undefined ? !!raw.alert : !!raw.alertDebt;
  const stateKey = raw.stateKey || stateKeyOf(raw.status, confirmed);
  const paid = mirrorOf(raw.paid_amount);
  const debt = mirrorOf(raw.debt_amount);
  const known = paid !== null || debt !== null;

  // ===== A02-I07：V2 读面（detailV2）的申报单位 / 实加升数 / 金额拆分 / 纸券证据 =====
  // 申报单位：yuan 显示元、litre 显示升、旧行无单位按升；未知实加显示「—」，不按油价换算。
  const unitYuan = raw.requestUnit === 'yuan';
  const yuanCents = raw.requestedAmountCents === null || raw.requestedAmountCents === undefined
    ? null : Number(raw.requestedAmountCents);
  const requestedLitres = raw.requestedLitres === null || raw.requestedLitres === undefined
    ? null : Number(raw.requestedLitres);
  const actualLitres = raw.actualLitres === null || raw.actualLitres === undefined
    ? null : Number(raw.actualLitres);
  // 金额：新读面为整数分；旧行回退实时镜像（元）——两者都缺才显示「—」。
  const paidCents = raw.paidAmountCents !== null && raw.paidAmountCents !== undefined
    ? Number(raw.paidAmountCents) : (paid !== null ? Math.round(paid * 100) : null);
  const debtCents = raw.debtAmountCents !== null && raw.debtAmountCents !== undefined
    ? Number(raw.debtAmountCents) : (debt !== null ? Math.round(debt * 100) : null);
  const couponCents = raw.couponAmountCents !== null && raw.couponAmountCents !== undefined
    ? Number(raw.couponAmountCents) : null;
  const receivableCents = raw.receivableAmountCents !== null && raw.receivableAmountCents !== undefined
    ? Number(raw.receivableAmountCents)
    : (paidCents !== null && debtCents !== null
      ? paidCents + debtCents + (couponCents || 0) : null);
  const consumptionCents = raw.consumptionCents !== null && raw.consumptionCents !== undefined
    ? Number(raw.consumptionCents) : receivableCents;
  const referenceOilPriceFenPerLitre = Number.isInteger(Number(raw.referenceOilPriceFenPerLitre))
    && Number(raw.referenceOilPriceFenPerLitre) >= 0 ? Number(raw.referenceOilPriceFenPerLitre) : null;
  const yuanText = function (cents) {
    return cents === null || cents === undefined || !isFinite(Number(cents)) ? '—' : '¥' + groupMoney(Number(cents) / 100);
  };
  const hasRecord = !!(raw.recordRef && raw.recordRef.id);
  const paper = raw.paperEvidence && typeof raw.paperEvidence === 'object' ? raw.paperEvidence : null;
  const paperFiles = paper && Array.isArray(paper.fileIds) ? paper.fileIds.map(String) : [];

  return {
    _id: raw._id,
    contactName: raw.contact_name || '未填名称',
    amountText: formatNumber(Number(raw.amount) || 0),
    amount: Number(raw.amount) || 0,
    statusText: orderStatusText(raw.status, confirmed),
    statusStyle: orderCardStyle(stateKey, raw.status, alertDebt),
    // T2 20/27/35：状态标签的 jade 变体类（在 JS 里算全名，WXML 只绑一个动态类）。
    statusClass: 'jade-' + (stateKey === 'accepted' ? 'accepted'
      : stateKey === 'confirmed' ? 'confirmed'
        : (stateKey === 'cancelled' || stateKey === 'terminated') ? 'closed' : 'pending'),
    stateKey: stateKey,
    alertDebt: alertDebt,
    alert: alertDebt,
    // 第 11 轮：金额三段 —— 应收（= 收款 + 欠款；欠的部分用小字 "+X" 标注）/ 已收 / 还欠（含历史，实时）
    dueText: known ? formatNumber((paid || 0) + (debt || 0)) : '—',
    duePlusText: debt !== null && debt > 0 ? '+' + formatNumber(debt) : '',
    paidText: moneyText(paid),
    debtText: moneyText(debt),
    owedText: formatNumber(Number(raw.owner_debt) || 0),
    totalText: known ? formatNumber((paid || 0) + (debt || 0)) : '—',
    shopText: raw.shop_address || raw.contact_name || '未填门店',
    handlerText: raw.handler_name || '未受理',
    expectAt: raw.expect_at || '',
    expectText: raw.expect_at || '未填',
    remarkText: raw.remark || '无',
    createdText: formatDateTime(raw.created_at),
    updatedText: formatDateTime(raw.updated_at),
    // 状态时间线：只有状态 / 时间 / 说明，没有 openid
    timeline: (raw.status_logs || []).map(function (log) {
      return {
        statusText: statusText(log.status),
        atText: formatDateTime(log.at),
        note: log.note || '',
      };
    }),
    // 订单备注（第 6 轮）：追加式，每条带名字快照
    remarks: (raw.remarks || []).map(function (r) {
      return { by_name: r.by_name || '', atText: formatDateTime(r.at), text: r.text || '' };
    }),
    // 自定义信息项（第 7 轮）
    items: (raw.items || []).map(function (it) {
      return { label: it.label || '', value: it.value || '' };
    }),
    // JADE-02-A03-R2a（D2）：备注/信息项是否有内容 —— glass-easel 模板不判页数据数组 `.length`。
    hasNotes: ((raw.remarks || []).length + (raw.items || []).length) > 0,
    // 修改记录（第 7 轮）：新的在前，字段名翻成中文
    changes: (raw.change_logs || [])
      .slice()
      .reverse()
      .map(function (log) {
        return {
          atText: formatDateTime(log.at),
          by_name: log.by_name || '',
          fieldText: orderFieldText(log.field),
          from: log.from === undefined || log.from === null ? '（空）' : String(log.from),
          to: log.to === undefined || log.to === null ? '（空）' : String(log.to),
        };
      }),
    // ===== A02-I07：申报/实加/金额/纸券证据 =====
    requestText: unitYuan
      ? (yuanCents === null ? '—' : groupMoney(yuanCents / 100) + ' 元')
      : (requestedLitres === null ? '—' : formatNumber(requestedLitres) + ' 升'),
    hasRecord: hasRecord,
    actualText: actualLitres === null ? '—' : formatNumber(actualLitres) + ' 升',
    showMoney: hasRecord || paidCents !== null || debtCents !== null || receivableCents !== null,
    recReceivableText: yuanText(receivableCents),
    recPaidText: yuanText(paidCents),
    recDebtText: yuanText(debtCents),
    recCouponText: couponCents !== null && couponCents > 0 ? yuanText(couponCents) : '—',
    recConsumptionText: yuanText(consumptionCents),
    recReceivableText: yuanText(receivableCents),
    receivableCents: receivableCents,
    hasPaper: !!paper && (paperFiles.length > 0 || Number(paper.faceValueCents || 0) > 0),
    paperFiles: paperFiles,
    paperFaceText: paper && Number(paper.faceValueCents || 0) > 0 ? yuanText(Number(paper.faceValueCents)) : '',
    paperRemark: paper && paper.remark ? String(paper.remark) : '',
    receivableAmountCents: receivableCents,
    referenceOilPriceFenPerLitre: referenceOilPriceFenPerLitre,
    referenceOilPriceText: referencePriceText(referenceOilPriceFenPerLitre),
  };
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page(feedback.mix(dialog.mix({
  data: {
    id: '',
    // JADE-02-A03-R2：T2 把详情 / 编辑 / 完成拆成三种页面形态（同一路由 + mode 参数，navigateTo 独立页栈）
    mode: 'view',
    navTitle: '订单详情',

    loading: true,
    // R3 第 10 项：详情面 = loading / error / forbidden 三态（jade-state）
    loadFailed: false,
    loadForbidden: false,
    req: null,
    // ===== 墨玉 A03：管理页头部与“内部备注/处理记录”折叠 =====
    workAreaText: '',
    notesOpen: true,
    recordOpen: false,

    saving: false,
    form: { expect: '', remark: '', paid: '', debt: '', items: [] },
    itemsMax: ORDER.itemsMax,
    itemLabelMax: ORDER.itemLabelMax,
    itemValueMax: ORDER.itemValueMax,
    moneyMax: ORDER.moneyMax,
    // ===== 第 10 轮：详情页动作（B10-1 ~ B10-3）=====
    // 「接单」只在 pending + 内部岗位出现；「填写区」只在 accepted 出现（普通用户都看不到）。
    canAccept: false,
    canFill: false,
    canCancel: false,
    canEditExpect: false,
    canAddRemark: false,
    // 第 12 轮 B12-4：「终止（作废）」只在**老板**看得到（terminated 是 admin-only）；
    // 位置与列表页同一条口径：待接 / 已接 / 已完成都能作废，已取消 / 已终止不再给
    isAdmin: false,
    canTerminate: false,
    canVoidCompleted: false,
    // ===== A02-I07：账目关联与统一修改/更正/核对入口（门控全部来自服务端 capabilities） =====
    canEditPending: false,
    canConfirmRecord: false,
    canCorrectRecord: false,
    correctRecordLabel: '',
    canViewEntry: false,
    canOpenCustomer: false,
    showOpsHint: false,
    hasRecord: false,
    recordRef: null,
    recordVersion: 0,
    // 第 21 轮 B21-1：这些值现在是**浮层里**的填写区（页内填写卡已删，只有一个填写入口）。
    // 值由页面持有；`completeSheetView` 生成浮层三块视图数据（字段带值 / 客户用途 / 金额摘要）。
    fill: { amount: '', receivable: '', paid: '', remark: '' },
    fillPay: '',
    payOptions: [
      { value: CONFIG.PAY_METHOD.CASH, label: '现金' },
      { value: 'wechat', label: '微信' },
      { value: 'bank', label: '银行卡' },
      { value: CONFIG.PAY_METHOD.TRANSFER, label: '转账' },
    ],
    // A04：代金券面板（电子=订单预留只读；纸券=面额+照片+备注；欠款走 debtAmountCents）
    couponKind: '',
    allowPaper: false,
    paper: { faceValueText: '', remark: '', files: [], hasFiles: false, canAdd: true, uploading: false },
    // T2 22/29/37：完成并记账 = 全页表单；这些值是页面持有的原始输入
    chipOn: 'background:' + CONFIG.THEME.jade.action + ';color:' + CONFIG.THEME.jade.surface + ';border-color:' + CONFIG.THEME.jade.action + ';',
    chipOff: 'background:' + CONFIG.THEME.jade.surface + ';color:' + CONFIG.THEME.jade.text + ';border-color:' + CONFIG.THEME.jade.divider + ';',
    sheetSubmitting: false,
    sheetFields: [],
    sheetProfile: [],
    sheetSummary: [],
  },

  onLoad(options) {
    const id = options && options.id ? String(options.id) : '';
    const requested = options && options.mode ? String(options.mode) : '';
    const mode = requested === 'edit' || requested === 'complete' ? requested : 'view';
    const role = roleOf('staff');
    const roleLabel = role === CONFIG.ROLE.ADMIN ? '老板' : role === CONFIG.ROLE.FINANCE ? '财务' : '技术人员';
    this.setData({
      id: id,
      mode: mode,
      navTitle: mode === 'edit' ? '编辑订单' : mode === 'complete' ? '完成并记账' : '订单详情',
      workAreaText: roleLabel + '工作区',
    });
    if (!id) {
      this.setData({ loading: false });
      this.jadeToast('缺少订单标识', 'error');
      return;
    }
    this.loadDetail();
  },

  onShow() { const tokens = a04Theme.getTokens(a04Session.themeOf()); this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()), chipOn: 'background:' + tokens.action + ';color:' + (a04Session.themeOf() ? tokens.pressed : tokens.surface) + ';border-color:' + tokens.action + ';', chipOff: 'background:' + tokens.surface + ';color:' + tokens.text + ';border-color:' + tokens.divider + ';' });
    // 详情页不做定时刷新：数据变了由"保存"自己刷新（少一次请求，也避免打断编辑）
  },

  onPreviewPaper(e) {
    const files = this.data.req && Array.isArray(this.data.req.paperFiles) ? this.data.req.paperFiles : [];
    const index = Math.max(0, Number(e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.index) || 0);
    const page = this;
    imagePreview.previewImages(files, index, function () {
      if (typeof page.jadeToast === 'function') page.jadeToast('照片暂时无法完整预览，请稍后重试', 'error');
    });
  },

  onPreviewUploadedPaper(e) {
    const files = ((this.data.paper && this.data.paper.files) || []).map(function (item) { return item.fileId; });
    const index = Math.max(0, Number(e && e.detail && e.detail.index) || 0);
    const page = this;
    imagePreview.previewImages(files, index, function () {
      if (typeof page.jadeToast === 'function') page.jadeToast('照片暂时无法完整预览，请稍后重试', 'error');
    });
  },

  onOpenCustomer() {
    const ref = this._customerRef;
    if (!this.data.canOpenCustomer || !ref || !ref.id) return;
    wx.navigateTo({
      url: '/pages/admin/user-detail/user-detail?id=' + encodeURIComponent(ref.id),
    });
  },

  async loadDetail() {
    this.setData({ loading: true, loadFailed: false, loadForbidden: false });
    try {
      // A02-I07：按 orderId 直取（oilRequest.detailV2，V2 信封），响应带 recordRef 与按状态能力；
      // 不再走旧 list 单条读面 —— 操作可见性一律以服务端 capabilities 为准（前端不补规则）。
      const data = await call('oilRequest', {
        action: 'detailV2', schemaVersion: 2, contextToken: contextTokenOf(), orderId: this.data.id,
      });
      const raw = data || {};
      const view = detailOf(raw);
      // 第 10 轮：两个动作的可见性 + 填写区初值（初值取现有镜像；缺字段留空，不填 0）
      const internal = roleOf('staff') !== CONFIG.ROLE.USER;
      const isAdmin = roleOf('staff') === CONFIG.ROLE.ADMIN;
      const paid = mirrorOf(raw.paid_amount);
      const caps = raw.capabilities || {};
      const status = raw.status || '';
      const recordRef = raw.recordRef && raw.recordRef.id
        ? { source: String(raw.recordRef.source || 'oil_record'), id: String(raw.recordRef.id) }
        : null;
      const recordVersion = recordRef
        ? (Number.isInteger(Number(raw.recordVersion)) && Number(raw.recordVersion) >= 1 ? Number(raw.recordVersion) : 1)
        : 0;
      const orderVersion = raw.version !== null && raw.version !== undefined && Number.isInteger(Number(raw.version))
        ? Number(raw.version) : 1;
      if (this._completeVersion !== undefined && this._completeVersion !== orderVersion) this._completeReqId = '';
      this._completeVersion = orderVersion;
      const canCorrectRecord = caps.canCorrect === true;
      const unitPriceYuan = Number(raw.customerUnitPriceYuan) > 0 ? Number(raw.customerUnitPriceYuan) : 0;
      const initialLitres = raw.actualLitres !== undefined && raw.actualLitres !== null
        ? Number(raw.actualLitres) : (raw.amount !== undefined && raw.amount !== null ? Number(raw.amount) : null);
      const paidCents = raw.paidAmountCents !== undefined && raw.paidAmountCents !== null
        ? Number(raw.paidAmountCents)
        : (paid !== null ? Math.round(paid * 100) : null);
      const debtCents = raw.debtAmountCents !== undefined && raw.debtAmountCents !== null
        ? Number(raw.debtAmountCents)
        : (mirrorOf(raw.debt_amount) !== null ? Math.round(mirrorOf(raw.debt_amount) * 100) : null);
      const couponCents = raw.couponAmountCents !== undefined && raw.couponAmountCents !== null
        ? Number(raw.couponAmountCents) : 0;
      const splitReceivable = Number.isSafeInteger(paidCents) && Number.isSafeInteger(debtCents)
        ? paidCents + debtCents + (Number.isSafeInteger(couponCents) ? couponCents : 0) : null;
      const paidYuan = Number.isSafeInteger(paidCents) ? paidCents / 100 : paid;
      const referenceFenPerLitre = Number(raw.referenceOilPriceFenPerLitre);
      const initialReceivable = raw.receivableAmountCents !== undefined && raw.receivableAmountCents !== null
        ? String(Number(raw.receivableAmountCents) / 100)
        : (raw.requestUnit === 'yuan' && raw.requestedAmountCents
          ? String(Number(raw.requestedAmountCents) / 100)
          : (Number.isInteger(referenceFenPerLitre) && referenceFenPerLitre > 0 && Number.isFinite(initialLitres)
            ? String(Math.round(initialLitres * referenceFenPerLitre) / 100)
            : (unitPriceYuan > 0 && Number.isFinite(initialLitres)
              ? String(Math.round(initialLitres * unitPriceYuan * 100) / 100)
              : (splitReceivable !== null && splitReceivable > 0 ? String(splitReceivable / 100) : ''))));
      this.setData({
        loading: false,
        // A04：把读面 version 合入视图（completeV2 的 expectedVersion 依据；旧行 null）。
        req: Object.assign({}, view, {
          version: orderVersion,
        }),
        isAdmin: isAdmin,
        // A02-I07：接单/完成/终止 + 修改/核对入账/更正 全部由服务端能力门控。
        canAccept: caps.canAccept === true,
        canFill: caps.canComplete === true,
        canTerminate: caps.canTerminate === true || caps.canVoidCompleted === true,
        canVoidCompleted: caps.canVoidCompleted === true,
        canEditPending: caps.canEditPending === true,
        canConfirmRecord: caps.canConfirm === true,
        canCorrectRecord: canCorrectRecord,
        correctRecordLabel: raw.confirmed === true ? '更正账目' : '修改账目',
        // 查看账目 = 已确认且有账目关联（读面同租户可读）；更正/修改/核对入账仍按能力门控。
        canViewEntry: !!recordRef && raw.confirmed === true,
        showOpsHint: !!recordRef && raw.confirmed !== true &&
          !(caps.canEditPending === true || caps.canConfirm === true),
        hasRecord: !!recordRef,
        recordRef: recordRef,
        recordVersion: recordVersion,
        // 原合法次要操作（取消/改预约/编辑信息/追加备注）维持第 10/13 轮口径；真拦截在云函数。
        canCancel: internal && !!raw &&
          (raw.status === CONFIG.REQUEST_STATUS.PENDING || raw.status === CONFIG.REQUEST_STATUS.ACCEPTED),
        canEditExpect: internal &&
          (raw.status === CONFIG.REQUEST_STATUS.PENDING || raw.status === CONFIG.REQUEST_STATUS.ACCEPTED),
        canAddRemark: internal,
        couponKind: raw.couponId && raw.couponState === 'reserved' ? 'electronic' : '',
        allowPaper: !(raw.couponId && raw.couponState === 'reserved'),
        paper: { faceValueText: '', remark: '', files: [], hasFiles: false, canAdd: true, uploading: false },
        fill: {
          amount: Number.isFinite(initialLitres) ? String(initialLitres) : '',
          receivable: initialReceivable,
          paid: paidYuan === null ? '' : String(paidYuan),
          remark: raw.remark || '',
        },
      });
      this._unitPriceYuan = unitPriceYuan;
      this._receivableTouched = !!(raw.receivableAmountCents || (raw.requestUnit === 'yuan' && raw.requestedAmountCents));
      this._electronicCouponCents = Number(raw.couponAmountCents) > 0 ? Number(raw.couponAmountCents) : 0;
      this._customerRef = raw.customerRef && raw.customerRef.id
        ? { source: String(raw.customerRef.source || 'customer'), id: String(raw.customerRef.id) } : null;
      this.setData({ canOpenCustomer: caps.canOpenCustomer === true && !!this._customerRef });
      // 第 21 轮 B21-1：浮层每次打开都从这份"订单镜像种子"重来（取消 = 丢弃本次输入）
      this.fillSeed = {
        amount: Number.isFinite(initialLitres) ? String(initialLitres) : '',
        receivable: initialReceivable,
        paid: paidYuan === null ? '' : String(paidYuan),
        remark: raw.remark || '',
      };
      this.fillForm(raw);
      if (this.data.mode === 'complete') this.refreshCompleteSheet();
    } catch (err) {
      const code = (err && err.code) || '';
      const forbidden = code === CONFIG.CODE.FORBIDDEN || code === CONFIG.CODE.UNAUTHORIZED;
      this.setData({ loading: false, loadFailed: !forbidden, loadForbidden: forbidden });
    }
  },

  /** R3 第 10 项：详情状态块动作 —— 失败重载 / 无权限回本角色落地页 */
  onLoadStateAction(e) {
    const state = (e && e.detail && e.detail.state) || '';
    if (state === 'forbidden') {
      wx.reLaunch({ url: landingUrl(roleOf('staff') || CONFIG.ROLE.STAFF) });
      return;
    }
    this.loadDetail();
  },

  /** 把当前订单灌进编辑表单（进入编辑模式 / 重新加载后调用） */
  fillForm(raw) {
    const paid = mirrorOf(raw && raw.paid_amount);
    const debt = mirrorOf(raw && raw.debt_amount);
    this.setData({
      form: {
        expect: (raw && raw.expect_at) || '',
        remark: (raw && raw.remark) || '',
        // 没镜像的字段留空 = 这一项不改（保存时的口径，见 onSave）
        paid: paid === null ? '' : String(paid),
        debt: debt === null ? '' : String(debt),
        items: ((raw && raw.items) || []).map(function (it) {
          return { label: it.label || '', value: it.value || '' };
        }),
      },
    });
  },

  /**
   * 接单（第 10 轮 B10-1）：`pending → accepted`。
   * 走现有 `oilRequest.updateStatus`；成功回读刷新，并给列表页置脏（回列表会重拉）。
   */
  async onAccept() {
    if (this.data.saving || !this.data.canAccept || this._r8ActionLock) return;
    this._r8ActionLock = true;
    const res = await this.openDialog({
      title: '接单',
      message: '确认接下这一单吗？接单后状态变成「已接」。',
      confirmText: '确认接单',
    }).catch(function () { return null; });
    if (!res || !res.confirm) { this._r8ActionLock = false; return; }

    this.setData({ saving: true });
    try {
      const self = this;
      const version = Number(this.data.req && this.data.req.version) || 1;
      const requestKey = stableActionId(this, 'accept', [this.data.id, 'accepted', version].join('|'), 'ak');
      await this.withJadeLoading('', function () {
        return call('oilRequest', {
          action: 'updateStatus',
          requestId: self.data.id,
          status: CONFIG.REQUEST_STATUS.ACCEPTED,
          expectedVersion: version,
          clientRequestId: requestKey,
        });
      });
      clearActionId(this, 'accept');
      const app = getApp();
      if (app && app.globalData) app.globalData.ordersDirty = true;
      this.jadeToast('已接单', 'success');
      this.loadDetail();
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this._r8ActionLock = false;
      this.setData({ saving: false });
    }
  },

  /** 列表第 13 轮只留主操作；取消迁入详情，权限与状态机仍由 oilRequest 守住。 */
  async onCancel() {
    if (this.data.saving || !this.data.canCancel || this._r8ActionLock) return;
    this._r8ActionLock = true;
    const res = await this.openDialog({
      title: '取消订单',
      message: '确认取消这条申报单吗？取消后不能恢复。',
      confirmText: '确认取消',
    }).catch(function () { return null; });
    if (!res || !res.confirm) { this._r8ActionLock = false; return; }
    this.setData({ saving: true });
    try {
      const self = this;
      const version = Number(this.data.req && this.data.req.version) || 1;
      const requestKey = stableActionId(this, 'cancel', [this.data.id, 'cancelled', version].join('|'), 'ak');
      await this.withJadeLoading('', function () {
        return call('oilRequest', {
          action: 'updateStatus',
          requestId: self.data.id,
          status: CONFIG.REQUEST_STATUS.CANCELLED,
          expectedVersion: version,
          clientRequestId: requestKey,
        });
      });
      clearActionId(this, 'cancel');
      const app = getApp();
      if (app && app.globalData) app.globalData.ordersDirty = true;
      cache.markDirty('orders');
      this.jadeToast('已取消', 'success');
      this.loadDetail();
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this._r8ActionLock = false;
      this.setData({ saving: false });
    }
  },

  /** 修改预约时间：不改状态，不接受空字符串。 */
  async onEditExpect() {
    if (this.data.saving || !this.data.canEditExpect || !this.data.req) return;
    const res = await this.openDialog({
      mode: 'input',
      title: '修改预约时间',
      message: '改时间不动状态；留空不保存。',
      value: this.data.req.expectAt || '',
      placeholder: '例如 明天上午 / 周三下午',
      confirmText: '保存',
      maxlength: 50,
    });
    if (!res.confirm) return;
    const next = String(res.content || '').trim();
    if (!next) {
      this.jadeToast('预约时间不能为空', 'info');
      return;
    }
    if (next === (this.data.req.expectAt || '')) {
      this.jadeToast('预约时间没有变化', 'info');
      return;
    }
    this.setData({ saving: true });
    try {
      const self = this;
      await this.withJadeLoading('', function () {
        return call('oilRequest', {
          action: 'updateExpectAt', requestId: self.data.id, expectAt: next,
        });
      });
      const app = getApp();
      if (app && app.globalData) app.globalData.ordersDirty = true;
      cache.markDirty('orders');
      this.jadeToast('已更新', 'success');
      this.loadDetail();
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this.setData({ saving: false });
    }
  },

  /** 追加内部备注，不覆盖客户下单备注；终态也可以继续留说明。 */
  async onAddRemark() {
    if (this.data.saving || !this.data.canAddRemark || !this.data.req) return;
    const res = await this.openDialog({
      mode: 'input',
      title: '给订单加备注 · ' + this.data.req.contactName,
      message: '追加式：不覆盖客户下单时的那条备注。',
      value: '',
      placeholder: '例如：客户说下午三点后再送',
      confirmText: '保存',
      maxlength: CONFIG.request.remarkMax,
    });
    if (!res.confirm) return;
    const text = String(res.content || '').trim();
    if (!text) {
      this.jadeToast('备注不能为空', 'info');
      return;
    }
    this.setData({ saving: true });
    try {
      const self = this;
      await this.withJadeLoading('', function () {
        return call('oilRequest', {
          action: 'updateRemark', requestId: self.data.id, remark: text,
        });
      });
      const app = getApp();
      if (app && app.globalData) app.globalData.ordersDirty = true;
      cache.markDirty('orders');
      this.jadeToast('已加备注', 'success');
      this.loadDetail();
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this.setData({ saving: false });
    }
  },

  /**
   * 终止（作废）（第 12 轮 B12-4）：**老板专属**，二次确认，文案说清"作废、不入账"。
   * 走现有 `oilRequest.updateStatus`（云函数里 terminated 只认 admin；已完成也能终止）。
   * 作废**不写记账、不动欠款**，成功后给列表页置脏（回列表会重拉）。
   */
  async onTerminate() {
    if (this.data.saving || !this.data.canTerminate || this._r8ActionLock) return;
    this._r8ActionLock = true;
    const req = this.data.req || {};
    const voidCompleted = this.data.canVoidCompleted === true && req.status === CONFIG.REQUEST_STATUS.DONE;
    const confirmOptions = this.dangerPreset('terminate', {
      subject: (req.contactName || '未填名称') + ' · ' + (req.statusText || '未知状态'),
    });
    if (voidCompleted) {
      confirmOptions.title = '确认作废完成单并冲账？';
      confirmOptions.message = '会撤销本单消费、实收、欠款和券抵扣；未过期电子券退回；真实现金/微信退款不自动执行。';
      confirmOptions.confirmText = '确认冲账作废';
    }
    const res = await this.openDialog(confirmOptions).catch(function () { return null; });
    if (!res || !res.confirm) { this._r8ActionLock = false; return; }

    this.setData({ saving: true });
    try {
      const self = this;
      const orderVersion = Number(req.version) || 1;
      if (voidCompleted) {
        const recordVersion = Number(this.data.recordVersion);
        const requestKey = stableActionId(
          this,
          'void',
          [this.data.id, 'voidCompletedV2', orderVersion, recordVersion].join('|'),
          'vd'
        );
        const payload = {
          action: 'voidCompletedV2',
          orderId: this.data.id,
          expectedOrderVersion: orderVersion,
          note: '管理端终止（作废）',
          clientRequestId: requestKey,
        };
        if (Number.isInteger(recordVersion) && recordVersion >= 1) payload.expectedRecordVersion = recordVersion;
        await this.withJadeLoading('', function () {
          return call('oilRecord', payload);
        });
        clearActionId(this, 'void');
      } else {
        const requestKey = stableActionId(
          this,
          'terminate',
          [this.data.id, 'terminated', orderVersion].join('|'),
          'tm'
        );
        await this.withJadeLoading('', function () {
          return call('oilRequest', {
            action: 'updateStatus',
            requestId: self.data.id,
            status: CONFIG.REQUEST_STATUS.TERMINATED,
            note: '管理端终止（作废）',
            expectedVersion: orderVersion,
            clientRequestId: requestKey,
          });
        });
        clearActionId(this, 'terminate');
      }
      const app = getApp();
      if (app && app.globalData) app.globalData.ordersDirty = true;
      this.jadeToast('已终止', 'success');
      this.loadDetail();
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this._r8ActionLock = false;
      this.setData({ saving: false });
    }
  },

  /**
   * JADE-02-A03-R2（T2 22/29/37）：点「完成并记账」= 进**全页**（detail?mode=complete），
   * 不再开半屏抽屉。校验 / `oilRecord.add` / 权限与旧的浮层链路共用同一段提交代码。
   */
  onCompleteFill() {
    if (this.data.saving || !this.data.canFill) return;
    wx.navigateTo({ url: '/pages/staff/requests/detail?id=' + this.data.id + '&mode=complete' });
  },

  /** T2 20/27/35：操作卡「编辑信息」→ 独立编辑小页（detail?mode=edit）。 */
  onGoEdit() {
    wx.navigateTo({ url: '/pages/staff/requests/detail?id=' + this.data.id + '&mode=edit' });
  },

  /**
   * 统一「修改 / 更正 / 查看账目」入口 —— 跳账目详情（source+id 直取）。
   * 具体能改什么由 ledger-detail 按服务端 allowedFields/capabilities 再判（前端不补规则）。
   */
  onGoRecord() {
    const ref = this.data.recordRef;
    if (!ref || !ref.id) return;
    wx.navigateTo({
      url: '/pages/finance/ledger-detail/ledger-detail?source=' + encodeURIComponent(ref.source) +
        '&id=' + encodeURIComponent(ref.id),
    });
  },

  /**
   * A02-I07：核对入账 —— 带 recordId 直取核对页（N36：不从待确认列表前 50 条找单）。
   * version 只是来源页提示值；核对页按 recordDetailV2 回读真实版本。
   */
  onGoConfirmRecord() {
    const ref = this.data.recordRef;
    if (!ref || !ref.id) return;
    wx.navigateTo({
      url: '/pages/finance/confirm/confirm?recordId=' + encodeURIComponent(ref.id) +
        '&version=' + encodeURIComponent(this.data.recordVersion || 1),
    });
  },

  /**
   * T2 22 的完成表单：实际发生三输入 + 收款方式 + 金额摘要。
   * 组件只渲染；值仍在页面（`fill`），每次输入重算摘要 —— 校验与提交在 `onCompleteSheetConfirm`。
   */
  refreshCompleteSheet() {
    const form = this.data.fill || {};
    const blank = function (value) { return value === '' || value === null || value === undefined; };
    const paid = blank(form.paid) ? null : Number(form.paid);
    const reference = Number(this.data.req && this.data.req.referenceOilPriceFenPerLitre);
    const referencePlaceholder = Number.isInteger(reference) && reference > 0
      ? '参考价 ' + referencePriceText(reference) + '，按实际油量自动计算' : '可手填';
    const receivable = blank(form.receivable) ? null : Number(form.receivable);
    const paidCents = paid === null ? null : emptyToZeroCents(form.paid);
    let receivableCents = receivable === null ? null : emptyToZeroCents(form.receivable);
    let couponCents = 0;
    if (this.data.couponKind === 'electronic') couponCents = Number(this._electronicCouponCents) || 0;
    if (this.data.couponKind === 'paper') couponCents = parseFaceCents(this.data.paper.faceValueText) || 0;
    if (receivableCents === null && !blank(form.debt)) {
      const legacyDebtCents = emptyToZeroCents(form.debt);
      if (legacyDebtCents !== null && paidCents !== null) {
        receivableCents = paidCents + legacyDebtCents + couponCents;
      }
    }
    const debtCents = receivableCents !== null && paidCents !== null
      ? receivableCents - paidCents - couponCents : null;
    this.setData({
      sheetProfile: [],
      sheetFields: [
        { key: 'amount', label: '实际油量', placeholder: '必填', type: 'digit', value: blank(form.amount) ? '' : String(form.amount) },
        { key: 'receivable', label: '本单应收', placeholder: referencePlaceholder, type: 'digit', value: blank(form.receivable) ? '' : String(form.receivable) },
        { key: 'paid', label: '实际收款', placeholder: '不填按 0', type: 'digit', value: blank(form.paid) ? '' : String(form.paid) },
        { key: 'remark', label: '备注', placeholder: '选填', type: 'text', value: blank(form.remark) ? '' : String(form.remark) },
      ],
      sheetSummary: [
        { label: '应收', value: receivableCents === null ? '—' : '¥' + groupMoney(receivableCents / 100) },
        { label: '实收', value: paidCents === null ? '—' : '¥' + groupMoney(paidCents / 100) },
        { label: '券', value: this.data.couponKind === 'electronic' && !couponCents ? '—' : '¥' + groupMoney(couponCents / 100) },
        { label: '本单欠款', value: debtCents === null || debtCents < 0 ? '—' : '¥' + groupMoney(debtCents / 100) },
      ],
    });
  },

  /** 浮层里的输入：更新表单 + 立刻重算摘要（校验与提交都在「确认」那一步） */
  onSheetInput(e) {
    const detail = (e && e.detail) || {};
    if (!detail.field) return;
    const patch = { ['fill.' + detail.field]: detail.value };
    if (detail.field === 'receivable') this._receivableTouched = true;
    if (detail.field === 'amount' && !this._receivableTouched) {
      const reference = Number(this.data.req && this.data.req.referenceOilPriceFenPerLitre);
      const auto = autoReceivableText(detail.value, reference);
      if (auto || (Number.isInteger(reference) && reference > 0)) patch['fill.receivable'] = auto;
    }
    this.setData(patch);
    this.refreshCompleteSheet();
  },

  /** 浮层里点收款方式 chip：再点一次 = 取消选中（与老 chips 口径一致） */
  onSheetPickPay(e) {
    const value = (e && e.detail && e.detail.value) || '';
    this.setData({ fillPay: this.data.fillPay === value ? '' : value });
    this.refreshCompleteSheet();
  },

  /** A04：无券 / 纸券切换（电子券预留时不出现切换；切回无券清空纸券输入） */
  onSheetKind(e) {
    const value = (e && e.detail && e.detail.value) || '';
    if (this.data.sheetSubmitting || !this.data.allowPaper) return;
    if (value !== '' && value !== 'paper') return;
    this.setData({
      couponKind: value,
      paper: { faceValueText: '', remark: '', files: [], hasFiles: false, canAdd: true, uploading: false },
    });
    this.refreshCompleteSheet();
  },

  /** A04：纸券面额 / 备注输入（保留原文；校验在提交那一步） */
  onPaperInput(e) {
    const detail = (e && e.detail) || {};
    if (detail.field !== 'face' && detail.field !== 'remark') return;
    const key = detail.field === 'face' ? 'paper.faceValueText' : 'paper.remark';
    this.setData({ [key]: detail.value });
    if (detail.field === 'face') this.refreshCompleteSheet();
  },

  /**
   * A04：纸券照片（chooseMedia → wx.cloud.uploadFile → cloud:// fileId）。
   * 1—5 张；上传失败保留输入并提示（不生成生产凭证，真伪核对在确认页人工完成）。
   */
  async onPaperAddPhoto() {
    if (this.data.sheetSubmitting || this.data.paper.uploading) return;
    const files = this.data.paper.files || [];
    if (files.length >= 5) { this.jadeToast('最多 5 张照片', 'info'); return; }
    if (!(wx.chooseMedia && wx.cloud && wx.cloud.uploadFile)) {
      this.jadeToast('当前环境不支持图片上传，请稍后重试', 'error');
      return;
    }
    try {
      const res = await wx.chooseMedia({ count: 5 - files.length, mediaType: ['image'] });
      const picked = (res && res.tempFiles) || [];
      if (!picked.length) return;
      this.setData({ 'paper.uploading': true });
      const uploaded = [];
      for (let i = 0; i < picked.length; i += 1) {
        const tempPath = String(picked[i] && picked[i].tempFilePath || '');
        if (!tempPath) continue;
        const ext = /\.png$/i.test(tempPath) ? 'png' : 'jpg';
        const up = await wx.cloud.uploadFile({
          cloudPath: 'paper-evidence/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext,
          filePath: tempPath,
        });
        if (up && up.fileID) uploaded.push({ fileId: String(up.fileID) });
      }
      const next = files.concat(uploaded).slice(0, 5);
      this.setData({
        'paper.files': next,
        'paper.hasFiles': next.length > 0,
        'paper.canAdd': next.length < 5,
        'paper.uploading': false,
      });
    } catch (err) {
      this.setData({ 'paper.uploading': false });
      this.jadeToast('图片上传失败，输入已保留，请重试', 'error');
    }
  },

  onPaperRemovePhoto(e) {
    if (this.data.sheetSubmitting) return;
    const fileId = (e && e.detail && e.detail.fileId) || '';
    const files = (this.data.paper.files || []).filter(function (f) { return f.fileId !== fileId; });
    this.setData({
      'paper.files': files,
      'paper.hasFiles': files.length > 0,
      'paper.canAdd': files.length < 5,
    });
  },

  /**
   * A04：确认完成并记账 → `oilRecord.completeV2`（V2 信封；券只在 confirmRecordV2 事务内核销）。
   *   · 校验不过 → toast + 留在本页、零请求；失败保留输入；成功回来源页刷新；
   *   · expectedVersion ＝ 读面 version（旧行 null 按服务端完成口径取 1）；
   *   · clientRequestId 会话内固定——失败/超时重试同 key（幂等，不换新 key）；
   *   · 完成时**不显示已核销**：有券单提示「已提交，待管理端确认」。
   */
  async onCompleteSheetConfirm() {
    if (this.data.sheetSubmitting || !this.data.canFill) return;
    const form = this.data.fill || {};
    const litres = parseLitresInput(form.amount);
    if (litres === null) { this.jadeToast('请填写加油量', 'info'); return; }
    const rawReceivable = String(form.receivable == null ? '' : form.receivable).trim();
    const rawPaid = String(form.paid == null ? '' : form.paid).trim();
    if (/^-/.test(rawReceivable) || /^-/.test(rawPaid)) { this.jadeToast('应收和实收不能是负数', 'info'); return; }
    const kind = this.data.couponKind;
    const knownCouponCents = kind === 'electronic' ? (Number(this._electronicCouponCents) || 0) : 0;
    let receivableCents = emptyToZeroCents(form.receivable);
    const paidCents = emptyToZeroCents(form.paid);
    if (receivableCents === null || receivableCents <= 0) {
      if (form.debt !== undefined && form.debt !== null && String(form.debt).trim() !== '') {
        const legacyDebtCents = emptyToZeroCents(form.debt);
        if (legacyDebtCents !== null && paidCents !== null) {
          receivableCents = paidCents + legacyDebtCents + knownCouponCents;
        }
      }
    }
    if (receivableCents === null || receivableCents <= 0) { this.jadeToast('请填写本单应收', 'info'); return; }
    if (paidCents === null) { this.jadeToast('金额最多两位小数', 'info'); return; }
    if (paidCents > 0 && !this.data.fillPay) { this.jadeToast('请选择收款方式', 'info'); return; }
    let paperEvidence = null;
    let couponCents = 0;
    if (kind === 'paper') {
      const faceCents = parseFaceCents(this.data.paper.faceValueText);
      if (faceCents === null) { this.jadeToast('请填写纸券面额（元，最多两位小数）', 'info'); return; }
      couponCents = faceCents;
      const files = this.data.paper.files || [];
      if (!files.length) { this.jadeToast('请上传纸券照片', 'info'); return; }
      if (files.some(function (f) { return !/^cloud:\/\//.test(String(f.fileId || '')); })) {
        this.jadeToast('照片未完成上传，请重试', 'info');
        return;
      }
      if (countCodePoints(this.data.paper.remark) > 200) { this.jadeToast('纸券备注最多 200 字', 'info'); return; }
      paperEvidence = {
        fileIds: files.map(function (f) { return String(f.fileId); }),
        faceValueCents: faceCents,
        remark: String(this.data.paper.remark || ''),
      };
    }
    if (kind === 'electronic') couponCents = Number(this._electronicCouponCents) || 0;
    if (paidCents + couponCents > receivableCents) {
      this.jadeToast('实收与券合计不能超过本单应收', 'info');
      return;
    }
    if (!this._completeReqId) this._completeReqId = newReqId();
    this.setData({ sheetSubmitting: true, saving: true });
    try {
      const auth = (typeof getApp === 'function' && getApp().globalData && getApp().globalData.auth) || {};
      const expectedVersion = Number(this.data.req && this.data.req.version);
      const payload = {
        action: 'completeV2',
        schemaVersion: 2,
        contextToken: auth.contextToken,
        orderId: this.data.id,
        expectedVersion: Number.isInteger(expectedVersion) && expectedVersion >= 1 ? expectedVersion : 1,
        receivableAmountCents: receivableCents,
        paidAmountCents: paidCents,
        actualLitres: litres,
        actualPaymentMethods: this.data.fillPay ? [this.data.fillPay] : [],
        clientRequestId: this._completeReqId,
      };
      if (rawReceivable !== '') payload.receivableAmountCents = receivableCents;
      if (kind === 'electronic') payload.couponType = 'electronic';
      if (kind === 'paper') {
        payload.couponType = 'paper';
        payload.paperEvidence = paperEvidence;
      }
      const memo = String(form.remark || '').trim();
      if (memo) payload.remark = memo;
      const r = await this.withJadeLoading('保存中', function () {
        return call('oilRecord', payload);
      });
      const app = getApp();
      if (app && app.globalData) {
        app.globalData.ordersDirty = true;
        app.globalData.ledgerDirty = true;
      }
      cache.markDirty('summary'); // 记账会动账面
      cache.markDirty('ledger');
      cache.markDirty('orders');
      // 完成时不显示已核销：redeemed 只在 confirmRecordV2 事务内发生。
      this.jadeToast(r && r.confirmed === true ? '已完成并记账' : '已提交，待管理端确认', 'success');
      this._completeReqId = '';
      this.setData({ sheetSubmitting: false, saving: false, fillPay: '' });
      const page = this;
      const viewUrl = '/pages/staff/requests/detail?id=' + encodeURIComponent(this.data.id);
      setTimeout(function () {
        wx.redirectTo({
          url: viewUrl,
          fail: function () { page.loadDetail(); },
        });
      }, 300);
    } catch (err) {
      // 失败保留输入与本会话请求 key：可直接再点一次重试（同 key 幂等）。
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this.setData({ sheetSubmitting: false, saving: false });
    }
  },

  /** 填写区的公共校验：加油量 > 0、应收 > 0、实收 ≥ 0。 */
  checkFill() {
    const amount = Number(this.data.fill.amount);
    if (!(amount > 0)) {
      this.jadeToast('请填写加油量', 'info');
      return null;
    }
    const receivable = this.data.fill.receivable === '' ? 0 : Number(this.data.fill.receivable);
    const paid = this.data.fill.paid === '' ? 0 : Number(this.data.fill.paid);
    if (!(receivable > 0) || !(paid >= 0) || paid > receivable) {
      this.jadeToast('应收需大于 0，且实收不能超过应收', 'info');
      return null;
    }
    return { amount: amount, receivable: receivable, paid: paid };
  },

  onRefresh() {
    this.loadDetail();
  },

  /** 第 25 轮 B25-4：本页没有 scroll-view —— 下拉刷新走页面级兜底 */
  onPullDownRefresh() {
    const done = function () {
      if (typeof wx.stopPullDownRefresh === 'function') wx.stopPullDownRefresh();
    };
    const result = this.loadDetail();
    if (result && typeof result.then === 'function') result.then(done, done);
    else done();
  },

  onBack() {
    wx.navigateBack({ delta: 1 });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    if (!field) return;
    this.setData({ ['form.' + field]: e.detail.value });
  },

  onItemInput(e) {
    const { index, field } = e.currentTarget.dataset;
    if (index === undefined || !field) return;
    this.setData({ ['form.items[' + index + '].' + field]: e.detail.value });
  },

  onToggleNotes() { this.setData({ notesOpen: !this.data.notesOpen }); },
  onToggleRecord() { this.setData({ recordOpen: !this.data.recordOpen }); },

  onAddItem() {
    const items = this.data.form.items.slice();
    if (items.length >= ORDER.itemsMax) {
      this.jadeToast('最多 ' + ORDER.itemsMax + ' 条信息项', 'info');
      return;
    }
    items.push({ label: '', value: '' });
    this.setData({ 'form.items': items });
  },

  onRemoveItem(e) {
    const index = Number(e.currentTarget.dataset.index);
    if (!(index >= 0)) return;
    const items = this.data.form.items.slice();
    items.splice(index, 1);
    this.setData({ 'form.items': items });
  },

  /**
   * 保存修改：只发白名单四件（备注 / 信息项 / 收款 / 欠款）。
   * **不发 status**（发了一定被云函数拒，见 Q-47）；敏感身份一个都不传（云函数只认上下文）。
   */
  async onSave() {
    if (this.data.saving || !this.data.req) return;

    const form = this.data.form;
    const remark = String(form.remark || '').trim();
    if (remark.length > CONFIG.request.remarkMax) {
      this.jadeToast('备注不能超过 ' + CONFIG.request.remarkMax + ' 个字', 'info');
      return;
    }

    const items = [];
    for (let i = 0; i < form.items.length; i += 1) {
      const it = form.items[i] || {};
      const label = String(it.label || '').trim();
      const value = String(it.value || '').trim();
      if (label.length > ORDER.itemLabelMax) {
        this.jadeToast('信息项名称不超过 ' + ORDER.itemLabelMax + ' 字', 'info');
        return;
      }
      if (value.length > ORDER.itemValueMax) {
        this.jadeToast('信息项内容不超过 ' + ORDER.itemValueMax + ' 字', 'info');
        return;
      }
      if (label || value) items.push({ label: label, value: value });
    }

    const money = {};
    const moneyFields = [
      { key: 'paidAmount', raw: form.paid },
      { key: 'debtAmount', raw: form.debt },
    ];
    for (let i = 0; i < moneyFields.length; i += 1) {
      const spec = moneyFields[i];
      if (spec.raw === '' || spec.raw === null || spec.raw === undefined) {
        // 留空 = 这一项**不改**（不是"改成 0"）。
        // 为什么较这个真：老订单两份金额镜像都是空的 → 表单也是空的；
        // 若"留空当 0"，只改一条备注就会凭空写进两个 0，还会在修改记录里留下两条假 diff。
        // 真要把金额清零，就显式填 0。
        continue;
      }
      const value = Number(spec.raw);
      if (!isFinite(value) || value < 0 || value > ORDER.moneyMax) {
        this.jadeToast('金额需在 0 到 ' + ORDER.moneyMax + ' 元之间', 'info');
        return;
      }
      money[spec.key] = value;
    }

    // T2 21：编辑页的「预约时间」走既有的 updateExpectAt（不改状态），保存时和 updateOrder 一起提交。
    const expectNext = String(form.expect || '').trim();
    const expectNow = String((this.data.req && this.data.req.expectAt) || '');
    const expectChanged = expectNext !== expectNow;
    if (expectChanged && !expectNext) {
      this.jadeToast('预约时间不能为空', 'info');
      return;
    }

    this.setData({ saving: true });
    try {
      const self = this;
      const res = await this.withJadeLoading('保存中', async function () {
        if (expectChanged) {
          await call('oilRequest', { action: 'updateExpectAt', requestId: self.data.id, expectAt: expectNext });
        }
        return call(
          'oilRequest',
          Object.assign({ action: 'updateOrder', requestId: self.data.id, remark: remark, items: items }, money)
        );
      });
      const changed = res && res.changed ? res.changed : 0;
      this.jadeToast(changed ? '已保存 ' + changed + ' 处修改' : '没有变化', changed ? 'success' : 'info');
      if (res && res.request) {
        this.setData({ req: detailOf(res.request) });
        this.fillForm(res.request);
      }
      if (changed) {
        // 让列表页回来时刷新（它自己判断，不打断别的筛选）
        try {
          const app = typeof getApp === 'function' ? getApp() : null;
          if (app && app.globalData) app.globalData.ordersDirty = true;
        } catch (err) {
          // getApp 拿不到就退化成"列表页不自动刷新"，不影响本次保存
        }
      }
    } catch (err) {
      this.jadeToast((err && err.message) || '操作失败，请稍后重试', 'error');
    } finally {
      this.setData({ saving: false });
    }
  },
})));
