/**
 * JADE-V2-A05 · P-export「导出账本」（finance/admin）。
 *
 * 真链：`ledgerExport.create → status → download`（V2 信封：schemaVersion 2 + contextToken）——
 *   · create 幂等（clientRequestId 同一组参数复用）；失败可恢复、失败不显示伪文件；
 *   · status 每次刷新下载令牌（15 分钟单活）；download 每次再授权；
 *     过期 `TOKEN_EXPIRED` → 先 status 刷新再重试一次；
 *   · 离线替身（fileRef.xml）只如实标注「链路已通、未在本机打开」；
 *     仅当 fileId 是 `cloud://` 真云文件才走 wx.cloud.downloadFile + openDocument（部署前置）。
 */

'use strict';

const { call } = require('../../../utils/cloud');
const ledger = require('../../../utils/ledger');
const { roleOf, landingUrl } = require('../../../utils/nav');
const CONFIG = require('../../../utils/config');
const feedback = require('../../../components/jade-feedback/feedback-mixin');

const POLL_MS = 800;      // 轮询间隔（离线替身通常一次即成功；真实部署 queued/running 时用）
const MAX_POLLS = 30;     // 上限：超过转为失败态，可手动重试（不无限转圈）
const MAX_RANGE_DAYS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;
const SHANGHAI_OFFSET = 8 * 60 * 60 * 1000;

function pad2(value) {
  return String(value).padStart(2, '0');
}

function dateTextOf(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

function shanghaiToday() {
  return dateTextOf(Date.now() + SHANGHAI_OFFSET);
}

function validDateText(value) {
  const text = String(value || '');
  const hit = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!hit) return '';
  const year = Number(hit[1]);
  const month = Number(hit[2]);
  const day = Number(hit[3]);
  if (year < 2000 || year > 2100) return '';
  const ms = Date.UTC(year, month - 1, day);
  return dateTextOf(ms) === text ? text : '';
}

