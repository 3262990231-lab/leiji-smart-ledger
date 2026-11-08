/**
 * JADE-03-A05 · customer-trend（DEV-02 §2.4）
 *
 * 折线规则（ART-07）：
 *   · 人数模式两条线：消费客户＝玉绿实线＋圆点；新增注册＝信息蓝虚线＋方点；图例写完整名称；
 *   · 消费模式一条玉绿线，纵轴单位「元」（API 是整数分，只在展示层格式化）；
 *   · 两种模式**不共轴**；未来桶（occurred:false / 值为 null）断线不插值，文字「未发生」；
 *   · 全 0 时用非退化纵轴；消费模式全 0 显示「暂无消费」，不造波峰；
 *   · 不用平滑曲线（全部直线 lineTo）；小屏最多 4 个横轴刻度；点选给日期/系列/准确值。
 *
 * 组件内**不发任何请求、不做跨桶累加**；文字数据只渲染父页传入的同一组 trend。
 */

'use strict';

const statistics = require('../../utils/statistics');

const THEME = require('../../utils/config').THEME.jade;

const PAD_LEFT = 48;
const PAD_RIGHT = 14;
const PAD_TOP = 14;
const PAD_BOTTOM = 30;
const AXIS_FONT_PX = 12;
const MAX_X_TICKS = 4;
// R4-R4 C02：双开时两侧刻度区最小 34，按 12px 实测标签宽 +8 扩大；绘图区扣除两侧。
const AXIS_MIN_GAP = 34;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** 纵轴上限：全 0 时给 1，保证非退化轴 */
function axisMax(value) {
  const num = Number(value) || 0;
  if (num <= 0) return 1;
  const magnitude = Math.pow(10, Math.floor(Math.log(num) / Math.LN10));
  const step = magnitude / 2;
  return Math.ceil(num / step) * step;
}

function tickLabels(maxValue, mode) {
  const half = maxValue / 2;
  return [maxValue, half, 0].map(function (value) {
    if (mode === 'consumption') return statistics.formatCents(Math.round(value * 100)).replace(/\.00$/, '');
    return String(Math.round(value));
  }).filter(function (value, index, list) { return list.indexOf(value) === index; });
}

/** 画布内一组刻度文字的最大宽度（双轴刻度区按它扩边；测不到时按 0 走最小 34）。 */
function maxTextWidth(list, ctx) {
  let width = 0;
  (list || []).forEach(function (text) {
    try { width = Math.max(width, Number(ctx.measureText(text).width) || 0); } catch (err) { /* 保守最小边 */ }
  });
  return width;
}

function nullableNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  return Number.isFinite(Number(value)) ? Number(value) : null;
}

/** R3-07：canvas 触摸点取画布内 x（tap/move 同源）。 */
function touchXOf(e) {
  const touch = (e && e.touches && e.touches[0]) || (e && e.changedTouches && e.changedTouches[0]) || {};
  const x = Number(touch.x);
  return Number.isFinite(x) ? x : NaN;
}

