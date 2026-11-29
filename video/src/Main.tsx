import React from 'react';
import {AbsoluteFill, Audio, Freeze, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {C, Captions, FPS, Wipe, sec} from './lib';
import {Hook, Problem, Solution} from './scenes/Intro';
import {Team} from './scenes/Team';
import {Demo} from './scenes/Demo';
import {Status, End} from './scenes/Outro';
import TL from './timeline.json';

// Scene lengths come from the real narration (audio/build_timeline.mjs). Each scene was laid out for a nominal
// length; Stretch maps the scene's real time onto that nominal time, piecewise per demo segment.
type Scene = (typeof TL.scenes)[number];
export const TOTAL = Math.round(TL.total * FPS);

const toNominal = (s: Scene, t: number) => {
  if (s.key === 'demo' && s.segs) {
    let nomStart = 0;
    for (const g of s.segs) {
      const a = g.start - s.start, b = g.end - s.start;
      if (t < b || g === s.segs[s.segs.length - 1]) return nomStart + Math.max(0, (t - a) / (b - a)) * g.nominal;
      nomStart += g.nominal;
    }
  }
  return (t / (s.end - s.start)) * s.nominal;
};

const Stretch: React.FC<{scene: Scene; children: React.ReactNode}> = ({scene, children}) => {
  const f = useCurrentFrame();
  return <Freeze frame={Math.round(toNominal(scene, f / FPS) * FPS)}>{children}</Freeze>;
};

const VIEWS: Record<string, React.FC> = {hook: Hook, problem: Problem, team: Team, solution: Solution, demo: Demo, status: Status, end: End};

export const Main: React.FC = () => (
  <AbsoluteFill style={{background: C.bg}}>
    {TL.scenes.map((s) => {
      const View = VIEWS[s.key];
      return (
        <Sequence key={s.key} from={sec(s.start)} durationInFrames={sec(s.end) - sec(s.start)}>
          <Stretch scene={s}><View /></Stretch>
        </Sequence>
      );
    })}
    <Captions hideBefore={TL.scenes[1].start} />
    {TL.scenes.slice(1).map((s) => <Wipe key={s.key} at={sec(s.start)} />)}
    <Audio src={staticFile('audio/score.wav')} />
    {TL.voice.map((v) => (
      <Sequence key={v.id} from={sec(v.at)}>
        <Audio src={staticFile(`audio/voice/${v.id}.wav`)} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