function dateMs(value) {
  const text = validDateText(value);
  if (!text) return NaN;
  const parts = text.split('-');
  return Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function shiftDate(value, delta) {
  const ms = dateMs(value);
  return Number.isFinite(ms) ? dateTextOf(ms + Number(delta || 0) * DAY_MS) : '';
}

function rangeDays(startDate, endDate) {
  const start = dateMs(startDate);
  const end = dateMs(endDate);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return 0;
  return Math.round((end - start) / DAY_MS) + 1;
}

function monthStart(value) {
  const today = validDateText(value) || shanghaiToday();
  return today.slice(0, 7) + '-01';
}

function isDesktopPlatform() {
  try {
    const info = typeof wx.getSystemInfoSync === 'function' ? wx.getSystemInfoSync() : {};
    const platform = String((info && info.platform) || '').toLowerCase();
    return platform === 'windows' || platform === 'mac' || platform === 'devtools';
  } catch (err) {
    return false;
  }
}

function contextTokenOf() {
  try {
    const app = typeof getApp === 'function' ? getApp() : null;
    const auth = (app && app.globalData && app.globalData.auth) || {};
    return String(auth.contextToken || '');
  } catch (err) {
    return '';
  }
}


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page(feedback.mix({
  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

  data: {
    loadingBooks: true,
    loadFailed: false,
    loadForbidden: false,
    books: [],
    bookIndex: -1,
    bookId: '',
    bookName: '',
    startDate: '',
    endDate: '',
    todayDate: '',
    rangeDays: 0,
    rangeText: '',
    rangeError: '',
    canGenerate: false,
    isDesktop: false,
    presetKey: 'month',
    presets: [
      { key: 'month', label: '本月' },
      { key: '7d', label: '近7天' },
      { key: '30d', label: '近30天' },
      { key: '90d', label: '近90天' },
    ],
    phase: 'idle',            // idle | working | succeeded | failed
    statusText: '',
    jobId: '',
    fileName: '',
    hasFile: false,
    countsText: '',
    totalsText: '',
    asOfText: '',
    shaText: '',
    expiresText: '',
    downloadToken: '',
    downloading: false,
    downloadNotice: '',
    errorText: '',
    navRole: 'finance',
    workAreaText: '财务工作区',
  },

  onLoad(options) {
    const role = roleOf('finance');
    const todayDate = shanghaiToday();
    const startDate = monthStart(todayDate);
    const bookId = String((options && options.bookId) || '');
    const bookName = String((options && options.bookName) || '');
    this.setData({
      navRole: role,
      workAreaText: role === CONFIG.ROLE.ADMIN ? '老板工作区' : '财务工作区',
      todayDate: todayDate,
      startDate: startDate,
      endDate: todayDate,
      isDesktop: isDesktopPlatform(),
      bookId: bookId,
      bookName: bookName,
    });
    this.refreshRangeState();
    this.loadBooks();
  },

  onUnload() { this.stopPoll(); },
  onHide() { this.stopPoll(); },

  onPullDownRefresh() {
    const done = function () {
      if (typeof wx.stopPullDownRefresh === 'function') wx.stopPullDownRefresh();
    };
    const result = this.loadBooks();
    if (result && typeof result.then === 'function') result.then(done, done);
    else done();
  },

  /** 账本清单：默认沿用入口 bookId → 会话当前账本 → 首项；只读，不切换全局账本。 */
  async loadBooks() {
    this.setData({ loadingBooks: true, loadFailed: false, loadForbidden: false });
    try {
      const data = await call('ledgerBook', {
        action: 'list', schemaVersion: 2, contextToken: contextTokenOf(),
      });
      const current = ledger.readActiveBook();
      const books = ((data && data.items) || []).map(function (item) {
        const type = item.type === 'manual' ? 'manual' : 'work';
        return {
          bookId: String(item.bookId || ''),
          name: String(item.name || '') || (type === 'work' ? '工作账本' : '手工账本'),
          type: type,
        };
      });
      let index = books.length ? 0 : -1;
      const wanted = this.data.bookId || current.bookId;
      if (wanted) {
        const hit = books.findIndex(function (item) { return item.bookId === String(wanted); });
        if (hit >= 0) index = hit;
      } else {
        const work = books.findIndex(function (item) { return item.type === 'work'; });
        if (work >= 0) index = work;
      }
      const picked = index >= 0 ? books[index] : null;
      this.setData({
        loadingBooks: false,
        books: books,
        bookIndex: index,
        bookId: picked ? picked.bookId : '',
        bookName: picked ? picked.name : '',
      });
      this.refreshRangeState();
    } catch (err) {
      const code = (err && err.code) || '';
      const forbidden = code === CONFIG.CODE.FORBIDDEN || code === CONFIG.CODE.UNAUTHORIZED ||
        code === 'CONTEXT_EXPIRED';
      this.setData({ loadingBooks: false, loadFailed: !forbidden, loadForbidden: forbidden });
    }
  },

  onStateAction(e) {
    const state = (e && e.detail && e.detail.state) || '';
    if (state === 'forbidden') {
      wx.reLaunch({ url: landingUrl(this.data.navRole || CONFIG.ROLE.FINANCE) });
      return;
    }
    this.loadBooks();
  },

  onPickBook(e) {
    if (this.data.phase === 'working') return;
    const index = Number((e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.index));
    const book = (this.data.books || [])[index];
    if (!book) return;
    this.resetJobState();
    this.setData({ bookIndex: index, bookId: book.bookId, bookName: book.name });
    this.refreshRangeState();
  },

  onPickPreset(e) {
    if (this.data.phase === 'working') return;
    const key = String((e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.key) || '');
    const today = this.data.todayDate || shanghaiToday();
    let startDate = monthStart(today);
    let endDate = today;
    if (key === '7d') startDate = shiftDate(today, -6);
    else if (key === '30d') startDate = shiftDate(today, -29);
    else if (key === '90d') startDate = shiftDate(today, -89);
    else if (key !== 'month') return;
    this.resetJobState();
    this.setData({ presetKey: key, startDate: startDate, endDate: endDate });
    this.refreshRangeState();
  },

  onPickStartDate(e) {
    if (this.data.phase === 'working') return;
    const value = validDateText(e && e.detail && e.detail.value);
    if (!value) return;
    const endDate = value > this.data.endDate ? value : this.data.endDate;
    this.resetJobState();
    this.setData({ startDate: value, endDate: endDate, presetKey: 'custom' });
    this.refreshRangeState();
  },

  onPickEndDate(e) {
    if (this.data.phase === 'working') return;
    const value = validDateText(e && e.detail && e.detail.value);
    if (!value) return;
    const startDate = value < this.data.startDate ? value : this.data.startDate;
    this.resetJobState();
    this.setData({ startDate: startDate, endDate: value, presetKey: 'custom' });
    this.refreshRangeState();
  },

  refreshRangeState() {
    const startDate = validDateText(this.data.startDate);
    const endDate = validDateText(this.data.endDate);
    const days = rangeDays(startDate, endDate);
    let error = '';
    if (!startDate || !endDate) error = '请选择完整的开始和结束日期';
    else if (days < 1) error = '结束日期不能早于开始日期';
    else if (days > MAX_RANGE_DAYS) error = '一次最多导出 366 天，请缩小范围';
    this.setData({
      startDate: startDate,
      endDate: endDate,
      rangeDays: days,
      rangeText: startDate && endDate && days > 0 ? startDate + ' 至 ' + endDate : '',
      rangeError: error,
      canGenerate: !!this.data.bookId && !error,
    });
  },

  resetJobState() {
    this.stopPoll();
    this._createId = '';
    this._createKey = '';
    this.setData({
      phase: 'idle', statusText: '', jobId: '', fileName: '', hasFile: false,
      countsText: '', totalsText: '', asOfText: '', shaText: '', expiresText: '',
      downloadToken: '', downloadNotice: '', errorText: '',
    });
  },

  paramsKey() {
    return [this.data.bookId, this.data.startDate, this.data.endDate, 'images'].join('|');
  },

  countsTextOf(counts) {
    const confirmed = Number(counts && counts.confirmed) || 0;
    const pending = Number(counts && counts.pending) || 0;
    const total = Number(counts && counts.total) || 0;
    const images = Number(counts && counts.images) || 0;
    const embedded = Number(counts && counts.imagesEmbedded) || 0;
    const imageText = images ? ' · 图片 ' + embedded + '/' + images + ' 张已嵌入' : '';
    if (total === 0) return '空账本：仅表头，业务 0 行' + imageText;
    return '业务行 ' + total + ' 行：已确认 ' + confirmed + ' · 待确认 ' + pending +
      '（待确认独立工作表，不进汇总）' + imageText;
  },

  totalsTextOf(totals) {
    if (!totals) return '';
    return '收入 ' + ledger.centsMoneyText(totals.incomeCents) +
      ' · 支出 ' + ledger.centsMoneyText(totals.expenseCents) +
      ' · 结余 ' + ledger.centsMoneyText(totals.balanceCents) + '（只计已确认）';
  },

  statusOf(data) {
    return String((data && data.status) || '');
  },

  jobIdOf(data) {
    return String((data && data.jobId) || this.data.jobId || '');
  },

  async onGenerate() {
    if (this.data.phase === 'working' || this.data.downloading) return;
    if (!this.data.bookId) {
      this.jadeToast('请先选择账本', 'info');
      return;
    }
    if (!this.data.canGenerate) {
      this.jadeToast(this.data.rangeError || '请先确认导出日期范围', 'info');
      return;
    }
    this.stopPoll();
    const key = this.paramsKey();
    if (!this._createId || this._createKey !== key) {
      this._createId = ledger.newRequestId('ledgerxlsx');
      this._createKey = key;
    }
    this.setData({
      phase: 'working', statusText: '正在生成…', errorText: '', downloadNotice: '',
      jobId: '', fileName: '', hasFile: false, countsText: '', totalsText: '',
      asOfText: '', shaText: '', expiresText: '',
    });
    try {
      const data = await call('ledgerExport', {
        action: 'create', schemaVersion: 2, contextToken: contextTokenOf(),
        bookId: this.data.bookId, periodType: 'range',
        startDate: this.data.startDate, endDate: this.data.endDate,
        includePending: true, includeImages: true, clientRequestId: this._createId,
      });
      const status = this.statusOf(data);
      if (status === 'succeeded') { this.applySucceeded(data, ''); return; }
      if (status === 'failed') {
        this.failWith({ message: '导出失败，可重试', code: String((data && data.error) || 'EXPORT_FAILED') });
        return;
      }
      const jobId = this.jobIdOf(data);
      if (!jobId) {
        this.failWith({ message: '未收到任务编号，可重试' });
        return;
      }
      this.setData({ jobId: jobId, phase: 'working', statusText: '排队中…' });
      this.startPoll();
    } catch (err) {
      this.failWith(err);
    }
  },

  startPoll() {
    this.stopPoll();
    this._polls = Number(this._polls) || 0;
    const self = this;
    this._pollTimer = setTimeout(function () { self.pollOnce(); }, POLL_MS);
  },

  stopPoll() {
    if (this._pollTimer) {
      clearTimeout(this._pollTimer);
      this._pollTimer = null;
    }
  },

  async pollOnce() {
    this._pollTimer = null;
    if (!this.data.jobId || this.data.phase !== 'working') return;
    this._polls = (Number(this._polls) || 0) + 1;
    try {
      const data = await this.callStatus();
      const status = this.statusOf(data);
      if (status === 'succeeded') { this.applySucceeded(data, String((data && data.downloadToken) || '')); return; }
      if (status === 'failed') {
        this.failWith({ message: '导出失败，可重试', code: String((data && data.error) || 'EXPORT_FAILED') });
        return;
      }
      this.setData({ statusText: '生成中…' });
      if (this._polls >= MAX_POLLS) {
        this.failWith({ message: '生成时间较长，可重试' });
        return;
      }
      this.startPoll();
    } catch (err) {
      this.failWith(err);
    }
  },

  callStatus() {
    return call('ledgerExport', {
      action: 'status', schemaVersion: 2, contextToken: contextTokenOf(),
      jobId: this.data.jobId,
    });
  },

  applySucceeded(data, token) {
    const counts = (data && data.rowCounts) || null;
    const totals = (data && data.totals) || null;
    const fileName = String((data && data.fileName) || '');
    const expires = (data && (data.tokenExpiresAt || data.expiresAt)) || '';
    const startDate = validDateText(data && data.startDate) || this.data.startDate;
    const endDate = validDateText(data && data.endDate) || this.data.endDate;
    this.setData({
      phase: 'succeeded',
      statusText: '已生成',
      jobId: this.jobIdOf(data),
      fileName: fileName,
      // B05：失败不返回伪文件 —— 没有真实 fileName/计数就不给「可下载」
      hasFile: !!fileName && !!counts,
      countsText: counts ? this.countsTextOf(counts) : '',
      totalsText: totals ? this.totalsTextOf(totals) : '',
      asOfText: data && data.asOf ? String(data.asOf) : this.data.asOfText,
      shaText: data && data.sha256 ? String(data.sha256).slice(0, 16) : '',
      downloadToken: token || this.data.downloadToken || '',
      expiresText: expires ? String(expires).replace('T', ' ').slice(0, 16) : '',
      errorText: '',
      startDate: startDate,
      endDate: endDate,
      rangeDays: rangeDays(startDate, endDate),
      rangeText: startDate + ' 至 ' + endDate,
    });
  },

  failWith(err) {
    this.stopPoll();
    this.setData({
      phase: 'failed',
      statusText: '未完成',
      errorText: (err && err.message) || '导出失败，请稍后重试',
      hasFile: false,
      fileName: '',
      downloadToken: '',
    });
  },

  callDownload(token) {
    return call('ledgerExport', {
      action: 'download', schemaVersion: 2, contextToken: contextTokenOf(),
      jobId: this.data.jobId, downloadToken: token,
    });
  },

  /** 下载：无令牌先 status 取令牌；TOKEN_EXPIRED 先刷新再重试一次（单活令牌语义）。 */
  async onDownload() {
    if (this.data.downloading || !this.data.jobId) return;
    this.setData({ downloading: true, downloadNotice: '' });
    try {
      if (!this.data.downloadToken) {
        const fresh = await this.callStatus();
        if (this.statusOf(fresh) !== 'succeeded' || !fresh.downloadToken) {
          throw new Error('下载授权未就绪，请重新生成');
        }
        this.applySucceeded(fresh, String(fresh.downloadToken));
      }
      let data;
      try {
        data = await this.callDownload(this.data.downloadToken);
      } catch (err) {
        if (err && err.code === 'TOKEN_EXPIRED') {
          const fresh = await this.callStatus();
          if (this.statusOf(fresh) !== 'succeeded' || !fresh.downloadToken) throw err;
          this.applySucceeded(fresh, String(fresh.downloadToken));
          data = await this.callDownload(String(fresh.downloadToken));
        } else {
          throw err;
        }
      }
      await this.afterDownload(data);
    } catch (err) {
      this.jadeToast((err && err.message) || '下载失败，请稍后重试', 'error');
    } finally {
      this.setData({ downloading: false });
    }
  },

  /** 下载落地：真云文件才打开；离线替身只如实标注（不把 xml 冒充 xlsx 打开）。 */
  afterDownload(data) {
    const fileId = String((data && data.fileId) || '');
    const fileName = String((data && data.fileName) || this.data.fileName || '');
    const content = String((data && data.content) || '');
    if (fileId.indexOf('cloud://') === 0 && typeof wx.cloud.downloadFile === 'function') {
      const self = this;
      return wx.cloud.downloadFile({ fileID: fileId }).then(function (res) {
        const filePath = res && res.tempFilePath;
        if (!filePath) throw new Error('文件下载失败');
        if (typeof wx.openDocument !== 'function') {
          self.setData({ downloadNotice: '文件已下载到本地临时目录：' + fileName });
          return null;
        }
        return wx.openDocument({
          filePath: filePath, fileType: 'xlsx', showMenu: true,
          success: function () { self.setData({ downloadNotice: '已下载并打开：' + fileName }); },
          fail: function () { return self.saveDownloadedFile(filePath, fileName); },
        });
      }).catch(function (err) {
        self.setData({ downloadNotice: (err && err.message) || '文件下载失败，可稍后重试' });
        return null;
      });
    }
    // 离线替身：链路已验证，绝不按“成功打开 xlsx”呈现
    this.setData({
      downloadNotice: content
        ? '离线替身文件（部署后生成真实 .xlsx）：下载链路已验证，未在本机打开。'
        : '下载响应为空，请重新生成。',
    });
    return Promise.resolve();
  },

  saveDownloadedFile(filePath, fileName) {
    const self = this;
    const manager = typeof wx.getFileSystemManager === 'function' ? wx.getFileSystemManager() : null;
    const save = typeof wx.saveFile === 'function'
      ? wx.saveFile.bind(wx)
      : (manager && typeof manager.saveFile === 'function' ? manager.saveFile.bind(manager) : null);
    if (!save) {
      this.setData({ downloadNotice: '文件已下载，但当前设备不支持打开；请在电脑端使用 Excel/WPS 打开：' + fileName });
      return Promise.resolve();
    }
    return new Promise(function (resolve) {
      save({
        tempFilePath: filePath,
        success: function (res) {
          const saved = String((res && res.savedFilePath) || '');
          self.setData({
            downloadNotice: saved
              ? 'Excel 已保存：' + saved + '。请用 Microsoft Excel 或 WPS 打开。'
              : 'Excel 已保存，请用 Microsoft Excel 或 WPS 打开：' + fileName,
          });
          resolve(null);
        },
        fail: function () {
          self.setData({ downloadNotice: '文件已下载，但自动打开和保存失败。请稍后重试：' + fileName });
          resolve(null);
        },
      });
    });
  },
}));
