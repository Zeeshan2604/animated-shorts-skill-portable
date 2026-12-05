// Lighting & TOD for 05_fake_atm — Scenes 1–3 (Warm-Neutral Shopping Mall Atrium + Tech Workshop)
import type {Tod} from '../../engine/look/look';

export const TOD: [number, Tod][] = [[0, 'indoor']];

export const INTERIOR = {
  shots: [
    'mall_rollin',
    'garage_reprogram',
    'manager_entrance',
    'no_bank_link',
    'starter_cash',
    'card_line',
  ],
  centre: [0, 0] as [number, number],
  pool: [0, 0, -1.55] as [number, number, number],
  lamp: [0, 3.2, -0.8] as [number, number, number],
  lampPt: [0, 3.1, -0.8] as [number, number, number],
  cool: [0, 2.4, 1.5] as [number, number, number],
  warm: [0, 2.9, -1.2] as [number, number, number],
};

export const MOOD = () => 0.1;
