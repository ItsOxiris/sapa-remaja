"""Synthesise the SAPA video score: a calm pad + soft plucks + light SFX on the 116 s timeline.
Every sound is generated here with numpy (no third-party samples, nothing to license).
Run: python audio/make_score.py  ->  public/audio/score.wav (48 kHz stereo)"""
import os, wave, json
import numpy as np

TL = json.load(open(os.path.join(os.path.dirname(__file__), "..", "src", "timeline.json")))
SC = {x["key"]: x for x in TL["scenes"]}

SR = 48000
TOTAL = TL['total']
N = int(SR * TOTAL)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR
L = np.zeros(N)
R = np.zeros(N)


def add(sig, at, pan=0.0, gain=1.0):
    i = int(at * SR)
    if i >= N:
        return
    sig = sig[: N - i] * gain
    L[i:i + len(sig)] += sig * (1 - max(0, pan))
    R[i:i + len(sig)] += sig * (1 + min(0, pan))


def note(f):
    return 440.0 * 2 ** ((f - 69) / 12)


def env(n, a, r):
    e = np.ones(n)
    ai, ri = int(a * SR), int(r * SR)
    e[:ai] = np.linspace(0, 1, ai)
    e[-ri:] *= np.linspace(1, 0, ri)
    return e


# Pad: Fmaj7 - Am7 - Cmaj7 - G6, 4 s per chord, warm detuned sines.
CHORDS = [[53, 57, 60, 64], [57, 60, 64, 67], [48, 55, 59, 64], [55, 59, 62, 64]]
CH = 4.0
for k in range(int(TOTAL / CH) + 1):
    ch = CHORDS[k % 4]
    n = int((CH + 1.2) * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for m in ch:
        for d in (-0.15, 0.15):
            s += np.sin(2 * np.pi * note(m + 12) * (1 + d / 100) * t)
    s *= env(n, 1.2, 1.4) / (len(ch) * 2)
    add(s, k * CH, gain=0.16)
    # bass root
    b = np.sin(2 * np.pi * note(ch[0] - 12) * t) * env(n, 0.4, 1.2)
    add(b, k * CH, gain=0.09)

# Plucks: gentle arpeggio on eighth notes from 0:26 (solution) to 1:48, quieter under the demo narration captions.
step = CH / 8
for k in range(int(SC['solution']['start'] / step), int(SC['end']['start'] / step)):
    tt = k * step
    ch = CHORDS[int(tt // CH) % 4]
    m = ch[[0, 2, 1, 3, 2, 1, 3, 2][k % 8]] + 24
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * note(m) * t) + 0.3 * np.sin(2 * np.pi * note(m) * 2 * t)) * np.exp(-t * 6)
    g = 0.06
    add(s, tt, pan=0.35 if k % 2 else -0.35, gain=g)


def whoosh(dur=0.7):
    n = int(dur * SR)
    noise = rng.standard_normal(n)
    # sweep a simple one-pole low-pass from dark to bright and back
    out = np.zeros(n)
    y = 0.0
    for i in range(n):
        p = i / n
        a = 0.02 + 0.25 * np.sin(np.pi * p)
        y += a * (noise[i] - y)
        out[i] = y
    return out * np.sin(np.pi * np.linspace(0, 1, n)) ** 2


def chime(m, dur=1.4):
    n = int(dur * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * note(m) * t) + 0.4 * np.sin(2 * np.pi * note(m + 12) * t)) * np.exp(-t * 3.5)


def tick():
    n = int(0.08 * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 60)


W = whoosh()
for c in [x['start'] for x in TL['scenes'][1:]]:
    add(W, c - 0.35, gain=0.55)
# hook beats and the turn
for at in (0.25, 0.9, 1.55):
    add(tick(), at, gain=0.25)
add(chime(76), 4.6, gain=0.22)
# big numbers, logo reveal, end card
add(chime(79), SC['problem']['start'] + 1.6, gain=0.18)
add(chime(83), SC['problem']['start'] + 2.6, gain=0.18)
add(chime(72), SC['solution']['start'] + 0.2, gain=0.25)
add(chime(84), SC['end']['start'] + 0.2, gain=0.25)
# demo chapter changes and taps (local demo times + 36 s)
for sg in SC['demo']['segs']:
    add(tick(), sg['start'] + 0.05, gain=0.18)

mix = np.stack([L, R], axis=1)
# duck the music under the narration (about -9 dB, 0.25 s ramps)
duck = np.ones(N)
for v in TL['voice']:
    a, b = int((v['at'] - 0.25) * SR), int((v['at'] + v['len'] + 0.3) * SR)
    duck[max(0, a):min(N, b)] = 0.35
k = int(0.25 * SR)
cs = np.concatenate([[0.0], np.cumsum(duck)])
idx = np.clip(np.arange(N) + k // 2, k, N)
duck = (cs[idx] - cs[idx - k]) / k
mix *= duck[:, None]
fade = np.ones(N)
fade[: int(1.0 * SR)] = np.linspace(0, 1, int(1.0 * SR))
fade[-int(3.0 * SR):] = np.linspace(1, 0, int(3.0 * SR))
mix *= fade[:, None]
peak = np.max(np.abs(mix))
mix *= 0.42 / peak  # music bed sits under the voice
os.makedirs(os.path.join(os.path.dirname(__file__), '..', 'public', 'audio'), exist_ok=True)
out = os.path.join(os.path.dirname(__file__), '..', 'public', 'audio', 'score.wav')
with wave.open(out, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print('wrote', out, f'{TOTAL:.0f}s', 'rms dBFS', round(20 * np.log10(np.sqrt(np.mean(mix ** 2))), 1))
