// Solids for the checkers: the prize counter and the back shelves (x0, x1, y?, ... same Box layout as the template).
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [];
export const LOGIC_SOLIDS: Box[] = [];
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
