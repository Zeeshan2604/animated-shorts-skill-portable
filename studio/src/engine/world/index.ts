// ENGINE world: painted surfaces, chunky props, practical lights and data-driven rooms (see references/09_WORLD_ENGINE.md).
export {paint, paintSign, paintLabel, paintView, INK, type PaintKind, type PaintOpts, type SignOpts} from './paint';
export {paintCard, CARD_KINDS, CARD_SHAPE, CARD_COL, type CardKind, type CardOpts} from './cards';
export {at, rbox, block, cyl, ball, plane, lathe, tube, merge, worldUV, surfMat, type Surf} from './geo';
export {Props, Merged, buildProp, PROP_TIER, tierOf, type PropSpec, type PropKind, type Part, type Tier, type GoodsMode} from './props';
export {Practicals, RoomLights, ROOM_LOOKS, worldSetOpts, PeopleFX, WORLD_INK, type Practical, type PracticalKind, type RoomLook} from './light';
export {Room, buildRoom, type RoomSpec, type Opening, type Wall} from './room';
