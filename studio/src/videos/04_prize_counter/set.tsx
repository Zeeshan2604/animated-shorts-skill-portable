// WORLD ENGINE demo set: pachinko-hall prize counter (reference: "The Window That Breaks Japan's Gambling Law", ~0:18-0:26).
// The whole room is data: shell + openings + props + practicals + light preset (engine/world, references/09_WORLD_ENGINE.md).
import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {Room, PeopleFX, worldSetOpts, type RoomSpec} from '../../engine/world';
import type {Stage} from './stage';

export const AUDIO: {voice: string | null; bed: string | null} = {voice: null, bed: null};
export const SET_OPTS = worldSetOpts('shop');
export const useSetData = () => null;

const RED = '#c8302a', CREAM = '#f3ead6';
export const PRIZE_ROOM: RoomSpec = {
  w: 7.5, d: 6.5, h: 3.4, look: 'shop',
  floor: {k: 'carpet', color: '#5f3b30', color2: '#b08c50', color3: '#46261e', motif: 'diamond', tile: 1.4},
  walls: {k: 'paint', color: '#f0e9dc'},
  ceiling: {k: 'paint', color: '#f4efe6'},
  trim: {k: 'paint', color: '#8a5a3a'},
  openings: [{wall: 'left', x: 0.6, w: 1.2, h: 2.25, kind: 'door', view: 'day'}],
  props: [
    // back wall: two full shelf units behind the counter + the big prize sign
    {kind: 'shelf', p: [-0.55, 0, -3.02], w: 2.0, h: 2.15, d: 0.42, levels: 4, goodsScale: 1.4, full: 0.6, surf: {k: 'paint', color: '#f4ead6'}, back: {k: 'paint', color: '#fbf3e2'}, seed: 11},
    {kind: 'shelf', p: [1.5, 0, -3.02], w: 2.0, h: 2.15, d: 0.42, levels: 4, goodsScale: 1.4, full: 0.6, surf: {k: 'paint', color: '#f4ead6'}, back: {k: 'paint', color: '#fbf3e2'}, seed: 12},
    {kind: 'sign', p: [0.45, 2.35, -2.95], w: 3.6, h: 0.78, frame: '#3a2420', art: {lines: [['PRIZE COUNTER', 2.4, '#2a2430'], ['景品カウンター', 0.9, RED]], bg: '#fbf6ea', border: RED, inner: RED}},
    {kind: 'sign', p: [-2.75, 1.65, -3.18], w: 1.5, h: 0.62, frame: '#3a2420', art: {lines: [['THANK YOU', 2, '#2a2430'], ['ありがとうございました', 0.8, RED]], bg: CREAM, border: RED}},
    {kind: 'poster', p: [2.9, 1.25, -3.18], w: 0.62, h: 0.86, lines: [['PRIZES', 1.2, RED], ['ONLY', 1.2, '#2a2430'], ['NO CASH', 0.7, '#2a2430']], bg: '#f6e7b4'},
    {kind: 'clock', p: [3.0, 2.55, -3.18], r: 0.2},
    // the glass prize case (goods on two levels) + register + side counter
    {kind: 'counter', p: [0.3, 0, -1.35], w: 2.7, h: 1.02, d: 0.62, glass: true, goodsScale: 1.6, front: {k: 'paint', color: '#f0e4cc'}, top: {k: 'paint', color: '#3f8a4a'}, seed: 5},
    {kind: 'register', p: [-0.55, 1.02, -1.45]},
    {kind: 'jar', p: [0.95, 1.02, -1.4], r: 0.09, h: 0.22, color: '#f2c94a'},
    {kind: 'jar', p: [1.2, 1.02, -1.42], r: 0.08, h: 0.2, color: '#e86a8a'},
    {kind: 'counter', p: [2.65, 0, -1.9], ry: -Math.PI / 2, w: 1.4, h: 1.02, d: 0.6, front: {k: 'paint', color: '#f0e4cc'}, seed: 9},
    {kind: 'boxes', p: [2.75, 1.02, -1.9], n: 2, seed: 4},
    // floor dressing: welcome mat at the door, plant, bin, a stool, a few stray balls
    {kind: 'rug', p: [-3.0, 0, 0.6], w: 1.1, d: 1.6, surf: {sign: {lines: [['WELCOME', 1, '#f2d24a']], bg: '#8a1f24', border: '#5a1418', w: 512, h: 768}}},
    {kind: 'plant', p: [-3.2, 0, -2.75], h: 1.1},
    {kind: 'bin', p: [-1.9, 0, -2.6]},
    {kind: 'stool', p: [-2.2, 0, 0.9], color: RED},
  ],
  lights: [
    {kind: 'tube', p: [0.45, 2.22, -2.55], size: [3.4, 0.1], color: '#fff2d6', pool: 0, I: 0.8},
    {kind: 'tube', p: [-0.6, 3.3, -0.6], size: [1.6, 0.1], color: '#fff6e6', pool: 0, I: 1.2},
    {kind: 'tube', p: [1.6, 3.3, -0.6], size: [1.6, 0.1], color: '#fff6e6', pool: 0, I: 1.2},
    {kind: 'bulb', p: [0.3, 0.9, -1.25], hang: 0, glow: 0, pool: 0, I: 0.5, dist: 2.2, color: '#ffe2a8'},
  ],
};

type P = {d: null; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
export const SetBefore: React.FC<P> = ({f, st}) => (<><Room spec={PRIZE_ROOM} f={f} /><PeopleFX people={st.people} /></>);
export const SetAfter: React.FC<P> = () => null;
