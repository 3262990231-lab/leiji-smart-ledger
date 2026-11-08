"""Read back every PDF page; prepare small, labelled contact sheets for visual QA."""
from pathlib import Path
import json
import math
import pdfplumber
from pypdf import PdfReader
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[1]
WORK=ROOT/'tmp/pdfs/jade-acceptance-t2'
PDF=ROOT/'output/pdf/luchuang-jade-visual-acceptance-t2.pdf'
renders=sorted(WORK.glob('pdf-page-*.png'))
assert len(renders)==52, len(renders)
checks=[]
manifest=json.loads((WORK/'manifest.json').read_text(encoding='utf-8'))
reader=PdfReader(str(PDF))
with pdfplumber.open(PDF) as pdf:
    assert len(pdf.pages)==52
    for index,page in enumerate(pdf.pages):
        words=page.extract_words()
        outside=[w['text'] for w in words if w['x0']<0 or w['x1']>page.width+.1 or w['top']<0 or w['bottom']>page.height+.1]
        assert not outside, (index+1,outside)
        image=page.images[0] if index>=3 else None
        if image:
            assert len(page.images)==1
            assert abs(image['width']-292.5)<.1
            assert image['bottom']<page.height-46
            overlapping=[w['text'] for w in words if w['x0']<image['x1'] and w['x1']>image['x0'] and w['top']<image['bottom'] and w['bottom']>image['top']]
            assert not overlapping,(index+1,overlapping)
            embedded=reader.pages[index].images[0].image.convert('RGB')
            original=Image.open(WORK/manifest['pages'][index-3]['file']).convert('RGB')
            assert embedded.size==original.size
            assert embedded.tobytes()==original.tobytes(), ('Lossless embedding mismatch',index+1)
        checks.append({'page':index+1,'textWithinPage':True,'imageCount':len(page.images),'uiWidthPt':image['width'] if image else None,'imageNotOverlaid':True})
font=ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc',20)
for batch in range(math.ceil(len(renders)/9)):
    sheet=Image.new('RGB',(1200,2100),'#e5eae7')
    draw=ImageDraw.Draw(sheet)
    for slot,filename in enumerate(renders[batch*9:batch*9+9]):
        image=Image.open(filename).convert('RGB')
        image.thumbnail((376,652),Image.Resampling.LANCZOS)
        x=(slot%3)*400+(400-image.width)//2
        y=(slot//3)*700+37
        sheet.paste(image,(x,y))
        draw.text(((slot%3)*400+12,(slot//3)*700+7),f'PDF {batch*9+slot+1:02d}',font=font,fill='#173e32')
    sheet.save(WORK/f'qa-contact-{batch+1}.png')
# Lossless crops from final PDF renders for targeted typography/chart checks.
for filename,box,target in [
    ('pdf-page-04.png',(20,80,450,480),'qa-final-fuel-header.png'),
    ('pdf-page-48.png',(20,520,465,1340),'qa-final-customer-chart.png'),
    ('pdf-page-10.png',(20,870,465,1230),'qa-final-ledger-bottom.png'),
]:
    image=Image.open(WORK/filename)
    box=(box[0],box[1],min(box[2],image.width),min(box[3],image.height))
    image.crop(box).save(WORK/target)
report={'result':'PASS','pdfPages':52,'renderedPages':52,'contactSheets':6,'losslessUiImages':49,'checks':checks}
(WORK/'pdf-layout-check.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k!='checks'},ensure_ascii=False))
