"""Model-readable visual acceptance PDF: unchanged captures + visible semantic pages."""
from pathlib import Path
import hashlib
import json
import math
import re
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor, white
from pypdf import PdfReader
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / 'tmp/pdfs/jade-acceptance-t2-model'
OUT = ROOT / 'output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf'
M = json.loads((WORK / 'manifest.json').read_text(encoding='utf-8'))
PAGES = M['pages']
ART = (ROOT / 'docs/ui-redesign/art-direction.md').read_text(encoding='utf-8')
DEV = (ROOT / 'docs/ui-redesign/development-plan.md').read_text(encoding='utf-8')
assert len(PAGES) == 49 and M['version'] == 'JADE-1.0-T2'
assert hashlib.sha256(Path(M['source']).read_bytes()).hexdigest() == M['sourceSha256']
assert not M['errors'] and not M['requests']
assert all(p.get('semantics') and not p['overflow'] for p in PAGES)
FONT='JadeModelYaHei'
pdfmetrics.registerFont(TTFont(FONT, r'C:\Windows\Fonts\msyh.ttc', subfontIndex=0))
SYMBOL='JadeModelSymbols'
pdfmetrics.registerFont(TTFont(SYMBOL, r'C:\Windows\Fonts\seguisym.ttf'))
W, A4H, MARGIN = 595.276, 841.89, 36
JADE, INK, MUTED, LINE, CELADON = map(HexColor,['#173E32','#203129','#5D7066','#D7E2DA','#DFEBE4'])
SCALE=.75
FRONT=7
TOTAL=FRONT+2*len(PAGES)
OUT.parent.mkdir(parents=True,exist_ok=True)
c=canvas.Canvas(str(OUT),pagesize=(W,A4H),pageCompression=1)
c.setTitle('绿创墨玉绿视觉验收 - T2模型可读版')
c.setAuthor('绿创项目')
c.setSubject('49个设计场景；规范色号；功能入口；中文文字与图表数据；非生产验收证明')
geometry=[]

def text(x,y,value,size=10,color=INK):
    c.setFillColor(color)
    for run in re.split('(◉)',str(value)):
        font=SYMBOL if run=='◉' else FONT
        assert all(ord(ch) in pdfmetrics.getFont(font).face.charToGlyph for ch in run),('Missing glyph',run)
        c.setFont(font,size);c.drawString(x,y,run);x+=pdfmetrics.stringWidth(run,font,size)

def wrap(value,width,size=10):
    lines=[];line=''
    for ch in str(value):
        if ch=='\n': lines.append(line);line=''
        elif line and pdfmetrics.stringWidth(line+ch,FONT,size)>width: lines.append(line);line=ch
        else: line+=ch
    if line:lines.append(line)
    return lines

def para(x,y,value,width=W-72,size=10,leading=17,color=INK):
    for line in wrap(value,width,size):text(x,y,line,size,color);y-=leading
    return y

def rule(y,x=36,end=W-36):
    c.setStrokeColor(LINE);c.setLineWidth(.6);c.line(x,y,end,y)

def footer(n,label='设计预览 / 示例数据 / 待视觉验收'):
    rule(44);text(36,27,label,8,MUTED)
    c.setFillColor(MUTED);c.setFont(FONT,8);c.drawRightString(W-36,27,f'{n:03d} / {TOTAL}')

def start(title,key,height=A4H,subtitle=''):
    c.setPageSize((W,height));c.bookmarkPage(key);c.addOutlineEntry(title,key,0)
    c.setFillColor(JADE);c.rect(0,height-6,W,6,fill=1,stroke=0)
    text(36,height-42,title,18,JADE)
    if subtitle:para(36,height-63,subtitle,size=8.5,leading=13,color=MUTED)
    rule(height-89)

def body_sections(sections):
    ops=[]
    for title,body in sections:
        ops.append((title,12,22,JADE))
        for line in wrap(body,W-72,10):ops.append((line,10,17,INK))
        ops.append(('',10,13,INK))
    return ops

def draw_ops(ops,y):
    for line,size,leading,color in ops:text(36,y,line,size,color);y-=leading
    return y

def hexcolor(value):
    m=re.fullmatch(r'rgb\((\d+), (\d+), (\d+)\)',value)
    return '#'+''.join(f'{int(v):02X}' for v in m.groups()) if m else value

