# SAPA Remaja AI - semifinal video (Remotion)

1920x1080, 30 fps, 1:56 (STACK limit: 2:00, 1080p, English narration or subtitles). English captions are burned in.

## Render
```bash
cd video
npm install
python audio/make_score.py                       # music + SFX, all synthesised (no third-party audio)
npx remotion render src/index.ts Main out/SAPA_Remaja_AI_STACK2026.mp4 --codec=h264 --crf=18 \
  --browser-executable="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
node stills.mjs 12 46 100                         # quick stills to out/stills/ for checking a change
npx remotion studio src/index.ts                  # scrub the timeline
```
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
