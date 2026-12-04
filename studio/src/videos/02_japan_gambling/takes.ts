// Reference showcase camera takes using AnimatedShortsKit K() grammar + ricks-blur DOF
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';

export const PROPS: Props = {};

export const TAKES: Take[] = [
  {
    name: 'alley_intro',
    why: 'Moody Tokyo back alley framing goldman and woman outside the glowing golden exchange window',
    keys: [
      K(R.alley_intro, ['goldman', 'woman'], 'FS', 0, 4, 34, {push: 1.06}),
    ],
  },
  {
    name: 'neon_street',
    why: 'Wet reflective Japanese night street showcasing PRIZE HALL, PACHINKO neon marquee, cop, and player with basket',
    keys: [
      K(R.neon_street, ['cop', 'youngman'], 'FS', 8, 5, 34, {push: 1.06}),
    ],
  },
  {
    name: 'parlor_aisle',
    why: 'Symmetrical crimson-carpet Pachinko parlor aisle with twin rows of illuminated 777 cabinets and glossy red stools',
    keys: [
      K(R.parlor_aisle, ['youngman', 'magee', 'youngwoman'], 'FS', 5, 7, 34, {push: 1.06}),
    ],
  },
  {
    name: 'prize_counter',
    why: 'Warm Prize Counter framing hero, clerk behind counter, backlit shelves, and CHIPS display case',
    keys: [
      K(R.prize_counter, ['youngman', 'goldman'], 'FS', -6, 4, 34, {push: 1.05}),
    ],
  },
  {
    name: 'secret_window',
    why: 'Close medium shot at the glowing OPEN exchange window as shopper2 collects cash beside the calico cat',
    keys: [
      K(R.secret_window, ['shopper2', 'youngman'], 'MS', 4, 3, 36, {dof: 10, push: 1.07}),
    ],
  },
];

export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
