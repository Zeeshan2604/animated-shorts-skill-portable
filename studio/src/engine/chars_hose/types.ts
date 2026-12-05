// HOSE characters: the per-frame person record. Field names match the stick rig's PersonP, so a staging entry works for both
// families (only `who` decides which renderer draws it).
import type {HView, V3} from './body';

export type HosePersonP = {
  who: string; p: V3; act?: string; expr?: string;
  from?: {act: string; expr?: string}; k?: number; lf?: number;
  talk?: boolean; view?: HView | 'auto'; dir?: 1 | -1; look?: number; turn?: number; pace?: number; seed?: number;
  basket?: boolean; bag?: string | boolean; sweat?: boolean; pointUp?: boolean; whistle?: boolean; whistleBlow?: boolean; lantern?: boolean; watch?: boolean;
  flush?: number; flushCol?: string; steam?: boolean; sit?: boolean; bg?: boolean; inCar?: boolean; climbY?: number;
  hold?: {p: V3; ry: number; sc?: number; id?: number; k?: number};
  gaze?: V3 | 'cam';
  /** hose only: per-hand override ('relax' | 'open' | 'fist' | 'point' | 'thumb' | 'gun' | 'claw' | 'tips') */
  handL?: string; handR?: string;
};