def ui_spec(p):
    ui=p['ui']
    if int(ui[-2:])<=9:
        match=re.search(r'### '+ui+r'\b[^\n]*\n(.*?)(?=\n### UI-|\n## ART-|\Z)',ART,re.S)
        return re.sub(r'\s+',' ',match.group(1).replace('**','').replace('`','')).strip()
    row=next(line for line in ART.splitlines() if line.startswith('| '+ui+' '))
    return '；'.join(x.strip().replace('`','') for x in row.split('|')[1:-1])

def mapped_route(p):
    ui=p['ui']
    rows=[line for line in DEV.splitlines() if line.startswith('| '+ui+' ') or line.startswith('| '+ui+' |')]
    return '；'.join(x.strip().replace('`','') for x in rows[0].split('|')[2:-1]) if rows else '见 DEV-02 对应 UI 编号。'

actions={
 'back':'回到来源页；无可用历史则回当前角色首项',
 'search':'按已填关键词筛选当前演示列表', 'rank-toggle':'展开/收起客户排行',
 'fuel-submit':'验证油量后进入进度；只演示提交，不创建真实订单',
 'cancel-request':'仅演示撤销自己的待接申报', 'register-save':'验证门店或姓名后进入本角色首页；不创建账号',
 'oil-save':'验证油量并显示示例保存反馈；不是商家订单',
 'scan':'模拟扫码填入 DEMO01，尚未绑定', 'resolve':'核对六位代理码并显示归属结果',
 'bind':'演示明确绑定/提交变更申请；无真实接口调用',
 'accept':'演示待接单变为已接单', 'finish':'验证油量、实收和欠款后回订单；只改变演示状态',
 'save-order':'演示保存订单修改，不写真实业务', 'new-note':'进入新建备忘 note-edit',
 'save-note':'校验正文/标题并回记录；仅本次预览内存保存',
 'confirm-ledger':'仅老板角色演示确认入账', 'save-ledger':'验证金额并显示演示反馈，不发起支付',
 'cancel-confirm':'关闭二次确认', 'commit-confirm':'演示二次确认；不修改真实业务/权限',
 'refresh':'刷新示意码面，不签发或修改代理码', 'save':'演示保存反馈'
}
def behavior(control):
    a=control['attrs'];tag=control['tag']
    if 'data-go' in a:return '跳转预览 '+a['data-go']+'（生产位置见 DEV-02，不直接等同路由）'
    if 'data-pick' in a:return '本页切换 '+a['data-pick']+' = '+a.get('data-value','')
    if 'data-series-toggle' in a:return '切换图表系列 '+a['data-series-toggle']+'；至少保留一条'
    if 'data-chart-hit' in a:return '点选横向日期位置，更新准确读数'
    if 'data-chart-date' in a:return '选择日期桶并更新图表读数'
    if 'data-note-pin' in a:return '编辑置顶复选状态；保存时应用'
    if 'data-field' in a:return '编辑本页草稿字段 '+a['data-field']+'；不直接写云端'
    if tag=='summary':return '展开/折叠同页内容'
    action=a.get('data-action','')
    if action.startswith('ask-'):return '打开风险操作二次确认：'+action[4:]+'；预览目前仅老板处理'
    return actions.get(action,'未建立行为说明；以预览事件处理器核对，不推断后台能力')

