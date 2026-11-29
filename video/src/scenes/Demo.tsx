import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {Backdrop, C, F, FPS, Kinetic, Tag, W, ease, sp} from '../lib';

// Local time 0 == 0:36 on the final timeline. Rectangles are in the page's CSS pixels
// (390-wide phone pages, 1440-wide staff pages), measured from the running app.
type Rect = [number, number, number, number];
type Ring = {r: Rect; at: number; until: number; label: string; tone?: string};
type Part = {from: number; src: string; h: number; chrome?: string; scroll?: [number, number][]; rings?: Ring[]; tap?: {at: number; x: number; y: number}};
type Seg = {start: number; end: number; device: 'phone' | 'laptop'; num: string; title: string; text: string; parts: Part[]};

const R = (r: Rect, at: number, until: number, label: string, tone?: string): Ring => ({r, at, until, label, tone});

const SEGS: Seg[] = [
  {start: 0, end: 7, device: 'phone', num: '01', title: 'Home', text: 'A short pause first, then one tap to check in.', parts: [
    {from: 0, src: 'p-beranda-full', chrome: 'p-beranda', h: 1407, scroll: [[0, 0], [3.4, 0], [4.6, 150]], rings: [R([16, 261, 374, 528], 0.8, 3.4, 'TAKE A PAUSE'), R([16, 588, 374, 660], 3.8, 6.8, 'ONE-TAP CHECK-IN', C.sky)]},
  ]},
  {start: 7, end: 14, device: 'phone', num: '02', title: 'Daily check-in', text: 'Six questions on a 1-5 scale. Once a day, no streaks.', parts: [
    {from: 0, src: 'p-checkin-0', h: 844, rings: [R([32, 398, 358, 460], 1.0, 6.8, 'ONE TAP · 1 TO 5')]},
    {from: 3.0, src: 'p-checkin-1', h: 844, rings: [R([32, 398, 358, 460], 0, 3.8, 'ONE TAP · 1 TO 5')], tap: {at: -0.2, x: 124, y: 429}},
  ]},
  {start: 14, end: 23, device: 'phone', num: '03', title: 'Pattern reflection', text: "Isolation Forest compares recent check-ins with the student's own baseline.", parts: [
    {from: 0, src: 'p-refleksi-full', chrome: 'p-refleksi', h: 1742, scroll: [[0, 0], [1.8, 0], [2.8, 330], [5.6, 330], [6.6, 700]], rings: [
      R([16, 146, 374, 262], 0.6, 2.2, '18 CHECK-INS'),
      R([33, 510, 357, 699], 2.9, 5.6, 'OWN BASELINE ONLY', C.sky),
      R([16, 796, 374, 1244], 6.7, 8.8, 'NOT A DIAGNOSIS', C.amber),
    ]},
  ]},
  {start: 23, end: 29, device: 'phone', num: '04', title: 'Visual reflection', text: 'Optional and 18+. Face points and the expression model run on the phone; the student confirms or corrects the estimate.', parts: [
    {from: 0, src: 'p-visual-live', h: 844, rings: [R([30, 171, 272, 191], 0.2, 1.0, 'ON-DEVICE', C.sky), R([112, 248, 266, 443], 1.0, 2.1, '478 FACE POINTS')]},
    {from: 2.2, src: 'p-visual-cap', h: 844, rings: [R([33, 534, 358, 615], 0.1, 1.4, 'RELAXED, THEN EXPRESS')]},
    {from: 3.7, src: 'p-visual-result', h: 844, rings: [R([20, 157, 370, 290], 0.2, 1.2, 'RESEMBLANCE, NOT EMOTION'), R([60, 331, 330, 555], 1.2, 2.3, '7 EXPRESSIONS', C.sky)]},
  ]},
  {start: 29, end: 37, device: 'phone', num: '05', title: 'Ask for support', text: 'The student chooses a Guru BK or the Puskesmas PKPR team.', parts: [
    {from: 0, src: 'p-dukungan', h: 844, rings: [R([16, 248, 374, 598], 0.5, 1.8, 'SCHOOL COUNSELLOR'), R([37, 337, 353, 417], 1.9, 3.9, 'MEET THE COUNSELLOR', C.sky)]},
    {from: 4.0, src: 'p-profil-full', chrome: 'p-profil', h: 1422, scroll: [[0, 0], [2.0, 0], [3.0, 260]], rings: [R([16, 120, 374, 384], 0.3, 2.0, 'PROFILE'), R([16, 582, 374, 832], 2.6, 4.0, 'TOPICS TO START', C.sky)], tap: {at: -0.35, x: 195, y: 377}},
  ]},
  {start: 37, end: 44, device: 'phone', num: '06', title: 'Share on your terms', text: 'Pick exactly what to share, then review it before sending.', parts: [
    {from: 0, src: 'p-share-full', chrome: 'p-share', h: 1793, scroll: [[0, 0], [0.6, 300], [3.2, 300], [4.2, 650]], rings: [R([16, 343, 374, 661], 0.9, 3.2, 'YOU CHOOSE HOW'), R([16, 677, 374, 1365], 3.6, 6.8, 'ONLY WHAT YOU TICK', C.sky)]},
  ]},
  {start: 44, end: 56, device: 'laptop', num: '07', title: 'Staff follow-up', text: '', parts: [
    {from: 0, src: 'd-staff-home', h: 900, rings: [R([338, 301, 1336, 521], 0.6, 3.8, "TODAY'S AGENDA")]},
    {from: 4.2, src: 'd-staff-detail', h: 900, rings: [
      R([338, 236, 952, 637], 0.6, 4.0, 'ONLY WHAT WAS SHARED'),
      R([976, 101, 1336, 408], 4.0, 6.0, 'HUMAN FOLLOW-UP', C.sky),
      R([976, 425, 1336, 513], 6.0, 7.6, 'MEETING', C.amber),
    ]},
  ]},
];

