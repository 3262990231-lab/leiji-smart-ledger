#!/usr/bin/env node
/*
 * build-jade-v2-candidate.cjs —— JADE-V2 实施候选清单生成器（X 侧工具）。
 *
 * 用法：node tools/build-jade-v2-candidate.cjs [baselineRef] [outPath] [candidateRef]
 *   默认 baselineRef=db77f66（V2 开工前最后一笔）、outPath=tasks/jade-v2-candidate.json、
 *   candidateRef=HEAD（受审候选；放行包晚于候选提交时显式传候选 SHA）。
 *   reviewInputs 一律取生成时的磁盘值——C 读到的就是清单里钉的那一份。
 *
 * 口径（沿用 R-J02-S-02 采纳项）：
 *   - reviewInputs 只列静态受审输入（规范/任务书/技能/报告），不含易变状态文档；
 *   - docs/76、77、80 为易变状态文档，不进冻结 hash；
 *   - 事实来源是 git 与工作区文件本身，不读任何结论性文档。
 * 只读：本脚本不写仓库任何内容，除指定的 outPath。
 */
'use strict';

const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BASELINE = process.argv[2] || 'db77f66';
const OUT = process.argv[3] || 'tasks/jade-v2-candidate.json';
const CANDIDATE_REF = process.argv[4] || 'HEAD';

// 本次冻结口径（2026-10-12 · X02-C2 合并复审）；重跑时按需更新本段。
const META = {
  candidate: 'JADE-V2-X02 合并复审候选（F1–F4＋O1＋三处迁移；冻结 b30fb5c）',
  scope:
    'X02 期实施面（相对上一次 C 经审状态 b6f342d）：F1 导航22px（A 实现＋X/C/O1 链）、F2 入口/登录/失败态五前端文件、F3 legacyOwnerSync＋四读取函数微信传输兼容、F4 统计聚合 refresh `_id` 修复、run-vis11（O1 后版本）、三处 runner 迁移（JS-31／R1-P02／JU-03）与 F2 相关 runner（run-pages／run-auth-pages／run-jade-foundation）。V2 全线（A01–A07／B01–B08）由 C01-R2 关闭、F1 的 C-F1 附件已关闭，均不重开；不含发布与 PAY00。',
  knownGaps: [
    '真机：仅用户回报单页（统计页=正常）；机型/OS/微信版本、四宽/大字/读屏/键盘/安全区均未采集',
    'F1 W层：22px 运行时节点宽高未量测（模拟器自动化通道不可用，f1-wmeasure-20261012/attempt.md）',
    'VIS-11：a/b 仅 L 层声明范围；(c) 真机扫码未采集、整体 INCOMPLETE',
    'oilRequest.listMine 正例未采集（本账号 user 身份不下发 contextToken）；staffNote 正例需 staff/sales 账号',
    '云侧由 X 记录（已部署＋回读 MATCH＋部分真云正例）：索引全面后验、发布回退复验未做；C 不重跑云',
    'output/ 为机外证据目录（未入库）；check-t2-lock 为历史对照非门槛',
  ],
};

function git(args, opts) {
  return execFileSync('git', args, Object.assign({ cwd: ROOT, maxBuffer: 256 * 1024 * 1024 }, opts || {}));
}
function gitText(args) {
  return git(args, { encoding: 'utf8' });
}
function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}
// C01R2-F1（C 报，X 采纳）：易变状态文档不钉哈希；tracked 文件一律从 HEAD 取内容——
// 工作区受 core.autocrlf/换行态影响会假漂移（docs/76、77、C01.md 就是这么被误报的）。
const VOLATILE = ['docs/76-todo.md', 'docs/77-handover-x.md', 'docs/80-verification.md'];
function diskEntry(rel) {
  if (VOLATILE.indexOf(rel) !== -1) return { bytes: null, sha256: null, volatile: true };
  let buf = null;
  try {
    buf = execFileSync('git', ['show', 'HEAD:' + rel], { cwd: ROOT });
  } catch (err) {
    buf = null;
  }
  if (!buf) {
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) return null;
    buf = fs.readFileSync(full);
  }
  return { bytes: buf.length, sha256: sha256(buf) };
}
function priorEntry(rel) {
  try {
    const buf = git(['show', BASELINE + ':' + rel]);
    return { bytes: buf.length, sha256: sha256(buf) };
  } catch (err) {
    return null;
  }
}

const head = gitText(['rev-parse', CANDIDATE_REF]).trim();
const repoHead = gitText(['rev-parse', 'HEAD']).trim();
const base = gitText(['rev-parse', BASELINE]).trim();
const status = gitText(['status', '--porcelain=v1']).trim();

