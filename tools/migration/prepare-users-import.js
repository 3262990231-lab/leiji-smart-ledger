'use strict';

const fs = require('fs');
const path = require('path');

function usage() {
  console.error('Usage: node tools/migration/prepare-users-import.js --input <export.json|jsonl> --output <users-ready.json|jsonl>');
  process.exit(2);
}

const args = process.argv.slice(2);
const inputAt = args.indexOf('--input');
const outputAt = args.indexOf('--output');
if (inputAt === -1 || outputAt === -1 || !args[inputAt + 1] || !args[outputAt + 1]) usage();
const inputPath = path.resolve(args[inputAt + 1]);
const outputPath = path.resolve(args[outputAt + 1]);

function parse(text) {
  const trimmed = text.trim();
  if (!trimmed) return [];
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.data)) return parsed.data;
    if (parsed && typeof parsed === 'object') return [parsed];
  } catch (_) {
    // Fall through to JSON Lines.
  }
  return trimmed.split(/\r?\n/).filter(Boolean).map(function (line, index) {
    try { return JSON.parse(line); }
    catch (error) { throw new Error('Invalid JSON line ' + (index + 1)); }
  });
}

const rows = parse(fs.readFileSync(inputPath, 'utf8'));
const testRows = rows.filter(function (row) {
  return row && (row.isTestData === true || String(row.tenant_id || '').indexOf('v21test:') === 0);
});
const productionRows = rows.filter(function (row) { return testRows.indexOf(row) === -1; });
let legacyAccounts = 0;
let legacyOpenIds = 0;
const seen = new Set();
const ready = productionRows.map(function (source) {
  const row = Object.assign({}, source);
  if (!row._id || seen.has(String(row._id))) throw new Error('Missing or duplicate users._id: ' + String(row._id || ''));
  seen.add(String(row._id));
  if (row._openid && !row.legacy_openid) {
    row.legacy_openid = String(row._openid);
    legacyOpenIds += 1;
  }
  delete row._openid;
  if (row.accountId) {
    if (!row.legacy_account_id) row.legacy_account_id = String(row.accountId);
    legacyAccounts += 1;
  }
  delete row.accountId;
  delete row.migrationMappedAt;
  delete row.migrationAuditId;
  return row;
});

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, ready.map(function (row) { return JSON.stringify(row); }).join('\n') + (ready.length ? '\n' : ''), 'utf8');
console.log(JSON.stringify({
  input: inputPath,
  output: outputPath,
  rows: ready.length,
  testRowsExcluded: testRows.length,
  legacyOpenIds,
  legacyAccounts,
  accountBridgeCleared: true,
}, null, 2));
