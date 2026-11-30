import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, Easing} from 'remotion';
import {Backdrop, C, F, sp} from '../lib';

// "Meet our team" with polaroids, then folder cards that rise from a tabbed stack, one per member.
// Laid out for 8.5 s (255 frames at 30 fps); Main stretches it to the narration.
const TEAM = [
  {tab: 'FARREL', name: 'Muhammad Farrel Krisnanegara', role: 'Team Leader, Idea Initiator & Concept Developer', img: 'farrel', color: '#6C5FD6', text: '#fff'},
  {tab: 'FALZI', name: 'Naufalziyadh Alif Bintang Shaeky', role: 'Backend Developer', img: 'falz', color: '#8A7FE3', text: '#fff'},
  {tab: 'TETAH', name: 'Tetah', role: 'Quality Assurance & Documentation', img: 'tetah', color: '#A99FEC', text: '#141B35'},
  {tab: 'ISMAIL', name: 'Muhammad Ismail Rizky', role: 'UI/UX & Proposal Designer', img: 'ismail', color: '#C9C1F5', text: '#141B35'},
];
const INTRO = 72; // frames before the first folder
const SLOT = 41; // frames per member
const TAB_W = 250, TAB_H = 54, TAB_X0 = 200, TAB_GAP = 270;
const REST = (i: number) => 900 + i * 26; // folder body top when resting in the stack
const UP = 150; // folder body top when open

const ease = Easing.bezier(0.16, 1, 0.3, 1);
const lerp = (f: number, a: number, b: number, from: number, to: number) => interpolate(f, [a, b], [from, to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});

const Polaroid: React.FC<{i: number; f: number}> = ({i, f}) => {
  const m = TEAM[i];
  const at = 6 + i * 9;
  const p = lerp(f, at, at + 18, 0, 1);
  const go = lerp(f, INTRO - 24 + i * 3, INTRO + 6 + i * 3, 0, 1);
  const pos = [[1060, 120, -8], [1390, 170, 7], [1130, 470, 5], [1450, 520, -6]][i];
  const tabX = 90 + TAB_X0 + i * TAB_GAP; // where this member's tab sits in the stack
  const dx = (tabX - pos[0]) * go, dy = (960 - pos[1]) * go;
  return (
    <div style={{position: 'absolute', left: pos[0], top: pos[1], width: 270, padding: '14px 14px 16px', background: '#fff', borderRadius: 6, boxShadow: '0 24px 50px -20px rgba(60,50,140,.45)', transform: `translate(${dx}px, ${dy + (1 - p) * -60}px) rotate(${pos[2] * (1 - go) + (1 - p) * 6}deg) scale(${(0.9 + 0.1 * p) * (1 - 0.55 * go)})`, opacity: p * (1 - Math.max(0, go - 0.7) / 0.3)}}>
      <div style={{height: 290, background: m.color, overflow: 'hidden', display: 'flex', alignItems: 'flex-end', justifyContent: 'center'}}>
        <Img src={staticFile(`team/${m.img}-cut.png`)} style={{height: 300, width: 'auto'}} />
      </div>
      <div style={{fontFamily: F, fontWeight: 700, fontSize: 24, color: C.ink, marginTop: 10, textAlign: 'center'}}>{m.tab}</div>
    </div>
  );
};

export const Team: React.FC = () => {
  const f = useCurrentFrame();
  const title = ['MEET', 'TEAM', 'PKSMW'];
  const tOut = lerp(f, INTRO - 22, INTRO, 1, 0);
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <Backdrop offset={600} />
      {/* intro title + polaroids */}
      <div style={{position: 'absolute', left: 170, top: 170, opacity: tOut, transform: `translateY(${(1 - tOut) * -70}px)`}}>
        {title.map((w, i) => {
          const p = sp(f, 2 + i * 6, {damping: 14, stiffness: 150});
          return (
            <div key={w} style={{overflow: 'hidden', height: 168}}>
              <div style={{fontFamily: F, fontWeight: 800, fontSize: 160, lineHeight: 1, letterSpacing: -4, color: i === 2 ? C.violet : C.ink, transform: `translateY(${(1 - p) * 110}%)`}}>{w}</div>
            </div>
          );
        })}
        <div style={{marginTop: 22, fontFamily: F, fontWeight: 600, fontSize: 26, letterSpacing: 3, color: C.violet, opacity: lerp(f, 24, 36, 0, 1)}}>STACK 2026 · CASE 2</div>
      </div>
      {TEAM.map((_, i) => <Polaroid key={i} i={i} f={f} />)}
      {/* folder stack; the active folder is drawn last so it sits on top */}
      {[...TEAM.keys()]
        .map((i) => {
          const s = INTRO + i * SLOT;
          const rise = lerp(f, s - 16, s + 10, 0, 1);
          const fall = 0; // opened folders stay; their tabs line up behind the newest one (no pop when a folder drops)
          const open = rise * (1 - fall);
          const stackIn = lerp(f, 4 + i * 4, 20 + i * 4, 1, 0);
          return {i, open, started: f >= s - 16 ? 1 : 0, top: REST(i) + (UP - REST(i)) * open + stackIn * 260};
        })
        .sort((a, b) => a.started - b.started || a.i - b.i)
        .map(({i, open, top}) => {
          const m = TEAM[i];
          const s0 = INTRO + i * SLOT;
          const inner = lerp(f, s0 - 8, s0 + 12, 0, 1) * (open > 0.02 ? 1 : 0);
          const nameP = lerp(f, s0 - 2, s0 + 16, 0, 1);
          return (
            <div key={m.tab} style={{position: 'absolute', left: 90, right: 90, top, height: 1080 - UP + 40}}>
              <div style={{position: 'absolute', left: TAB_X0 + i * TAB_GAP, top: -TAB_H + 2, width: TAB_W, height: TAB_H, background: m.color, borderRadius: '18px 18px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F, fontWeight: 800, fontSize: 22, letterSpacing: 3, color: m.text}}>{m.tab}</div>
              <div style={{position: 'absolute', inset: 0, background: m.color, borderRadius: 30, boxShadow: '0 -18px 40px -20px rgba(60,50,140,.4)', overflow: 'hidden'}}>
                {inner > 0 && (
                  <>
                    <Img src={staticFile(`team/${m.img}-cut.png`)} style={{position: 'absolute', left: 120, bottom: 0, height: 830, width: 'auto', transform: `translateY(${(1 - inner) * 120}px)`, opacity: inner}} />
                    <div style={{position: 'absolute', left: 860, top: 220, width: 820, color: m.text, opacity: nameP, transform: `translateX(${(1 - nameP) * 80}px)`}}>
                      <div style={{fontFamily: F, fontWeight: 700, fontSize: m.role.length > 32 ? 24 : 30, lineHeight: 1.3, letterSpacing: 4, textTransform: 'uppercase', opacity: 0.85}}>{m.role}</div>
                      <div style={{fontFamily: F, fontWeight: 800, fontSize: m.name.length > 24 ? 84 : 120, lineHeight: 1.02, letterSpacing: -2, marginTop: 18}}>{m.name}</div>
                      <div style={{marginTop: 26, fontFamily: F, fontWeight: 600, fontSize: 26, letterSpacing: 2, opacity: 0.75}}>TEAM PKSMW · {String(i + 1).padStart(2, '0')} / 04</div>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
    </AbsoluteFill>
  );
};
