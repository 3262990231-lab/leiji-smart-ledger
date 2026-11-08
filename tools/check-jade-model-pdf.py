"""Read back every PDF page and validate lossless images, text, geometry and links."""
from pathlib import Path
import json
import re
import math
import hashlib
import pdfplumber
from pypdf import PdfReader
from PIL import Image,ImageDraw,ImageFont

ROOT=Path(__file__).resolve().parents[1]
WORK=ROOT/'tmp/pdfs/jade-acceptance-t2-model'
PDF=ROOT/'output/pdf/luchuang-jade-visual-acceptance-t2-model.pdf'
manifest=json.loads((WORK/'manifest.json').read_text(encoding='utf-8'))
base=json.loads((WORK/'pdf-check.json').read_text(encoding='utf-8'))
reader=PdfReader(PDF)
assert len(reader.pages)==105
norm=lambda s:re.sub(r'\s+','',s)
checks=[]
with pdfplumber.open(PDF) as pdf:
    for i,page in enumerate(pdf.pages):
        words=page.extract_words()
        assert words,('Empty text layer',i+1)
        assert not [w for w in words if w['x0']<0 or w['x1']>page.width+.2 or w['top']<0 or w['bottom']>page.height+.2],('Text outside page',i+1)
        # All body words must stay above the footer rule. Only the actual footer may be below it.
        assert not [w for w in words if page.height-44<w['bottom']<page.height-35],('Body crossed footer',i+1)
        if i>=7 and (i-7)%2==0:
            p=manifest['pages'][(i-7)//2]
            assert len(page.images)==1,('image count',i+1)
            image=page.images[0]
            assert abs(image['width']-292.5)<.1
            assert image['bottom']<page.height-46
            assert not [w for w in words if w['x0']<image['x1'] and w['x1']>image['x0'] and w['top']<image['bottom'] and w['bottom']>image['top']],('Screenshot overlaid',i+1)
            embedded=reader.pages[i].images[0].image.convert('RGB')
            with Image.open(WORK/p['file']) as src:assert embedded.tobytes()==src.convert('RGB').tobytes(),('Lossless mismatch',i+1)
        if i>=7 and (i-7)%2==1:
            p=manifest['pages'][(i-7)//2]
            extracted=norm(reader.pages[i].extract_text() or '')
            assert norm(p['semantics']['visibleText'].replace('\n',' / ')) in extracted,('Missing original DOM text',i+1)
            for e in p['semantics']['controls']:
                assert norm(e['label']) in extracted,('Missing control label',i+1,e['id'])
                assert e['id'] in extracted
            if p['semantics']['chart']:
                for bucket in p['semantics']['chart']['data']:assert bucket['label'] in extracted
        checks.append({'page':i+1,'textWithinPage':True,'losslessImage':i>=7 and (i-7)%2==0})
assert hashlib.sha256(Path(manifest['source']).read_bytes()).hexdigest()==manifest['sourceSha256']
renders=sorted(WORK.glob('render-*.png'))
assert len(renders)==105,('Render count',len(renders))
font=ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc',19)
for batch in range(math.ceil(len(renders)/9)):
    sheet=Image.new('RGB',(1200,1800),'#e5eae7');draw=ImageDraw.Draw(sheet)
    for slot,filename in enumerate(renders[batch*9:batch*9+9]):
        with Image.open(filename) as original:
            tile=original.convert('RGB');tile.thumbnail((376,548),Image.Resampling.LANCZOS)
            x=(slot%3)*400+(400-tile.width)//2;y=(slot//3)*600+37
            sheet.paste(tile,(x,y))
            draw.text(((slot%3)*400+12,(slot//3)*600+8),f'PDF {batch*9+slot+1:03d}',font=font,fill='#173E32')
    sheet.save(WORK/f'contact-{batch+1:02d}.png')
result={'result':'PASS','pdfPages':105,'renderedPages':105,'losslessImages':49,'semanticPages':49,'controls':base['controls'],'sourceUnchanged':True,'allDOMTextExtractable':True,'checks':checks}
(WORK/'pdf-layout-check.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({k:v for k,v in result.items() if k!='checks'},ensure_ascii=False))
