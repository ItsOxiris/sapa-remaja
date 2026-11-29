import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
import {CAPTIONS} from './captions';

export const FPS = 30;
export const W = 1920;
export const H = 1080;
export const sec = (n: number) => Math.round(n * FPS);

// SAPA Remaja pastel preset (same tokens as the web app)
export const C = {
  bg: '#F3F0FF',
  bg2: '#E6F3FA',
  peri: '#D9DFFC',
  violet: '#6C5FD6',
  violetSoft: '#9C91E8',
  lilac: '#ECE8FF',
  sky: '#247A93',
  skySoft: '#59BBD4',
  ink: '#141B35',
  mute: '#5B6380',
  white: '#FFFFFF',
  amber: '#C9821E',
};
export const F = 'Outfit, "Segoe UI", sans-serif';
export const GRAD = `linear-gradient(110deg, ${C.violet}, ${C.sky})`;

export const sp = (f: number, delay = 0, cfg?: {damping?: number; stiffness?: number; mass?: number}) =>
  spring({frame: f - delay, fps: FPS, config: {damping: 16, stiffness: 120, mass: 0.8, ...cfg}});

export const ease = (f: number, a: number, b: number, from: number, to: number) =>
  interpolate(f, [a, b], [from, to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.22, 0.8, 0.2, 1)});

/** Soft lavender backdrop with drifting light blobs and a faint grid. */
export const Backdrop: React.FC<{offset?: number; dark?: boolean}> = ({offset = 0, dark = false}) => {
  const f = useCurrentFrame() + offset;
  const base = dark
    ? `radial-gradient(1400px 900px at 70% 20%, #2A2F5C, ${C.ink} 62%, #0B1024)`
    : `linear-gradient(150deg, ${C.bg} 0%, #EEEAFE 45%, ${C.bg2} 100%)`;
  const line = dark ? 'rgba(217,223,252,0.06)' : 'rgba(108,95,214,0.06)';
  return (
    <AbsoluteFill style={{background: base, overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`,
          backgroundSize: '88px 88px',
          backgroundPosition: `${-f * 0.3}px ${f * 0.15}px`,
          maskImage: 'radial-gradient(ellipse at 50% 60%, black 20%, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 50% 60%, black 20%, transparent 75%)',
        }}
      />
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            width: 560 + i * 120,
            height: 560 + i * 120,
            borderRadius: '50%',
            left: 120 + i * 430 + Math.sin(f / (120 + i * 30) + i) * 90,
            top: 60 + (i % 2) * 420 + Math.cos(f / (150 + i * 25) + i) * 70,
            background: `radial-gradient(circle, ${i % 2 ? C.skySoft : C.violetSoft}${dark ? '30' : '38'}, transparent 65%)`,
            filter: 'blur(24px)',
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

/** Words rise out of a mask, staggered. */
export const Kinetic: React.FC<{text: string; size: number; delay?: number; color?: string; weight?: number; stagger?: number; style?: React.CSSProperties; grad?: boolean}> = ({
  text, size, delay = 0, color = C.ink, weight = 800, stagger = 3, style, grad = false,
}) => {
  const f = useCurrentFrame();
  return (
    <div style={{display: 'flex', flexWrap: 'wrap', gap: `0 ${size * 0.26}px`, fontFamily: F, fontWeight: weight, fontSize: size, lineHeight: 1.06, letterSpacing: -size * 0.03, color, ...style}}>
      {text.split(' ').map((w, i) => {
        const p = sp(f, delay + i * stagger, {damping: 17, stiffness: 140});
        return (
          <span key={i} style={{display: 'inline-block', overflow: 'hidden', paddingBottom: size * 0.14, marginBottom: -size * 0.14}}>
            <span
              style={{
                display: 'inline-block',
                transform: `translateY(${(1 - p) * 110}%)`,
                opacity: Math.min(1, p * 3),
                ...(grad ? {background: GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'} : {}),
              }}
            >
              {w}
            </span>
          </span>
        );
      })}
    </div>
  );
};

export const Tag: React.FC<{text: string; tone?: string; style?: React.CSSProperties}> = ({text, tone = C.violet, style}) => (
  <div style={{display: 'inline-flex', fontFamily: F, fontWeight: 700, fontSize: 20, letterSpacing: 3.5, color: tone, borderLeft: `4px solid ${tone}`, padding: '3px 0 3px 14px', ...style}}>{text}</div>
);

export const Logo: React.FC<{height?: number; full?: boolean; style?: React.CSSProperties}> = ({height = 80, full = false, style}) => (
  <Img src={staticFile(full ? 'sapa-full.png' : 'sapa-lockup.png')} style={{height, width: 'auto', ...style}} />
);

/** Diagonal wipe in brand colours; the panel covers the screen at its midpoint, where the cut happens. */
export const Wipe: React.FC<{at: number; dur?: number}> = ({at, dur = 22}) => {
  const f = useCurrentFrame();
  if (f < at - dur / 2 || f > at + dur / 2) return null;
  const p = (f - (at - dur / 2)) / dur;
  const PW = 2700;
  const x = interpolate(p, [0, 1], [-PW - 320, W + 320], {easing: Easing.bezier(0.65, 0, 0.35, 1)});
  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
      <div style={{position: 'absolute', top: -200, height: H + 400, width: PW, left: 0, transform: `translateX(${x}px) skewX(-14deg)`, background: `linear-gradient(90deg, ${C.violet} 0%, ${C.violetSoft} 55%, ${C.skySoft} 100%)`}}>
        <div style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: 46, background: C.bg}} />
        <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 90, background: C.ink, opacity: 0.25}} />
      </div>
    </AbsoluteFill>
  );
};

/** Burned-in English captions (hidden during the hook, which is already kinetic English text). */
export const Captions: React.FC<{hideBefore?: number}> = ({hideBefore = 7}) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  if (t < hideBefore) return null;
  const cur = CAPTIONS.find(([a, b]) => t >= a - 0.05 && t <= b + 0.05);
  if (!cur) return null;
  const [a, b, text] = cur;
  const o = Math.min(1, (t - a + 0.05) / 0.15, (b + 0.05 - t) / 0.15);
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', pointerEvents: 'none'}}>
      <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: 190, background: 'linear-gradient(to top, rgba(20,27,53,.62), transparent)'}} />
      <div style={{marginBottom: 46, maxWidth: 1560, textAlign: 'center', opacity: o, transform: `translateY(${(1 - o) * 10}px)`, fontFamily: F, fontWeight: 600, fontSize: 40, lineHeight: 1.3, color: '#fff', textShadow: '0 2px 14px rgba(0,0,0,.55)'}}>{text}</div>
    </AbsoluteFill>
  );
};
