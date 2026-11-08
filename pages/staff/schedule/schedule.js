/**
 * 工作人员：查看自己的排班。
 * 只读页面 —— 排班的增删改**由云开发控制台手工维护**（B6）：
 * `shiftList` 的 'all' / 'add' 两个管理动作没有页面入口，本期不做排班页面。
 * 员工端不需要写权限，也不需要新增排班。
 *
 * ⚠️ **本页已废弃（2026-09-28，需求方定）**：排班是最早的骨架设计，
 * 现在工作人员的第二个入口用**「记录」**顶替它（见 `pages/staff/record/`）。
 * 页面保留不删（`AGENTS.md`：不删未被点名的东西），但**不再挂任何入口**；
 * `docs/76` 的 Y-8 记着这件事。将来要恢复排班，把它挂回工作台即可。
 */

const { call, toastError } = require('../../../utils/cloud');
const { formatDateTime } = require('../../../utils/format');

Page({
  data: {
    loading: true,
    shifts: [],
  },

  onShow() {
    this.loadShifts();
  },

  /** 去受理申报单（工作人员的工作台） */
  onOpenRequests() {
    wx.navigateTo({ url: '/pages/staff/requests/requests' });
  },

  async loadShifts() {
    try {
      const data = await call('shiftList', { action: 'mine' });
      const shifts = (data.list || []).map((item) => ({
        ...item,
        timeText: item.start_time + ' - ' + item.end_time,
        createdText: formatDateTime(item.created_at),
      }));
      this.setData({ loading: false, shifts });
    } catch (err) {
      this.setData({ loading: false });
      toastError(err);
    }
  },
});
