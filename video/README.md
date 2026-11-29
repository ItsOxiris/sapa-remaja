# SAPA Remaja AI - semifinal video (Remotion)

1920x1080, 30 fps, about 1:59, English voice-over (ElevenLabs v4) plus burned-in captions (STACK limit: 2:00, 1080p, English narration or subtitles). English captions are burned in.

## Render
```bash
cd video
npm install
# 1. narration (ElevenLabs v4, voice Sarah). Existing clips are skipped, so this never spends characters twice.
ELEVEN_API_KEY=<your key> node audio/gen_voice.mjs      # never commit the key
# 2. timeline, captions and tempo-adjusted voice from the real clip lengths (fails if over 2:00)
node audio/build_timeline.mjs && node make_captions.mjs
# 3. music + SFX, ducked under the voice (all synthesised, no third-party audio)
python audio/make_score.py
# 4. render, then normalise loudness to -16 LUFS
npx remotion render src/index.ts Main out/SAPA_Remaja_AI_STACK2026.mp4 --codec=h264 --crf=18   --browser-executable="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
ffmpeg -i out/SAPA_Remaja_AI_STACK2026.mp4 -c:v copy -af loudnorm=I=-16:TP=-1.5:LRA=11 -c:a aac -b:a 192k out/SAPA_final.mp4
node stills.mjs 12 46 100                         # quick stills to out/stills/ for checking a change
```
To change a spoken line: edit `audio/voice_lines.json` (spoken text, caption text), delete that clip's files in `audio/voice/`, and run steps 1-4.
Edge is used as the browser because Windows App Control may block Remotion's own Chrome download.

## Files
- `src/Main.tsx` scene order and cut times; `src/scenes/*` one file per part (Intro: hook/problem/team/solution, Demo, Outro: done-next/end).
- `src/captions.ts` captions; `SAPA_Remaja_AI_captions.srt` and `NARRATION_SCRIPT.md` hold the same lines.
- `public/shots/*` app screens captured from the running prototype with the synthetic seed accounts (`siswa18`, `konselor_a`). Re-capture after UI changes, then re-check the ring rectangles in `src/scenes/Demo.tsx`.
- `audio/make_score.py` writes `public/audio/score.wav`.

## Honesty notes
- Every screen shows synthetic demo data and is tagged "PROTOTYPE · SYNTHETIC DEMO DATA".
- Counsellor portraits in the app are AI-generated examples, not real staff.
- The CKG figures (4.4% anxiety, 4.8% depressive symptoms, about 7 million children, March 2026) are the proposal's reference [1].
