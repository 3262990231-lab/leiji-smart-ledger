// Read-only JADE-1.0 package checks. No production/cloud/browser mutations.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert/strict');
const root = path.resolve(__dirname, '..');
const entries = [
  'docs/ui-redesign/art-direction.md',
  'docs/ui-redesign/development-plan.md',
  'docs/ui-redesign/coordination.md',
  '.agents/skills/lc-jade-art/SKILL.md',
  '.agents/skills/lc-jade-art/agents/openai.yaml',
  '.agents/skills/lc-jade-delivery/SKILL.md',
  '.agents/skills/lc-jade-delivery/agents/openai.yaml'
];
let checks = 0;
const ok = (condition, message) => { assert(condition, message); checks++; };
const texts = {};
// Deliberately accepts only the small YAML subset used in these two skills.
// No dependency installation, no general YAML parser claim.
function yamlSubset(source) {
  const output = Object.create(null);
  let section = null;
  for (const line of source.replace(/\r/g, '').split('\n')) {
    if (!line.trim()) continue;
    const m = line.match(/^( {0}| {2})([a-z_]+):(?: (.*))?$/);
    assert(m, 'unsupported YAML syntax: ' + line);
    const [, indent, key, raw] = m;
    const parent = indent ? (assert(section, 'nested key without parent'), output[section]) : output;
    assert(!Object.hasOwn(parent, key), 'duplicate YAML key ' + key);
    if (raw === undefined) {
      assert(!indent, 'nested sections unsupported');
      parent[key] = Object.create(null); section = key;
    } else {
      if (raw.startsWith('"')) { parent[key] = JSON.parse(raw); assert.equal(typeof parent[key], 'string'); }
      else if (raw === 'true' || raw === 'false') parent[key] = raw === 'true';
      else { assert(/^[a-z][a-z0-9-]*$/.test(raw), 'unsupported scalar'); parent[key] = raw; }
      if (!indent) section = null;
    }
  }
  return output;
}
function skillMetadata(skill, yaml, name) {
  const match = skill.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  assert(match, 'frontmatter missing');
  const front = yamlSubset(match[1]);
  assert.deepEqual(Object.keys(front).sort(), ['description', 'name']);
  assert.equal(front.name, name);
  assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(front.name) && front.name.length<=64);
  assert(typeof front.description==='string' && front.description.length>0 && front.description.length<=1024 && !/[<>]/.test(front.description));
  const meta = yamlSubset(yaml);
  assert.deepEqual(Object.keys(meta).sort(), ['interface', 'policy']);
  assert.deepEqual(Object.keys(meta.interface).sort(), ['brand_color', 'default_prompt', 'display_name', 'short_description']);
  assert.deepEqual(Object.keys(meta.policy), ['allow_implicit_invocation']);
  assert.equal(typeof meta.policy.allow_implicit_invocation, 'boolean');
  for (const value of Object.values(meta.interface)) assert(typeof value==='string' && value.length>0);
  assert(/^#[0-9a-f]{6}$/i.test(meta.interface.brand_color));
  assert(meta.interface.default_prompt.includes('$'+name));
  const length=Array.from(meta.interface.short_description).length;
  assert(length>=25 && length<=64);
}
for (const relative of entries) {
  const filename = path.join(root, relative);
  const bytes = fs.readFileSync(filename);
  const source = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  texts[relative] = source;
  ok(source.length > 80 && !source.includes('\uFFFD'), relative + ' valid complete UTF-8');
  ok(!/\bTODO\b|\bFIXME\b|\[TODO/.test(source), relative + ' no unfinished scaffolding');
  for (const match of source.matchAll(/\[[^\]\n]+\]\(([^)\n]+)\)/g)) {
    const target = match[1].split('#')[0];
    if (!target || /^https?:\/\//.test(target)) continue;
    ok(fs.existsSync(path.resolve(path.dirname(filename), target)), relative + ' link ' + target);
  }
}
const art = texts[entries[0]], dev = texts[entries[1]], coord = texts[entries[2]];
for (let n = 1; n <= 25; n++) {
  const id = 'UI-' + String(n).padStart(2, '0');
  ok(art.includes(id) && dev.includes(id), id + ' art/development mapping');
}
for (const [prefix, count] of [['S',12], ['N',8], ['P',5], ['F',12], ['V',12]]) {
  for (let n = 1; n <= count; n++) ok(dev.includes(`${prefix}-${String(n).padStart(2,'0')}`), 'test ID '+prefix+n);
}
for (const token of ['#173E32','#103027','#2D6A55','#F1F5F2','#FFFFFF','#DFEBE4','#203129','#5D7066','#D7E2DA','#84988C','#B79A63','#80612F','#F4ECDD','#936321','#426B80','#896142','#C5221F']) ok(art.includes(token),'color '+token);
for (const contract of ['moneyOverview','customerOverview','customerRanking','customerDetail','staffNote','staff_notes','expectedVersion','clientRequestId','Asia/Shanghai','PLATFORM_ADMINS','platform_admin']) ok(dev.includes(contract),'contract '+contract);
ok(art.includes('纯文字抬头') && art.includes('磊记 · 磊城') && dev.includes('回收200元，消费仍700元'), 'locked plain branding and consumption');
for (const current of [art,dev,coord,texts['.agents/skills/lc-jade-art/SKILL.md']]) ok(!/【绿】|色块[“"「]?绿|浅 Logo 色块/.test(current), 'no active segmented-brand requirement');
for (const role of ['X','A','B','C']) ok(coord.includes(`### ${role}启动`),'copy prompt '+role);
for (const name of ['lc-jade-art','lc-jade-delivery']) {
  const dir='.agents/skills/'+name+'/';
  ok(texts[dir+'SKILL.md'].includes('name: '+name),name+' frontmatter');
  const yaml=texts[dir+'agents/openai.yaml'];
  ok(yaml.includes('$'+name) && yaml.includes('allow_implicit_invocation: true'),name+' invocation metadata');
  const desc=yaml.match(/short_description: "([^"]+)"/)[1];
  ok(Array.from(desc).length>=25 && Array.from(desc).length<=64,name+' short description length');
  skillMetadata(texts[dir+'SKILL.md'],yaml,name); checks++;
  assert.throws(()=>skillMetadata(texts[dir+'SKILL.md'].replace('name: '+name,'name: wrong-name'),yaml,name)); checks++;
  assert.throws(()=>skillMetadata(texts[dir+'SKILL.md'],yaml.replace('$'+name,'missing-trigger'),name)); checks++;
}
assert.throws(()=>yamlSubset('name: one\nname: two')); checks++;
assert.throws(()=>yamlSubset('interface:\n    display_name: "bad-indent"')); checks++;
function luminance(hex) {
  const rgb=hex.match(/[a-f0-9]{2}/ig).map(v=>parseInt(v,16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
  return rgb[0]*0.2126+rgb[1]*0.7152+rgb[2]*0.0722;
}
function contrast(a,b){const values=[luminance(a),luminance(b)].sort((x,y)=>y-x);return (values[0]+0.05)/(values[1]+0.05);}
for(const [fg,bg] of [['#FFFFFF','#173E32'],['#FFFFFF','#2D6A55'],['#203129','#FFFFFF'],['#5D7066','#F1F5F2'],['#C3D6CA','#173E32'],['#80612F','#F4ECDD'],['#C5221F','#FCEBEA']]) ok(contrast(fg,bg)>=4.5,fg+'/'+bg+' text contrast');
ok(contrast('#84988C','#FFFFFF')>=3,'input boundary contrast');
ok(contrast('#B79A63','#FFFFFF')<3,'gold is decorative only');
for(const match of dev.matchAll(/```json\s*\n([\s\S]*?)```/g)) {
  const content=match[1].trim();
  try { JSON.parse(content); checks++; }
  catch (_) { for (const line of content.split(/\r?\n/)) { JSON.parse(line); checks++; } }
}
const fixture=dev.match(/```js\s*\n([\s\S]*?)```/)[1];
const sample=vm.runInNewContext(fixture+'; ({moneyResponse,rankResponse,detailResponse});');
ok(sample.moneyResponse.data.incomeCents===70000,'cash fixture 700');
ok(sample.detailResponse.data.consumptionCents===70000,'consumption fixture stays 700');
ok(sample.moneyResponse.data.trend.length===30 && sample.detailResponse.data.trend.length===30,'full month fixture');
ok(sample.detailResponse.data.trend[29].consumptionCents===null,'future fixture null');
ok(sample.moneyResponse.data.trend.reduce((s,d)=>s+(d.incomeCents||0),0)===70000,'fixture trend sums');
const sizes=entries.map(p=>({path:path.join(root,p),bytes:fs.statSync(path.join(root,p)).size}));
console.log(JSON.stringify({result:'PASS',checks,skillValidation:'local strict YAML subset + metadata schema + references + negative cases; bundled quick_validate.py blocked by missing PyYAML',files:sizes,notVerified:['production implementation','cloud','browser layout','independent review','device']},null,2));
