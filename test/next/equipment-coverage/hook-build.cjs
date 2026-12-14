const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const root = path.dirname(__dirname);
const config = JSON.parse(fs.readFileSync(path.join(root, 'hook-fixture.json')));
const { webpack } = require(config.app + '/node_modules/next/dist/compiled/webpack/webpack');
assert(!fs.existsSync(config.bundle) && !fs.existsSync(config.bundle + '.map'), 'Refuse to replace a previous bundle');
webpack({
  mode:'development', context:root, entry:root + '/harness/entry.mjs', devtool:'source-map',
  output:{path:path.dirname(config.bundle), filename:path.basename(config.bundle), devtoolModuleFilenameTemplate:info=>info.absoluteResourcePath},
  resolve:{alias:{react:config.app + '/node_modules/react', 'react-dom':config.app + '/node_modules/react-dom'}},
  module:{rules:[{test:/event-driven-design-editor\/dist\/.*\.js$/, use:root + '/harness/source-loader.cjs'}]},
}, (error, stats) => {
  if (error || stats.hasErrors()) { console.error(error || stats.toString()); process.exitCode=1; }
  else console.log('Installed hook bundled with its production source maps');
});
