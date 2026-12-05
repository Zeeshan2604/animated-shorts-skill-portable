// Deterministic Scene 1 choreography math for 05_fake_atm ("Three men wheel a fake ATM onto the red carpet & plug the wire behind it").
// Shared between the live Three.js preview (mallAtmKit + StageViewport) and unit tests so ATM position,
// caster spin, dynamic power cord, and all 3 actors stay 100% locked with zero overlapping or walking in place.

export const SCENE1_TOTAL_FRAMES = 240;
export const SCENE1_ROLL_END_FRAME = 108;
export const SCENE1_PLUG_WALK_END_FRAME = 148;
export const SCENE1_PLUG_START_FRAME = 164;
export const SCENE1_GRAB_FRAME = 164;
export const SCENE1_PLUG_LOCK_FRAME = 200;

export const ATM_START_X = -3.4;
export const ATM_END_X = 0.0;
export const ATM_Z = -1.55;
export const CARPET_HALF_W = 1.15;
export const CARPET_TOP_Y = 0.016;
export const CASTER_RADIUS = 0.056;

export const OUTLET_POS: [number, number, number] = [0.58, 0.34, -2.29];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep01(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function lerp3(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

export interface Scene1AtmState {
  atmX: number;
  atmY: number;
  atmZ: number;
  rollT: number;
  casterSpinRad: number;
  plugT: number;
  isGrabbed: boolean;
  isPlugged: boolean;
  cordPoints: [number, number, number][];
  plugPos: [number, number, number];
  plugYaw: number;
}

export function computeScene1AtmState(
  localFrame: number,
  handWorldPos?: [number, number, number] | null,
): Scene1AtmState {
  const f = Math.max(0, localFrame);
  const rollT = smoothstep01(f / SCENE1_ROLL_END_FRAME);
  const atmX = ATM_START_X + rollT * (ATM_END_X - ATM_START_X);

  // Casters rest flush on the terrazzo floor (y=0) until climbing gently onto the 1.6cm crimson red carpet
  const carpetClimb = smoothstep01((atmX - (-CARPET_HALF_W - 0.18)) / 0.32);
  const atmY = carpetClimb * CARPET_TOP_Y;

  const travelDist = atmX - ATM_START_X;
  const casterSpinRad = -travelDist / CASTER_RADIUS;

  const plugT = smoothstep01(
    (f - SCENE1_GRAB_FRAME) / (SCENE1_PLUG_LOCK_FRAME - SCENE1_GRAB_FRAME),
  );
  const isGrabbed = f >= SCENE1_GRAB_FRAME && f < SCENE1_PLUG_LOCK_FRAME;
  const isPlugged = f >= SCENE1_PLUG_LOCK_FRAME || plugT >= 0.96;

  // Rear-right power exit port on the ATM cabinet
  const startPt: [number, number, number] = [atmX + 0.34, atmY + 0.30, ATM_Z - 0.28];

  // Trailing floor position of the black plug while rolling & right before tech2 grabs it
  const restPlug: [number, number, number] = [atmX + 0.62, atmY + 0.036, ATM_Z - 0.56];

  let plugPos: [number, number, number];
  if (handWorldPos && f >= SCENE1_GRAB_FRAME && f < SCENE1_PLUG_LOCK_FRAME) {
    // Phase A (f=164..170): smoothly snap loose cord end into tech2's closing fist
    // Phase B (f=170..192): plug stays 100% locked inside tech2's fist as he lifts it up to the outlet
    // Phase C (f=192..200): fist presses the plug squarely into OUTLET_POS
    const grabBlend = smoothstep01((f - SCENE1_GRAB_FRAME) / 6);
    const seatBlend = smoothstep01((f - (SCENE1_PLUG_LOCK_FRAME - 8)) / 8);
    const heldPos = lerp3(restPlug, handWorldPos, grabBlend);
    plugPos = lerp3(heldPos, OUTLET_POS, seatBlend);
  } else if (f >= SCENE1_PLUG_LOCK_FRAME) {
    plugPos = [OUTLET_POS[0], OUTLET_POS[1], OUTLET_POS[2]];
  } else {
    // Deterministic fallback arc when handWorldPos is not supplied (e.g. unit tests / headless Remotion)
    const liftArcY = Math.sin(Math.PI * plugT) * 0.14;
    plugPos = [
      restPlug[0] + (OUTLET_POS[0] - restPlug[0]) * plugT,
      restPlug[1] + (OUTLET_POS[1] - restPlug[1]) * plugT + liftArcY,
      restPlug[2] + (OUTLET_POS[2] - restPlug[2]) * plugT,
    ];
  }

  // Natural catenary control points from ATM rear exit -> sagging mid-loop -> plug head
  const mid1: [number, number, number] = [
    startPt[0] + (plugPos[0] - startPt[0]) * 0.36 + 0.11 * (1 - plugT * 0.35),
    Math.max(atmY + 0.036, startPt[1] * 0.42 + plugPos[1] * 0.18),
    startPt[2] + (plugPos[2] - startPt[2]) * 0.36,
  ];
  const mid2: [number, number, number] = [
    startPt[0] + (plugPos[0] - startPt[0]) * 0.72 + 0.07 * (1 - plugT * 0.45),
    Math.max(atmY + 0.036, plugPos[1] * 0.54),
    startPt[2] + (plugPos[2] - startPt[2]) * 0.72,
  ];

  const plugYaw = (1 - plugT) * -0.55; // rotates cleanly to point prongs straight into the -Z rear outlet

  return {
    atmX,
    atmY,
    atmZ: ATM_Z,
    rollT,
    casterSpinRad,
    plugT,
    isGrabbed,
    isPlugged,
    cordPoints: [startPt, mid1, mid2, plugPos],
    plugPos,
    plugYaw,
  };
}

export interface Scene3AtmProps {
  /** Rear dangling unplugged blue bank-network cable (always attached to rear jack, sways visibly in no_bank_link) */
  showBankLinkAlert: boolean;
  bankLinkBlinkOn: boolean;
  bankCableSwayRad: number;
  /** Open starter-cash cassette drawer & $100 bill stack during starter_cash */
  showStarterCash: boolean;
  starterCashSlideT: number; // 0 = extended out in front of vault, 1 = loaded inside vault
  /** Shopper bank card sliding into the card reader slot during card_line */
  showDebitCard: boolean;
  debitCardInsertT: number; // 0 = poised outside slot, 1 = fully inserted
  /** Decline LCD overlay ("TRANSACTION COULD NOT BE PROCESSED") */
  showDeclineScreen: boolean;
  /** Polite printed receipt slip feeding smoothly out of receipt throat */
  showReceiptSlip: boolean;
  receiptFeedT: number; // 0 = tucked in slot, 1 = fully printed & dangling
  receiptFlutterRad: number;
}

export function computeScene3AtmProps(
  shotName: string,
  localFrame: number,
): Scene3AtmProps {
  const f = Math.max(0, localFrame);

  // 1. Rear unplugged bank-network cable + blinking red NO BANK LINK alert
  const showBankLinkAlert = shotName === 'no_bank_link';
  const bankLinkBlinkOn = showBankLinkAlert ? Math.floor(f / 8) % 2 === 0 : false;
  const bankCableSwayRad = showBankLinkAlert ? Math.sin(f * 0.14) * 0.16 : 0;

  // 2. Starter cash cassette loading into ATM during starter_cash (f=0..120)
  // f=0..25: drawer extended with fresh $100 starter bills visible
  // f=25..78: bills smoothly loaded / pushed inside the ATM cash tray
  // f=78..120: tray closed cleanly as the crew steps aside & waits
  const showStarterCash = shotName === 'starter_cash' && f < 86;
  const starterCashSlideT =
    shotName === 'starter_cash' ? smoothstep01((f - 24) / 54) : 0;

  // 3. Shopper card slide-in + decline screen + spitting receipt during card_line (f=0..270)
  // Cycle 1 (Shopper 1, hose_woman): f=12..78 (card in f=12..34, hold f=34..58, eject f=58..74; short receipt f=52..82)
  // Cycle 2 (Shopper 2, hose_man): f=140..270 (card in f=140..162, PIN typing f=162..192, decline screen + spitting receipt f=184..270)
  let showDebitCard = false;
  let debitCardInsertT = 0;
  let showDeclineScreen = false;
  let showReceiptSlip = false;
  let receiptFeedT = 0;
  let receiptFlutterRad = 0;

  if (shotName === 'card_line') {
    if (f >= 10 && f <= 82) {
      showDebitCard = true;
      if (f < 34) {
        debitCardInsertT = smoothstep01((f - 10) / 22);
      } else if (f < 58) {
        debitCardInsertT = 1;
      } else {
        debitCardInsertT = 1 - smoothstep01((f - 58) / 18);
      }
      if (f >= 50) {
        showDeclineScreen = true;
        showReceiptSlip = true;
        receiptFeedT = smoothstep01((f - 50) / 18);
        receiptFlutterRad = Math.sin((f - 50) * 0.35) * 0.05;
      }
    } else if (f >= 136) {
      showDebitCard = f <= 258;
      if (f < 160) {
        debitCardInsertT = smoothstep01((f - 136) / 22);
      } else if (f < 236) {
        debitCardInsertT = 1;
      } else {
        debitCardInsertT = 1 - smoothstep01((f - 236) / 20);
      }
      if (f >= 184) {
        showDeclineScreen = true;
        showReceiptSlip = true;
        receiptFeedT = smoothstep01((f - 184) / 26);
        receiptFlutterRad = Math.sin((f - 184) * 0.32) * 0.06;
      }
    }
  } else if (shotName === 'wheels_reveal') {
    showReceiptSlip = true;
    receiptFeedT = 1;
  }

  return {
    showBankLinkAlert,
    bankLinkBlinkOn,
    bankCableSwayRad,
    showStarterCash,
    starterCashSlideT,
    showDebitCard,
    debitCardInsertT,
    showDeclineScreen,
    showReceiptSlip,
    receiptFeedT,
    receiptFlutterRad,
  };
}

