'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../..');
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

function read(relative) {
  return fs.readFileSync(path.join(root, relative), 'utf8');
}

test('migration route is registered', function () {
  const app = JSON.parse(read('app.json'));
  assert(app.pages.includes('pages/admin/migration/migration'));
});

test('owner entry is visible and navigates to migration page', function () {
  const wxml = read('pages/common/mine/mine.wxml');
  const js = read('pages/common/mine/mine.js');
  assert(wxml.includes('wx:if="{{isOwner}}"'));
  assert(js.includes('/pages/admin/migration/migration'));
});

test('migration page sends strict context-backed requests', function () {
  const page = read('pages/admin/migration/migration.js');
  assert(page.includes("call('migrationAdmin'"));
  assert(page.includes("action: 'list'"));
  assert(page.includes("action: 'bindLegacy'"));
  assert(page.includes('contextToken: token'));
  assert(page.includes('expectedUserVersion'));
  assert(page.includes('expectedAccountVersion'));
  assert(page.includes('clientRequestId'));
});

test('login sheet defaults to WeChat and hides unavailable SMS mode', function () {
  const js = read('components/login-sheet/login-sheet.js');
  const wxml = read('components/login-sheet/login-sheet.wxml');
  assert(js.includes("mode: 'wechat'"));
  assert(js.includes("smsAvailable: false"));
  assert(wxml.includes('smsAvailable && mode !=='));
});

console.log(`PAGE PASS=${pass} FAIL=${fail}`);