# 1. Cover and model-reading contract.
start('绿创墨玉绿 / 视觉验收稿','cover',subtitle='JADE-1.0-T2 · 模型可读版 · 2026-10-04')
y=A4H-132
sections=[
 ('版本与范围','采用当前 jade-selected-preview.html；品牌已恢复纯文字“绿创 · 代理名”，13px / 500，无色块。九主模板、十二角色主页面组合、十六类配套小页；按角色共44个场景，另加5个客户趋势状态，合计49组画面与说明。'),
 ('如何交给模型','请同时读取截图和紧随其后的结构化说明页。先按 UI 编号、角色、场景编号定位，再检查规范引用、HEX 色号、入口 E 编号和坐标。发现差异时写“页码 / UI / 入口或位置 / 实际 / 规范 / 影响”，不要自动改设计或业务规则。'),
 ('截图与文字的关系','每组第一页面是原预览的2倍清晰度PNG，所有界面以同一比例嵌入；第二页面包含真实DOM文字、控件值、功能入口、计算样式和准确示例图表数据。文字页可检索、可复制，不依赖模型猜图识字。长页请适合页宽查看。'),
 ('规范与实测分开','ART/DEV表示已确认的目标规范；“预览实测”只描述本次渲染。若两者冲突，列为待对齐，不以导出为由修改原画面。此文档没有签署通过，也不新增任务授权。'),
 ('尚未证明','没有本次独立C审、微信编译、云端行为或Android/iPhone真机证据。预览数据全部为示例，二维码不可扫描；成功反馈不代表云端保存。并未穷举加载、断网、失权、键盘、大字、长名称等生产状态。'),
]
y=draw_ops(body_sections(sections),y)
text(36,109,'源文件 SHA-256（核对版本用）',8,MUTED)
text(36,91,M['sourceSha256'],7.4,MUTED)
text(36,73,'导出未修改原预览、生产页面、真实数据或权限。',9,MUTED)
footer(1);c.showPage()

# 2-3. Visible hexadecimal palette, including usage restrictions.
palette=[
 ('品牌墨玉','#173E32','抬头/重点区；配白字。不可铺满长列表。'),
 ('主操作按下','#103027','主操作按下态；不是新的选中图标。'),
 ('主操作玉绿','#2D6A55','主按钮、选中导航、消费趋势；配白或浅底。'),
 ('页面底','#F1F5F2','长时间工作背景；配主/辅助文字。'),
 ('内容面','#FFFFFF','输入、列表、卡片；不是半透明弹层。'),
 ('青瓷辅助面','#DFEBE4','次级分组，配墨玉字；不放白色小字。'),
 ('主文字','#203129','浅底正文与数字；不用作深底正文。'),
 ('辅助文字','#5D7066','浅底时间、说明与未选中导航。'),
 ('深底辅助文字','#C3D6CA','墨玉抬头副标题；不用在白底。'),
 ('装饰分隔','#D7E2DA','轻分隔和网格；不能充当输入唯一边界。'),
 ('输入边界','#84988C','白底输入边线；不是小字颜色。'),
 ('暖金点缀','#B79A63','短线、小面积装饰；白底小字/满卡金边禁止。'),
 ('金色标签文字','#80612F','与 #F4ECDD 配对；不替换为浅金小字。'),
 ('金色标签底','#F4ECDD','与 #80612F 配对。'),
 ('待处理文字','#936321','待接单/待确认；必须同时有文字。'),
 ('待处理底','#FFF1D9','轻底；保持正文深色。'),
 ('信息蓝','#426B80','已接单、信息、人数新增线。'),
 ('信息浅底','#E9F1F5','信息提示/已接单轻底。'),
 ('常规支出','#896142','正常支出数值与图例，不使用欠款红替代。'),
 ('欠款/风险','#C5221F','欠款金额、局部警示，不覆盖订单状态。'),
 ('风险浅底','#FCEBEA','欠款/风险说明，不整卡通红。'),
 ('结束状态文字','#54665B','已取消/已终止，必须区分文字。'),
 ('结束状态底','#E9EDEB','浅灰绿标签/轻底。'),
]
for part,items in enumerate([palette[:12],palette[12:]]):
    start('色彩规范 '+str(part+1)+' / 2','palette-'+str(part),subtitle='规范来源：art-direction.md / ART-02；色号为 sRGB HEX，不是印刷专色。')
    y=A4H-120
    for name,color,usage in items:
        c.setFillColor(HexColor(color));c.setStrokeColor(LINE);c.roundRect(36,y-23,34,28,5,fill=1,stroke=1)
        text(83,y,name,11,JADE);text(244,y,color,10,MUTED)
        y=para(83,y-18,usage,W-119,9.5,15)-19
    if part==1:
        y-=10;y=para(36,y,'状态与欠款是两个维度：状态决定标签、浅底和边条；欠款仅追加红色金额或局部警示。任何状态均配文字，不能仅靠颜色。',size=11,leading=19)
    footer(part+2);c.showPage()

