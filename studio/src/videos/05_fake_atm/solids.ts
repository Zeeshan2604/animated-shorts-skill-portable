// Solids for 05_fake_atm — Scene 1 (Mall Concourse) + Scene 2 (Tech Workshop at x=44 & West Mall Entrance).
type Box = [number, number, number, number, number, number, string];

export const SOLIDS: Box[] = [
  // Zone A: Shopping Mall Atrium (x = 0)
  [-9.2, 9.2, 0, 5.4, -5.3, -5.05, 'mall_back_wall'],
  [0.42, 0.74, 0, 0.59, -2.54, -2.30, 'mall_rear_outlet'],
  // Zone D: Tech Workshop / Garage (x = 44)
  [38.6, 49.4, 0, 4.2, -3.85, -3.62, 'workshop_back_wall'],
  [41.78, 43.46, 0, 0.90, -2.34, -1.56, 'workshop_workbench'],
  [43.69, 44.81, 0, 1.96, -2.30, -1.40, 'workshop_atm_pallet'],
  [46.17, 47.13, 0, 0.96, -2.41, -1.89, 'workshop_tool_chest'],
];

export const LOGIC_SOLIDS: Box[] = [
  [0.42, 0.74, 0, 0.59, -2.54, -2.30, 'mall_rear_outlet'],
  [41.78, 43.46, 0, 0.90, -2.34, -1.56, 'workshop_workbench'],
  [43.69, 44.81, 0, 1.96, -2.30, -1.40, 'workshop_atm_pallet'],
  [46.17, 47.13, 0, 0.96, -2.41, -1.89, 'workshop_tool_chest'],
];

export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
