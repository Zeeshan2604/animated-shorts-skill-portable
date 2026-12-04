// Pure immutable Undo/Redo History Stack (max 50 steps) for Studio scene edits.

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
  maxSteps: number;
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

export function createHistory<T>(initial: T, maxSteps = 50): HistoryState<T> {
  return {
    past: [],
    present: deepClone(initial),
    future: [],
    maxSteps,
  };
}

export function pushHistory<T>(
  state: HistoryState<T>,
  nextPresent: T,
): HistoryState<T> {
  const nextPast = [...state.past, deepClone(state.present)];
  if (nextPast.length > state.maxSteps) {
    nextPast.splice(0, nextPast.length - state.maxSteps);
  }
  return {
    past: nextPast,
    present: deepClone(nextPresent),
    future: [],
    maxSteps: state.maxSteps,
  };
}

export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  const nextPast = state.past.slice(0, -1);
  return {
    past: nextPast,
    present: deepClone(previous),
    future: [deepClone(state.present), ...state.future].slice(0, state.maxSteps),
    maxSteps: state.maxSteps,
  };
}

export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0) return state;
  const [next, ...restFuture] = state.future;
  return {
    past: [...state.past, deepClone(state.present)].slice(-state.maxSteps),
    present: deepClone(next),
    future: restFuture,
    maxSteps: state.maxSteps,
  };
}

export function canUndo<T>(state: HistoryState<T>): boolean {
  return state.past.length > 0;
}

export function canRedo<T>(state: HistoryState<T>): boolean {
  return state.future.length > 0;
}
