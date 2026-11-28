/**
 * P-note-edit · 编辑备忘（JADE-V2-A03）。
 *
 * staffNote.detail/create/update/pin/remove（V2 信封＋contextToken）。客户端边界（B04 分层注释）：
 *   · NOTE-03：VERSION_CONFLICT 时保留本地输入（不静默覆盖），提供“重新载入”拉云端最新；
 *   · NOTE-04：create 的 clientRequestId 在本次编辑会话内固定——超时/失败后用同 key 重试，
 *     绝不盲目换新 key 再建；失败不提示成功、输入保留；
 *   · 本地草稿只存内存 sessionDrafts（切身份清空，不落 storage、不跨账号恢复）。
 */
const { call } = require('../../../utils/cloud');
const session = require('../../../utils/session-state');
const statistics = require('../../../utils/statistics');
const feedback = require('../../../components/jade-feedback/feedback-mixin');
const dialog = require('../../../components/jade-feedback/dialog-mixin');

const TITLE_MAX = 50;
const BODY_MAX = 5000;

function auth() { const g = getApp().globalData; return (g && g.auth) || {}; }
function toLogin() {
  const g = getApp().globalData;
  if (g.auth) { g.auth.contextToken = ''; g.auth.sessionToken = ''; }
  wx.redirectTo({ url: '/pages/account/login/login?reason=expired' });
}
function newReqId() {
  let rand = '';
  for (let i = 0; i < 4; i += 1) rand += Math.random().toString(36).slice(2);
  return ('req' + Date.now().toString(36) + rand).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
}
function countCodePoints(text) { return Array.from(String(text || '')).length; }


