// MOTION CALIBRATION camera: locked-off framing per shot so the measured head motion is the rig, not the camera.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
export const PROPS: Props = {counter: [[0.3, 0.9, -1.35], [1.4, 0.55, 0.35]]};
export const TAKES: Take[] = [
  {name: 'walk', why: 'calibration: side-view walk across the counter', keys: [K(R.walk, 'shopper2', 'FS', 0, 5, 40)]},
  {name: 'talk', why: 'calibration: talking medium', keys: [K(R.talk, 'youngman', 'MS', -12, 4, 38)]},
  {name: 'run', why: 'calibration: sprint across', keys: [K(R.run, 'shopper2', 'FS', 0, 5, 40)]},
  {name: 'bounce', why: 'calibration: excited bounce', keys: [K(R.bounce, 'youngman', 'MS', -12, 4, 38)]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
