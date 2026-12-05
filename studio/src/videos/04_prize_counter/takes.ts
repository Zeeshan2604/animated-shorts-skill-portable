// WORLD ENGINE demo camera: wide on the counter, then a medium on the player.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
export const PROPS: Props = {counter: [[0.3, 0.9, -1.35], [1.4, 0.55, 0.35]]};
export const TAKES: Take[] = [
  {name: 'wide', why: 'the prize counter: shelves of goods behind, glass case in front, clerk waiting', keys: [K(R.wide, ['youngman', 'shopper2'], 'FS', 14, 7, 34, {push: 1.05})]},
  {name: 'close', why: 'the player lights up at the prizes', keys: [K(R.close, 'youngman', 'MS', -18, 4, 38, {push: 1.06})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
