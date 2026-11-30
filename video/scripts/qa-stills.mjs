// Bundle once, render many QA stills: node scripts/qa-stills.mjs <tag> f1 f2 ...
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
const [tag, ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const composition = await selectComposition({ serveUrl, id: process.env.COMP || 'KavachCaseStudy', inputProps: {} });
for (const f of frames) {
  const out = `out/qa/${tag}-f${String(f).padStart(4, '0')}.png`;
  await renderStill({ serveUrl, composition, frame: Number(f), output: out, chromiumOptions: { gl: 'angle' } });
  console.log(out);
}
