// Reference showcase stage: 5 iconic shots using exact chars_full cast & poses
import {TOTAL, shotAt} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {seq, type PersonP} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';

export {TOTAL, shotAt};

export type Stage = {
  people: PersonP[];
  carts: CartP[];
  extra: string[];
  cars: CarP[];
  meters: MeterP[];
  things: Things;
  clock: number;
  nStoryCars: number;
};

export function stage(f: number): Stage {
  const s = shotAt(f);
  const lf = s.lf;
  const P: PersonP[] = [];
  const K: CarP[] = [];
  const Mt: MeterP[] = [];

  switch (s.name) {
    case 'alley_intro':
      // Narrow neon-lit Tokyo back alley outside the glowing golden exchange window (goldman & woman)
      P.push(
        {who: 'goldman', p: [-0.72, 0, -1.55], gaze: 'cam', ...seq(lf, [[0, 'present', 'smirk']])},
        {who: 'woman', p: [0.58, 0, -1.65], gaze: 'cam', ...seq(lf, [[0, 'idle', 'surprised']])},
      );
      break;

    case 'neon_street': {
      // Wet reflective Japanese night street outside PRIZE HALL / PACHINKO
      K.push({p: [1.6, 0, 11.4], ry: Math.PI, col: '#4a556e'});
      const walkT = Math.min(1, lf / 90);
      P.push(
        {who: 'cop', p: [-7.85 + walkT * 1.45, 0, 6.45], gaze: 'cam', ...seq(lf, [[0, 'walk', 'happy']])},
        {who: 'youngman', p: [-6.45 + walkT * 1.65, 0, 6.65], basket: true, gaze: 'cam', ...seq(lf, [[0, 'walk', 'grin']])},
      );
      break;
    }

    case 'parlor_aisle':
      // Crimson diamond carpet Pachinko parlor aisle with twin rows of flashing 777 machines & red stools
      P.push(
        {who: 'youngman', p: [21.55, 0, -1.15], sit: true, basket: true, gaze: 'cam', ...seq(lf, [[0, 'idle', 'grin']])},
        {who: 'magee', p: [21.55, 0, -2.55], sit: true, gaze: 'cam', ...seq(lf, [[0, 'idle', 'happy']])},
        {who: 'youngwoman', p: [24.45, 0, -1.55], sit: true, gaze: 'cam', ...seq(lf, [[0, 'idle', 'happy']])},
      );
      break;

    case 'prize_counter':
      // Prize Counter interior: clerk cleanly visible behind lowered glass CHIPS/COOKIES counter
      P.push(
        {who: 'youngman', p: [-19.45, 0, -7.8], gloves: true, gaze: 'cam', ...seq(lf, [[0, 'present', 'smirk'], [45, 'present', 'shock']])},
        {who: 'goldman', p: [-18.55, 0.08, -9.45], gaze: 'cam', ...seq(lf, [[0, 'present', 'happy']])},
        {who: 'shopper2', p: [-17.45, 0, -7.75], watch: true, gaze: 'cam', ...seq(lf, [[0, 'idle', 'smug']])},
      );
      break;

    case 'secret_window':
      // Hidden alley exchange window: trading tokens for cash beside calico cat
      P.push(
        {who: 'shopper2', p: [-0.58, 0, -2.0], watch: true, gaze: 'cam', ...seq(lf, [[0, 'present', 'smug'], [42, 'cheer', 'smug']])},
        {who: 'youngman', p: [0.55, 0, -1.45], gloves: true, gaze: 'cam', ...seq(lf, [[0, 'idle', 'shock']])},
      );
      break;
  }

  autoGaze(P, Mt);
  return {
    people: P,
    carts: [],
    extra: [],
    cars: K,
    meters: Mt,
    things: {},
    clock: 22.5,
    nStoryCars: K.length,
  };
}
