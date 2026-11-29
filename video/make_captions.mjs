// Regenerates SAPA_Remaja_AI_captions.srt and NARRATION_SCRIPT.md from the generated src/captions.ts and src/timeline.json.
import fs from 'node:fs';
const src = fs.readFileSync('src/captions.ts', 'utf8');
const rows = JSON.parse(src.slice(src.indexOf('= [') + 2).trim().replace(/;$/, ''));
const TL = JSON.parse(fs.readFileSync('src/timeline.json', 'utf8'));
const hook = [[0.3, 1.6, 'Sleep slips.'], [1.6, 3.0, 'Energy fades.'], [3.0, 4.4, 'Friends feel far.'], [4.6, TL.scenes[1].start - 0.2, 'Most teens never say it out loud.']];
const all = hook.concat(rows);
const p = (n, w = 2) => String(n).padStart(w, '0');
const ts = (s) => { const ms = Math.round(s * 1000); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
fs.writeFileSync('SAPA_Remaja_AI_captions.srt', all.map((r, i) => `${i + 1}\n${ts(r[0])} --> ${ts(r[1])}\n${r[2]}\n`).join('\n'));
const NAMES = {hook: 'Hook', problem: 'Problem', team: 'Team', solution: 'Solution', demo: 'Prototype demo', status: 'Done / Next', end: 'End card'};
const scene = (t) => NAMES[(TL.scenes.find((x) => t >= x.start && t < x.end) || {key: 'end'}).key];
const mmss = (s) => `${Math.floor(s / 60)}:${p(Math.floor(s % 60))}`;
let md = `# SAPA Remaja AI - narration script (English, voiced with ElevenLabs v4, ${mmss(TL.total)})\n\nTimes are positions in the final video, taken from the generated voice. The spoken wording (numbers written out) is in audio/voice_lines.json.\n\n| Time | Scene | Line |\n|---|---|---|\n`;
for (const r of all) md += `| ${mmss(r[0])}-${mmss(r[1])} | ${scene(r[0])} | ${r[2]} |\n`;
fs.writeFileSync('NARRATION_SCRIPT.md', md);
console.log(all.length, 'lines');