const a04Theme = require('../../../utils/jade-theme');
const a04Session = require('../../../utils/session-state');
Page(feedback.mix(dialog.mix({
  onShow() { this.setData({ nightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

  data: {
    mode: 'create',
    noteId: '',
    title: '',
    body: '',
    pinned: false,
    savedPinned: false,
    version: 0,
    loading: false,
    saving: false,
    removing: false,
    conflict: false,
    conflictText: '',
    errorMessage: '',
    notice: '',
    titleCount: 0,
    bodyCount: 0,
    savedBody: '',
    savedTitle: '',
  },

  onLoad(options) {
    const noteId = String((options && options.noteId) || '');
    this.draftKey = 'note-edit:' + (noteId || 'new');
    if (!auth().contextToken) { toLogin(); return; }
    if (noteId) {
      this.setData({ mode: 'edit', noteId: noteId, loading: true });
      this.loadDetail(true);
    } else {
      const draft = this.readDraft();
      if (draft) {
        this.setData({ title: draft.title || '', body: draft.body || '', pinned: !!draft.pinned, notice: '已恢复本地未提交草稿' });
        this.refreshCounts();
      }
    }
  },

  onUnload() { this._unloaded = true; },

  readDraft() {
    const g = getApp().globalData;
    if (!g.sessionDrafts || typeof g.sessionDrafts !== 'object') g.sessionDrafts = {};
    return g.sessionDrafts[this.draftKey] || null;
  },

  writeDraft() {
    const g = getApp().globalData;
    if (!g.sessionDrafts || typeof g.sessionDrafts !== 'object') g.sessionDrafts = {};
    g.sessionDrafts[this.draftKey] = {
      title: this.data.title, body: this.data.body, pinned: this.data.pinned, at: Date.now(),
    };
  },

  clearDraft() {
    const g = getApp().globalData;
    if (g.sessionDrafts) delete g.sessionDrafts[this.draftKey];
  },

  async loadDetail(keepDraft) {
    const ticket = session.capture();
    this.setData({ loading: true, errorMessage: '' });
    try {
      const data = await call('staffNote', {
        action: 'detail', schemaVersion: 2, contextToken: auth().contextToken, noteId: this.data.noteId,
      });
      if (!session.alive(this, ticket)) return;
      const cloud = {
        title: String((data && data.title) || ''),
        body: String((data && data.body) || ''),
        pinned: !!(data && data.isPinned),
        version: Number(data && data.version) || 1,
      };
      const draft = keepDraft ? this.readDraft() : null;
      const use = draft && (draft.title !== cloud.title || draft.body !== cloud.body || !!draft.pinned !== cloud.pinned) ? draft : cloud;
      this.setData({
        loading: false,
        title: use.title, body: use.body, pinned: cloud.pinned ? true : !!use.pinned, version: cloud.version,
        savedTitle: cloud.title, savedBody: cloud.body, savedPinned: cloud.pinned,
        conflict: false, conflictText: '',
        notice: draft && use === draft ? '已恢复本地未提交草稿（云端有更新，冲突时请选择重新载入）' : '',
      });
      this.refreshCounts();
    } catch (err) {
      if (!session.alive(this, ticket)) return;
      const code = statistics.codeOf(err);
      if (code === 'CONTEXT_EXPIRED') { toLogin(); return; }
      this.setData({ loading: false, errorMessage: statistics.messageOf(err) });
    }
  },

  refreshCounts() {
    this.setData({ titleCount: countCodePoints(this.data.title), bodyCount: countCodePoints(this.data.body) });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    if (field !== 'title' && field !== 'body') return;
    this.setData({ [field]: e.detail.value });
    this.refreshCounts();
    this.writeDraft();
  },

  onTogglePin() {
    if (this.data.saving || this.data.removing) return;
    this.setData({ pinned: !this.data.pinned });
    this.writeDraft();
  },

  beforeLeave() {
    const dirty = this.data.title !== this.data.savedTitle || this.data.body !== this.data.savedBody
      || !!this.data.pinned !== !!this.data.savedPinned
      || (this.data.mode === 'create' && (!!this.data.title || !!this.data.body));
    return session.confirmLeave(this, dirty, this.data.saving || this.data.removing);
  },

  validate() {
    const title = String(this.data.title || '');
    const body = String(this.data.body || '');
    if (countCodePoints(title) > TITLE_MAX) return '标题最多 ' + TITLE_MAX + ' 字';
    if (!body.trim()) return '正文不能为空';
    if (countCodePoints(body) > BODY_MAX) return '正文最多 ' + BODY_MAX + ' 字';
    return '';
  },

  async onSave() {
    if (this.data.saving || this.data.removing || this.data.conflict) return;
    const bad = this.validate();
    if (bad) { this.setData({ errorMessage: bad }); return; }
    this.setData({ saving: true, errorMessage: '', notice: '' });
    const ticket = session.capture();
    try {
      if (this.data.mode === 'create') {
        // NOTE-04：同一次编辑会话固定 clientRequestId；失败/超时后用同 key 重试，不换新 key。
        if (!this._createReqId) this._createReqId = newReqId();
        const res = await call('staffNote', {
          action: 'create', schemaVersion: 2, contextToken: auth().contextToken,
          title: String(this.data.title || ''), body: String(this.data.body || ''),
          isPinned: this.data.pinned, clientRequestId: this._createReqId,
        });
        if (!session.alive(this, ticket)) return;
        if (!res || !res.noteId) {
          const err = new Error('保存未确认，请重试');
          err.code = 'SESSION_UNKNOWN';
          throw err;
        }
        this.clearDraft();
        this.jadeToast('已保存', 'success');
        wx.navigateBack({ delta: 1 });
        return;
      }
      const res = await call('staffNote', {
        action: 'update', schemaVersion: 2, contextToken: auth().contextToken,
        noteId: this.data.noteId, title: String(this.data.title || ''), body: String(this.data.body || ''),
        expectedVersion: this.data.version, clientRequestId: newReqId(),
      });
      if (!session.alive(this, ticket)) return;
      let version = Number(res && res.version) || (this.data.version + 1);
      if (!!this.data.pinned !== !!(this.data.savedPinned)) {
        const pinRes = await call('staffNote', {
          action: 'pin', schemaVersion: 2, contextToken: auth().contextToken,
          noteId: this.data.noteId, isPinned: this.data.pinned, expectedVersion: version,
          clientRequestId: newReqId(),
        });
        if (!session.alive(this, ticket)) return;
        version = Number(pinRes && pinRes.version) || version + 1;
      }
      this.setData({ version: version, savedTitle: this.data.title, savedBody: this.data.body, savedPinned: this.data.pinned });
      this.clearDraft();
      this.jadeToast('已保存', 'success');
      wx.navigateBack({ delta: 1 });
    } catch (err) {
      if (!session.alive(this, ticket)) return;
      const code = statistics.codeOf(err);
      if (code === 'CONTEXT_EXPIRED') { toLogin(); return; }
      if (code === 'VERSION_CONFLICT') {
        // NOTE-03：保留本地输入，不静默覆盖；由用户选择“重新载入”。
        this.setData({ conflict: true, conflictText: statistics.messageOf(err) || '备忘已在其他设备修改，请选择保留本地或重新载入' });
        return;
      }
      this.setData({ errorMessage: statistics.messageOf(err) });
    } finally {
      if (session.alive(this, ticket)) this.setData({ saving: false });
    }
  },

  onReload() {
    if (this.data.saving || this.data.removing) return;
    this.clearDraft();
    this.loadDetail(false);
  },

  async onRemove() {
    if (this.data.saving || this.data.removing || this.data.mode !== 'edit') return;
    const res = await this.openDialog(Object.assign(this.dangerPreset('delete', { subject: this.data.title || '这条备忘' }), {
      title: '确认删除这条备忘？',
      message: '删除后列表不再显示；记录做软删除保留。',
      confirmText: '确认删除',
    }));
    if (!res.confirm) return;
    this.setData({ removing: true, errorMessage: '' });
    const ticket = session.capture();
    try {
      await call('staffNote', {
        action: 'remove', schemaVersion: 2, contextToken: auth().contextToken,
        noteId: this.data.noteId, expectedVersion: this.data.version, clientRequestId: newReqId(),
      });
      if (!session.alive(this, ticket)) return;
      this.clearDraft();
      this.jadeToast('已删除', 'success');
      wx.navigateBack({ delta: 1 });
    } catch (err) {
      if (!session.alive(this, ticket)) return;
      const code = statistics.codeOf(err);
      if (code === 'CONTEXT_EXPIRED') { toLogin(); return; }
      if (code === 'VERSION_CONFLICT') {
        this.setData({ conflict: true, conflictText: statistics.messageOf(err) || '备忘已在其他设备修改，请选择保留本地或重新载入' });
        return;
      }
      this.setData({ errorMessage: statistics.messageOf(err) });
    } finally {
      if (session.alive(this, ticket)) this.setData({ removing: false });
    }
  },
})));
