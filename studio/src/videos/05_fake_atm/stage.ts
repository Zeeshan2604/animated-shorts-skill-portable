// Staging for 05_fake_atm — Scene 1 (`mall_rollin`) + Scene 2 (`garage_reprogram`, `manager_entrance`)
// + Scene 3 (`no_bank_link`, `starter_cash`, `card_line`).
// Mouth rule: Scenes 1–3 are pure narrator voiceover (zero character dialogue), so `talk` is omitted on every character -> mouths stay closed.
import {TOTAL, shotAt} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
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
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [];

  switch (s.name) {
    case 'mall_rollin': {
      // Smoothstepped roll-in (f=0..108) -> settle/flank walk (f=108..148) -> crouch, grab & plug in behind ATM (f=148..240)
      const rollRaw = Math.min(1, Math.max(0, lf / 108));
      const rollT = rollRaw * rollRaw * (3 - 2 * rollRaw);
      const atmX = -3.4 + rollT * 3.4;

      const stepBackRaw = Math.min(1, Math.max(0, (lf - 108) / 18));
      const stepBackT = stepBackRaw * stepBackRaw * (3 - 2 * stepBackRaw);

      const plugWalkRaw = Math.min(1, Math.max(0, (lf - 108) / 40));
      const plugWalkT = plugWalkRaw * plugWalkRaw * (3 - 2 * plugWalkRaw);

      const crowdT = Math.min(1, Math.max(0, lf / 240));

      // ---- HERO CREW: 3 suspicious bank-tech heist men ----
      P.push({
        who: 'hose_tech1',
        p: [atmX - 0.84 - stepBackT * 0.28, 0, -1.52 + stepBackT * 0.27],
        view: lf < 126 ? 'side' : 'front',
        dir: 1,
        pace: 0.95,
        ...seq(lf, [
          [0, 'push', 'suspicious'],
          [108, 'walk', 'suspicious'],
          [126, 'lookout', 'suspicious'],
        ]),
      });

      P.push({
        who: 'hose_tech2',
        p: [atmX + 0.88 + plugWalkT * 0.18, 0, -1.42 - plugWalkT * 0.90],
        view: 'side',
        dir: lf < 148 ? 1 : -1,
        pace: 0.95,
        ...seq(lf, [
          [0, 'walk', 'suspicious'],
          [148, 'plugWire', 'suspicious'],
        ]),
      });

      P.push({
        who: 'hose_tech3',
        p: [-2.92 + rollT * 1.10, 0, -0.38 - rollT * 0.10],
        view: lf < 108 ? 'side' : 'front',
        dir: 1,
        pace: 0.90,
        ...seq(lf, [
          [0, 'walk', 'suspicious'],
          [108, 'lookout', 'suspicious'],
        ]),
      });

      // ---- LIVELY MALL CROWD (12 shoppers with shopping bags in non-crossing concourse lanes) ----
      P.push({
        who: 'hose_man',
        p: [-2.40 + crowdT * 4.40, 0, -3.30],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'happy',
        pace: 0.80,
        bag: '#f23c4e',
        bg: true,
      });
      P.push({
        who: 'hose_woman',
        p: [-3.22 + crowdT * 4.40, 0, -3.32],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'happy',
        pace: 0.80,
        bag: '#12b8b6',
        bg: true,
      });
      P.push({
        who: 'hose_shopper_m2',
        p: [5.40 - crowdT * 4.40, 0, -4.06],
        view: 'side',
        dir: -1,
        act: 'walk',
        expr: 'neutral',
        pace: 0.82,
        bag: '#28b85a',
        bg: true,
      });
      P.push({
        who: 'hose_clerk',
        p: [-4.60 + crowdT * 4.40, 0, -3.30],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'happy',
        pace: 0.80,
        bag: '#2878e8',
        bg: true,
      });
      P.push({
        who: 'hose_kid2',
        p: [-5.40 + crowdT * 4.40, 0, -3.32],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'grin',
        pace: 0.88,
        bag: '#ff7820',
        bg: true,
      });
      P.push({
        who: 'hose_shopper_m1',
        p: [2.20 - crowdT * 4.40, 0, -4.06],
        view: 'side',
        dir: -1,
        act: 'walk',
        expr: 'happy',
        pace: 0.82,
        bag: '#2474e4',
        bg: true,
      });
      P.push({
        who: 'hose_kid',
        p: [3.02 - crowdT * 4.40, 0, -4.06],
        view: 'side',
        dir: -1,
        act: 'walk',
        expr: 'grin',
        pace: 0.90,
        bag: '#ffb824',
        bg: true,
      });
      P.push({
        who: 'hose_shopper_f1',
        p: [3.84 - crowdT * 4.40, 0, -4.06],
        view: 'side',
        dir: -1,
        act: 'walk',
        expr: 'happy',
        pace: 0.82,
        bag: '#e83c92',
        bg: true,
      });
      P.push({
        who: 'hose_nurse',
        p: [-3.85, 0, -4.08],
        view: 'back',
        act: 'idle',
        expr: 'happy',
        bag: '#14b4c4',
        bg: true,
      });
      P.push({
        who: 'hose_grandpa',
        p: [-6.10 + crowdT * 2.10, 0, -0.52],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'happy',
        pace: 0.65,
        bag: '#d87624',
        bg: true,
      });
      P.push({
        who: 'hose_granny',
        p: [-6.95 + crowdT * 2.10, 0, -0.56],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'happy',
        pace: 0.65,
        bag: '#9848d8',
        bg: true,
      });
      P.push({
        who: 'hose_girl',
        p: [3.85 + crowdT * 2.80, 0, -0.82],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'happy',
        pace: 0.78,
        bag: '#ff427a',
        bg: true,
      });
      break;
    }

    case 'garage_reprogram': {
      // Scene 2A (Zone D: Bright Sunlit Tech Workshop at x = 44, z = 0)
      P.push({
        who: 'hose_tech2',
        p: [42.82, 0, -1.24],
        view: 'side',
        dir: 1,
        ...seq(lf, [
          [0, 'typeCode', 'sly'],
          [112, 'scheme', 'sly'],
        ]),
      });

      P.push({
        who: 'hose_tech1',
        p: [45.14, 0, -1.34],
        view: 'side',
        dir: -1,
        ...seq(lf, [
          [0, 'tinker', 'suspicious'],
          [104, 'proud', 'sly'],
        ]),
      });

      P.push({
        who: 'hose_tech3',
        p: [45.78, 0, -0.58],
        view: 'front',
        dir: -1,
        ...seq(lf, [
          [0, 'proud', 'sly'],
          [88, 'lookout', 'suspicious'],
        ]),
      });
      break;
    }

    case 'manager_entrance': {
      // Scene 2B (Zone A: West Atrium Glass Mall Entrance, x = -8..-2)
      const walkT = Math.min(1, Math.max(0, lf / 135));

      P.push({
        who: 'hose_boss',
        p: [-6.25, 0, -0.72],
        view: 'side',
        dir: 1,
        act: 'point',
        expr: 'happy',
      });

      P.push({
        who: 'hose_tech3',
        p: [-5.32 + walkT * 1.15, 0, -0.98],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'sly',
        pace: 0.78,
      });

      P.push({
        who: 'hose_tech2',
        p: [-4.48 + walkT * 1.15, 0, -0.45],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'suspicious',
        pace: 0.78,
      });

      P.push({
        who: 'hose_tech1',
        p: [-3.62 + walkT * 1.15, 0, -0.88],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'sly',
        pace: 0.78,
      });

      P.push({
        who: 'hose_man',
        p: [-6.90 + walkT * 2.40, 0, -3.32],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'happy',
        pace: 0.78,
        bag: '#f23c4e',
        bg: true,
      });
      P.push({
        who: 'hose_woman',
        p: [-7.72 + walkT * 2.40, 0, -3.32],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'happy',
        pace: 0.78,
        bag: '#12b8b6',
        bg: true,
      });
      P.push({
        who: 'hose_shopper_m1',
        p: [-2.80 - walkT * 2.20, 0, -4.08],
        view: 'side',
        dir: -1,
        act: 'walk',
        expr: 'happy',
        pace: 0.80,
        bag: '#2474e4',
        bg: true,
      });
      P.push({
        who: 'hose_kid',
        p: [-1.98 - walkT * 2.20, 0, -4.08],
        view: 'side',
        dir: -1,
        act: 'walk',
        expr: 'grin',
        pace: 0.88,
        bag: '#ffb824',
        bg: true,
      });
      P.push({
        who: 'hose_shopper_f1',
        p: [-1.16 - walkT * 2.20, 0, -4.08],
        view: 'side',
        dir: -1,
        act: 'walk',
        expr: 'happy',
        pace: 0.80,
        bag: '#e83c92',
        bg: true,
      });
      P.push({
        who: 'hose_nurse',
        p: [-5.55, 0, -4.85],
        view: 'back',
        act: 'idle',
        expr: 'happy',
        bag: '#14b4c4',
        bg: true,
      });
      break;
    }

    case 'no_bank_link': {
      // Scene 3A (f=540..630): Rear 3/4 reveal of the Fake ATM — red "BANK NETWORK: NOT CONNECTED" panel
      // and dangling unplugged blue Ethernet cable swaying freely behind the machine.
      const crowdT = Math.min(1, Math.max(0, lf / 90));

      P.push({
        who: 'hose_tech2',
        p: [-0.92, 0, -1.78],
        view: 'front',
        dir: 1,
        ...seq(lf, [
          [0, 'shrug', 'sly'],
          [54, 'scheme', 'sly'],
        ]),
      });

      P.push({
        who: 'hose_tech1',
        p: [0.96, 0, -1.66],
        view: 'front',
        dir: -1,
        act: 'lookout',
        expr: 'suspicious',
      });

      P.push({
        who: 'hose_tech3',
        p: [1.86, 0, -1.16],
        view: 'front',
        dir: -1,
        act: 'cross',
        expr: 'sly',
      });

      // Strolling foreground mall shoppers seen past the ATM from the reverse rear camera
      P.push({
        who: 'hose_shopper_m1',
        p: [-2.60 + crowdT * 1.85, 0, 0.95],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'happy',
        pace: 0.78,
        bag: '#2474e4',
        bg: true,
      });
      P.push({
        who: 'hose_shopper_f1',
        p: [-3.46 + crowdT * 1.85, 0, 0.98],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'happy',
        pace: 0.78,
        bag: '#e83c92',
        bg: true,
      });
      P.push({
        who: 'hose_grandpa',
        p: [2.95 - crowdT * 1.60, 0, 1.48],
        view: 'side',
        dir: -1,
        act: 'walk',
        expr: 'neutral',
        pace: 0.68,
        bag: '#d87624',
        bg: true,
      });
      P.push({
        who: 'hose_granny',
        p: [3.82 - crowdT * 1.60, 0, 1.50],
        view: 'side',
        dir: -1,
        act: 'walk',
        expr: 'happy',
        pace: 0.68,
        bag: '#9848d8',
        bg: true,
      });
      break;
    }

    case 'starter_cash': {
      // Scene 3B (f=630..750): Tech1 loads a neat stack of $100 starter bills into the ATM cash cassette,
      // then steps aside with tech2 & tech3 to wait slyly as mall shoppers pass behind.
      const stepRaw = Math.min(1, Math.max(0, (lf - 74) / 36));
      const stepT = stepRaw * stepRaw * (3 - 2 * stepRaw);
      const crowdT = Math.min(1, Math.max(0, lf / 120));

      P.push({
        who: 'hose_tech1',
        p: [-0.66 - stepT * 0.96, 0, -1.04 - stepT * 0.14],
        view: lf < 74 ? 'side' : lf < 110 ? 'side' : 'front',
        dir: lf < 74 ? 1 : -1,
        pace: 0.85,
        ...seq(lf, [
          [0, 'tinker', 'sly'],
          [74, 'walk', 'sly'],
          [110, 'cross', 'sly'],
        ]),
      });

      P.push({
        who: 'hose_tech2',
        p: [1.32, 0, -1.36],
        view: 'front',
        dir: -1,
        ...seq(lf, [
          [0, 'cross', 'sly'],
          [66, 'scheme', 'sly'],
        ]),
      });

      P.push({
        who: 'hose_tech3',
        p: [2.22, 0, -1.08],
        view: 'front',
        dir: -1,
        act: 'lookout',
        expr: 'suspicious',
      });

      // Background concourse shoppers walking past the shops
      P.push({
        who: 'hose_man',
        p: [-3.10 + crowdT * 2.50, 0, -3.32],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'happy',
        pace: 0.78,
        bag: '#f23c4e',
        bg: true,
      });
      P.push({
        who: 'hose_woman',
        p: [-3.95 + crowdT * 2.50, 0, -3.32],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'happy',
        pace: 0.78,
        bag: '#12b8b6',
        bg: true,
      });
      P.push({
        who: 'hose_shopper_m1',
        p: [3.20 - crowdT * 2.40, 0, -4.06],
        view: 'side',
        dir: -1,
        act: 'walk',
        expr: 'happy',
        pace: 0.80,
        bag: '#2474e4',
        bg: true,
      });
      P.push({
        who: 'hose_kid',
        p: [4.05 - crowdT * 2.40, 0, -4.06],
        view: 'side',
        dir: -1,
        act: 'walk',
        expr: 'grin',
        pace: 0.88,
        bag: '#ffb824',
        bg: true,
      });
      P.push({
        who: 'hose_shopper_f1',
        p: [4.90 - crowdT * 2.40, 0, -4.06],
        view: 'side',
        dir: -1,
        act: 'walk',
        expr: 'happy',
        pace: 0.80,
        bag: '#e83c92',
        bg: true,
      });
      break;
    }

    case 'card_line': {
      // Scene 3C (f=750..1020): "One shopper slid in a card. Then another. Then dozens more.
      // Every time someone typed their PIN, it spat out a polite slip: 'Transaction could not be processed.'"
      const s1LeaveRaw = Math.min(1, Math.max(0, (lf - 84) / 186));
      const s1LeaveX = -0.58 - s1LeaveRaw * 5.20;
      const s1LeaveZ = -0.92 + Math.min(1, Math.max(0, (lf - 84) / 40)) * 0.44;

      const s2AdvRaw = Math.min(1, Math.max(0, (lf - 86) / 50));
      const s2AdvT = s2AdvRaw * s2AdvRaw * (3 - 2 * s2AdvRaw);

      const qAdvRaw = Math.min(1, Math.max(0, (lf - 92) / 52));
      const qAdvT = qAdvRaw * qAdvRaw * (3 - 2 * qAdvRaw);

      const crowdT = Math.min(1, Math.max(0, lf / 270));

      // Shopper 1 (`hose_woman`): slides card & types PIN -> confused by slip -> walks away left
      P.push({
        who: 'hose_woman',
        p: [s1LeaveX, 0, s1LeaveZ],
        view: 'side',
        dir: lf < 84 ? 1 : -1,
        pace: 0.88,
        ...seq(lf, [
          [0, 'typeCode', 'neutral'],
          [50, 'scratch', 'confused'],
          [84, 'walk', 'confused'],
        ]),
      });

      // Shopper 2 (`hose_man`): waits first in queue -> steps up beside ATM -> types PIN -> bewildered at spitting decline receipt!
      P.push({
        who: 'hose_man',
        p: [1.30 - s2AdvT * 0.58, 0, -0.84 - s2AdvT * 0.08],
        view: 'side',
        dir: -1,
        pace: 0.80,
        ...seq(lf, [
          [0, 'checkWatch', 'neutral'],
          [86, 'walk', 'neutral'],
          [136, 'typeCode', 'neutral'],
          [186, 'shrug', 'confused'],
          [232, 'scratch', 'confused'],
        ]),
      });

      // Growing line of mall shoppers waiting for the ATM ("Then dozens more") — spaced >= 0.92m apart!
      const qAct = (idleA: string, idleB: string) =>
        seq(lf, [
          [0, idleA, 'neutral'],
          [92, 'walk', 'neutral'],
          [144, idleB, 'bored'],
        ]);

      P.push({
        who: 'hose_shopper_f1',
        p: [2.24 - qAdvT * 0.62, 0, -0.82],
        view: 'side',
        dir: -1,
        pace: 0.78,
        bag: '#e83c92',
        ...qAct('idle', 'checkWatch'),
      });
      P.push({
        who: 'hose_shopper_m1',
        p: [3.18 - qAdvT * 0.62, 0, -0.80],
        view: 'side',
        dir: -1,
        pace: 0.78,
        bag: '#28b85a',
        ...qAct('cross', 'bored'),
      });
      P.push({
        who: 'hose_girl',
        p: [4.12 - qAdvT * 0.62, 0, -0.82],
        view: 'side',
        dir: -1,
        pace: 0.80,
        bag: '#ff7820',
        ...qAct('idle', 'idle'),
      });
      P.push({
        who: 'hose_grandpa',
        p: [5.06 - qAdvT * 0.62, 0, -0.80],
        view: 'side',
        dir: -1,
        pace: 0.68,
        bag: '#9848d8',
        ...qAct('checkWatch', 'idle'),
      });
      P.push({
        who: 'hose_shopper_m2',
        p: [6.00 - qAdvT * 0.62, 0, -0.82],
        view: 'side',
        dir: -1,
        pace: 0.78,
        bag: '#12b8b6',
        ...qAct('cross', 'bored'),
      });

      // The 3 heist technicians lurking quietly off to the left concourse watching their trap work!
      P.push({
        who: 'hose_tech1',
        p: [-2.42, 0, -2.08],
        view: 'front',
        dir: 1,
        act: 'scheme',
        expr: 'sly',
      });
      P.push({
        who: 'hose_tech2',
        p: [-3.30, 0, -2.14],
        view: 'front',
        dir: 1,
        act: 'cross',
        expr: 'sly',
      });
      P.push({
        who: 'hose_tech3',
        p: [-4.16, 0, -1.98],
        view: 'front',
        dir: 1,
        act: 'lookout',
        expr: 'suspicious',
      });

      // Background strolling mall shoppers along the storefront lanes
      P.push({
        who: 'hose_clerk',
        p: [-4.80 + crowdT * 4.60, 0, -3.32],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'happy',
        pace: 0.80,
        bag: '#2878e8',
        bg: true,
      });
      P.push({
        who: 'hose_kid2',
        p: [-5.65 + crowdT * 4.60, 0, -3.34],
        view: 'side',
        dir: 1,
        act: 'walk',
        expr: 'grin',
        pace: 0.88,
        bag: '#ffb824',
        bg: true,
      });
      P.push({
        who: 'hose_granny',
        p: [4.20 - crowdT * 4.20, 0, -4.06],
        view: 'side',
        dir: -1,
        act: 'walk',
        expr: 'happy',
        pace: 0.68,
        bag: '#f23c4e',
        bg: true,
      });
      P.push({
        who: 'hose_kid',
        p: [5.06 - crowdT * 4.20, 0, -4.06],
        view: 'side',
        dir: -1,
        act: 'walk',
        expr: 'grin',
        pace: 0.86,
        bag: '#14b4c4',
        bg: true,
      });
      break;
    }
  }

  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, clock: 12, nStoryCars: 0};
}
