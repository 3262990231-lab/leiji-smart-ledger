/**
 * JADE-V2-B01 迁移干跑（离线、只读、零写入）。
 *
 * 数据源（回执 D3）：tools/local-test/jade-v2/fixtures/accounts.json（合成夹具）
 *   ＋ cloudfunctions/ 的静态源码盘点（旧 PLATFORM_ADMINS 名单引用）。
 * **不读真实 users 导出、不做任何云读取、不做任何写操作**（真实迁移需 MIG 授权后另行任务书）。
 *
 * USAGE:
 *   node tools/jade-v2-migration-dryrun.js
 *   node tools/jade-v2-migration-dryrun.js --emit output/jade-v2-delivery/B01
 *   （--emit 仅在仓库 output/jade-v2-delivery/ 下写 migration-dryrun.log，供证据归档）
 *
 * 输出一律掩码（sha256 前缀），不含 openid/手机号原文；报告含：分类计数、逐条冲突、
 * 未来授权运行时将执行的确切命令/查询、可回退步骤、写操作计数＝0 断言。
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const FIXTURE_PATH = path.join(ROOT, 'tools', 'local-test', 'jade-v2', 'fixtures', 'accounts.json');
const accountMap = require(path.join(ROOT, 'cloudfunctions', 'authAccount', 'lib', 'account-map.js'));

/** 静态盘点各云函数里的旧超管名单引用（只读；名单内容掩码输出，使用与干跑同一掩码器）。 */
function scanLegacySources(rootDir, masker) {
  const mask = masker && masker.mask ? masker.mask : accountMap.createMasker(null).mask;
  const fnDir = path.join(rootDir, 'cloudfunctions');
  const out = [];
  fs.readdirSync(fnDir).forEach(function (name) {
    const idx = path.join(fnDir, name, 'index.js');
    if (!fs.existsSync(idx)) return;
    const text = fs.readFileSync(idx, 'utf8');
    const listOccurrences = (text.match(/PLATFORM_ADMINS/g) || []).length;
    const arrayMatches = text.match(/PLATFORM_ADMINS:\s*\[([^\]]*)\]/g) || [];
    const entries = [];
    arrayMatches.forEach(function (chunk) {
      const inner = chunk.replace(/^PLATFORM_ADMINS:\s*\[/, '').replace(/\]$/, '').trim();
      if (!inner) return;
      inner.split(',').map(function (item) { return item.trim().replace(/^['"]|['"]$/g, ''); })
        .filter(Boolean)
        .forEach(function (item) { entries.push(mask(item)); });
    });
    const fieldRefs = (text.match(/platform_admin/g) || []).length;
    if (listOccurrences > 0 || fieldRefs > 0) {
      out.push({
        file: 'cloudfunctions/' + name + '/index.js',
        platformAdminsOccurrences: listOccurrences,
        platformAdminsEntries: entries,
        platformAdminFieldRefs: fieldRefs,
      });
    }
  });
  return out;
}

function buildReport(rootDir, options) {
  const masker = accountMap.createMasker(options && options.maskKey ? options.maskKey : null);
  const fixture = JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf8'));
  const plan = accountMap.buildDryRunPlan(
    fixture.legacy.users,
    fixture.legacy.credentialConflicts,
    { masker: masker }
  );
  const staticInventory = scanLegacySources(rootDir, masker);
  const serialized = JSON.stringify(plan);
  const maskedOnly = serialized.indexOf('fixture-openid') === -1 && serialized.indexOf('1380000000') === -1;
  const templateValues = Object.keys(accountMap.NOTE_TEMPLATES).map(function (key) {
    return accountMap.NOTE_TEMPLATES[key];
  });
  const notesWhitelisted = plan.mappingConflicts.every(function (conflict) {
    return templateValues.indexOf(conflict.note) !== -1;
  });
  const invariants = {
    totalEqualsMappingPairs: plan.mappingPairs === plan.total,
    mappingAlignedFromTwoSources: plan.mappingAligned === true,
    notesWhitelisted: notesWhitelisted,
    mergeActionsZero: plan.mergeActions === 0,
    writeOperationsZero: plan.writeOperations === 0,
    maskedOnly: maskedOnly,
    conflictsListed: plan.mappingConflicts.length >= 3,
    duplicatePhoneGroupsListed: plan.duplicatePhoneGroups.length === 1,
    rollbackStepsPresent: plan.rollbackSteps.length >= 3,
    futureCommandsPresent: plan.futureAuthorizedCommands.length >= 3,
  };
  invariants.allPass = Object.keys(invariants).every(function (key) { return invariants[key] === true; });
  return {
    task: 'JADE-V2-B01',
    spec: 'JADE-V2.0',
    generatedAt: new Date().toISOString(),
    source: 'synthetic fixture + static source inventory (no real users export, no cloud read)',
    counts: {
      total: plan.total,
      uniqueOpenidCount: plan.uniqueOpenidCount,
      disabledCount: plan.disabledCount,
      missingRoleCount: plan.missingRoleCount,
      missingTenantCount: plan.missingTenantCount,
      platformAdminFlagCount: plan.platformAdminFlagCount,
      duplicatePhoneGroupCount: plan.duplicatePhoneGroups.length,
      conflictCount: plan.mappingConflicts.length,
      mappingPairs: plan.mappingPairs,
    },
    duplicatePhoneGroups: plan.duplicatePhoneGroups,
    conflicts: plan.mappingConflicts,
    rollbackSteps: plan.rollbackSteps,
    futureAuthorizedCommands: plan.futureAuthorizedCommands,
    staticInventory: staticInventory,
    masking: { mode: plan.maskMode, keyId: plan.maskKeyId },
    notePolicy: plan.notePolicy,
    writeOperations: plan.writeOperations,
    mergeActions: plan.mergeActions,
    invariants: invariants,
  };
}

function renderText(report) {
  const lines = [];
  lines.push('# JADE-V2-B01 迁移干跑报告（离线 / 只读 / 零写入）');
  lines.push('');
  lines.push('数据源：' + report.source);
  lines.push('生成时间：' + report.generatedAt);
  lines.push('');
  lines.push('## 1. 分类计数');
  Object.keys(report.counts).forEach(function (key) {
    lines.push('- ' + key + ' = ' + report.counts[key]);
  });
  lines.push('');
  lines.push('## 2. 重复联系手机（禁止合并，逐组列出）');
  if (!report.duplicatePhoneGroups.length) lines.push('- 无');
  report.duplicatePhoneGroups.forEach(function (group) {
    lines.push('- ' + group.phoneRef + ' → [' + group.memberRefs.join(', ') + '] merge=' + group.merge);
  });
  lines.push('');
  lines.push('## 3. 冲突清单（逐条，需人工裁定）');
  if (!report.conflicts.length) lines.push('- 无');
  report.conflicts.forEach(function (conflict) {
    lines.push('- [' + conflict.kind + '] ' + conflict.conflictId +
      ' phone=' + (conflict.phoneRef || 'null') + ' account=' + (conflict.accountRef || 'null') +
      ' :: ' + conflict.note);
  });
  lines.push('');
  lines.push('## 4. 未来授权运行时的确切命令/查询（本干跑不执行）');
  report.futureAuthorizedCommands.forEach(function (cmd) { lines.push('- ' + cmd); });
  lines.push('');
  lines.push('## 5. 可回退步骤');
  report.rollbackSteps.forEach(function (step) { lines.push('- ' + step); });
  lines.push('');
  lines.push('## 6. 静态源码盘点（旧超管名单引用；内容掩码）');
  if (!report.staticInventory.length) lines.push('- 无');
  report.staticInventory.forEach(function (item) {
    lines.push('- ' + item.file + ' :: PLATFORM_ADMINS×' + item.platformAdminsOccurrences +
      ' 名单项=' + item.platformAdminsEntries.length + ' platform_admin字段引用×' + item.platformAdminFieldRefs);
  });
  lines.push('');
  lines.push('## 7. 不变量');
  Object.keys(report.invariants).forEach(function (key) {
    lines.push('- ' + key + ' = ' + report.invariants[key]);
  });
  lines.push('');
  lines.push('写操作计数 writeOperations = ' + report.writeOperations + '（断言：本干跑零写入）');
  lines.push('合并动作 mergeActions = ' + report.mergeActions + '（断言：不猜合并）');
  lines.push('掩码=' + report.masking.mode + '/keyId=' + report.masking.keyId + '；note 策略=' + report.notePolicy);
  return lines.join('\n');
}

function resolveEmitDir(arg) {
  const dir = path.resolve(process.cwd(), String(arg || ''));
  const allowedRoot = path.join(ROOT, 'output', 'jade-v2-delivery');
  if (dir !== allowedRoot && dir.indexOf(allowedRoot + path.sep) !== 0) {
    throw new Error('--emit 只允许写在 output/jade-v2-delivery/ 下');
  }
  return dir;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const emitIndex = args.indexOf('--emit');
  const report = buildReport(ROOT);
  const text = renderText(report);
  if (emitIndex !== -1) {
    // B02-A2：输出前敏感形态扫描；命中即拒绝落盘（只报 pattern 名，不回原文）。
    const scan = accountMap.scanSensitive(text + '\n' + JSON.stringify(report));
    if (!scan.clean) {
      console.error('[migration-dryrun] SENSITIVE_OUTPUT_BLOCKED patterns=' + scan.hits.join(','));
      process.exitCode = 2;
      return;
    }
    const dir = resolveEmitDir(args[emitIndex + 1]);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'migration-dryrun.log'), text + '\n', 'utf8');
  }
  console.log(text);
  process.exitCode = report.invariants.allPass ? 0 : 1;
}

module.exports = {
  buildReport: buildReport,
  renderText: renderText,
  scanLegacySources: scanLegacySources,
  FIXTURE_PATH: FIXTURE_PATH,
};