const scrollAt = (keys: [number, number][] | undefined, t: number) => {
  if (!keys || !keys.length) return 0;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, ya] = keys[i], [b, yb] = keys[i + 1];
    if (t >= a && t <= b) return ease(t * FPS, a * FPS, b * FPS, ya, yb);
  }
  return keys[keys.length - 1][1];
};

/** One app page inside a device screen: scrolls, shows rings and an optional tap ripple. */
const Page: React.FC<{part: Part; t: number; lw: number; vh: number; scale: number}> = ({part, t, lw, vh, scale}) => {
  const y = Math.min(scrollAt(part.scroll, t), Math.max(0, part.h - vh));
  const f = Math.round(t * FPS);
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: lw, height: part.h, transformOrigin: '0 0', transform: `scale(${scale}) translateY(${-y}px)`}}>
        <Img src={staticFile(`shots/${part.src}.png`)} style={{width: lw, height: part.h, display: 'block'}} />
        {(part.rings || []).map((g, i) => {
          if (t < g.at || t > g.until) return null;
          const pin = sp(f, g.at * FPS, {damping: 14, stiffness: 170});
          const out = Math.max(0, Math.min(1, (g.until - t) / 0.25));
          const o = Math.min(1, pin * 1.5) * out;
          const u = 1 / scale;
          const tone = g.tone || C.violet;
          const pad = 6;
          return (
            <div key={i} style={{position: 'absolute', left: g.r[0] - pad, top: g.r[1] - pad, width: g.r[2] - g.r[0] + pad * 2, height: g.r[3] - g.r[1] + pad * 2, border: `${4.5 * u}px solid ${tone}`, borderRadius: 22, opacity: o, transform: `scale(${0.95 + 0.05 * pin})`, boxShadow: `0 0 ${26 * u}px ${tone}66`}}>
              <div style={{position: 'absolute', right: -2, bottom: '100%', marginBottom: 8 * u, background: tone, color: '#fff', fontFamily: F, fontWeight: 800, fontSize: 21 * u, letterSpacing: 1.6 * u, padding: `${5 * u}px ${13 * u}px`, borderRadius: 999, whiteSpace: 'nowrap'}}>{g.label}</div>
            </div>
          );
        })}
        {part.tap && t - part.tap.at > 0 && t - part.tap.at < 0.7 && (() => {
          const k = (t - part.tap!.at) / 0.7;
          return <div style={{position: 'absolute', left: part.tap!.x - 40, top: part.tap!.y - 40, width: 80, height: 80, borderRadius: '50%', border: `4px solid ${C.violet}`, opacity: 1 - k, transform: `scale(${0.4 + k * 0.9})`, background: 'rgba(108,95,214,.18)'}} />;
        })()}
      </div>
      {part.chrome && (
        <>
          <Img src={staticFile(`shots/${part.chrome}-head.png`)} style={{position: 'absolute', left: 0, top: 0, width: lw * scale, height: 72 * scale}} />
          <Img src={staticFile(`shots/${part.chrome}-nav.png`)} style={{position: 'absolute', left: 0, bottom: 0, width: lw * scale, height: 96 * scale}} />
        </>
      )}
    </div>
  );
};

const PW = 390, PH = 844, PS = 0.95; // phone screen in CSS px and its scale on the 1080p canvas
const LW = 1440, LH = 900, LS = 0.8;

const Screen: React.FC<{seg: Seg; t: number; lw: number; vh: number; scale: number}> = ({seg, t, lw, vh, scale}) => (
  <>
    {seg.parts.map((p, i) => {
      const next = seg.parts[i + 1];
      const end = next ? next.from : seg.end - seg.start;
      if (t < p.from - 0.01 || t > end + 0.3) return null;
      const fadeIn = i === 0 ? 1 : Math.min(1, (t - p.from) / 0.3);
      return (
        <div key={i} style={{position: 'absolute', inset: 0, opacity: fadeIn, transform: `translateX(${(1 - fadeIn) * 40}px)`}}>
          <Page part={p} t={t - p.from} lw={lw} vh={vh} scale={scale} />
        </div>
      );
    })}
  </>
);

