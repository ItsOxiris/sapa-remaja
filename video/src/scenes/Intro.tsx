import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {Backdrop, C, F, GRAD, Kinetic, Tag, ease, sec, sp} from '../lib';

/** 0:00-0:07 Hook: three quiet signals, then the turn. */
export const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const lines: [string, number][] = [['Sleep slips.', 6], ['Energy fades.', 26], ['Friends feel far.', 46]];
  const turn = sec(4.2);
  const dim = ease(f, turn - 6, turn + 10, 1, 0.28);
  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{padding: '170px 200px', flexDirection: 'column', gap: 18}}>
        {lines.map(([t, d], i) => (
          <div key={i} style={{opacity: dim, transform: `translateX(${(1 - sp(f, d)) * -40}px)`}}>
            <Kinetic text={t} size={118} delay={d} />
          </div>
        ))}
        <div style={{marginTop: 34}}>
          <Kinetic text="Most teens never say it out loud." size={76} delay={turn} weight={700} grad />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** One student's slowly drifting mood across ten weeks, with a single screening day marked. */
const DriftChart: React.FC<{start: number}> = ({start}) => {
  const f = useCurrentFrame();
  const pts = [4.1, 4.0, 4.2, 3.9, 4.0, 3.8, 3.7, 3.5, 3.6, 3.3, 3.2, 3.0, 2.8, 2.7, 2.5, 2.4];
  const Wc = 820, Hc = 330, L = 50, T = 30;
  const x = (i: number) => L + (i * (Wc - L - 20)) / (pts.length - 1);
  const y = (v: number) => T + ((5 - v) / 4) * (Hc - T - 40);
  const draw = ease(f, start, start + sec(2.2), 0, 1);
  const n = Math.max(1, Math.floor(draw * (pts.length - 1)) + 1);
  const path = pts.slice(0, n).map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ');
  const scr = 4; // screening day
  const sOn = sp(f, start + sec(2.4));
  return (
    <svg width={Wc} height={Hc + 40} style={{overflow: 'visible'}}>
      {[1, 3, 5].map((g) => (
        <g key={g}>
          <line x1={L} x2={Wc - 10} y1={y(g)} y2={y(g)} stroke="#DCD6F5" strokeWidth={2} />
          <text x={L - 18} y={y(g) + 7} fontSize={20} fill={C.mute} textAnchor="end" fontFamily={F}>{g}</text>
        </g>
      ))}
      <path d={path} fill="none" stroke={C.violet} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
      {pts.slice(0, n).map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={7} fill={C.violet} stroke="#fff" strokeWidth={3} />)}
      <g opacity={sOn} transform={`translate(${x(scr)}, ${y(pts[scr])})`}>
        <circle r={22 * sOn} fill="none" stroke={C.amber} strokeWidth={5} />
        <rect x={-110} y={-86} width={220} height={44} rx={22} fill={C.amber} />
        <text y={-56} fontSize={22} fontWeight={700} fill="#fff" textAnchor="middle" fontFamily={F}>Screening day: "fine"</text>
      </g>
      <text x={L} y={Hc + 30} fontSize={20} fill={C.mute} fontFamily={F}>Week 1</text>
      <text x={Wc - 10} y={Hc + 30} fontSize={20} fill={C.mute} textAnchor="end" fontFamily={F}>Week 10</text>
    </svg>
  );
};

