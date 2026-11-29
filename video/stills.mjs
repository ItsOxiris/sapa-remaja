// node stills.mjs 3 5.5 12 ...  -> out/stills/t-<sec>.png (quick visual check of the timeline)
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const times = process.argv.slice(2).map(Number);
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id: 'Main', browserExecutable: EDGE});
for (const t of times) {
  await renderStill({composition, serveUrl, frame: Math.round(t * 30), output: `out/stills/t-${t}.png`, browserExecutable: EDGE, scale: 0.5});
  console.log('still', t);
}
