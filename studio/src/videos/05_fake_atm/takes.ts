// Camera takes for 05_fake_atm — Scene 1 (`mall_rollin`, 0..8s) + Scene 2 (`garage_reprogram`, `manager_entrance`, 8..18s)
// + Scene 3 (`no_bank_link`, `starter_cash`, `card_line`, 18..34s).
// Continuous smooth dolly motion across every beat with varied framing & angles.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';

export const PROPS: Props = {
  red_carpet: [[0.0, 0.02, -1.55], [1.16, 0.05, 0.94]],
  rear_outlet: [[0.58, 0.34, -2.29], [0.22, 0.34, 0.22]],
  mall_atm: [[0.0, 0.96, -1.55], [0.46, 0.96, 0.36]],
  mall_atm_rear: [[-0.08, 0.88, -1.88], [0.46, 0.88, 0.32]],
  workshop_atm: [[44.25, 0.95, -1.85], [0.54, 0.95, 0.45]],
  workshop_bench: [[42.62, 0.55, -1.95], [0.84, 0.55, 0.39]],
};

export const TAKES: Take[] = [
  {
    name: 'mall_rollin',
    why: 'Scene 1: 3 suspicious technicians wheel the fake ATM onto the center of the crimson red carpet, then tech2 slips behind the ATM and plugs the wire into the rear outlet',
    keys: [
      K(R.mall_rollin, ['hose_tech1', 'hose_tech2', 'hose_tech3'], 'WS', 18, 8, 48, {dof: 0, push: 1.06, arc: -6, move: 'dolly'}),
      K(R.mall_rollin + 3.6, ['hose_tech1', 'hose_tech2'], 'WS', -4, 7, 48, {dof: 0, push: 1.06, arc: 4, move: 'dolly'}),
      K(R.mall_rollin + 5.0, 'hose_tech2', 'FS', 12, 9, 46, {dof: 0, push: 1.07, arc: 4, move: 'dolly'}),
    ],
  },
  {
    name: 'garage_reprogram',
    why: 'Scene 2A: Inside the sunlit Tech Workshop, the crew reprograms the credit-bought cash machine via laptop and dresses in crisp bank-technician uniforms',
    keys: [
      K(R.garage_reprogram, ['hose_tech2', 'hose_tech1', 'hose_tech3'], 'WS', -12, 9, 40, {dof: 0, push: 1.06, arc: 7, move: 'dolly'}),
      K(R.garage_reprogram + 2.8, ['hose_tech2', 'hose_tech1', 'hose_tech3'], 'WS', 10, 8, 40, {dof: 0, push: 1.06, arc: -6, move: 'dolly'}),
    ],
  },
  {
    name: 'manager_entrance',
    why: 'Scene 2B: At the West Mall Atrium glass entrance, the smiling Mall Manager points straight inside without blinking as all 3 uniformed technicians stroll right past',
    keys: [
      K(R.manager_entrance, ['hose_boss', 'hose_tech3', 'hose_tech2'], 'WS', -12, 8, 46, {dof: 0, push: 1.06, arc: 8, move: 'dolly'}),
      K(R.manager_entrance + 2.2, ['hose_boss', 'hose_tech3'], 'WS', 10, 8, 44, {dof: 0, push: 1.05, arc: -6, move: 'dolly'}),
    ],
  },
  {
    name: 'no_bank_link',
    why: 'Scene 3A: Concourse-safe rear-quarter dolly push-in behind the fake ATM revealing the red "BANK NETWORK: NOT CONNECTED" panel and dangling unplugged blue cable while tech2 slyly shrugs',
    keys: [
      K(R.no_bank_link, ['mall_atm_rear', 'hose_tech2'], 'MS', -122, 7, 46, {dof: 0, push: 1.09, arc: 10, move: 'dolly'}),
    ],
  },
  {
    name: 'starter_cash',
    why: 'Scene 3B: Front-quarter dolly shot of tech1 loading starter $100 bills into the ATM cassette tray while tech2 and tech3 wait slyly on the mall concourse',
    keys: [
      K(R.starter_cash, ['mall_atm', 'hose_tech1', 'hose_tech2'], 'WS', -14, 8, 46, {dof: 0, push: 1.06, arc: 8, move: 'dolly'}),
      K(R.starter_cash + 2.2, ['hose_tech1', 'mall_atm', 'hose_tech2'], 'WS', 8, 8, 44, {dof: 0, push: 1.05, arc: -6, move: 'dolly'}),
    ],
  },
  {
    name: 'card_line',
    why: 'Scene 3C: Shoppers slide in cards and form a growing queue at the fake ATM; tight dolly push onto shopper 2 as the decline screen flashes and the polite receipt spits out',
    keys: [
      K(R.card_line, ['hose_woman', 'mall_atm'], 'WS', -8, 8, 46, {dof: 0, push: 1.05, arc: 6, move: 'dolly'}),
      K(R.card_line + 2.8, ['mall_atm', 'hose_man', 'hose_shopper_f1', 'hose_shopper_m1'], 'WS', 14, 9, 42, {dof: 0, push: 1.05, arc: -8, move: 'dolly'}),
      K(R.card_line + 5.6, ['mall_atm', 'hose_man'], 'FS', 8, 7, 48, {dof: 0, push: 1.09, arc: -5, move: 'dolly'}),
    ],
  },
];

export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
