# SAPA Remaja AI - ElevenLabs narration script

Same words as the on-screen captions (`src/captions.ts`), rewritten so the voice reads numbers and acronyms correctly. Square-bracket tags are ElevenLabs audio tags for the expressive model (v3 style). If your model version ignores or reads them aloud, delete the tags; the text works without them.

## Settings (suggested)
- Model: the newest expressive model in your account (v3 or later).
- Voice: warm, calm young-adult English voice (female or male), not a "news" voice. Examples to try in the Voice Library: a soft conversational narrator.
- Stability: Natural (about 50). Similarity: about 75. Style: low (0-15). Speed: 1.0, raise to 1.05-1.1 only if a section runs long.
- Generate **one clip per section** below (8 clips). That keeps each clip inside its time window and makes retakes cheap.

## How to fit it to the video
Each section has a window. Place the clip at the window start. If a clip runs longer than its window, either speed it up slightly, or send the 8 files back and I will re-time the captions and scenes to the real audio (as was done for ColdTrack with `align_voice.py`). Lower the music by about 6 dB under the voice.

---

### 1. Hook (0:00 - 0:07, about 6 s)
```
[softly] Sleep slips. [short pause] Energy fades. [short pause] Friends feel far. [pause] [gently] Most teens never say it out loud.
```

### 2. Problem (0:07 - 0:19, about 11 s)
```
In March twenty twenty-six, Indonesia's free health check screened about seven million children. [short pause] Four point four percent showed anxiety symptoms, and four point eight percent showed depressive symptoms. [pause] [thoughtful] A one-time screening sees a single day. Change happens over weeks.
```

### 3. Team (0:19 - 0:26, about 6 s)
```
[warmly] We are team P K S M W, building SAPA Remaja A I for STACK twenty twenty-six.
```

### 4. Solution (0:26 - 0:36, about 9 s)
```
SAPA Remaja A I is a calm space for teens to notice their own patterns. [short pause] A I compares each student only with their own past, and the student decides whether to reach out.
```

### 5. Prototype demo, student side (0:36 - 1:05, about 28 s)
```
Every day starts at home: a short pause, and one tap to check in. [pause]
Six quick questions on sleep, mood, energy, focus, interest and connection, once a day. [pause]
After a few weeks, an Isolation Forest compares recent check-ins with the student's own baseline, [short pause] never with other students. [pause]
Visual reflection is optional, for eighteen and over only. The face model runs on the phone, and no image is uploaded.
```

### 6. Prototype demo, support and staff (1:05 - 1:32, about 26 s)
```
When a student wants to talk, they choose a school counsellor or the Puskesmas youth team. [pause]
They pick exactly what to share, and review it before anything is sent. [pause]
Staff see only what the student shared, record the follow-up, and confirm a meeting. [short pause]
[firmly] A I never refers anyone on its own, and every access is audited.
```

### 7. Done and next (1:32 - 1:48, about 15 s)
```
Done: the student, staff and admin prototype, server-side consent and age gates, and forty-seven automated tests. [short pause]
Our expression model reaches forty-five point five percent on unseen people, against fourteen point three percent chance. [pause]
Next: evaluate the pattern model, test with users, and partner with schools and a Puskesmas after legal review.
```

### 8. End card (1:48 - 1:56, about 6 s)
```
[warmly] SAPA Remaja A I. [pause] [softly] Kenali diri. Rawat diri. Tumbuh bersama.
```

## Pronunciation notes
- **SAPA Remaja**: "SAH-pah reh-MAH-jah". If the voice says "SAP-uh", type it as `Saapa Remaja` for that clip only.
- **Puskesmas**: "poos-KESS-mahs". **Kenali diri. Rawat diri. Tumbuh bersama.**: Indonesian; if the English voice struggles, record this last line yourself or use an Indonesian voice for clip 8.
- **P K S M W** is spelled out letter by letter on purpose.
