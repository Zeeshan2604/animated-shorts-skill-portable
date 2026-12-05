// MOTION CALIBRATION staging: walk across (side view), talk in a medium, sprint across, excited bounce.
// Walk and sprint paths run at walkSpeed / sprintSpeed so the feet stay planted.
import {TOTAL, shotAt} from '../../engine/core/clock';
import {pathAt} from '../../engine/core/staging';
import {PersonP, seq, walkSpeed, sprintSpeed} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number};
const WALK_X0 = -1.7, RUN_X0 = -3.4;
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [];
  if (s.name === 'walk') { const x1 = WALK_X0 + walkSpeed('youngman') * 4, [x, z] = pathAt([[0, WALK_X0, -0.45], [120, x1, -0.45]], lf); P.push({who: 'youngman', p: [x, 0, z], ...seq(lf, [[0, 'walk', 'neutral']])}); }
  else if (s.name === 'run') { const x1 = RUN_X0 + sprintSpeed('youngman') * 3, [x, z] = pathAt([[0, RUN_X0, -0.45], [90, x1, -0.45]], lf); P.push({who: 'youngman', p: [x, 0, z], ...seq(lf, [[0, 'sprint', 'shock']])}); }
  else P.push({who: 'youngman', p: [-0.6, 0, -0.55], gaze: 'cam', talk: s.name === 'talk', ...seq(lf, [[0, s.name === 'talk' ? 'idle' : 'bounce', s.name === 'talk' ? 'happy' : 'grin']])});
  P.push({who: 'shopper2', p: [0.35, 0, -2.05], gaze: 'cam', ...seq(lf, [[0, 'idle', 'happy']])});
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 12, nStoryCars: 0};
}
