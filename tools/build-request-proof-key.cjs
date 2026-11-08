'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'cloudfunctions/authAccount/lib/request-proof-key.js');
if (fs.existsSync(output)) {
  console.log(JSON.stringify({ result: 'EXISTS_NO_CHANGE', output: path.relative(root, output).replace(/\\/g, '/') }, null, 2));
  process.exit(0);
}
const key = crypto.randomBytes(32).toString('hex');
const source = `'use strict';\n\n// Local server-only fallback. Ignored by Git. Prefer AE_REQUEST_HMAC_KEY in production.\nmodule.exports = { key: '${key}' };\n`;
fs.writeFileSync(output, source, { encoding: 'utf8', mode: 0o600 });
console.log(JSON.stringify({
  result: 'CREATED',
  output: path.relative(root, output).replace(/\\/g, '/'),
  bytes: Buffer.byteLength(source),
}, null, 2));