# 4. Typography, icons, forms and chart standards.
start('排版、组件与图表规范','layout',subtitle='ART-03 / ART-04 / ART-07；规范值不覆盖或悄悄改写当前截图。')
layout=[
 ('品牌固定值','纯文字“绿创 · 代理名”，原系统无衬线字体栈，13px、字重500；浅底墨玉字，深底白字。静态无点击，不拆字、不包底。'),
 ('双密度','用户：主要正文18-20px、主按钮约54px、热区至少48px；管理：正文15-16px、输入至少16px、主按钮48px、热区至少44px。金额右对齐、单位分层；不能缩小长名称来硬挤。'),
 ('尺寸与层级','间距4/8/12/16/20/24/32；主工作面圆角20、输入12、标签6-8。轻阴影只用于必要层级；无金属渐变/发光。焦点可见，禁用必须有原因。安全区只计一次。'),
 ('图标与功能入口','线性同系列、有文字标签。规范图标20-24px；当前预览一般18px，二维码48/120px。这里明确记录差异，不擅自放大。置顶图钉是状态标记，未置顶不显示；复选框负责编辑状态。二维码只是占位。'),
 ('唯一记账入口','财务账面/老板账单右下“＋记一笔”，52px高、右距16px、距底部导航上沿16px，另计安全区；日流水标题旁不重复。列表尾部留空间，小页/弹层隐藏。'),
 ('客户图表','人数为消费客户玉绿实线/圆点＋新增注册信息蓝虚线/方点；消费金额单线，单位元。月按日、年按月；过去空日0，未来null/未发生。提供点选准确读数与文字数据，禁止人数/金额混轴。'),
 ('统一状态检查','S0正常；S1加载；S2空数据；S3失败留值；S4失权不泄露；S5提交防重；S6禁用可读原因；S7返回保留上下文。静态样张没有覆盖的状态不标为已验。'),
]
draw_ops(body_sections(layout),A4H-120);footer(4);c.showPage()

# 5. Role navigation, functional boundaries, source disagreements.
start('角色导航与功能入口总表','navigation',subtitle='ART-05 / ART-06 / DEV-02 / DEV-03；预览 boss 对应生产 admin，不新增权限角色。')
nav_sections=[
 ('用户 user','加油 UI-01 → 提交申请/查看进度；进度 UI-02 → 申报详情 UI-12；了解我们 UI-03 → 内容留空；我的 UI-04 → 自用记录 UI-13、代理归属 UI-14、资料。'),
 ('工作人员 staff','订单 UI-05 → 订单详情 UI-15、编辑 UI-16、完成并记账 UI-17；记录 UI-06 → 写备忘/备忘编辑 UI-18、代理码 UI-19、查订单。私人备忘只限本人当前租户。'),
 ('财务 finance','账面 UI-07 → 记一笔 UI-21、账目详情 UI-20、待确认 UI-22；订单 UI-05 → 既有订单操作。无统计、客户排行或客户管理。财务可读待确认，不新增确认权。'),
 ('老板 admin','账单 UI-07 / 订单 UI-05 / 统计 UI-08 / 客户 UI-09。统计切金额/客户；排行进入对应客户详情 UI-23；详情进入管理 UI-25；归属审批 UI-24。'),
 ('进入和完善资料','进入 UI-10、完善资料 UI-11 是共用流程；预览按角色展示，不代表可以在生产中自行选择管理员身份。超级管理员后续建设、当前预留，不挂空白页面、不扩大跨租户权限。'),
 ('已知待对齐点，不能在导出时掩盖','规范已确认老板＋财务保留终止；当前预览 ask- 操作处理器仅接受 boss，财务终止演示未覆盖。正文、图标等规范区间与预览实测可能不同，以每组说明页记录为据，交需求方/X判断；本次不借导出修改原设计。'),
 ('统计口径','消费=有效已确认订单实收＋该笔原始欠款；回收不重复消费。实收500、欠款200 → 消费700；后续回收200，消费仍700。金额结余不是利润或银行余额。'),
]
draw_ops(body_sections(nav_sections),A4H-120);footer(5);c.showPage()

