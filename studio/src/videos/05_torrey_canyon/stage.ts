// Set-only verification staging: two scale-reference rubber-hose characters in RAF HQ.
import {TOTAL, shotAt} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number};
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [];
  // RAF Head & Prime Minister standing in RAF Command Room (scale reference for the set)
  P.push({who: 'hose_man', p: [-24.9, 0, 1.25], gaze: [-23.1, 1.1, 1.25], ...seq(lf, [[0, 'point', 'worried']])});
  P.push({who: 'hose_boss', p: [-23.1, 0, 1.25], gaze: [-24.9, 1.1, 1.25], ...seq(lf, [[0, 'idle', 'angry']])});
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 14, nStoryCars: 0};
}
