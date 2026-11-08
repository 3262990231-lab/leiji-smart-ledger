"""Build a visual acceptance PDF from the exact, offline-rendered JADE preview.

No UI is redrawn. Original 2x PNGs are embedded losslessly at one common scale.
Long views receive longer PDF pages instead of shrinking UI text or clipping it.
"""
from pathlib import Path
import hashlib
import json
import math

from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from pypdf import PdfReader
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / 'tmp' / 'pdfs' / 'jade-acceptance-t2'
OUTPUT = ROOT / 'output' / 'pdf' / 'luchuang-jade-visual-acceptance-t2.pdf'
MANIFEST = json.loads((WORK / 'manifest.json').read_text(encoding='utf-8'))
PAGES = MANIFEST['pages']
assert len(PAGES) == 49
assert MANIFEST['version'] == 'JADE-1.0-T2', 'Do not rebuild from historical captures'
assert not MANIFEST['requests'] and not MANIFEST['errors']
assert all(not p['overflow'] and not p['unresolvedIcons'] for p in PAGES)

FONT = 'JadeAcceptanceYaHei'
pdfmetrics.registerFont(TTFont(FONT, r'C:\Windows\Fonts\msyh.ttc', subfontIndex=0))
W, MIN_H = 595.276, 841.89
SCALE = .75  # 96 CSS px = 72 PDF points, fixed across every UI view.
JADE, INK, MUTED, LINE, SOFT = map(HexColor, ['#173E32','#203129','#5D7066','#D7E2DA','#DFEBE4'])
OUTPUT.parent.mkdir(parents=True, exist_ok=True)
c = canvas.Canvas(str(OUTPUT), pagesize=(W, MIN_H), pageCompression=1)
c.setTitle('绿创墨玉绿 - 视觉验收稿 - JADE-1.0-T2')
c.setAuthor('绿创项目')
c.setSubject('原纯文字品牌恢复，保持原字体13px；49个场景；设计样张，不代表产品或真机验收')


def text(x, y, value, size=10, color=INK):
    c.setFillColor(color)
    c.setFont(FONT, size)
    c.drawString(x, y, str(value))


def wrap(value, width, size):
    lines, line = [], ''
    for ch in value:
        if ch == '\n':
            lines.append(line)
            line = ''
        elif pdfmetrics.stringWidth(line + ch, FONT, size) > width and line:
            lines.append(line)
            line = ch
        else:
            line += ch
    if line:
        lines.append(line)
    return lines


def para(x, y, value, width, size=10, leading=17, color=INK):
    for line in wrap(value, width, size):
        text(x, y, line, size, color)
        y -= leading
    return y


def rule(y, start=36, end=W-36):
    c.setStrokeColor(LINE)
    c.setLineWidth(.6)
    c.line(start, y, end, y)


def footer(number, height, label='视觉验收样张 · 示例数据 · 未签署验收'):
    rule(46)
    text(36, 28, label, 8.5, MUTED)
    c.setFont(FONT, 8.5)
    c.drawRightString(W-36, 28, f'{number:02d} / 52')


def checks_for(p):
    result = ['纯文字“绿创 · 代理名”，原字体13px/500；无底形或独立图标。'] if p['section'] == '主界面' or p['id'] == 'enter' else ['返回栏与原有小页结构一致。']
    hints = {
        'fuel':['用户端大字与主提交动作不变。','加油是申请，不含在线支付。'],
        'progress':['当前申请和历史分开。','状态有文字，不只靠颜色。'],
        'about':['内容有意留空，不编造宣传或资质。'],
        'mine':['提醒与记录动作前置。','用户字号与原选定方案一致。'],
        'orders':['订单条目保持紧凑；状态色与欠款红分开。','不同角色的动作不混用。'],
        'notes':['顶部工作工具、代理码、下方私人备忘。','示意码不是真实可扫码内容。'],
        'ledger':['“＋记一笔”仅右下一个入口。','末条流水无遮挡；无客户分析。'],
        'stats':['金额统计与客户统计分开。','人数与金额不能混用纵轴。','折线读数、图例与排行对应。'],
        'clients':['列表按身份区分，不把同名客户合并。','管理入口与详情分层。'],
        'client-detail':['消费折线与笔数、加油量、当前欠款分层。','期间消费不等于当前欠款。'],
        'note-edit':['保存提示不冒充云端已保存。','正文必填，标题与正文限制明确。'],
        'agent-code':['这里只是示意码，不作实际扫码验收。'],
        'ledger-add':['保持既有记账流程与权限。'],
        'pending':['待确认状态明确，不冒充已入账。'],
        'manage':['风险动作保留二次确认。'],
    }
    result += hints.get(p['id'], ['字段顺序、主按钮与原方案一致。','失败与返回行为需在交互预览/生产测试中另验。'])
    if p['role'] == 'finance':
        result += ['财务不展示分析、客户排行或客户管理。']
    return result


