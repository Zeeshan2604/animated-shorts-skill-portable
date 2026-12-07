// Dramatic overcast & smoky coastal lighting for Operation Torrey Canyon.
import type {Tod} from '../../engine/look/look';
export const TOD: [number, Tod][] = [
  [0, 'indoor'],   // RAF Command Room
  [90, 'day'],     // Coastline, Reef, Supertanker, Oil Spill
  [270, 'golden'], // Air Strike & Fireballs (warm smoky glow)
  [360, 'day'],    // Underwater Seabed (lit by teal underwater practicals + day caustic fill)
];
export const INTERIOR = {
  shots: ['raf_hq'],
  centre: [-24, 0] as [number, number],
  pool: [-24, 0, -0.3] as [number, number, number],
  lamp: [-24, 2.35, -0.3] as [number, number, number],
  lampPt: [-24, 2.25, -0.3] as [number, number, number],
  cool: [-24, 2.2, 0.5] as [number, number, number],
  warm: [-24, 2.5, -0.3] as [number, number, number],
};
export const MOOD = (_f: number) => 0;

