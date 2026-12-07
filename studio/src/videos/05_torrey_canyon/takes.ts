// Set-inspection camera tour across all 4 zones of Operation Torrey Canyon.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';

export const PROPS: Props = {
  raf_table: [[-24.0, 0.9, -0.3], [2.4, 1.2, 2.0]],
  tanker: [[-2.0, 0.9, -7.0], [4.2, 2.0, 3.0]],
  booms_zone: [[4.8, 0.6, -2.5], [3.8, 1.4, 3.2]],
  airstrike_zone: [[-1.6, 2.6, -7.0], [4.4, 2.8, 3.6]],
  seabed_zone: [[28.0, 0.6, -0.4], [3.0, 1.4, 2.4]],
};

export const TAKES: Take[] = [
  {
    name: 'raf_hq',
    why: 'RAF Command Room: map table with English Channel map, red phone, radar screen, and commander/PM scale',
    keys: [K(R.raf_hq, ['prop:raf_table', 'hose_man', 'hose_boss'], 'FS', 8, 12, 38, {push: 1.05})],
  },
  {
    name: 'coast_spill',
    why: 'Seven Stones Reef: stranded supertanker ripped open, thick black crude oil slick drifting toward Cornwall beach',
    keys: [K(R.coast_spill, 'prop:tanker', 'WS', 22, 16, 40, {push: 1.06})],
  },
  {
    name: 'booms_vacuum',
    why: 'Failed containment: snapping orange booms, oil vacuum barge choking on sludge, oiled beach & huts',
    keys: [K(R.booms_vacuum, 'prop:booms_zone', 'WS', -18, 18, 40, {push: 1.05})],
  },
  {
    name: 'airstrike',
    why: 'RAF fighter jets diving low, dropping bombs & napalm barrels onto giant fireballs and black smoke plumes',
    keys: [K(R.airstrike, 'prop:airstrike_zone', 'WS', 16, 10, 42, {push: 1.06})],
  },
  {
    name: 'seabed',
    why: 'Underwater seabed: rolling unexploded RAF bombs, spiked naval mines, kelp, rocks, and sunken oil barrel',
    keys: [K(R.seabed, 'prop:seabed_zone', 'WS', 6, 10, 40, {push: 1.05})],
  },
];

export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];

