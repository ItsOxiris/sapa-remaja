// Cuts the spoken "AI" after "Remaja" out of a clip (audio + character timings + voice_lines), no new TTS.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const id = process.argv[2], src = process.argv[3] || `audio/voice/${id}.mp3`;
const j = JSON.parse(fs.readFileSync(`audio/voice/${id}.json`, 'utf8'));
const orig = src.endsWith('.orig.mp3') ? JSON.parse(fs.readFileSync(`audio/voice/${id}.orig.json`, 'utf8')) : j;
const a = orig.alignment, text = orig.text;
const m = text.match(/Remaja( A\.I\.| AI)/); if (!m) throw new Error('no AI in ' + id);
const iR = m.index + 5, iX = m.index + 6 + m[1].length; // last char of Remaja, first char after the AI token
const cut0 = a.character_end_times_seconds[iR] + 0.03;
let k = iX; while (k < text.length && text[k] === ' ') k++;
const cut1 = k < text.length ? a.character_start_times_seconds[k] - 0.12 : a.character_end_times_seconds.at(-1);
const run = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args]);
run(['-i', src, '-ss', '0', '-to', cut0.toFixed(3), '-ar', '44100', '-ac', '1', 'audio/voice/_a.wav']);
const parts = ['audio/voice/_a.wav'];
if (k < text.length) { run(['-i', src, '-ss', cut1.toFixed(3), '-ar', '44100', '-ac', '1', 'audio/voice/_c.wav']); parts.push('audio/voice/_c.wav'); }
run([...parts.flatMap((p) => ['-i', p]), '-filter_complex', parts.map((_, i) => `[${i}]`).join('') + `concat=n=${parts.length}:v=0:a=1`, '-c:a', 'libmp3lame', '-b:a', '128k', `audio/voice/${id}.mp3`]);
parts.forEach((p) => fs.unlinkSync(p));
const punct = text.slice(m.index + 6, iX).replace(/[^.,]/g, '').slice(-1) || '';
const keep = m[1].endsWith('.') && m[1] === ' A.I.' ? '' : '';
const newText = text.slice(0, iR + 1) + (text[iX] === ' ' || iX >= text.length ? '' : '') + text.slice(iX);
const S = [], E = [], shift = cut1 - cut0;
for (let i = 0; i <= iR; i++) { S.push(a.character_start_times_seconds[i]); E.push(a.character_end_times_seconds[i]); }
for (let i = iX; i < text.length; i++) { S.push(Math.max(cut0, a.character_start_times_seconds[i] - shift)); E.push(Math.max(cut0, a.character_end_times_seconds[i] - shift)); }
void punct; void keep;
fs.writeFileSync(`audio/voice/${id}.json`, JSON.stringify({text: newText, alignment: {characters: [...newText], character_start_times_seconds: S, character_end_times_seconds: E}}));
const L = JSON.parse(fs.readFileSync('audio/voice_lines.json', 'utf8'));
for (const ln of L.find((c) => c.id === id).lines) { ln[0] = ln[0].replace(/Remaja( A\.I\.| AI)/, 'Remaja'); ln[1] = ln[1].replace(/Remaja AI/, 'Remaja'); }
fs.writeFileSync('audio/voice_lines.json', JSON.stringify(L, null, 1));
console.log(id, '|', newText, '|', E.at(-1).toFixed(2) + 's');
