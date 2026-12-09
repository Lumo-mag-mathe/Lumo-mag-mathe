/* Baut aus den Modulen eine einzelne, ohne Server öffnbare HTML-Datei: node build/build.js */
'use strict';
var fs = require('fs'), path = require('path');
var root = path.join(__dirname, '..');
var html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
var css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
var files = require('./files.json'), js = files.logic.concat(files.browser);
var scripts = js.map(function (f) { return '<script>/* ' + f + ' */\n' + fs.readFileSync(path.join(root, f), 'utf8').replace(/<\/script/gi, '<\\/script') + '\n</script>'; }).join('\n');
var icon = 'data:image/svg+xml,' + encodeURIComponent(fs.readFileSync(path.join(root, 'icons/icon.svg'), 'utf8'));
html = html.replace('<link rel="stylesheet" href="css/style.css">\n', '').replace('<!--MQ:STYLE-->', '<style>\n' + css + '\n</style>')
  .replace('<link rel="manifest" href="manifest.webmanifest">\n', '')
  .replace('href="icons/icon.svg"', 'href="' + icon + '"')
  .replace(/<!--MQ:SCRIPTS-->[\s\S]*<!--\/MQ:SCRIPTS-->/, function () { return scripts; });
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/mathequest-core-0.3.html'), html);
console.log('dist/mathequest-core-0.3.html', (html.length / 1024).toFixed(0) + ' KB');
