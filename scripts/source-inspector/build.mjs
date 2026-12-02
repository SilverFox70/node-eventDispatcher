import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateInspectionData, verifySourceSnapshot } from './data.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

/** Consumer supplies its bundler and dependency resolver; no dependency install or application import occurs here. */
export async function buildInspector({ data, out, sourceRoot, bundle, resolve }) {
  validateInspectionData(data);
  verifySourceSnapshot(sourceRoot, data.files);
  fs.mkdirSync(out, { recursive: true });
  await bundle({
    entryPoints: [path.join(here, 'browser-entry.jsx')], bundle: true,
    outfile: path.join(out, 'app.js'), format: 'esm', platform: 'browser', jsx: 'automatic',
    plugins: [{ name: 'source-inspector-dependencies', setup(builder) {
      builder.onResolve({ filter: /^event-driven-design\/model$|^react(?:\/.*)?$|^react-dom(?:\/.*)?$/ },
        args => ({ path: resolve(args.path) }));
    } }],
  });
  for (const file of ['index.html', 'style.css']) fs.copyFileSync(path.join(here, file), path.join(out, file));
  fs.writeFileSync(path.join(out, 'graphs.json'), JSON.stringify(data));
}
