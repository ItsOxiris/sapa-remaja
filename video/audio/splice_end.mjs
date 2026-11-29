// Replace the "AI" in the end clip with the "A.I." spoken inside an all-English sentence (11-staff), so it is "ay-eye".
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const load = (id) => JSON.parse(fs.readFileSync(`audio/voice/${id}.json`, 'utf8'));
const end = load('13-end'), st = load('11-staff');
const ea = end.alignment, sa = st.alignment;
const iR = end.text.indexOf('Remaja') + 5, iK = end.text.indexOf('Kenali');
const iA = st.text.indexOf('A.I. never');
const aEnd = sa.character_end_times_seconds[iA + 3];
const s1 = ea.character_end_times_seconds[iR] + 0.06, s3 = ea.character_start_times_seconds[iK] - 0.05;
const b0 = Math.max(0, sa.character_start_times_seconds[iA] - 0.04), b1 = aEnd + 0.06;
const cut = (src, a, b, out) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-ss', a.toFixed(3), '-to', b.toFixed(3), '-ar', '44100', '-ac', '1', out]);
if (!fs.existsSync('audio/voice/13-end.orig.mp3')) fs.copyFileSync('audio/voice/13-end.mp3', 'audio/voice/13-end.orig.mp3');
cut('audio/voice/13-end.orig.mp3', 0, s1, 'audio/voice/_a.wav');
cut('audio/voice/11-staff.mp3', b0, b1, 'audio/voice/_b.wav');
cut('audio/voice/13-end.orig.mp3', s3, 99, 'audio/voice/_c.wav');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', 'audio/voice/_a.wav', '-i', 'audio/voice/_b.wav', '-i', 'audio/voice/_c.wav', '-filter_complex', '[0][1][2]concat=n=3:v=0:a=1', '-c:a', 'libmp3lame', '-b:a', '128k', 'audio/voice/13-end.mp3']);
for (const f of ['_a', '_b', '_c']) fs.unlinkSync(`audio/voice/${f}.wav`);
// rebuild character timings for "Sah-pah Remaja AI. Kenali ..." so captions stay aligned
const text = end.text.slice(0, iR + 1) + ' AI. ' + end.text.slice(iK);
const bLen = b1 - b0, shiftC = s1 + bLen - s3;
const S = [], E = [];
for (let i = 0; i <= iR; i++) { S.push(ea.character_start_times_seconds[i]); E.push(ea.character_end_times_seconds[i]); }
const ai = ' AI. ';
for (let k = 0; k < ai.length; k++) { const t = s1 + (bLen * k) / ai.length; S.push(t); E.push(t + bLen / ai.length); }
for (let i = iK; i < end.text.length; i++) { S.push(ea.character_start_times_seconds[i] + shiftC); E.push(ea.character_end_times_seconds[i] + shiftC); }
fs.writeFileSync('audio/voice/13-end.json', JSON.stringify({text, alignment: {characters: [...text], character_start_times_seconds: S, character_end_times_seconds: E}, spliced: true}));
console.log('spliced: Remaja ->', s1.toFixed(2), 's + AI', bLen.toFixed(2), 's + rest; total', E.at(-1).toFixed(2), 's');