const a04Theme = require('../../utils/jade-theme');
const a04Session = require('../../utils/session-state');
Component({
  pageLifetimes: { show() { this._a04Hidden = false; this.refreshTheme(); }, hide() { this._a04Hidden = true; clearTimeout(this._a04DrawTimer); this._a04DrawTimer = null; } },
  options: { addGlobalClass: true },

  properties: {
    periodType: { type: String, value: 'month' },
    period: { type: String, value: '' },
    mode: { type: String, value: 'people' },
    trend: { type: Array, value: [] },
    selectedBucket: { type: String, value: '' },
    loading: { type: Boolean, value: false },
    error: { type: Boolean, value: false },
    errorText: { type: String, value: '' },
    // R3-G21：点读区说明行的「数据截至」来源（页面 asOfText）
    asOfText: { type: String, value: '' },
    // UI-23 详情复用消费单线：详情页传 false 隐藏 人数|消费金额 开关（契约外的最小扩展）
    showModeSwitch: { type: Boolean, value: true },
  },

  data: {
    innerMode: 'people',
    peopleOn: true,
    consumptionOn: false,
    switchPeopleClass: 'customer-trend__switch-item--on',
    switchConsumptionClass: '',
    unitText: '人',
    legend: [],
    textRows: [],
    dataOpen: false,
    hintText: '',
    emptyText: '',
    wrapStyle: 'height:212px;',
    // R3-G21：选择框只显示桶原文（2026-10 / 2026-10-08）；读数改为平铺行；说明行用页面 asOfText
    bucketKeys: [],
    bucketIndex: 0,
    readoutText: '',
    noteText: '',
  },

  observers: {
    'mode, trend, periodType, selectedBucket, loading, error, asOfText': function () {
      this.compute();
    },
  },

  lifetimes: {
    attached() { this.refreshTheme();
      this.compute();
    },
    ready() {
      this._a04Ready = true; this._a04Hidden = false;
      this.scheduleDraw();
    },
    detached() {
      this._a04Hidden = true; this._a04Ready = false;
      if (this._a04DrawTimer) clearTimeout(this._a04DrawTimer);
      if (this._hintTimer) { clearTimeout(this._hintTimer); this._hintTimer = null; }
    },
  },

  methods: {
    refreshTheme() { this.setData({ a04NightClass: a04Theme.pageClass(a04Session.themeOf()) }); if (this._a04Ready) this.scheduleDraw(); },

    compute() {
      // R4-R4 C01：three-state 受控 —— 合法值 people/consumption/both，非法一律回 people。
      const mode = statistics.normalizeCustomerMode(this.data.mode);
      const peopleOn = mode === 'people' || mode === 'both';
      const consumptionOn = mode === 'consumption' || mode === 'both';
      const trend = Array.isArray(this.data.trend) ? this.data.trend : [];
      const legend = [];
      if (peopleOn) {
        legend.push({
          key: 'consuming',
          markClass: mode === 'both'
            ? 'customer-trend__mark--consuming customer-trend__mark--dashed'
            : 'customer-trend__mark--consuming',
          name: mode === 'both' ? '消费客户（人·左轴）' : '消费客户',
        });
        legend.push({
          key: 'registered', markClass: 'customer-trend__mark--registered',
          name: mode === 'both' ? '新增注册（人·左轴）' : '新增注册客户',
        });
      }
      if (consumptionOn) {
        legend.push({
          key: 'consumption', markClass: 'customer-trend__mark--consumption',
          name: mode === 'both' ? '消费金额（元·右轴）' : '消费金额',
        });
      }
      const allConsumptionZero = trend.every(function (point) {
        return point.occurred === false || Number(point.consumptionCents) === 0;
      });
      const bucketIndex = Math.max(0, trend.findIndex((point) => point.bucket === this.data.selectedBucket));
      this.setData({
        innerMode: mode,
        peopleOn: peopleOn,
        consumptionOn: consumptionOn,
        switchPeopleClass: peopleOn ? 'customer-trend__switch-item--on' : '',
        switchConsumptionClass: consumptionOn ? 'customer-trend__switch-item--on' : '',
        unitText: mode === 'both' ? '人（左轴）· 元（右轴）' : (mode === 'consumption' ? '元' : '人'),
        legend: legend,
        textRows: statistics.textRows(trend, mode),
        // 只有「单看消费金额且全 0」才提示暂无消费；双开时人数线仍在，不盖住图面。
        emptyText: mode === 'consumption' && trend.length && allConsumptionZero ? '暂无消费' : '',
        bucketKeys: trend.map(function (point) { return String(point.bucket || ''); }),
        bucketIndex: bucketIndex,
        readoutText: this.readoutOf(trend, mode, bucketIndex),
        noteText: this.noteOf(),
      });
      this.scheduleDraw();
    },

    /** R3-G21③：`{桶}（{状态}）：{系列} {值} {单位}`；人数两系列用「；」；未发生写「未发生」。 */
    readoutOf(trend, mode, index) {
      const point = (trend || [])[index];
      if (!point) return '';
      const occurred = point.occurred !== false;
      const state = statistics.bucketState(point);
      const moneyOf = function (cents) {
        const value = nullableNumber(cents);
        return occurred && value !== null ? statistics.plainMoney(value) + ' 元' : '未发生';
      };
      const countOf = function (count) {
        const value = nullableNumber(count);
        return occurred && value !== null ? String(value) + ' 人' : '未发生';
      };
      const body = mode === 'consumption'
        ? ['消费金额 ' + moneyOf(point.consumptionCents)]
        : (mode === 'both'
          ? ['消费客户 ' + countOf(point.consumingCustomerCount),
            '新增注册 ' + countOf(point.newRegisteredCustomerCount),
            '消费金额 ' + moneyOf(point.consumptionCents)]
          : ['消费客户 ' + countOf(point.consumingCustomerCount),
            '新增注册客户 ' + countOf(point.newRegisteredCustomerCount)]);
      return String(point.bucket || '') + (state ? '（' + state + '）' : '') + '：' + body.join('；');
    },

    /** R3-G21⑤：说明行 —— 数据截至 + 未结束/空桶/未来口径。 */
    noteOf() {
      const asOf = String(this.data.asOfText || '');
      return asOf ? '数据截至 ' + asOf + '；未结束期间标「截至当前」。过去空桶为 0，未来未发生。' : '';
    },

    scheduleDraw() {
      if (this.data.loading || this.data.error) return;
      const self = this;
      const run = function () { if (!self._a04Hidden) self.draw(); };
      if (typeof wx !== 'undefined' && typeof wx.nextTick === 'function') wx.nextTick(run);
      else { clearTimeout(this._a04DrawTimer); this._a04DrawTimer = setTimeout(run, 0); }
    },

    /** 取画布节点/尺寸 → 按 2x 比例落笔（与既有图表同一口径） */
    draw() {
      const self = this;
      if (typeof this.createSelectorQuery !== 'function') return;
      this.createSelectorQuery()
        .select('#trendCanvas')
        .fields({ node: true, size: true }, function (res) {
          if (!self._a04Hidden) self.paint(res);
        })
        .exec();
    },

    paint(info) {
      if (!info || !info.node) return;
      const canvas = info.node;
      const width = Number(info.width) || 0;
      const height = Number(info.height) || 0;
      if (!width || !height) return;
      const ctx = canvas.getContext('2d');
      let ratio = 1;
      try { ratio = (wx.getSystemInfoSync && wx.getSystemInfoSync().pixelRatio) || 1; } catch (err) { /* 使用逻辑像素 */ }
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.scale(ratio, ratio);
      ctx.clearRect(0, 0, width, height);

      const mode = statistics.normalizeCustomerMode(this.data.innerMode);
      const points = (Array.isArray(this.data.trend) ? this.data.trend : []).map(function (point) {
        return {
          bucket: String(point.bucket || ''),
          label: point.label || statistics.bucketLabel(point.bucket, null),
          occurred: point.occurred !== false,
          partial: point.partial === true,
          consuming: nullableNumber(point.consumingCustomerCount),
          registered: nullableNumber(point.newRegisteredCustomerCount),
          consumption: nullableNumber(point.consumptionCents),
        };
      });
      // R4-R4 C02：左轴人 / 右轴元各自独立上限与刻度；单开模式沿用 R3 几何。
      const maxPeople = axisMax(points.reduce(function (max, point) {
        if (!point.occurred) return max;
        const value = Math.max(Number.isFinite(point.consuming) ? point.consuming : 0,
          Number.isFinite(point.registered) ? point.registered : 0);
        return Math.max(max, Number.isFinite(value) ? value : 0);
      }, 0));
      const maxMoney = axisMax(points.reduce(function (max, point) {
        if (!point.occurred || point.consumption === null) return max;
        return Math.max(max, point.consumption / 100);
      }, 0));
      const leftKind = mode === 'consumption' ? 'consumption' : 'people';
      const leftMax = mode === 'consumption' ? maxMoney : maxPeople;
      const rightMax = mode === 'both' ? maxMoney : 0;
      ctx.font = AXIS_FONT_PX + 'px sans-serif';
      const leftLabels = tickLabels(leftMax, leftKind);
      const rightLabels = mode === 'both' ? tickLabels(rightMax, 'consumption') : [];
      // 双开：两侧刻度区最小 34，按 12px 实测标签宽 +8 扩大；绘图区扣除两侧。
      const padLeft = mode === 'both' ? Math.max(AXIS_MIN_GAP, maxTextWidth(leftLabels, ctx) + 8) : PAD_LEFT;
      const padRight = mode === 'both' ? Math.max(AXIS_MIN_GAP, maxTextWidth(rightLabels, ctx) + 8) : PAD_RIGHT;
      const plotWidth = width - padLeft - padRight;
      const plotHeight = height - PAD_TOP - PAD_BOTTOM;
      this.layout = {
        width: width, plotWidth: plotWidth, plotHeight: plotHeight,
        padLeft: padLeft, padRight: padRight,
        maxValue: leftMax, rightMaxValue: rightMax, points: points,
      };

      // 网格 + 纵轴（3 档）：网格跟左轴；双开时右轴标签按右轴尺度单独画。
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';
      for (let row = 0; row < leftLabels.length; row += 1) {
        const numeric = Number(leftLabels[row].replace(/,/g, ''));
        const y = this.yAt(numeric);
        ctx.strokeStyle = a04Theme.color(THEME.divider, a04Session.themeOf());
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(width - padRight, y);
        ctx.stroke();
        ctx.fillStyle = a04Theme.color(THEME.muted, a04Session.themeOf());
        ctx.fillText(leftLabels[row], padLeft - 6, y);
      }
      if (mode === 'both') {
        ctx.textAlign = 'left';
        ctx.fillStyle = a04Theme.color(THEME.muted, a04Session.themeOf());
        for (let row = 0; row < rightLabels.length; row += 1) {
          const numeric = Number(rightLabels[row].replace(/,/g, ''));
          ctx.fillText(rightLabels[row], width - padRight + 6, this.yAtRight(numeric));
        }
      }

      // 横轴刻度 ≤4
      ctx.textAlign = 'center';
      ctx.fillStyle = a04Theme.color(THEME.muted, a04Session.themeOf());
      const count = points.length;
      const tickIndexes = [];
      if (count) {
        const wanted = Math.min(MAX_X_TICKS, count);
        for (let i = 0; i < wanted; i += 1) {
          tickIndexes.push(Math.round(i * (count - 1) / Math.max(1, wanted - 1)));
        }
      }
      tickIndexes.filter(function (value, index, list) { return list.indexOf(value) === index; }).forEach((index) => {
        const x = this.xAt(index);
        ctx.fillText(points[index].label, x, height - PAD_BOTTOM + 16);
      });

      // R3-G20：轴标题画在绘图区内部（图面高 212 不变、不新增一行）
      //   y 轴单位：左上（left/top）；x 轴「月份/日期」：内部右下（right/bottom）
      // R4-R4 C02：双开时右轴单位「元」画在右侧刻度区顶部，两轴字都不碰卡边或遮线。
      ctx.fillStyle = a04Theme.color(THEME.text, a04Session.themeOf());
      ctx.font = AXIS_FONT_PX + 'px sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(mode === 'consumption' ? '元' : '人', padLeft, PAD_TOP + 1);
      if (mode === 'both') ctx.fillText('元', width - padRight + 6, PAD_TOP + 1);
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillText(this.data.periodType === 'year' ? '月份' : '日期', width - padRight, height - PAD_BOTTOM - 2);

      if (mode === 'consumption') {
        this.drawSeries(ctx, points, function (point) { return point.consumption === null ? null : point.consumption / 100; }, {
          color: a04Theme.color(THEME.action, a04Session.themeOf()), dash: false, marker: 'circle', axis: 'left',
        });
      } else if (mode === 'people') {
        this.drawSeries(ctx, points, function (point) { return point.consuming; }, {
          color: a04Theme.color(THEME.action, a04Session.themeOf()), dash: false, marker: 'circle', axis: 'left',
        });
        this.drawSeries(ctx, points, function (point) { return point.registered; }, {
          color: a04Theme.color(THEME.info, a04Session.themeOf()), dash: true, marker: 'square', axis: 'left',
        });
      } else {
        // 双开为区别两条玉绿线：消费客户虚线＋空心圆，金额实线＋菱形；新增注册保持虚线方点。
        this.drawSeries(ctx, points, function (point) { return point.consuming; }, {
          color: a04Theme.color(THEME.action, a04Session.themeOf()), dash: true, marker: 'hollowCircle', axis: 'left',
        });
        this.drawSeries(ctx, points, function (point) { return point.registered; }, {
          color: a04Theme.color(THEME.info, a04Session.themeOf()), dash: true, marker: 'square', axis: 'left',
        });
        this.drawSeries(ctx, points, function (point) { return point.consumption === null ? null : point.consumption / 100; }, {
          color: a04Theme.color(THEME.action, a04Session.themeOf()), dash: false, marker: 'diamond', axis: 'right',
        });
      }

      this.drawSelection(ctx, points, mode);
    },

    xAt(index) {
      const points = (this.layout && this.layout.points) || [];
      const padLeft = this.layout && Number.isFinite(this.layout.padLeft) ? this.layout.padLeft : PAD_LEFT;
      if (points.length <= 1) return padLeft + this.layout.plotWidth / 2;
      return padLeft + this.layout.plotWidth * index / (points.length - 1);
    },

    /** 左轴（人/单开的元）映射 */
    yAt(value) {
      const layout = this.layout;
      const ratio = clamp(Number(value) / (layout.maxValue || 1), 0, 1);
      return PAD_TOP + layout.plotHeight * (1 - ratio);
    },

    /** 右轴（双开时的元）映射：与左轴各自尺度，互不换算。 */
    yAtRight(value) {
      const layout = this.layout;
      const ratio = clamp(Number(value) / (layout.rightMaxValue || 1), 0, 1);
      return PAD_TOP + layout.plotHeight * (1 - ratio);
    },

    /** 未来桶断线（遇到 null/未发生重新起笔），不插值；直线连接 */
    drawSeries(ctx, points, valueOf, style) {
      const self = this;
      const yOf = function (value) {
        return style.axis === 'right' ? self.yAtRight(value) : self.yAt(value);
      };
      ctx.save();
      ctx.strokeStyle = style.color;
      ctx.fillStyle = style.color;
      ctx.lineWidth = 2;
      if (style.dash && typeof ctx.setLineDash === 'function') ctx.setLineDash([6, 4]);
      let open = false;
      ctx.beginPath();
      points.forEach(function (point, index) {
        const raw = valueOf(point);
        const usable = point.occurred && Number.isFinite(raw) && raw !== null;
        if (!usable) {
          open = false;
          return;
        }
        const x = self.xAt(index);
        const y = yOf(raw);
        if (!open) {
          ctx.moveTo(x, y);
          open = true;
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.stroke();
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
      points.forEach(function (point, index) {
        const raw = valueOf(point);
        if (!point.occurred || raw === null || !Number.isFinite(raw)) return;
        const x = self.xAt(index);
        const y = yOf(raw);
        if (style.marker === 'square') {
          ctx.fillRect(x - 3, y - 3, 6, 6);
        } else if (style.marker === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(x, y - 3.6);
          ctx.lineTo(x + 3.6, y);
          ctx.lineTo(x, y + 3.6);
          ctx.lineTo(x - 3.6, y);
          if (typeof ctx.closePath === 'function') ctx.closePath();
          ctx.fill();
        } else if (style.marker === 'hollowCircle') {
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = style.color;
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.restore();
    },

    drawSelection(ctx, points, mode) {
      const selected = this.data.selectedBucket;
      if (!selected) return;
      const index = points.findIndex(function (point) { return point.bucket === selected; });
      if (index < 0) return;
      const point = points[index];
      const x = this.xAt(index);
      ctx.save();
      ctx.strokeStyle = a04Theme.color(THEME.muted, a04Session.themeOf());
      ctx.lineWidth = 1;
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, PAD_TOP);
      ctx.lineTo(x, PAD_TOP + this.layout.plotHeight);
      ctx.stroke();
      ctx.restore();
      const values = mode === 'consumption'
        ? [{ value: point.consumption === null ? null : point.consumption / 100, color: a04Theme.color(THEME.action, a04Session.themeOf()), axis: 'left' }]
        : (mode === 'both'
          ? [{ value: point.consuming, color: a04Theme.color(THEME.action, a04Session.themeOf()), axis: 'left' },
            { value: point.registered, color: a04Theme.color(THEME.info, a04Session.themeOf()), axis: 'left' },
            { value: point.consumption === null ? null : point.consumption / 100, color: a04Theme.color(THEME.action, a04Session.themeOf()), axis: 'right' }]
          : [{ value: point.consuming, color: a04Theme.color(THEME.action, a04Session.themeOf()), axis: 'left' },
            { value: point.registered, color: a04Theme.color(THEME.info, a04Session.themeOf()), axis: 'left' }]);
      values.forEach((item) => {
        if (!Number.isFinite(item.value) || !point.occurred) return;
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(x, item.axis === 'right' ? this.yAtRight(item.value) : this.yAt(item.value), 5, 0, Math.PI * 2);
        ctx.fill();
      });
    },

    onModeTap(e) {
      // R4-R4 C01：只提出意图（含点击的系列）—— 下一态按真值表算出；
      // 宿主更新 mode 后 observer 派生全部视图，组件绝不抢写旧 prop。
      const tapped = (e && e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.mode) === 'consumption'
        ? 'consumption'
        : 'people';
      const current = statistics.normalizeCustomerMode(this.data.mode);
      const next = statistics.nextCustomerMode(current, tapped);
      if (next === current) {
        // 唯一开启项：点它不清图；轻提示「至少保留一项」，不弹确认。
        this.showHint('至少保留一项');
        return;
      }
      this.triggerEvent('modechange', { mode: next, series: tapped });
    },

    /** 轻提示（组件内自管 1.6s，不引页面 mixin、不弹系统层）。 */
    showHint(text) {
      const self = this;
      this.setData({ hintText: String(text || '') });
      if (this._hintTimer) clearTimeout(this._hintTimer);
      this._hintTimer = setTimeout(function () {
        self._hintTimer = null;
        self.setData({ hintText: '' });
      }, 1600);
    },

    onToggleData() {
      const open = !this.data.dataOpen;
      this.setData({ dataOpen: open });
      this.triggerEvent('showdata', { open: open });
    },

    onStateAction() {
      this.triggerEvent('retry', {});
    },

    /** 按 x 找最近桶（点击与拖动共用）。 */
    nearestBucketOf(x) {
      const points = (this.layout && this.layout.points) || [];
      if (!points.length || !Number.isFinite(Number(x))) return '';
      let best = 0;
      let bestDistance = Infinity;
      points.forEach(function (point, index) {
        const distance = Math.abs(this.xAt(index) - Number(x));
        if (distance < bestDistance) {
          bestDistance = distance;
          best = index;
        }
      }, this);
      return String(points[best].bucket || '');
    },

    /** 点选：按 x 找最近桶 → 日期 + 系列 + 准确值（读数区）；未来桶显示「未发生」 */
    onCanvasTap(e) {
      const detail = (e && e.detail) || {};
      const x = Number(detail.x !== undefined ? detail.x : (e.touches && e.touches[0] && e.touches[0].x));
      this.selectNearestByX(x);
    },

    selectNearestByX(x) {
      const bucket = this.nearestBucketOf(x);
      if (bucket) this.selectBucket(bucket);
    },

    /** R3-07：按住左右拖动点读 —— 按下即选中、跟随更新、松手保留（bind 不 catch，纵滚不受阻）。 */
    followCanvasTouch(e) {
      const bucket = this.nearestBucketOf(touchXOf(e));
      if (bucket && bucket !== this.data.selectedBucket) this.selectBucket(bucket);
    },

    onCanvasTouchStart(e) { this.followCanvasTouch(e); },
    onCanvasTouchMove(e) { this.followCanvasTouch(e); },
    onCanvasTouchEnd() { /* 松手保留当前选中桶 */ },

    onBucketPick(e) {
      const point = (this.data.trend || [])[Number(e && e.detail && e.detail.value)];
      if (point) this.selectBucket(point.bucket);
    },

    selectBucket(bucket) {
      // UI-23 是固定消费模式且无父级点选状态；仅该宿主保留局部读数。
      // UI-08 的 mode/selectedBucket 均由父页回写，不能在子组件抢写。
      if (this.data.showModeSwitch === false) {
        this.setData({ selectedBucket: bucket });
        this.compute();
      }
      this.triggerEvent('pointselect', { bucket: bucket });
    },

  },
});
