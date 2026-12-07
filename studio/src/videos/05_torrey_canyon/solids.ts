// Solids for Torrey Canyon set: RAF Command Room table/desks + coastal/tanker/seabed bounds.
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [
  [-25.3, -22.7, 0, 0.85, -1.0, 0.4, 'raf_map_table'],
  [-27.5, -25.6, 0, 0.85, -2.7, -1.6, 'raf_desk'],
];
export const LOGIC_SOLIDS: Box[] = SOLIDS;
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];

