// Run "node standalone.js > Framebudget.html" to bundle the app for offline use.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8');
function bundle() {
  const html = read('index.html');
  const scripts = ['engine.js', 'app.js'].map(read).join('\n');
  return html
    .replace(
      /<link rel="stylesheet" href="style.css"\s*\/?>/,
      () => '<style>\n' + read('style.css') + '\n</style>',
    )
    .replace(/<script defer src="(app|engine).js"><\/script>/g, '')
    .replace(
      '</body>',
      () => '<!--\n' + read('LICENSE') + '\n-->\n<script>\n' + scripts + '\n</script>\n</body>',
    );
}
if (require.main === module) process.stdout.write(bundle());
module.exports = { bundle };
