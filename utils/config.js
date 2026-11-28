/**
 * 全局配置：所有可调参数集中在这里。
 *
 * 为什么要有这个文件：
 * 换一家公司、改一个提醒阈值、改一个集合名，都只改这里，
 * 不需要去业务代码里全局搜索替换。这是"可复制给别人"的前提。
 */

const CONFIG = {
  // 公司信息：复制给其他公司时，改这一段即可
  company: {
    name: '磊记磊城新能源',
    shortName: '磊记磊城',
    // 客服电话：留空则前端不显示入口
    servicePhone: '',
  },

  // 云开发环境 ID。留空字符串表示使用「默认环境」；多环境时必须填具体 env id。
  // 2026-11-08：迁移后的企业主体小程序与本环境绑定。
  cloudEnv: 'cloud1-d0g54l5o1508c879f',

  // 角色：与数据库 users.role 的取值一一对应，禁止在业务代码里写裸字符串
  ROLE: {
    USER: 'user',       // 用户（餐馆客户）
    STAFF: 'staff',     // 工作人员：只看待处理订单
    FINANCE: 'finance', // 财务：账面 + 全部订单（docs/05 Q-5）
    ADMIN: 'admin',     // 老板：全部（也只能由云开发控制台把 users.role 改成 admin）
  },

  // 主题色（docs/72 B9 第七节，需求方 2026-09-28 定）
  THEME: {
    // JADE-1.0-T2：只供显式采用墨玉的根类/组件。旧管理页主题暂保留。
    jade: {
      backIcons: { light: '/images/jade/default/chevron-left.png', jade: '/images/jade/inverse/chevron-left.png' },
      brand: '#173E32', pressed: '#103027', action: '#2D6A55',
      page: '#F1F5F2', surface: '#FFFFFF', celadon: '#DFEBE4',
      text: '#203129', muted: '#5D7066', inverseMuted: '#C3D6CA',
      divider: '#D7E2DA', inputBorder: '#84988C', gold: '#B79A63',
      goldInk: '#80612F', goldBg: '#F4ECDD', pending: '#936321', pendingBg: '#FFF1D9',
      info: '#426B80', infoBg: '#E9F1F5', expense: '#426B80',
      debt: '#C5221F', debtBg: '#FCEBEA', closed: '#54665B', closedBg: '#E9EDEB',
    },
    primary: '#7EDA84',   // 选中态（底部条当前格）/ 主按钮底色
    inactive: '#CDCDCD',  // 未选中态
    ledgerSurfaceText: '#173A1B', // 账面绿色统计区深色字；与 primary 配套，避免页面散落色值
    // 账面**日卡头顶**与**明细行**的进出金额色。页面（含 utils/ledger.js）只引用这两个键，不写色值。
    // ⚠️ R6：收入 = 正文深色 `#203129`，支出 = 蓝灰 `#426B80`；
    //    **欠款才用红**（`jade.debt = #C5221F`，账面不显示欠款，红不再与支出共用）。
    ledgerIncomeText: '#203129',
    ledgerExpenseText: '#426B80',
    // 第 19 轮 A19-3：深色提示框（线 A 用它做样式；页面 / 组件不写色值）
    tipSurface: '#2E3338',   // 深灰底
    tipText: '#FFFFFF',      // 白字
    tipIncome: '#A5D6A7',    // 提示框里的"收"（浅绿）
    tipExpense: '#FFCC80',   // 提示框里的"支"（浅橙）
    // ===== 第 6 轮（需求方 2026-09-29 定，色值只写在这里，页面不许写死）=====
    // "确认流程"三档底色：待确认 = 黄、已确认 = 白、其余状态 = 透明底
    statusPending: '#FFF4E5',
    statusConfirmed: '#FFFFFF',
    statusPlain: 'transparent',
    // "要处理"档（第 11 轮定稿）：**未完成** 或 **该客户实时欠款 > 0** → 标红（卡片底色/文字与左侧竖条）。
    // ⚠️ 已结清过的客户**不再长期红**（老口径"含已清零"已作废）—— 只有结清那一次要。
    statusAlert: '#D93025',
    // 第 12 轮曾用；第 13 轮起"欠款只动边条"，本值**已废弃**（保留常量防老引用炸）—— 配色以 `docs/80` §26.7 为准
    statusAlertBg: '#FDECEA',
    // ===== 第 13 轮色彩定稿（需求方给色 + 三条批注）—— **底色按状态一刀切，欠款只用一条红** =====
    //   需求方原话：终止 取消 = 灰底 · 待接 = 浅蓝底 · 已接 进行中 = 蓝底（比待接深一档）·
    //              待确认 = 黄底 · 已确认 = 绿底 · **和欠有关的红条 / 默认同颜色条**
    //   三条批注（本轮已并入，别再往回改）：
    //     ① **不用白字** —— 蓝档不做"深到必须白字"的底，五档底色**统一深色字**，观感一致；
    //     ② **边条要"同色系深一档、看得见"**（不是隐形同色条）—— 每档都配了 *Bar 色，见下；
    //     ③ **不用亮红** —— 欠款条**统一 `debtBar = #C5221F`** 这一种（蓝档不再是深底，它在各档底上都够显眼）。
    //   对比度（线 A 算过、我这边独立复算一致；命令见 docs/80 §26.7）：
    //     灰 6.75 / 待接 6.39 / 进行中 6.67 / 待确认 6.26 / 已确认 7.00（文字 vs 自己底色，全 ≥4.5）
    //     条 vs 自己底色：灰 4.32 / 中蓝 4.18 / 深蓝 5.23 / 橙 3.16 / 绿 4.56（都看得见）
    //     欠款红条 vs 四档底：浅蓝 5.15 / 蓝 4.22 / 黄 5.33 / 绿 5.15
    //   ⚠️ 第 12 轮那两套键（"有欠 = 红底"的 `stateDebtBg` / "其余白底"的 `statePlainBg` / `edge*`）
    //      **已作废并删掉**（键名会跟这里的 state*Bg 撞车，留着迟早出"同名键后者覆盖前者"的静默 bug）。
    //      实现口径只有一条：**底色/文字按状态取；`bar = 有欠 ? debtBar : 该状态的 *Bar`**。
    stateGrayBg: '#F1F2F4',      // 终止 & 取消 = 灰底
    stateGrayText: '#4B5563',
    stateGrayBar: '#6B7280',
    statePendingBg: '#EAF2FF',   // 待接 = 浅蓝底
    statePendingText: '#1B4FBF',
    statePendingBar: '#3D6FD8',
    stateAcceptedBg: '#C9DDFF',  // 已接 / 进行中 = 蓝底（比待接再深一档，**深蓝字，不是白字**）
    stateAcceptedText: '#0B3FA8',
    stateAcceptedBar: '#1B4FBF',
    stateConfirmBg: '#FFF4E5',   // 待确认 = 黄底
    stateConfirmText: '#8A4B00',
    stateConfirmBar: '#C77800',
    stateDoneBg: '#E8F5E9',      // 已确认 = 绿底
    stateDoneText: '#1B5E20',
    stateDoneBar: '#2E7D32',
    // **和欠款有关的唯一红色**：该客户实时欠款 > 0 → 左竖条一律用它，盖掉上面任何一档的 *Bar
    debtBar: '#C5221F',
  },

  // 自制底部固定条（docs/72 B9）：图标路径 / 尺寸 / 每角色格数全部集中在这里，
  // 组件与页面只引用常量 —— 换图标、换主题色、调字号都只改这一段。
  // 格数口径：需求方 2026-09-28 定（用户 3 / 工作人员 2 / 财务 2 / 老板 3）。
  // ⚠️ 第 2 轮拍板（需求方 2026-09-28）：**用户第一格 = 加油**；**财务 / 老板第一格 = 账面**。
  // ⚠️ 第 4 轮拍板（需求方 2026-09-28 22:3x 原话"我希望主页在最右边"）：**用户三格 = 加油 / 了解我们 / 主页**。
  //    顺序就是数组顺序，第一格会被落地页/兜底高亮用到（见 pages/index 与 bottom-nav）。
  NAV: {
    // 微信JS运行时不能require app.json；注册源仍是app.json，离线回归核两表完全一致。
    registeredPages: [
      'pages/index/index',
      'pages/register/register',
      'pages/user/home/home',
      'pages/user/service/service',
      'pages/user/request/request',
      'pages/user/progress/progress',
      'pages/staff/requests/requests',
      'pages/staff/requests/detail',
      'pages/staff/record/record',
      'pages/finance/summary/summary',
      'pages/finance/ledger-stats/ledger-stats',
      'pages/finance/ledger-detail/ledger-detail',
      'pages/admin/users/users',
      'pages/admin/agent-code/agent-code',
      'pages/admin/agent-plan/agent-plan',
      'pages/admin/user-detail/user-detail',
      // JADE-V2-A02 补充 01（X 授权，按 app.json 顺序追加）：账号域 7 页随包注册；
      // 既有 17 条一字未动；账号页不是导航键目的地，availableKeys 行为不变（JF-48 守）。
      'pages/account/login/login',
      'pages/account/register/register',
      'pages/account/identity/identity',
      'pages/account/bind/bind',
      'pages/account/activation/activation',
      // JADE-V2-A03（X 授权增补）：客户/员工/业务员/备忘 5 页随包注册，按 app.json 顺序追加；
      // 既有 24 条未动；JF-47 继续守两表全等。
      'pages/admin/customer-list/customer-list',
      'pages/admin/staff-detail/staff-detail',
      'pages/admin/customer-assign/customer-assign',
      'pages/sales/customers/customers',
      'pages/staff/note-edit/note-edit',
      // JADE-V2-A04（X 授权增补）：申报详情/券/确认/发券 4 页随包注册，按 app.json 顺序追加；
      // 既有 29 条未动；JF-47 继续守两表全等。
      'pages/user/request-detail/request-detail',
      'pages/user/coupons/coupons',
      'pages/finance/confirm/confirm',
      'pages/admin/coupon-issue/coupon-issue',
      // JADE-V2-A05（X 授权增补）：账本/导出 2 页随包注册，按 app.json 顺序追加；
      // 既有 33 条未动；JF-47 继续守两表全等（33→35，只许追加）。
      'pages/finance/books/books',
      'pages/finance/export/export',
      // JADE-V2-A07（X 授权增补）：设置域 6 页随包创建后注册，按 app.json 顺序追加；
      // 既有 35 条一字未动；JF-47 继续守两表全等（35→41，只许追加）。
      'pages/common/mine/mine',
      'pages/common/settings/settings',
      'pages/common/profile/profile',
      'pages/common/contact/contact',
      'pages/common/unit-settings/unit-settings',
      'pages/common/recommend/recommend',
      'pages/account/onboarding/onboarding',
    ],
    iconDir: '/images/nav/',
    iconSize: '56rpx',
    labelSize: '32rpx',   // 适老化：与正文同级；真机嫌大就改这一个数
    barHeight: '120rpx',
    barBg: '#FFFFFF',
    barBorder: '#E5E5E5',
    zIndex: 1000,
    jade: {
      barHeight: '72px', iconSize: '22px', labelSize: '14px',
      markerWidth: '14px', markerHeight: '3px',
      userTap: '48px', manageTap: '44px', zIndex: 20,
      iconDir: '/images/jade/',
      icons: { fuel: 'fuel', progress: 'clipboard-list', about: 'sprout', home: 'user-round',
        order: 'clipboard-list', record: 'notebook-pen', ledger: 'book-open', user: 'users-round',
        stats: 'chart-no-axes-combined' },
    },
    items: {
      home:   { label: '我的',     icon: 'home',   url: '/pages/user/home/home' },
      fuel:   { label: '加油',     icon: 'fuel',   url: '/pages/user/request/request' },
      progress: { label: '进度', icon: 'order', url: '/pages/user/progress/progress' },
      about:  { label: '了解我们', icon: 'about',  url: '/pages/user/service/service' },
      order:  { label: '订单',     icon: 'order',  url: '/pages/staff/requests/requests' },
      record: { label: '记录',     icon: 'record', url: '/pages/staff/record/record' },
      ledger: { label: '账面',     icon: 'ledger', url: '/pages/finance/summary/summary' },
      user:   { label: '用户',     icon: 'user',   url: '/pages/admin/users/users' },
      stats:  { label: '统计',     icon: 'stats',  url: '/pages/finance/ledger-stats/ledger-stats' },
    },
    byRole: {
      // A01只定义四格目标；nav.availableKeys过滤未注册的progress，A02成套落地后才可达。
      user:    ['fuel', 'progress', 'about', 'home'],
      staff:   ['order', 'record'],
      finance: ['ledger', 'order'],
      admin:   ['ledger', 'order', 'stats', 'user'],
    },
  },

  // 云数据库集合名：统一登记，避免业务代码里散落字符串
  COLLECTION: {
    USERS: 'users',
    OIL_RECORDS: 'oil_records',
    OIL_REMINDER_PROFILES: 'oil_reminder_profiles',
    LEDGER_ENTRIES: 'ledger_entries',
    SHIFTS: 'shifts',
    SERVICE_ITEMS: 'service_items',
    REQUESTS: 'requests',
    // 第 22 轮：门店码登记表（{_id, tenant_id, name, code, active, deleted, created_at}）
    STORES: 'stores',
  },

  // ===== 第 22 轮：单环境 + tenant 多租户（一店一码 / 一租户一码两种模式可平滑互换）=====
  // 口径（需求方 2026-10-02）：**隔离靠 tenant、落点靠 store**；码里同时带 tenant_id 与 store_id。
  // ⚠️ 平台超管名单**不在这里** —— 按 AGENTS.md 硬规则 2，它只写在云函数内（默认留空）。
  TENANT: {
    // 默认租户：现有数据全部回填成它（磊城）
    default: 'leicheng',
    // 租户显示名（前端只用于展示；云函数 login 里有一份同名副本，K-24 对着核）
    names: {
    leicheng: '莆田',
    },
    // 小程序码 scene 的前缀与分隔（官方限制：≤32 可见字符、只允许数字/大小写英文/!#$&'()*+,/:;=?@-._~，
    // **不支持 %**（中文不能 urlencode）→ 这里的 id 一律用 [A-Za-z0-9-] 的短码）
    scene: {
      tenantPrefix: 't_',
      storePrefix: 's_',
      separator: '__',
      maxLength: 32,
      idMaxLength: 12,
    },
    // 普通二维码 / 分享链接的兜底参数名（?t=<tenantId>&s=<storeCode>）
    query: { tenant: 't', store: 's' },
  },

  // 第 13 轮：账面（财务 + 老板）。用途键同时写入数据库，文字快照保证以后改名不改历史。
  ledger: {
    pageSize: 100,
    doubleTapMs: 350,
    collapseAtRpx: 80,
    expandAtRpx: 36,
    // **最早可查月份**下限（字符串比较，格式 'YYYY-MM'）—— 连续流水翻到这就停，不再请求。
    // 第 16 轮建立、第 18 轮沿用（滑到底"追加上一月"的那条链）。
    // ⚠️ 第 22 轮 B2：由 '2026-08' 放宽到 **'2026-01'**（真机反馈"已到最早可查月份"太早）——
    //    当年 1 月起；跨年后由 X 复核一次（本项目 2026 年上线，更早的月份不会有账）。
    earliestMonth: '2026-01',
    // 第 21 轮 B21-3：跨月"**跳过空月**"时，单次触发最多连取几个月（防连点、也防链路无底洞）。
    // 空月判定 = 该月 overview 的 income / expense / pendingCount **全 0**（按 overview 判，
    // 不按"当前筛选后的列表"判 —— 否则有账但被筛空的月份会被误跳）。
    emptyMonthWalkMax: 12,
    // 柱状图气泡：命中判定的**手指余量**（CSS 像素）—— 以月格中心算半径，取 max(8, 柱宽/2)。
    // ⚠️ 第 17 轮起年度页的**柱子命中**由 12 个透明命中层负责（只认 data-index），页面不用坐标命中；
    //    `hitBar` 与这个常量留给 `utils/ledger.js` 的用例继续守着（用例只增不减）。
    chartHitPadPx: 8,
    // 气泡的半宽（CSS 像素）：**饼图**气泡横向夹紧用（柱状图按百分比定位，不用它）
    chartTipHalfWidthPx: 92,
    // 第 17 轮：上下镜像单柱的柱宽（rpx —— 按 windowWidth/750 换算成 px，不写死 px）
    // ⚠️ 第 18 轮 B18-2：26rpx → **48rpx**（每格 62.5rpx，柱两侧各留 ≥14rpx，真机才看得清）
    chartBarRpx: 48,
    // 第 19 轮 B19-1：中线位置 —— 由 height/2 改成 **height × 这个比例**（整体下移）。
    // 效果：收入柱可用高度 = mid − 读数带 − 12（更大、更高），支出柱 = height − mid − 12（够放小额支出）。
    barMidRatio: 0.62,
    // 第 18 轮 B18-2：柱子高亮（点过的那一格）用"同色系深一档"的描边，不做整列灰底
    // 第 19 轮 B19-5：跟随主色提亮，描边仍比填充深一档
    chartIncomeActiveColor: '#2E7D32', // 收入柱描边（深绿）
    chartExpenseActiveColor: '#E65100', // 支出柱描边（深橙）
    chartMidLineColor: '#D9DDE3',      // 中线（浅灰 1px 横线）
    // 第 19 轮 B19-6④：柱状图的 3 档刻度与网格（画在 canvas 里，色值不写死在页面）
    chartAxisTextColor: '#8A9099',     // 刻度文字（32rpx 档）
    chartGridColor: '#EEF0F3',         // 网格线（极浅 1rpx）
    chartHaloColor: '#FFFFFF',         // 刻度字垫的白底（压在网格线上保证可读）
    // 第 19 轮 B19-6⑤：选中的柱 / 扇区往下引一条**竖直虚线**（只画在读数带以下，不碰柱子像素）
    chartGuideColor: '#B6BCC4',
    // 柱状图气泡：气泡自身高度（px，估算值）—— 只用来把气泡顶在"该格柱顶之上"并夹在画布内，
    // 不量 DOM（U-17 的坑）。
    chartTipHeightPx: 34,
    // **画布顶部"读数带"**（第 18 轮 U-19，px）：气泡固定待在这条带里，柱子 / 扇形**永远不许画进来**
    // —— 不然画布的绘制像素会把气泡盖掉（A 的真机截图：柱身正好穿过气泡中部）。
    // 约束：chartReadBandPx ≥ chartTipHeightPx + 4（气泡高 34 + 顶距 4），用例 P-116 会核。
    chartReadBandPx: 40,
    // 气泡在读数带里的固定顶距（px）——柱状与饼图两个气泡都用它（第 18 轮 U-19）
    chartTipTopPx: 4,
    // 第 18 轮 B18-1：连续流水的预取缓存有效期（只预取数据，过期就重取）
    streamPrefetchMs: 30000,
    // 第 19 轮 B19-4：判断"确实滚动过"的门槛（px）—— 刚进页面时 scrollTop≈0，不许触发上拉加载
    streamMovedPx: 8,
    // 第 19 轮 B19-3：表头切换的容差（px）—— 分隔行进到视口顶 ±4px 内就算"这一屏到它了"
    streamHeaderSlackPx: 4,
    // 第 19 轮微补丁 U-21：prepend 锚定时的"折叠翻转抑制窗"（ms）—— 这段窗口内的 scroll 事件
    // 一律不翻转 statsCollapsed（锚定是"先 −1 再 +1"两次 setData，会来 1~2 次事件；到点自动解禁）
    anchorAdjustMs: 600,
    // 饼图：半径 = min(画布宽, 画布高) * 这个比例（画图与命中判定共用同一套数学）
    // 第 18 轮 U-19：0.36 → **0.30**，圆心再下移 8px（`pieCyOffsetPx`）——
    // 保证"圆顶离画布顶 ≥ 读数带 40 + 8 = 48px"，扇形也就进不了读数带。
    pieRadiusRatio: 0.30,
    pieCyOffsetPx: 8,
    // 第 15 轮 Canvas 图表色；支出不用欠款专属红色，避免混淆业务语义。
    // ⚠️ 第 16 轮起这句只管**图表本身**：日卡 / 明细的支出字色见 THEME.ledgerExpenseText（红）。
    // ⚠️ 第 19 轮 B19-5：**整体提亮**（需求方"统计配色再亮一点"）；状态色 / 欠款红 / 文字色一律没动。
    chartIncomeColor: '#43A047',
    chartExpenseColor: '#F57C00',
    // 用途固定顺序的色板（加油 / 灶具 / 报销 / 其他 + 备用两色），顺序变了颜色就串了
    // 第 19 轮微补丁 U-22：第 3 色琥珀 `#F5A623` 压深成 **`#E89300`**
    // （实测 WCAG 对比度：白底 2.03 → 2.44、画布底 `#FBFCFD` **1.97 → 2.38**，都过 2.0 线）；
    // 只动这一个 hex，顺序与语义不变。
    chartPalette: ['#43A047', '#5B8FF9', '#E89300', '#9C8FD4', '#4DB6AC', '#FF8A65'],
    // 第 19 轮 B19-6①：圆环图内径 = 半径 × 这个比例；扇区之间留 1px 白缝
    chartDonutInnerRatio: 0.55,
    chartDonutGapPx: 1,
    // 第 19 轮 B19-6②：引线标签只标**前 2 名**（图上写字的唯一开口，别再放开更多）
    chartLeaderLabelCount: 2,
    categories: [
      { key: 'transport', text: '运输', icon: '运' },
      { key: 'purchase', text: '进货', icon: '进' },
      { key: 'fuel', text: '加油', icon: '油' },
      { key: 'loss', text: '损耗', icon: '损' },
      { key: 'reimbursement', text: '报销', icon: '报' },
      { key: 'travel', text: '差旅', icon: '差' },
      { key: 'stove', text: '灶具', icon: '灶' },
      { key: 'deposit', text: '押金', icon: '押' },
      { key: 'oil_barrel', text: '油桶', icon: '桶' },
      { key: 'other', text: '其他', icon: '其' },
    ],
  },

  // 申报单状态：与数据库 requests.status 一一对应，禁止在业务代码里写裸字符串
  // 口径来源：docs/05 A3-4（需求方 2026-09-27 定）——**只要四个状态**
  // 流转：pending 待接 → accepted 已接 → done 已完成；非终态都可以 → cancelled 已取消
  // done / cancelled 是终态，不可再改（状态机的强制在 oilRequest 云函数里）
  // ⚠️「预约时间」是**字段**（expect_at），不是状态 —— 2026-09-27 需求方特别强调过
  REQUEST_STATUS: {
    PENDING: 'pending',     // 待接
    ACCEPTED: 'accepted',   // 已接
    DONE: 'done',           // 已完成（记账后按 confirmed 显示 待确认 / 已确认）
    CANCELLED: 'cancelled', // 已取消（**客户自己撤单**）
    // 终止（第 6 轮）：**管理端强制中止**的终态。需求方 2026-09-29 把原来的"停单"改叫"终止"。
    TERMINATED: 'terminated',
  },

  // 订单列表的"派生状态视图"（第 6 轮）：不是库里的状态，而是 done + 确认状态 的两种看法。
  // 云函数 oilRequest.list 认这两个值（两个副本，K-14 守着）；页面的筛选按钮也从这里取。
  CONFIRM_VIEW: {
    PENDING_CONFIRM: 'pendingConfirm', // 待确认 = done 且 confirmed === false
    CONFIRMED: 'confirmed',            // 已确认 = done 且 confirmed !== false
  },

  // **订单卡的底色档键**，由云函数 `oilRequest` 逐条下发（`stateKey`），页面只拿它去查底色，
  // 不自己拼判据。第 12 轮建立、**第 13 轮改成"一档 = 一个状态"**（因为底色改成按状态一刀切了）：
  //   PENDING 待接（浅蓝）· ACCEPTED 进行中（深蓝）· PENDING_CONFIRM 待确认（黄）·
  //   CONFIRMED 已确认（绿）· CANCELLED 已取消（灰）· TERMINATED 终止（灰）
  // ⚠️ 第 12 轮那两个"派生档" DEBT / PLAIN **已取消**：欠款不再改底色，只改边条（`alertDebt` → 红条）。
  // ⚠️ PENDING_CONFIRM / CONFIRMED 与 CONFIRM_VIEW 的字面量相同，但**语义不同**（一个是筛选视图、
  //    一个是渲染档），所以另立一组、不合并；这也是**两份副本**（云函数独立打包读不到这里），
  //    一致性套件的 **K-18** 会对着核 —— 改一处漏一处就红。
  STATE_KEY: {
    PENDING: 'pending',
    ACCEPTED: 'accepted',
    PENDING_CONFIRM: 'pendingConfirm',
    CONFIRMED: 'confirmed',
    CANCELLED: 'cancelled',
    TERMINATED: 'terminated',
  },

  // 第 7 轮补的两个"派生状态视图"（订单页第二排的圈）—— 同样是**两个副本**，K-14 守着：
  //   inProgress = **只算 accepted（已接）**；all = 不筛（回到全部）
  // ⚠️ pending / done 不许混进"进行中"，见 tasks/round-7-b.md §一。
  STATUS_VIEW: {
    IN_PROGRESS: 'inProgress',
    ALL: 'all',
  },

  // 右下角圆形加号（FAB，第 6 轮 · 需求方"ui上放在右下的有个加号圆图标"）：
  // 位置 / 尺寸 / 配色都从这里取；点击 = 发起"手动记一笔"（§5.4）。
  // 普通用户不显示这个入口（隐藏 ≠ 权限，真正的拦截在云函数里）。
  FAB: {
    size: '104rpx',
    right: '32rpx',
    bottom: '180rpx',   // 在底部条（NAV.barHeight = 120rpx）之上，别被挡住
    plusSize: '60rpx',
    bg: '#7EDA84',      // 与 THEME.primary 同色（这里写死一次，页面不写）
    fg: '#FFFFFF',
  },

  // 申报单的输入上限（与云函数内保持一致）
  request: {
    amountMax: 10000, // 单次申报量上限（升）
    remarkMax: 100,   // 备注长度上限
  },

  // ===== 第 7 轮（订单页改版）：自定义编辑的输入上限 =====
  // ⚠️ **两份副本**：这里 + `cloudfunctions/oilRequest` 的
  //    C.MONEY_MAX / ITEMS_MAX / ITEM_LABEL_MAX / ITEM_VALUE_MAX。
  //    一致性套件的 **K-15** 会对着核 —— 改一处漏一处就红。
  order: {
    amountMax: 10000,   // 加油量上限（升）—— 第 10 轮：详情页"进行中"填写区可改 amount（K-16 守着两份副本）
    moneyMax: 1000000,  // 收款 / 欠款单值上限（元）
    itemsMax: 20,       // 自定义信息项最多几条
    itemLabelMax: 10,   // 每条信息项的名称上限
    itemValueMax: 50,   // 每条信息项的内容上限
  },

  // ===== 第 7 轮入库的图标（源：需求方 2026-09-29 给的「筛选 / 扳手 / 修改类型」）=====
  // 已改 ASCII 名放进 images/ui/（命名规则见 docs/10 §1.4，自检第 12 项会逐张核）。
  ICON: {
    filter: '/images/ui/filter.png',      // 第二排「时间 / 筛选」格
    tool: '/images/ui/tool.png',          // 自定义编辑（列表页提示条 / 详情页编辑态）
    editType: '/images/ui/edit-type.png', // 详情页「修改记录」标题
    // 第 8 轮：自定义导航栏的返回 / 刷新（需求方新给的深色图标，原样拷贝、未重编码）
    back: '/images/ui/back.png',
    refresh: '/images/ui/refresh.png',
    // 第 14 轮：账面排行 / 待确认视图切换，以及完整 / 折叠月份切换。
    switch: '/images/ui/switch.png',
    monthPrev: '/images/ui/month-prev.png',
    monthNext: '/images/ui/month-next.png',
    // 第 15 轮：账面排行标题左侧的年度图表入口（需求方原图，未重编码）。
    ledgerChart: '/images/ui/ledger-chart.png',
    // 第 24 轮：代理码入口（用户管理 / 记录页共用；需求方 2026-10-02 原图，未重编码）。
    qr: '/images/ui/qr.png',
  },

  // 收款方式（docs/05 Q-4 的保守默认：现金 / 转账 / 挂账）
  // ⚠️ 需求方只说了"由管理员在完成时记录"，没列枚举；真要改就改这里 + 云函数
  PAY_METHOD: {
    CASH: 'cash',         // 现金
    TRANSFER: 'transfer', // 转账
    CREDIT: 'credit',     // 挂账
  },

  // 记账（油量 / 收款 / 欠款）的输入上限，与云函数内保持一致
  record: {
    amountMax: 10000, // 单次加油量上限（升）
    moneyMax: 1000000, // 单次收款 / 欠款上限（元），防脏数据
  },

  // 欠款规则（docs/05 A3-6 + Q-1/Q-2/Q-3）
  //
  // ✅ Q-1 阈值：**需求方 2026-09-28 给定 = 2500 元**（已落地，不再是默认值）。
  // ✅ Q-2 限制什么：**需求方 2026-09-28 22:3x 定 —— 就按最保守那条**
  //   （blockNewRequests：禁止提交新申报；不影响看历史、不影响已接的单）
  // ✅ Q-3 谁解除：**两种** —— ① 欠款归零（`userList.settleDebt` 标记已结清）；
  //   ② 管理员"暂时解开"（`userList.unlockDebt`），到期自动恢复限制。
  //   给了准数**只改这一段 + 云函数那份副本**，逻辑不用动。
  debt: {
    reviewLimit: 1000,        // 累计欠款 > 该值（元）→ 提交前软提醒
    limit: 2500,             // 累计欠款 ≥ 该值（元）→ 触发限制【需求方定】
    blockNewRequests: true,  // 限制内容：禁止提交新申报
    // 第 4 轮：管理员"暂时解开"的天数。到期自动恢复限制（判定时比时间，不做定时任务）。
    // ⚠️ 这个数有**两份副本**（云函数读不到前端 config）：这里 + `userList` 的 `DEBT_UNLOCK_DAYS`；
    //    一致性套件的 **K-12** 会对着核 —— 改一处漏一处就红。
    unlockDays: 30,
  },

  // 用油提示相关
  oil: {
    // 剩余量低于该百分比时提示补油
    warnPercent: 20,
    // 同一用户两次提醒的最小间隔（小时），避免打扰
    remindCooldownHours: 24,
  },

  // 分页大小
  pageSize: 20,

  // 云函数返回码：前后端共用，避免各写各的
  CODE: {
    OK: 'OK',
    UNAUTHORIZED: 'UNAUTHORIZED', // 未登录 / 拿不到 openid
    FORBIDDEN: 'FORBIDDEN',       // 角色不够
    INVALID_PARAM: 'INVALID_PARAM', // 参数不合法
    NOT_FOUND: 'NOT_FOUND',
    CONFLICT: 'CONFLICT',         // 冲突，如排班时间重叠
    INTERNAL: 'INTERNAL',         // 服务端异常
  },
};

module.exports = CONFIG;
