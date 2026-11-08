'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const childProcess = require('child_process');

const root = path.resolve(__dirname, '../..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'jade-migration-tools-'));
let pass = 0;
let fail = 0;

function test(name, fn) {
  try {
    fn();
    pass += 1;
    console.log('PASS ' + name);
  } catch (error) {
    fail += 1;
    console.error('FAIL ' + name + ': ' + error.message);
    process.exitCode = 1;
  }
}

function run(args) {
  return childProcess.spawnSync(process.execPath, args, {
    cwd: root,
    encoding: 'utf8',
  });
}

try {
  const raw = path.join(temp, 'users.json');
  const ready = path.join(temp, 'users-ready.jsonl');
  fs.writeFileSync(raw, JSON.stringify([
    { _id: 'u1', _openid: 'old-openid', accountId: 'acct_old', nick_name: '客户' },
    { _id: 'test1', tenant_id: 'v21test:tenant:isolated', isTestData: true, nick_name: '测试' },
  ]), 'utf8');

  test('users bridge is moved out of active auth fields', function () {
    const result = run(['tools/migration/prepare-users-import.js', '--input', raw, '--output', ready]);
    assert.strictEqual(result.status, 0, result.stderr);
    const row = JSON.parse(fs.readFileSync(ready, 'utf8').trim());
    assert.strictEqual(row.legacy_openid, 'old-openid');
    assert.strictEqual(row.legacy_account_id, 'acct_old');
    assert.strictEqual(Object.prototype.hasOwnProperty.call(row, '_openid'), false);
    assert.strictEqual(Object.prototype.hasOwnProperty.call(row, 'accountId'), false);
    assert.strictEqual(fs.readFileSync(ready, 'utf8').trim().split(/\r?\n/).length, 1);
  });

  test('matching source and target pass full-id comparison', function () {
    const target = path.join(temp, 'target.jsonl');
    fs.copyFileSync(ready, target);
    const result = run(['tools/migration/compare-collections.js', '--collection', 'users', '--source', ready, '--target', target]);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.strictEqual(JSON.parse(result.stdout).ok, true);
  });

  test('changed business field is detected', function () {
    const target = path.join(temp, 'target-changed.jsonl');
    fs.writeFileSync(target, JSON.stringify({
      _id: 'u1',
      legacy_openid: 'old-openid',
      legacy_account_id: 'acct_old',
      nick_name: '被篡改',
    }) + '\n', 'utf8');
    const result = run(['tools/migration/compare-collections.js', '--collection', 'users', '--source', ready, '--target', target]);
    assert.strictEqual(result.status, 1);
    assert.strictEqual(JSON.parse(result.stdout).changed.length, 1);
  });

  test('duplicate source ids are rejected', function () {
    const duplicate = path.join(temp, 'duplicate.json');
    fs.writeFileSync(duplicate, JSON.stringify([
      { _id: 'u1', _openid: 'a' },
      { _id: 'u1', _openid: 'b' },
    ]), 'utf8');
    const result = run([
      'tools/migration/prepare-users-import.js',
      '--input', duplicate,
      '--output', path.join(temp, 'duplicate-ready.jsonl'),
    ]);
    assert.notStrictEqual(result.status, 0);
  });
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}

console.log(`PASS=${pass} FAIL=${fail}`);