/** 0:07-0:19 Problem: national numbers, then why one-off screening misses it. */
export const Problem: React.FC = () => {
  const f = useCurrentFrame();
  const count = (to: number, at: number) => (to * ease(f, at, at + 40, 0, 1)).toFixed(1);
  const part2 = sec(8.2);
  const a = ease(f, part2 - 14, part2 - 2, 1, 0); // first half is fully gone before the gap appears
  return (
    <AbsoluteFill>
      <Backdrop offset={300} />
      <AbsoluteFill style={{padding: '0 170px 120px', justifyContent: 'center', opacity: a}}>
        <Tag text="CEK KESEHATAN GRATIS · MARCH 2026" />
        <div style={{marginTop: 26}}>
          <Kinetic text="About 7 million children screened." size={64} delay={6} weight={700} />
        </div>
        <div style={{display: 'flex', gap: 60, marginTop: 70}}>
          {[
            [4.4, 'showed anxiety symptoms', 40],
            [4.8, 'showed depressive symptoms', 70],
          ].map(([v, l, d], i) => {
            const p = sp(f, d as number);
            return (
              <div key={i} style={{width: 640, borderRadius: 40, padding: '44px 50px', background: i ? C.ink : C.white, color: i ? '#fff' : C.ink, boxShadow: '0 30px 80px -40px rgba(60,50,140,.45)', transform: `translateY(${(1 - p) * 60}px)`, opacity: Math.min(1, p * 2)}}>
                <div style={{fontFamily: F, fontWeight: 800, fontSize: 150, lineHeight: 1, letterSpacing: -5, color: i ? C.violetSoft : C.violet}}>{count(v as number, d as number)}%</div>
                <div style={{fontFamily: F, fontWeight: 500, fontSize: 36, marginTop: 14}}>{l}</div>
              </div>
            );
          })}
        </div>
        <div style={{marginTop: 40, fontFamily: F, fontSize: 22, color: C.mute}}>Source: Ministry of Health of Indonesia (2026), CKG mental health screening report.</div>
      </AbsoluteFill>
      {f >= part2 && (
        <AbsoluteFill style={{padding: '0 170px 110px', flexDirection: 'row', alignItems: 'center', gap: 80}}>
          <div style={{width: 640}}>
            <Tag text="THE GAP" />
            <div style={{marginTop: 24}}>
              <Kinetic text="One screening sees one day." size={70} delay={part2 + 4} weight={800} />
            </div>
            <div style={{marginTop: 18}}>
              <Kinetic text="Change happens over weeks." size={70} delay={part2 + 22} weight={800} grad />
            </div>
          </div>
          <div style={{borderRadius: 40, background: C.white, padding: '40px 40px 24px', boxShadow: '0 40px 90px -40px rgba(60,50,140,.45)', opacity: sp(f, part2 + 6)}}>
            <div style={{fontFamily: F, fontWeight: 700, fontSize: 26, color: C.ink, marginBottom: 14}}>One student's mood, self-reported</div>
            <DriftChart start={part2 + 10} />
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// [name, role, photo, crop: background-size % (0 = cover), focus x %, focus y %]
const TEAM: [string, string, string, number, number, number][] = [
  ['Muhammad Farrel Krisnanegara', 'Team Lead', 'farrel', 0, 50, 55],
  ['Naufalziyadh Alif Bintang Shaeky', 'AI Engineer', 'falz', 0, 50, 0],
  ['Tetah', 'Full-Stack Developer', 'tetah', 200, 51, 40],
  ['Muhammad Ismail Rizky', 'UI/UX Designer', 'ismail', 0, 50, 100],
];

/** 0:19-0:26 Team. */
export const Team: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Backdrop offset={600} />
      <AbsoluteFill style={{padding: '0 170px 120px', justifyContent: 'center'}}>
        <Tag text="STACK 2026 · CASE 2: STRONGER COMMUNITIES AND EVERYDAY SERVICES" />
        <div style={{marginTop: 26, display: 'flex', alignItems: 'baseline', gap: 28}}>
          <Kinetic text="Team PKSMW" size={96} delay={4} />
        </div>
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 26, marginTop: 34}}>
          {TEAM.map(([n, r, img, zoom, fx, fy], i) => {
            const p = sp(f, 16 + i * 6);
            const kb = 1 + 0.04 * Math.min(1, f / 200);
            return (
              <div key={n} style={{borderRadius: 34, overflow: 'hidden', background: i === 0 ? C.ink : C.white, color: i === 0 ? '#fff' : C.ink, boxShadow: '0 30px 70px -40px rgba(60,50,140,.5)', transform: `translateY(${(1 - p) * 70}px)`, opacity: Math.min(1, p * 2)}}>
                <div style={{height: 410, overflow: 'hidden', background: C.lilac}}>
                  <div style={{width: '100%', height: '100%', backgroundImage: `url(${staticFile(`team/${img}.jpg`)})`, backgroundSize: zoom ? `${zoom}%` : 'cover', backgroundPosition: `${fx}% ${fy}%`, backgroundRepeat: 'no-repeat', transform: `scale(${kb})`}} />
                </div>
                <div style={{padding: '22px 26px 26px'}}>
                  <div style={{fontFamily: F, fontWeight: 600, fontSize: 18, letterSpacing: 2.5, textTransform: 'uppercase', color: i === 0 ? C.violetSoft : C.violet}}>{r}</div>
                  <div style={{fontFamily: F, fontWeight: 700, fontSize: 27, lineHeight: 1.2, marginTop: 8, minHeight: 66}}>{n}</div>
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** 0:26-0:36 Solution: the logo, then the three-step promise. */
export const Solution: React.FC = () => {
  const f = useCurrentFrame();
  const lp = sp(f, 4, {damping: 13, stiffness: 110});
  const up = ease(f, sec(3.2), sec(4.2), 0, 1);
  const steps: [string, string, string][] = [
    ['01', 'Check in', 'Six quick questions, about one minute, once a day'],
    ['02', 'See your own pattern', "AI compares recent check-ins with the student's own baseline"],
    ['03', 'Reach a human, if you choose', 'Guru BK or the Puskesmas PKPR team, with only what you share'],
  ];
  return (
    <AbsoluteFill>
      <Backdrop offset={900} />
      <AbsoluteFill style={{alignItems: 'center'}}>
        <div style={{marginTop: 300 - up * 210, transform: `scale(${(0.7 + 0.3 * lp) * (1 - up * 0.42)})`, opacity: Math.min(1, lp * 1.5)}}>
          <Img src={staticFile('sapa-full.png')} style={{width: 980}} />
        </div>
        <div style={{display: 'flex', gap: 30, marginTop: 30, opacity: up, padding: '0 150px'}}>
          {steps.map(([n, t, d], i) => {
            const p = sp(f, sec(4.2) + i * 10);
            return (
              <div key={n} style={{flex: 1, borderRadius: 34, padding: '30px 32px', background: i === 1 ? C.ink : C.white, color: i === 1 ? '#fff' : C.ink, boxShadow: '0 30px 70px -40px rgba(60,50,140,.5)', transform: `translateY(${(1 - p) * 60}px)`, opacity: Math.min(1, p * 2)}}>
                <div style={{width: 54, height: 54, borderRadius: '50%', background: i === 1 ? C.violetSoft : C.ink, color: i === 1 ? C.ink : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F, fontWeight: 800, fontSize: 22}}>{n}</div>
                <div style={{fontFamily: F, fontWeight: 700, fontSize: 34, marginTop: 20, lineHeight: 1.15}}>{t}</div>
                <div style={{fontFamily: F, fontWeight: 500, fontSize: 23, marginTop: 10, lineHeight: 1.4, opacity: 0.8}}>{d}</div>
              </div>
            );
          })}
        </div>
        <div style={{marginTop: 28, opacity: sp(f, sec(6.2)), fontFamily: F, fontWeight: 700, fontSize: 28, color: C.violet}}>AI never refers anyone on its own.</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