const Phone: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{width: PW * PS + 28, borderRadius: 64, padding: 14, background: '#0D1020', boxShadow: '0 60px 120px -30px rgba(40,30,110,.55), inset 0 0 0 2px #3A3F55'}}>
    <div style={{position: 'relative', width: PW * PS, height: (PH + 40) * PS, borderRadius: 50, overflow: 'hidden', background: '#F7F5FF'}}>
      <div style={{height: 40 * PS, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 34px', fontFamily: F, fontWeight: 600, fontSize: 16, color: C.ink}}>
        <span>9:41</span>
        <span style={{letterSpacing: 2}}>●●● ▮</span>
      </div>
      <div style={{position: 'absolute', top: 10, left: '50%', marginLeft: -54, width: 108, height: 30, borderRadius: 20, background: '#000'}} />
      <div style={{position: 'absolute', top: 40 * PS, left: 0, width: PW * PS, height: PH * PS, overflow: 'hidden'}}>{children}</div>
    </div>
  </div>
);

const Laptop: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div>
    <div style={{borderRadius: '26px 26px 0 0', padding: '20px 20px 24px', background: '#0D1020', boxShadow: 'inset 0 0 0 2px #3A3F55, 0 60px 120px -40px rgba(40,30,110,.55)'}}>
      <div style={{position: 'relative', width: LW * LS, height: LH * LS, overflow: 'hidden', borderRadius: 6, background: '#F4F2FB'}}>{children}</div>
    </div>
    <div style={{height: 24, margin: '0 -60px', borderRadius: '0 0 24px 24px', background: 'linear-gradient(#DCDEE8,#A9ADBD)'}} />
  </div>
);

export const Demo: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const seg = SEGS.find((s) => t >= s.start && t < s.end) || SEGS[SEGS.length - 1];
  const lt = t - seg.start;
  const cuts = SEGS.map((s) => s.start).slice(1);
  let kick = 0;
  cuts.forEach((c, i) => { kick += Math.max(0, 1 - Math.abs(t - c) / 0.45) * (i % 2 ? 1 : -1); });
  const ry = Math.sin(t * 0.3) * 5 + kick * 5;
  const rx = Math.cos(t * 0.23) * 2 + 1;
  const inP = sp(f, 0, {damping: 16, stiffness: 90});
  const laptop = seg.device === 'laptop';
  const lIn = laptop ? sp(f, Math.round(seg.start * FPS), {damping: 16, stiffness: 90}) : 0;
  return (
    <AbsoluteFill>
      <Backdrop offset={1200} />
      <AbsoluteFill style={{perspective: 2200}}>
        {!laptop && (
          <div style={{position: 'absolute', left: 290, top: 34, transform: `translateY(${(1 - inP) * 140}px) rotateX(${rx}deg) rotateY(${ry + 6}deg)`, opacity: inP}}>
            <Phone>
              <Screen seg={seg} t={lt} lw={PW} vh={PH} scale={PS} />
            </Phone>
          </div>
        )}
        {laptop && (
          <div style={{position: 'absolute', left: (W - LW * LS - 40) / 2, top: 42, transform: `translateY(${(1 - lIn) * 120}px) rotateX(${rx * 0.6}deg) rotateY(${ry * 0.5}deg)`, opacity: lIn}}>
            <Laptop>
              <Screen seg={seg} t={lt} lw={LW} vh={LH} scale={LS} />
            </Laptop>
          </div>
        )}
      </AbsoluteFill>
      {!laptop && (
        <div key={seg.num} style={{position: 'absolute', left: 860, top: 250, width: 900}}>
          <div style={{fontFamily: F, fontWeight: 800, fontSize: 30, letterSpacing: 4, color: C.violet, opacity: sp(f, Math.round(seg.start * FPS))}}>{seg.num} / 07</div>
          <div style={{marginTop: 16}}>
            <Kinetic text={seg.title} size={92} delay={Math.round(seg.start * FPS) + 3} />
          </div>
          <div style={{marginTop: 26, fontFamily: F, fontWeight: 500, fontSize: 38, lineHeight: 1.35, color: C.mute, maxWidth: 820, opacity: ease(f, seg.start * FPS + 10, seg.start * FPS + 24, 0, 1)}}>{seg.text}</div>
        </div>
      )}
      <div style={{position: 'absolute', left: laptop ? 300 : 860, top: laptop ? 870 : 160}}>
        <Tag text="PROTOTYPE · SYNTHETIC DEMO DATA" />
      </div>
      {laptop && <div style={{position: 'absolute', right: 300, top: 872, fontFamily: F, fontWeight: 700, fontSize: 22, letterSpacing: 4, color: C.mute}}>07 / 07  STAFF FOLLOW-UP</div>}
    </AbsoluteFill>
  );
};
