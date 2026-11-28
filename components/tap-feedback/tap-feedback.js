/**
 * JADE-02-A03-R3（第 25 轮手势口径更新）：**列表行手势反馈**组件。
 *
 * 纯交互效果，不碰业务：
 *   · 按下 → **整条变灰**（浅灰覆盖，文字保留），无涟漪 / 无抖动；
 *   · 可移出取消（灰态收起）、**移回再松开仍算**；松开时在判定区外 → 不触发；
 *   · 松开且仍在判定区内 → 回抛 `activate`（页面用它进详情 / 触发动作），
 *     **同刻、同 payload 再回抛兼容别名 `dbltap`**（`staff/record`、`admin/users` 不改文件即获得单击进页；
 *     第 3 轮改造后删别名）；
 *   · 长按（按住 ≥ 500ms）→ 轻震动 + 一次 `longpress`；**一次长按只发一次**，
 *     且不再发 `activate` / `dbltap`（真机“长按双触发”的修复口径）。
 *   · `disabled`：不参与手势判定，只把单击透传成 `press`（行为与旧版一致）。
 *   · 行内按钮 / 标签用 `catchtap` + `data-tap-stop="{{true}}"`：组件识别该标记并跳过手势。
 *
 * 样式在 `tap-feedback.wxss`（`:host` display:block；灰态是唯一视觉反馈）。
 */

'use strict';

const MOVE_TOLERANCE_PX = 10;
const LONG_PRESS_MS = 500;

const a04Theme = require('../../utils/jade-theme');
const a04Session = require('../../utils/session-state');
Component({
  pageLifetimes: { show() { this.refreshTheme(); } },
  externalClasses: ['row-class'],
  options: {
    // 页面用 app.wxss 的适老刻度类时，组件内要能吃到全局类
    addGlobalClass: true,
  },

  properties: {
    rowLayout: { type: Boolean, value: false },
    // 透传给事件的业务标识（页面把行数据挂在这两个属性上）
    index: { type: null, value: 0 },
    itemId: { type: String, value: '' },
    // 禁用手势效果：只透传单击（press），不产生灰态 / activate / 长按
    disabled: { type: Boolean, value: false },
    // A02-I06：终态行（已终止/已取消）静默长按 —— 按住到 500ms 时**消耗**本次手势，
    // 不发震动、不发 longpress；松开也不发 activate / dbltap（短按仍正常查看历史）。
    silentLongPress: { type: Boolean, value: false },
  },

  data: {
    active: false,
  },

  lifetimes: {
    attached() { this.refreshTheme(); },
    detached() {
      this.clearTimers();
    },
  },

  methods: {
    refreshTheme() { this.setData({ a04NightClass: a04Theme.pageClass(a04Session.themeOf()) }); },

    /** 事件 detail：只带业务标识，不带 openid / 行数据 */
    eventDetail() {
      return { index: this.data.index, itemId: this.data.itemId };
    },

    clearTimers() {
      if (this.longTimer) clearTimeout(this.longTimer);
      this.longTimer = null;
    },

    /**
     * 行内按钮的标记：catchtap + data-tap-stop / mark:tap-stop 的元素不参与行手势。
     *
     * 真机触摸命中 <text>/<image> 时，event.target.dataset 不会继承父 view 的 data-tap-stop；
     * mark 会跨组件边界带到事件上，作为目标节点的稳定兜底。
     */
    isTapStop(e) {
      const mark = (e && e.mark) || {};
      const target = (e && e.target && e.target.dataset) || {};
      const current = (e && e.currentTarget && e.currentTarget.dataset) || {};
      return [mark.tapStop, mark['tap-stop'], target.tapStop, target['tap-stop'], current.tapStop, current['tap-stop']].some(function (value) {
        return value === true || value === 'true';
      });
    },

    onTouchStart(e) {
      // 每次都从干净状态开始。若上一次 touchend 被平台吞掉，旧 tapStopped / gestureActive
      // 不能留到下一次点击，否则用户必须“点别处”才能恢复。
      this.clearTimers();
      this.gestureActive = false;
      this.tapStopped = false;
      this.longFired = false;
      this.outOfBox = false;
      if (this.data.active) this.setData({ active: false });

      // A02-I08：子按钮隔离触摸开始 —— catchtap + data-tap-stop 的元素上按下时，
      // 行手势不启动（不灰态、不计时）；结束/取消同样早退。
      if (this.isTapStop(e)) {
        this.tapStopped = true;
        return;
      }
      if (this.data.disabled) return;
      const touch = (e.touches && e.touches[0]) || {};
      this.gestureActive = true;
      this.startX = Number(touch.clientX) || 0;
      this.startY = Number(touch.clientY) || 0;
      this.setData({ active: true });

      const self = this;
      this.longTimer = setTimeout(function () {
        self.longTimer = null;
        if (self.outOfBox || self.longFired) return;
        self.longFired = true;
        if (self.data.silentLongPress) {
          // 终态静默消耗：无震动、无事件；longFired 已置位 → 松手不再发 activate/dbltap。
          self.setData({ active: false });
          return;
        }
        try {
          if (typeof wx.vibrateShort === 'function') wx.vibrateShort({ type: 'light' });
        } catch (err) {
          /* 震动失败不影响长按逻辑 */
        }
        self.setData({ active: false });
        self.triggerEvent('longpress', self.eventDetail());
      }, LONG_PRESS_MS);
    },

    onTouchMove(e) {
      if (this.data.disabled || !this.gestureActive) return;
      const touch = (e.touches && e.touches[0]) || {};
      const dx = (Number(touch.clientX) || 0) - this.startX;
      const dy = (Number(touch.clientY) || 0) - this.startY;
      const movedOut = Math.sqrt(dx * dx + dy * dy) > MOVE_TOLERANCE_PX;
      if (movedOut) {
        // 移出判定区：灰态取消；长按作废（不再重新计时）
        if (!this.outOfBox) {
          this.outOfBox = true;
          this.setData({ active: false });
        }
        if (this.longTimer) {
          clearTimeout(this.longTimer);
          this.longTimer = null;
        }
      } else if (this.outOfBox) {
        // 移回判定区内：灰态恢复，松开仍算触发（长按已作废）
        this.outOfBox = false;
        if (!this.longFired) this.setData({ active: true });
      }
    },

    onTouchEnd(e) {
      this.clearTimers();
      const wasTapStopped = this.tapStopped;
      const wasGestureActive = this.gestureActive;
      this.tapStopped = false;
      this.gestureActive = false;
      if (wasTapStopped) return;
      const wasLong = this.longFired;
      const wasOut = this.outOfBox;
      this.longFired = false;
      this.outOfBox = false;

      // 禁用态：只透传单击，不给任何手势效果
      if (this.data.disabled) {
        this.triggerEvent('press', this.eventDetail());
        return;
      }
      if (!wasGestureActive) return;

      this.setData({ active: false });
      // 长按已触发 / 松手时在判定区外 → 不触发
      if (wasLong || wasOut) return;
      // 行内按钮（catchtap + data-tap-stop）：手势归按钮，不冒到行上
      if (this.isTapStop(e)) return;

      const detail = this.eventDetail();
      this.triggerEvent('activate', detail);
      // 兼容别名：与 activate 同刻、同 payload（record / users 等未改造使用页靠它继续可用）
      this.triggerEvent('dbltap', detail);
    },

    onTouchCancel() {
      this.gestureActive = false;
      this.clearTimers();
      this.tapStopped = false;
      this.longFired = false;
      this.outOfBox = false;
      if (!this.data.disabled && this.data.active) this.setData({ active: false });
    },
  },
});
