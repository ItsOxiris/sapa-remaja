// ELEVEN_API_KEY=... node audio/gen_voice.mjs  -> audio/voice/<id>.mp3 + <id>.json (character timings)
// Existing clips are skipped so a re-run never spends characters twice. The key is read from the environment only.
import fs from 'node:fs';
const KEY = process.env.ELEVEN_API_KEY, VOICE = process.env.ELEVEN_VOICE || 'EXAVITQu4vr4xnSDxMaL', MODEL = process.env.ELEVEN_MODEL || 'eleven_v4';
if (!KEY) throw new Error('set ELEVEN_API_KEY');
const clips = JSON.parse(fs.readFileSync('audio/voice_lines.json', 'utf8'));
for (const c of clips) {
  const mp3 = `audio/voice/${c.id}.mp3`;
  if (fs.existsSync(mp3)) { console.log('skip', c.id); continue; }
  const text = c.lines.map((l) => l[0]).join(' ');
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST', headers: {'xi-api-key': KEY, 'Content-Type': 'application/json'},
    body: JSON.stringify({text, model_id: MODEL, voice_settings: {stability: 0.5, similarity_boost: 0.75, style: 0.1, speed: 1.0}}),
  });
  if (!r.ok) { console.log('FAIL', c.id, r.status, (await r.text()).slice(0, 300)); break; }
  const j = await r.json();
  fs.writeFileSync(mp3, Buffer.from(j.audio_base64, 'base64'));
  fs.writeFileSync(`audio/voice/${c.id}.json`, JSON.stringify({text, alignment: j.alignment || j.normalized_alignment}));
  const a = j.alignment; console.log('ok', c.id, a ? a.character_end_times_seconds.at(-1).toFixed(2) + 's' : 'no alignment');
}
