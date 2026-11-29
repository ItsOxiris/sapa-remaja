import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {Backdrop, C, F, GRAD, Kinetic, Tag, ease, sec, sp} from '../lib';

const DONE = [
  'Student app: check-in, journal, pattern and visual reflection, support request',
  'Staff workspace and admin console, with server-side consent and age gates',
  '47 automated tests passing (36 backend + 11 frontend)',
  'Expression model: 45.5% on unseen people (chance 14.3%)',
];
const NEXT = [
  'Evaluate the pattern model: detection and false-alert rates',
  'Usability tests, starting with adult volunteers aged 18-19',
  'Partner schools and one Puskesmas, verified help contacts',
  'Legal review (UU PDP, PP 17/2025) before any pilot',
];

/** 1:32-1:48 What is done and what remains. */
export const Status: React.FC = () => {
  const f = useCurrentFrame();
  const col = (title: string, items: string[], done: boolean, d: number) => {
    const p = sp(f, d);
    return (
      <div style={{flex: 1, borderRadius: 40, padding: '38px 44px', background: done ? C.white : C.ink, color: done ? C.ink : '#fff', boxShadow: '0 40px 90px -40px rgba(60,50,140,.5)', transform: `translateY(${(1 - p) * 70}px)`, opacity: Math.min(1, p * 2)}}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
          <div style={{fontFamily: F, fontWeight: 800, fontSize: 46, letterSpacing: -1}}>{title}</div>
          <div style={{fontFamily: F, fontWeight: 700, fontSize: 18, letterSpacing: 3, padding: '7px 16px', borderRadius: 999, background: done ? C.lilac : 'rgba(255,255,255,.12)', color: done ? C.violet : C.violetSoft}}>{done ? 'PROTOTYPE' : 'PLANNED'}</div>
        </div>
        <div style={{display: 'grid', gap: 20, marginTop: 30}}>
          {items.map((it, i) => {
            const q = sp(f, d + 10 + i * 8);
            return (
              <div key={i} style={{display: 'flex', gap: 18, alignItems: 'flex-start', opacity: Math.min(1, q * 2), transform: `translateX(${(1 - q) * 30}px)`}}>
                <div style={{flex: 'none', width: 38, height: 38, borderRadius: '50%', marginTop: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F, fontWeight: 800, fontSize: 20, background: done ? GRAD : 'transparent', border: done ? 'none' : `2.5px dashed ${C.violetSoft}`, color: '#fff'}}>{done ? '✓' : ''}</div>
                <div style={{fontFamily: F, fontWeight: 500, fontSize: 29, lineHeight: 1.35}}>{it}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };
  return (
    <AbsoluteFill>
      <Backdrop offset={1500} />
      <AbsoluteFill style={{padding: '0 150px 110px', justifyContent: 'center'}}>
        <Tag text="WHERE WE ARE" />
        <div style={{marginTop: 18}}>
          <Kinetic text="Done, and what comes next." size={78} delay={4} />
        </div>
        <div style={{display: 'flex', gap: 36, marginTop: 44}}>
          {col('Done', DONE, true, 14)}
          {col('Next', NEXT, false, sec(9.6))}
        </div>
        <div style={{marginTop: 22, fontFamily: F, fontSize: 22, color: C.mute, opacity: ease(f, 40, 60, 0, 1)}}>All data shown is synthetic. Not yet tested with real users.</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** 1:48-1:56 End card. */
export const End: React.FC = () => {
  const f = useCurrentFrame();
  const p = sp(f, 4, {damping: 13, stiffness: 100});
  return (
    <AbsoluteFill>
      <Backdrop offset={1800} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
        <div style={{transform: `scale(${0.75 + 0.25 * p}) translateY(${-f * 0.15}px)`, opacity: Math.min(1, p * 1.5)}}>
          <Img src={staticFile('sapa-full.png')} style={{width: 1050}} />
        </div>
        <div style={{marginTop: 40, display: 'flex', gap: 34, fontFamily: F, fontWeight: 600, fontSize: 28, color: C.mute, opacity: ease(f, 30, 50, 0, 1)}}>
          <span>Team PKSMW · STACK 2026</span>
          <span style={{color: C.violet}}>github.com/ItsOxiris/sapa-remaja</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
