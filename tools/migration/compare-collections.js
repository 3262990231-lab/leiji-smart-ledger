'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function usage() {
  console.error('Usage: node tools/migration/compare-collections.js --collection <name> --source <ready.jsonl> --target <target.jsonl>');
  process.exit(2);
}

const args = process.argv.slice(2);
function arg(name) {
  const index = args.indexOf(name);
  return index === -1 ? '' : args[index + 1] || '';
}
const collection = arg('--collection');
const sourcePath = arg('--source');
const targetPath = arg('--target');
if (!collection || !sourcePath || !targetPath) usage();

function parse(file) {
  const text = fs.readFileSync(path.resolve(file), 'utf8').trim();
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.data)) return parsed.data;
    if (parsed && typeof parsed === 'object') return [parsed];
  } catch (_) {
    // JSON Lines is the supported second form.
  }
  return text.split(/\r?\n/).filter(Boolean).map(function (line, index) {
    try { return JSON.parse(line); }
    catch (error) { throw new Error('Invalid JSON line ' + (index + 1) + ' in ' + file); }
  });
}

function stable(value) {
  if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(function (key) {
      return JSON.stringify(key) + ':' + stable(value[key]);
    }).join(',') + '}';
  }
  return JSON.stringify(value);
}

function normalize(value) {
  if (Array.isArray(value)) return value.map(normalize);
  if (!value || typeof value !== 'object') return value;
  const out = {};
  Object.keys(value).forEach(function (key) {
    if (key === 'fileId' || key === 'fileIds') {
      out[key] = '<storage-ref-validated-by-map>';
    } else if (collection === 'users' && ['accountId', 'migrationMappedAt', 'migrationAuditId'].includes(key)) {
      return;
    } else {
      out[key] = normalize(value[key]);
    }
  });
  return out;
}

function digest(row) {
  return crypto.createHash('sha256').update(stable(normalize(row)), 'utf8').digest('hex');
}

const sourceRows = parse(sourcePath);
const targetRows = parse(targetPath);
const source = new Map(sourceRows.map(function (row) { return [String(row._id), digest(row)]; }));
const target = new Map(targetRows.map(function (row) { return [String(row._id), digest(row)]; }));
const missing = [];
const extra = [];
const changed = [];
source.forEach(function (hash, id) {
  if (!target.has(id)) missing.push(id);
  else if (target.get(id) !== hash) changed.push(id);
});
target.forEach(function (_, id) { if (!source.has(id)) extra.push(id); });
const result = {
  collection,
  sourceRows: sourceRows.length,
  targetRows: targetRows.length,
  missing: missing.sort(),
  extra: extra.sort(),
  changed: changed.sort(),
  ok: sourceRows.length === targetRows.length && !missing.length && !extra.length && !changed.length,
};
console.log(JSON.stringify(result, null, 2));
if (!result.ok) process.exit(1);
