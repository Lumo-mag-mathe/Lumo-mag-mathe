/* Testlauf: node tests/run.js  (lädt die Browser-Module ohne Build in eine VM) */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
var rootDir = path.join(__dirname, '..');
var files = require(path.join(rootDir, 'build', 'files.json')).logic;

var store = {};
var ctx = {
  console: console, Math: Math, Date: Date, JSON: JSON,
  localStorage: {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function (k, v) { store[k] = String(v); },
    removeItem: function (k) { delete store[k]; }
  }
};
ctx.globalThis = ctx;
vm.createContext(ctx);
files.forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(rootDir, f), 'utf8'), ctx, { filename: f }); });
var MQ = ctx.MQ;

var passed = 0, failed = 0;
var t = {
  ok: function (cond, name, detail) {
    if (cond) { passed++; console.log('  ✓ ' + name); }
    else { failed++; console.log('  ✗ ' + name + (detail ? '\n      ' + detail : '')); }
  },
  eq: function (a, b, name) { t.ok(a === b, name, 'erwartet ' + JSON.stringify(b) + ', erhalten ' + JSON.stringify(a)); },
  store: store
};
var only = process.argv[2];
['math', 'storage', 'rewards', 'levels'].forEach(function (s) {
  if (only && only !== s) return;
  var file = path.join(__dirname, s + '.test.js');
  if (!fs.existsSync(file)) return;
  console.log('\n# ' + s);
  var t0 = Date.now();
  try { require(file)(MQ, t); } catch (e) { failed++; console.log('  ✗ Absturz: ' + e.stack); }
  console.log('  (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
});
console.log('\n' + passed + ' bestanden, ' + failed + ' fehlgeschlagen');
process.exit(failed ? 1 : 0);