const rows = gitText(['diff', '--name-status', base, head])
  .split('\n')
  .map(function (line) {
    return line.trim();
  })
  .filter(Boolean)
  .map(function (line) {
    const parts = line.split('\t');
    const code = parts[0].charAt(0);
    const rel = code === 'R' ? parts[2] : parts[1];
    const cur = diskEntry(rel);
    const prior = code === 'A' ? null : priorEntry(rel);
    return {
      path: rel,
      status: code,
      bytes: cur ? cur.bytes : null,
      sha256: cur ? cur.sha256 : null,
      priorBytes: prior ? prior.bytes : null,
      priorSha256: prior ? prior.sha256 : null,
      changed: true,
    };
  });

function isDoc(rel) {
  return rel.indexOf('docs/') === 0 || rel.indexOf('tasks/') === 0;
}
const sourceFiles = rows.filter(function (r) {
  return !isDoc(r.path);
});
const docsFiles = rows.filter(function (r) {
  return isDoc(r.path);
});

const INPUT_LIST = [
  'AGENTS.md',
  'docs/ui-redesign/art-direction.md',
  'docs/ui-redesign/development-plan.md',
  'docs/ui-redesign/coordination.md',
  'docs/ui-redesign/error-history.md',
  'docs/ui-redesign/v2/README.md',
  'docs/ui-redesign/v2/page-catalog.md',
  'docs/ui-redesign/v2/api-contracts.md',
  'docs/ui-redesign/v2/numeric-acceptance.md',
  'docs/ui-redesign/v2/decision-register.md',
  'docs/ui-redesign/v2/implementation-plan.md',
  '.agents/skills/lc-jade-art/SKILL.md',
  '.agents/skills/lc-jade-delivery/SKILL.md',
  'tasks/jade-v2/README.md',
  'tasks/jade-v2/X02.md',
  'tasks/jade-v2-candidate-r2.json',
  'output/jade-v2-delivery/C01-R2/report.md',
  'output/jade-v2-delivery/X02/X-F1/report.md',
  'output/jade-v2-delivery/X02/X-O1/report.md',
  'output/jade-v2-delivery/X02/X-C-F1-close/report.md',
  'output/jade-v2-delivery/X02/entry-repair-20261012/report.md',
  'output/jade-v2-delivery/X02/owner-sync-20261012/report.md',
  'output/jade-v2-delivery/X02/statistics-fix-20261012/closure.md',
  'output/jade-v2-delivery/X02/read-sweep-20261012/report.md',
  'output/jade-v2-delivery/X02/phone-feedback-20261012-1242/diagnosis.md',
  'output/jade-v2-spec/baseline.json',
];
const reviewInputs = INPUT_LIST.map(function (rel) {
  const e = diskEntry(rel);
  return e ? { path: rel, bytes: e.bytes, sha256: e.sha256 } : { path: rel, bytes: null, sha256: null };
});

// 只列候选自身的历史（base..candidate）；放行包之后追加的提交不写 sha，
// 避免清单提交后自身 sha 变化导致的悬空引用（postFreezeChanges 用路径表达）。
const commitLines = gitText(['log', '--format=%H %s', base + '..' + head])
  .trim()
  .split('\n')
  .filter(Boolean);
// 候选＝本次传入的 ref（不是历史里某个"freeze"提交）：C01 那版的自指处理已被 manifest 外置取代。
const freezeSha = head;

const doc = {
  candidate: META.candidate,
  frozenAt: new Date().toISOString(),
  head: head,
  frozenCommit: freezeSha,
  postFreezeChanges: freezeSha
    ? gitText(['diff', '--name-only', freezeSha + '..' + repoHead])
        .trim()
        .split('\n')
        .filter(Boolean)
    : [],
  workingTree: status ? status.split('\n').length + ' 条未跟踪/未暂存（仅产物目录）' : '干净',
  scope: META.scope,
  knownGaps: META.knownGaps,
  changeScope:
    '相对基线 ' + BASELINE + '（' + base.slice(0, 7) + '）：' +
    rows.length + ' 项（源码/工具/文档/任务书）；X02 期产出经冻结提交 b30fb5c（27 文件，+1442/−63）入库，状态记录 4d75c78／69da356 随后',
  baseline: base,
  commits: commitLines,
  sourceFilesChanged: sourceFiles.length,
  sourceFiles: sourceFiles,
  docsFilesChanged: docsFiles.length,
  docsFiles: docsFiles,
  reviewInputs: reviewInputs,
  inputPolicy:
    'reviewInputs 只含静态受审输入（规范/任务书/技能/报告/基线），取生成时的磁盘值（C 读到的即清单钉住的那一份）；docs/76、77、80 为易变状态文档，不列入冻结 hash。output/ 为机外证据目录，未入库。',
};

fs.writeFileSync(path.join(ROOT, OUT), JSON.stringify(doc, null, 2) + '\n', 'utf8');
process.stdout.write(
  'head=' + head.slice(0, 12) + ' baseline=' + base.slice(0, 12) +
  ' rows=' + rows.length + ' source=' + sourceFiles.length + ' docs=' + docsFiles.length +
  ' inputs=' + reviewInputs.length + ' -> ' + OUT + '\n'
);
