/* 独立预览图标素材导出器；不写生产文件或原预览。 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');
const deps = 'C:/Users/180423/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules';
const lucide = require(deps + '/lucide');
const sharp = require(deps + '/sharp');
const source = 'C:/Users/180423/.codex/visualizations/2026/10/03/01a1023f-9d28-7051-97fd-ab198e3d4699/jade-selected-preview.html';
const dest = path.resolve(__dirname, '../output/jade-icon-library');
const original = fs.readFileSync(source);
const html = original.toString('utf8');
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const esc = s => String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const definitions = [
 ['fuel','加油','导航','用户加油主导航'],
 ['clipboard-list','进度 / 订单','导航、操作','用户进度；工作人员、财务、老板订单；工作记录中的查订单'],
 ['sprout','了解我们','导航','用户了解我们主导航'],
 ['user-round','我的','导航','用户我的主导航'],
 ['notebook-pen','工作记录','导航','工作人员记录主导航'],
 ['book-open','账面 / 账单','导航','财务账面、老板账单主导航'],
 ['chart-no-axes-combined','统计','导航','老板统计主导航'],
 ['users-round','客户','导航','老板客户主导航'],
 ['search','搜索','操作','搜索按钮；点击行为由外层按钮实现'],
 ['chevron-left','返回','操作','配套小页返回按钮'],
 ['chevron-right','进入详情','行内装饰','可点击列表行、文字链接、客户排行；不单独建立点击热区'],
 ['plus','写备忘','操作','写备忘按钮；不是账面的全角文字 ＋'],
 ['pin','置顶标记','静态','置顶备忘行内标记；无独立点击事件。未置顶不显示此图标，不是灰色图钉'],
 ['qr-code','二维码示意','静态','工作人员工作工具及代理码页；不可扫描，不代表实际业务码']
];
const names = [...new Set([...html.matchAll(/(?:icon\('([^']+)'\)|icon:'([^']+)')/g)].map(m=>m[1]||m[2]))].sort();
assert.deepStrictEqual(names, definitions.map(d=>d[0]).sort(), '预览图标清单变化：须人工补充用途');
const colors = {default:'#203129', inactive:'#5D7066', active:'#2D6A55', inverse:'#FFFFFF', brand:'#173E32'};
const colorNames = {default:'正文', inactive:'未选中', active:'选中', inverse:'深底反白', brand:'墨玉'};
function write(file, content) { const p=path.join(dest,file); fs.mkdirSync(path.dirname(p),{recursive:true}); fs.writeFileSync(p,content); }
function nodes(name) { const key=name.replace(/(^|-)([a-z])/g,(_,a,b)=>b.toUpperCase()); assert(lucide.icons[key],name); return lucide.icons[key].map(([tag,attrs])=>`<${tag} ${Object.entries(attrs).map(([k,v])=>`${k}="${esc(v)}"`).join(' ')}/>`).join(''); }
function svg(name,color='currentColor') { return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${nodes(name)}</svg>\n`; }
const manifest = {version:'1.0.0', source, sourceSha256:hash(original), renderer:'Lucide 1.8.0（本机离线验收使用版本；会话宿主版本未核定）', colors, icons:[]};
async function main() {
 let pngCount=0;
 for(const [name,label,category,usage] of definitions) {
  write(`svg/current-color/${name}.svg`,svg(name));
  const sizes=name==='qr-code'?[24,48,96,120,240]:[24,48,96];
  for(const [variant,color] of Object.entries(colors)) {
   write(`svg/${variant}/${name}.svg`,svg(name,color));
   for(const size of sizes) {const file=`png/${variant}/${size}/${name}.png`; write(file,await sharp(Buffer.from(svg(name,color))).resize(size,size).png().toBuffer()); const m=await sharp(path.join(dest,file)).metadata(); assert(m.width===size&&m.height===size&&m.hasAlpha,file); pngCount++;}
  }
  manifest.icons.push({name,label,category,usage,viewBox:'0 0 24 24',strokeWidth:2,previewLogicalPx:name==='qr-code'?[48,120]:[18],pngPixels:sizes,sourceLines:html.split(/\r?\n/).flatMap((s,i)=>s.includes(`'${name}'`)?[i+1]:[]),svg:`svg/current-color/${name}.svg`});
 }
 write('sprite.svg',`<svg xmlns="http://www.w3.org/2000/svg"><!-- Lucide: see LICENSE-lucide.txt -->${definitions.map(([name])=>`<symbol id="lc-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${nodes(name)}</symbol>`).join('')}</svg>`);
 write('LICENSE-lucide.txt',fs.readFileSync(deps+'/lucide/LICENSE'));
 write('icons.json',JSON.stringify(manifest,null,2)+'\n');
 const cards=definitions.map(([name,label,category,usage])=>`<article data-search="${esc([name,label,category,usage].join(' '))}" data-category="${category}"><div class="samples">${Object.keys(colors).map(v=>`<div class="sample ${v==='inverse'?'dark':''}"><img src="svg/${v}/${name}.svg" alt="" width="28" height="28"><small>${colorNames[v]}</small></div>`).join('')}</div><h2>${label}</h2><code>${name}</code><p>${usage}</p><footer><span>${category}</span><a download href="svg/current-color/${name}.svg">SVG</a><a download href="png/active/96/${name}.png">PNG</a></footer></article>`).join('');
 write('index.html',`<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>绿创 · 预览图标库</title><style>
*{box-sizing:border-box}body{margin:0;background:#F1F5F2;color:#203129;font-family:system-ui,"Microsoft YaHei",sans-serif}header{background:#173E32;color:white;padding:36px max(24px,calc((100vw - 1180px)/2))}header small{font-size:13px;font-weight:500}h1{font-size:30px;margin:20px 0 12px}header p{color:#DFEBE4;line-height:1.7;max-width:850px}main{max-width:1228px;margin:auto;padding:24px}a{color:#2D6A55}nav{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:22px}input,select,button{font:inherit;color:inherit;min-height:44px;border:1px solid #84988C;border-radius:8px;padding:8px 12px;background:white}input[type=search]{flex:1;min-width:200px}button{cursor:pointer}button:focus-visible,a:focus-visible{outline:3px solid #426B80;outline-offset:3px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:16px}article,section{background:white;border:1px solid #D7E2DA;border-radius:16px;padding:22px}h2{font-size:19px;margin:20px 0 8px}article p{font-size:14px;line-height:1.7;min-height:48px;color:#5D7066}.samples{display:flex;gap:4px;justify-content:space-between}.sample{display:flex;flex-direction:column;align-items:center;gap:12px;padding:10px 4px;flex:1;border-radius:8px}.sample small{font-size:11px;white-space:nowrap;color:#5D7066}.dark{background:#173E32}.dark small{color:#DFEBE4}footer{display:flex;gap:16px;align-items:center;border-top:1px solid #D7E2DA;padding-top:14px;font-size:13px}footer span{flex:1;color:#5D7066}section{margin-top:24px}section p,li{line-height:1.8;font-size:14px}code{font-size:13px;color:#5D7066}.demos{display:flex;gap:24px;align-items:center;flex-wrap:wrap;margin:20px 0}.demos label{display:flex;align-items:center;gap:8px}.demos input[type=checkbox]{width:19px;height:19px;min-height:0;accent-color:#2D6A55;padding:0}.pin-demo{display:flex;align-items:center;gap:8px}.gold{display:inline-block;width:25px;height:3px;background:#B79A63;border-radius:3px}.navline{display:inline-block;width:14px;height:3px;background:#2D6A55;border-radius:3px}.dot{display:inline-block;width:8px;height:8px;border-radius:3px;background:#2D6A55}.expense{background:#896142}.timeline{display:inline-block;width:9px;height:9px;border-radius:50%;background:#2D6A55}.line{display:inline-block;width:18px;height:0;border-top:3px solid #2D6A55}.dashed{border-color:#426B80;border-top-style:dashed}.fab{border:0;border-radius:26px;background:#2D6A55;color:white;height:52px;padding:0 20px}.fab:active{background:#173E32}#count{color:#5D7066;font-size:14px}#feedback{min-height:24px;color:#2D6A55}[hidden]{display:none!important}@media(max-width:420px){main{padding:12px}.grid{grid-template-columns:1fr}article{padding:16px}}
</style><header><small>绿创 · 图标资源</small><h1>预览图标库</h1><p>14 种原有线性图标 · 选中 / 未选中 / 反白等五种配色 · SVG 与透明 PNG。独立素材库，不修改原页面、字号或功能。</p></header><main><nav><input type="search" id="search" aria-label="搜索图标" placeholder="搜索：二维码、置顶、订单…"><select id="category" aria-label="用途筛选"><option value="">全部用途</option><option>导航</option><option>操作</option><option>行内装饰</option><option>静态</option></select><a href="README.md">使用说明</a><a href="icons.json">用途清单</a></nav><p id="count">14 / 14 种图标</p><div class="grid">${cards}</div>
<section><h2>点击与未点击：形状不变，行为由控件承载</h2><p>导航选中使用玉绿，未选中使用辅助文字色。预览没有另一套实心或变形图标。按下是短暂反馈，不等于选中；不另造“按下图标”。下方仅是图库交互演示，不执行业务操作。</p><div class="demos"><button id="navdemo" aria-pressed="false"><img src="svg/inactive/fuel.svg" width="18" height="18" alt=""> 加油 · 未选中</button><button id="searchdemo"><img src="svg/default/search.svg" width="18" height="18" alt=""> 搜索示例</button><span class="pin-demo"><img src="svg/active/pin.svg" width="18" height="18" alt="">已置顶（静态标记）</span></div><div id="feedback" aria-live="polite"></div></section>
<section><h2>文字、CSS 标记与原生控件</h2><p>这些也出现在预览中，但不是 Lucide 图标。原生控件外观随浏览器、操作系统变化；小程序应使用自身组件，不把网页原生控件截图当正式素材。</p><div class="demos"><button class="fab">＋记一笔</button><span aria-label="系统胶囊示意">··· | ◉</span><label><input type="checkbox">未勾选</label><label><input type="checkbox" checked>置顶这条备忘录</label></div><div class="demos"><details><summary>折叠 / 展开箭头（点击）</summary><p>这是原生 details / summary 标记。</p></details><select aria-label="下拉示意"><option>下拉箭头</option><option>第二项</option></select><input type="date" aria-label="日期控件"><input type="time" aria-label="时间控件"><input type="number" aria-label="数字步进控件" value="1" style="width:90px"></div><div class="demos"><span><i class="gold"></i> 暖金短线</span><span><i class="navline"></i> 导航选中线</span><span><i class="timeline"></i> 时间线节点</span><span><i class="dot"></i> 收入</span><span><i class="dot expense"></i> 支出</span><span><i class="line"></i> 消费客户</span><span><i class="line dashed"></i> 新增客户</span></div><p>趋势图的数据点、折线和柱条属于数据绘图，不是固定图标；图例按钮可以切换系列。完整原生标记与动态图形可在附带的只读源快照中核对。品牌仍是纯文字“绿创 · 代理名”，没有色块 Logo。</p></section>
<section><h2>二维码与置顶特别说明</h2><div class="demos"><img src="svg/brand/qr-code.svg" width="120" height="120" alt="不可扫描的二维码占位图"><p>此图仅用于界面示意，不编码任何内容。<br>真实代理二维码必须替换为后台生成的业务图片。<br>未置顶的备忘不显示图钉；勾选状态由复选框表达。</p></div><p>图标来源：Lucide；许可全文见 <a href="LICENSE-lucide.txt">LICENSE-lucide.txt</a>。导出采用本机离线验收使用的 Lucide 1.8.0，预览宿主版本未核定。</p></section></main><script>
const cards=[...document.querySelectorAll('article')];function filter(){const q=document.getElementById('search').value.trim().toLowerCase(),c=document.getElementById('category').value;cards.forEach(x=>x.hidden=!x.dataset.search.toLowerCase().includes(q)||(c&&!x.dataset.category.includes(c)));document.getElementById('count').textContent=cards.filter(x=>!x.hidden).length+' / 14 种图标'}document.getElementById('search').addEventListener('input',filter);document.getElementById('category').addEventListener('change',filter);document.getElementById('navdemo').onclick=function(){const on=this.getAttribute('aria-pressed')!=='true';this.setAttribute('aria-pressed',String(on));this.innerHTML='<img src="svg/'+(on?'active':'inactive')+'/fuel.svg" width="18" height="18" alt=""> 加油 · '+(on?'已选中':'未选中')};document.getElementById('searchdemo').onclick=()=>document.getElementById('feedback').textContent='仅演示点击反馈；未查询业务数据';document.querySelector('.fab').onclick=()=>document.getElementById('feedback').textContent='这是全角文字 ＋，不是 plus.svg；图库不执行记账';
</script></html>`);
 write('source/preview-T2.html.txt',original);
 write('README.md',`# 绿创预览图标库\n\n本库是独立素材导出，不代表生产页面已接入。原预览未改动。\n\n## 文件与用法\n\n- 双击 index.html 打开离线总览，可搜索与筛选。\n- svg/current-color：14 个单色矢量源，24×24 viewBox、2 单位描边，圆角端点。内联 SVG 可继承 CSS color；用 img 引用不会继承宿主颜色。\n- svg/default、inactive、active、inverse、brand：五套固定颜色。\n- png：各色 24 / 48 / 96 像素透明图；二维码另有 120 / 240 像素。文件尺寸不是要求更改界面字号或图标显示尺寸。\n- sprite.svg：14 个 symbol，ID 为 lc-图标名，适合支持 SVG 的 Web 渲染；小程序不要直接假设支持 Web SVG DOM。\n- icons.json：原预览用途、交互属性、引用行号与尺寸。\n- source/preview-T2.html.txt：只读源快照，保留全部原生控件、CSS 标记和动态图形代码，供核对；不是新执行规范，不要直接发布。\n- LICENSE-lucide.txt：完整第三方许可，分发素材必须保留。\n\n## 尺寸与状态\n\n原预览一般图标 18 逻辑 px，工作工具二维码 48 px，二维码页 120 px；保持现有布局，不全局放大。导航选中 #2D6A55，未选中 #5D7066。点击/按下不是另一种图标形状；静态图钉不是独立按钮。其他配色为复用资源，不表示原界面的所有图标曾使用每一种配色。不要给静态图标擅自增加事件。\n\n小程序可用 image 引用 PNG：例如 /assets/icons/active/fuel.png；在自己的任务范围内复制资源后设置现有尺寸。此库没有自动复制进生产目录。\n\n## 特殊标记\n\n二维码仅示意，不可扫描。真实二维码需后台输出。置顶使用 pin；未置顶不显示图钉，编辑页使用原生 checkbox。＋记一笔使用全角加号文字，不替换成 plus 图标。原生 details、select、date、time、number 的指示器随平台变化，不能宣称为跨平台固定素材。图表的点、线、柱为数据几何，不是固定图标。所有文字按钮（如保存、删除、确认）保持文字，不臆造垃圾桶或对勾。品牌为纯文字，不包含色块。\n\n## 来源与边界\n\n图标名称从当前选定预览穷举，导出节点采用本机 Lucide 1.8.0（此前离线验收渲染器版本）；会话宿主 Lucide 版本未核定。未重绘、未替换原预览。\n\n源文件：${source}\n\nSHA256：${hash(original)}\n\n没有改生产页面、权限、云函数、模型设置；没有部署，没有独立审查或真机验收。\n`);
 assert(fs.readFileSync(source).equals(original),'源预览被修改');
 const localRefs=[...fs.readFileSync(path.join(dest,'index.html'),'utf8').matchAll(/(?:src|href)="([^"#]+)"/g)].map(m=>m[1]).filter(x=>!x.includes("'+"));
 for(const ref of localRefs) assert(fs.existsSync(path.join(dest,ref)),ref);
 const report={sourceUnchanged:true,sourceSha256:hash(original),uniqueIcons:names.length,svgFiles:14*6+1,pngFiles:pngCount,staticReferencesChecked:localRefs.length,checks:['预览静态图标调用与导航声明完整覆盖','全部 PNG 尺寸与透明通道检查','图库静态本地链接存在','原预览逐字节未变'],notVerified:['图库浏览器交互待单独验证','独立审查未开展','生产集成与真机验收未开展']};
 write('validation.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({directory:dest,...report},null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
