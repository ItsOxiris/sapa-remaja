import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {C, Captions, Wipe, sec} from './lib';
import {Hook, Problem, Team, Solution} from './scenes/Intro';
import {Demo} from './scenes/Demo';
import {Status, End} from './scenes/Outro';

// Scene starts (seconds). Total 116 s, inside the 2-minute limit.
export const CUTS = {hook: 0, problem: 7, team: 19, solution: 26, demo: 36, status: 92, end: 108, total: 116};
export const TOTAL = sec(CUTS.total);
const span = (a: number, b: number) => ({from: sec(a), durationInFrames: sec(b - a)});

export const Main: React.FC<{withAudio?: boolean}> = ({withAudio = true}) => (
  <AbsoluteFill style={{background: C.bg}}>
    <Sequence {...span(CUTS.hook, CUTS.problem)}><Hook /></Sequence>
    <Sequence {...span(CUTS.problem, CUTS.team)}><Problem /></Sequence>
    <Sequence {...span(CUTS.team, CUTS.solution)}><Team /></Sequence>
    <Sequence {...span(CUTS.solution, CUTS.demo)}><Solution /></Sequence>
    <Sequence {...span(CUTS.demo, CUTS.status)}><Demo /></Sequence>
    <Sequence {...span(CUTS.status, CUTS.end)}><Status /></Sequence>
    <Sequence {...span(CUTS.end, CUTS.total)}><End /></Sequence>
    <Captions />
    {[CUTS.problem, CUTS.team, CUTS.solution, CUTS.demo, CUTS.status, CUTS.end].map((t) => <Wipe key={t} at={sec(t)} />)}
    {withAudio && <Audio src={staticFile('audio/score.wav')} />}
  </AbsoluteFill>
);