# Cover. Document typography is independent of the captured product typography.
c.bookmarkPage('cover')
c.addOutlineEntry('封面与验收边界', 'cover', 0)
c.setFillColor(JADE)
c.rect(0, MIN_H-13, W, 13, fill=1, stroke=0)
text(36, MIN_H-65, '绿创 / 墨玉绿', 14, JADE)
text(36, MIN_H-121, '界面视觉验收稿', 30, JADE)
text(36, MIN_H-155, 'JADE-1.0-T2  |  2026-10-04', 11, MUTED)
rule(MIN_H-180)
y = MIN_H-216
y = para(36, y, '本次恢复原来的纯文字品牌“绿创 · 代理名”，不拆字、不包底、不加图标。原字体13px/500、其他文字层级及交互不变。', W-72, 12, 22)
y -= 22
for heading, body in [
    ('收录范围', '九个主模板、十二个角色主页面组合，配套小页共四十四个角色场景；另列五个客户折线状态。共49张界面、52页PDF。'),
    ('阅读方式', '建议“适合页宽”阅览。每张界面按同一比例放置：390 CSS px对应292.5 PDF pt。长界面使用长页完整呈现，不缩小字体塞进A4，也不截掉底部。'),
    ('验收边界', '这是一份待视觉验收的设计样张，不是验收通过证明。页面中的客户、金额、二维码均为演示；生产代码、云函数和真实权限未改。'),
    ('检查记录', '离线渲染49个场景，无网络请求、无脚本报错；品牌计算字号13px/500、水平边界和账面悬浮入口检查通过。未做独立C审、微信编译或Android/iPhone真机验收。'),
]:
    text(36, y, heading, 12, JADE)
    y = para(36, y-23, body, W-72, 10, 18) - 24
text(36, 92, '本版源文件 SHA-256', 8, MUTED)
text(36, 74, MANIFEST['sourceSha256'], 7.3, MUTED)
footer(1, MIN_H)
c.showPage()

# Linked index: one entry per actual scene, with page numbers and bookmarks.
for part, group in enumerate([PAGES[:25], PAGES[25:]]):
    c.setPageSize((W, MIN_H))
    text(36, MIN_H-48, f'界面索引 {part+1} / 2', 21, JADE)
    text(36, MIN_H-73, '点击条目或使用PDF书签跳转；同一小页按角色分别列出。', 9, MUTED)
    y = MIN_H-111
    offset = 0 if part == 0 else 25
    for j, p in enumerate(group):
        n = offset+j
        label = f"{p['ui']}  {p['roleName']} / {p['name']}"
        if p.get('label'):
            label += f" / {p['label']}"
        text(36, y, label, 9.5)
        c.setFont(FONT,9.5)
        c.drawRightString(W-36, y, str(n+4))
        c.linkRect('',f'scene-{n}',(36,y-6,W-36,y+14),relative=0,thickness=0)
        rule(y-10)
        y -= 25
    footer(part+2, MIN_H)
    c.showPage()

page_geometry = []
for i, p in enumerate(PAGES):
    png = WORK / p['file']
    with Image.open(png) as img:
        pxw, pxh = img.size
    assert pxw == 780, (p['file'],pxw)
    image_w = p['width'] * SCALE
    image_h = image_w * pxh / pxw
    height = max(MIN_H, math.ceil(100 + image_h + 64))
    c.setPageSize((W,height))
    c.bookmarkPage(f'scene-{i}')
    label = f"{p['ui']} {p['roleName']} / {p['name']}"
    if p.get('label'):
        label += ' / '+p['label']
    c.addOutlineEntry(label,f'scene-{i}',0)
    text(36,height-35,p['section'],9,MUTED)
    text(36,height-62,label,16,JADE)
    rule(height-78)
    bottom = height-100-image_h
    c.drawImage(str(png),36,bottom,width=image_w,height=image_h,mask='auto')
    x, y, width = 355, height-114, W-391
    text(x,y,'本页核对',12,JADE)
    y -= 28
    for check in checks_for(p):
        c.setStrokeColor(MUTED)
        c.setLineWidth(.6)
        c.rect(x,y-1,7,7,stroke=1,fill=0)
        y=para(x+17,y,check,width-17,9.5,17,MUTED)-16
    y -= 10
    text(x,y,'验收意见',10,JADE)
    for k in range(1,5):
        rule(y-k*27,x,x+width)
    y -= 146
    text(x,y,'结论：待需求方确认',9,MUTED)
    text(x,y-23,'本页不含真实业务执行',8.5,MUTED)
    text(x,y-54,'界面宽度 390 CSS px',8,MUTED)
    text(x,y-72,'所有页统一显示比例',8,MUTED)
    footer(i+4,height)
    assert bottom >= 64-1, (p['file'],bottom)
    page_geometry.append({'pdfPage':i+4,'scene':p['file'],'widthPt':W,'heightPt':height,'imageBottomPt':bottom,'imageWidthPt':image_w,'imageHeightPt':image_h})
    c.showPage()
c.save()

reader=PdfReader(str(OUTPUT))
assert len(reader.pages)==52
texts=[p.extract_text() or '' for p in reader.pages]
assert '界面视觉验收稿' in texts[0]
for i,p in enumerate(PAGES):
    assert p['name'] in texts[i+3], (i,p['name'])
    assert '待需求方确认' in texts[i+3]
    assert abs(float(reader.pages[i+3].mediabox.width)-W)<.01
assert len(reader.outline)==50
report={'result':'PASS','pages':len(reader.pages),'scenes':len(PAGES),'scalePtPerCssPx':SCALE,'bytes':OUTPUT.stat().st_size,'sha256':hashlib.sha256(OUTPUT.read_bytes()).hexdigest(),'sourceSha256':MANIFEST['sourceSha256'],'pageGeometry':page_geometry,'notChecked':['independent review','WeChat compilation','Android/iPhone devices','real cloud behavior']}
(WORK/'pdf-check.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k!='pageGeometry'},ensure_ascii=False))
