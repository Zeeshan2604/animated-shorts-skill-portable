// WORLD ENGINE demo staging: player in front of the glass prize counter, clerk behind it.
import {TOTAL, shotAt} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number};
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [];
  P.push({who: 'youngman', p: [-0.95, 0, -0.55], gaze: 'cam', ...seq(lf, s.name === 'wide' ? [[0, 'present', 'happy']] : [[0, 'idle', 'grin'], [30, 'cheer', 'happy']])});
  P.push({who: 'shopper2', p: [0.35, 0, -2.05], gaze: 'cam', ...seq(lf, [[0, 'idle', 'happy']])});
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 12, nStoryCars: 0};
}