# 6-7. Paired scene index.
for part,group in enumerate([PAGES[:25],PAGES[25:]]):
    start('场景索引 '+str(part+1)+' / 2','index-'+str(part),subtitle='每组先看原图，再看文字说明；条目可点击，PDF书签也可定位。')
    y=A4H-119;offset=part*25
    for j,p in enumerate(group):
        i=offset+j;n=FRONT+1+2*i
        label=f"S{i+1:02d}  {p['ui']}  {p['roleName']} / {p['name']}"+((' / '+p['label']) if p.get('label') else '')
        text(36,y,label,9)
        c.setFont(FONT,9);c.drawRightString(W-36,y,f'{n} / {n+1}')
        c.linkRect('',f'visual-{i}',(36,y-5,W-36,y+12),relative=0,thickness=0)
        rule(y-10);y-=25
    footer(6+part);c.showPage()

for i,p in enumerate(PAGES):
    sem=p['semantics'];n=FRONT+1+2*i;sid=f'S{i+1:02d}'
    label=f"{sid} {p['ui']} {p['roleName']} / {p['name']}"+((' / '+p['label']) if p.get('label') else '')
    png=WORK/p['file']
    with Image.open(png) as image:pw,ph=image.size
    assert pw==780
    iw=p['width']*SCALE;ih=iw*ph/pw;h=max(A4H,math.ceil(100+ih+64))
    start(label,'visual-'+str(i),h,'原画面 · 未加标记、未改字体；完整文字、色号、入口表见下一页。')
    bottom=h-100-ih
    c.drawImage(str(png),36,bottom,width=iw,height=ih,mask='auto')
    sx=354;sw=W-sx-36;y=h-121
    text(sx,y,'本页视觉核对',11,JADE);y-=25
    for line in ['原图宽390 CSS px；2x PNG。','按0.75 pt / CSS px统一嵌入，不将长页面缩进A4。','规范：'+('ART-05 / '+p['ui'] if int(p['ui'][-2:])<=9 else 'ART-06 / '+p['ui']), '入口与样式记录：第'+str(n+1)+'页。','主底 #F1F5F2','墨玉 #173E32','操作 #2D6A55','欠款 #C5221F','示例数据，不执行真实业务。']:
        y=para(sx,y,line,sw,9,16,MUTED)-13
    text(sx,y-8,'结论：待需求方确认',10,JADE)
    for k in range(1,5):rule(y-18-k*24,sx,W-36)
    footer(n)
    geometry.append({'page':n,'kind':'visual','scene':sid,'file':p['file'],'width':W,'height':h,'imageWidth':iw,'imageHeight':ih,'imageBottom':bottom})
    c.showPage()

    # Each semantic sheet uses live, visible PDF text (not tiny hidden OCR text).
    state={k:sem['state'][k] for k in ['role','page','statsMode','customerMetric','customerPeriod','clientId','orderId'] if k in sem['state']}
    sections=[('场景与证据',f"场景 {sid}；角色 {p['roleName']}（预览 {p['role']} / 生产 {'admin' if p['role']=='boss' else p['role']}）；原图第{n}页。状态："+json.dumps(state,ensure_ascii=False)+'。控件坐标为原390px宽页面左上原点的 x,y,w,h，单位逻辑px；坐标不是PDF页坐标。'),
        ('适用规范（要求，不等于已实现）',ui_spec(p)),
        ('生产映射（计划，不等于预览已接通）',mapped_route(p)),
        ('画面文字（按DOM阅读顺序）',' / '.join(sem['visibleText'].splitlines()))]
    entries=[]
    for e in sem['controls']:
        states=[]
        if e['disabled']:states.append('禁用')
        if e['attrs'].get('aria-pressed') is not None:states.append('选中='+e['attrs']['aria-pressed'])
        if e['attrs'].get('aria-current'):states.append('当前页')
        if e['checked'] is not None:states.append('勾选='+str(e['checked']).lower())
        if e['open'] is not None:states.append('展开='+str(e['open']).lower())
        if e['tag'] in ['input','textarea','select']:states.append('值='+json.dumps(e['value'],ensure_ascii=False)+('；占位='+e['placeholder'] if e['placeholder'] else ''))
        attrs={k:v for k,v in e['attrs'].items() if k.startswith('data-')}
        entries.append(f"{e['id']}  {e['label']} [{e['tag']}]：{behavior(e)}。"+('状态：'+'；'.join(states)+'。' if states else '')+'坐标 '+','.join(map(str,e['rect']))+'；标识 '+json.dumps(attrs,ensure_ascii=False,separators=(',',':')))
    sections.append(('功能入口与表单（全量可见控件；不等于后台权限）','\n'.join(entries)))
    # Unique style groups avoid listing the same navigation style repeatedly.
    styles=[];seen=set()
    for t in sem['typography']:
        key=(t['className'],t['size'],t['weight'],t['color'],t['background'])
        if key in seen:continue
        seen.add(key)
        styles.append(f"{t['text'][:38]}：字号 {t['size']}，字重 {t['weight']}，行高 {t['lineHeight']}，前景 {hexcolor(t['color'])}，背景 {hexcolor(t['background'])}；类 {t['className'] or '(原生输入)'}")
    sections.append(('预览实测字号与色号（不自动改成规范区间）','\n'.join(styles)))
    cols=[]
    for raw,count in sorted(sem['colors'].items(),key=lambda kv:-kv[1]):
        code=hexcolor(raw)
        if code.startswith('#') or raw.startswith('rgba'):cols.append(code)
    sections.append(('本页计算样式色值集合',' / '.join(dict.fromkeys(cols))+'。包括继承的文字/边线/背景及SVG；出现次数不等于画面面积，透明色依底层合成。'))
    if sem['chart']:
        chart=sem['chart'];series=chart['series'];lines=['日期 | '+' | '.join(s['name']+'('+s['unit']+')' for s in series)+' | 时间状态']
        for d in chart['data']:
            lines.append(d['label']+' | '+' | '.join('未发生' if d[s['key']] is None else str(d[s['key']]) for s in series)+' | '+('未来' if not d['occurred'] else '截至9月28日' if d['partial'] else '已发生'))
        sections.append(('折线准确数据（来自同一预览状态；全部示例）','\n'.join(lines)))
    if sem['chartDescriptions']:sections.append(('图表辅助描述','\n'.join(sem['chartDescriptions'])))
    if p['id']=='stats' and not sem['chart']:
        sections.append(('金额图原示例数据（单位万元，按源 trend 函数）','月份 4 / 5 / 6 / 7 / 8 / 9；收入 6.3 / 8.5 / 8 / 10.2 / 11.9 / 12.86；支出 2.8 / 3.2 / 3 / 3.6 / 3.9 / 4.218。收入构成金额见画面文字；不新增图形。'))
    sections.append(('验收提示','先比较上一页原图与本页要求。纯文字品牌、角色密度、状态与欠款分离、财务无分析、FAB唯一、图表单位分别检查；未出现的状态或控件不推断为已实现。作者导出自检不是独立C审。'))
    ops=body_sections(sections);height=max(A4H,math.ceil(120+sum(op[2] for op in ops)+56))
    start(label+' / 说明','semantic-'+str(i),height,'中文文字层 · 规范 / 色号 / 功能入口 / 状态 / 准确图表数据')
    last_y=draw_ops(ops,height-117)
    assert last_y>=50
    footer(n+1,'结构化文字说明 / 预览实测与目标规范分列')
    geometry.append({'page':n+1,'kind':'semantic','scene':sid,'width':W,'height':height,'controlCount':len(sem['controls'])})
    c.showPage()
c.save()
reader=PdfReader(str(OUT));assert len(reader.pages)==TOTAL
texts=[p.extract_text() or '' for p in reader.pages]
for i,p in enumerate(PAGES):
    assert p['ui'] in texts[FRONT+i*2] and p['ui'] in texts[FRONT+i*2+1]
    assert all(e['id'] in texts[FRONT+i*2+1] for e in p['semantics']['controls'])
assert '#173E32' in texts[1] and '#C5221F' in texts[2]
assert '今天需要多少油' in texts[FRONT+1]
report={'result':'PASS','pages':TOTAL,'scenes':49,'sourceSha256':M['sourceSha256'],'sourceUnchanged':hashlib.sha256(Path(M['source']).read_bytes()).hexdigest()==M['sourceSha256'],'pdfSha256':hashlib.sha256(OUT.read_bytes()).hexdigest(),'bytes':OUT.stat().st_size,'geometry':geometry,'controls':sum(len(p['semantics']['controls']) for p in PAGES),'notChecked':['独立C审','微信编译','云端真实行为','Android/iPhone真机']}
(WORK/'pdf-check.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k!='geometry'},ensure_ascii=False))
