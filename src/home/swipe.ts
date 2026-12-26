// Swiping through the row by touch, one tile at a time. No React and no page, so tests/swipe.test.ts can check it.

export interface SwipePoint {
  x: number;
  y: number;
  /** Milliseconds. */
  time: number;
}

interface SwipeOptions {
  /** Pixels between one tile and the next. */
  pitch: () => number;
  /** Moves the selection. False when there is nothing further that way. */
  move: (by: 1 | -1) => boolean;
  /** Moves are whole pages, so a flick turns one and does not run on. */
  paged?: () => boolean;
}

/** Less than this is a tap. */
const SLOP = 12;
/** After a flick the row runs on: this far ahead at the finger's speed, one tile at a time. */
const GLIDE = 180;
const GLIDE_STEP = 50;
const GLIDE_MOST = 8;

export function createSwipe({ pitch, move, paged }: SwipeOptions) {
  let start: SwipePoint | undefined;
  let recent: SwipePoint[] = [];
  let moved = 0;
  let swiping = false;
  let ignoreClick = false;
  let timer: ReturnType<typeof setInterval> | undefined;

  const stop = () => {
    clearInterval(timer);
    timer = undefined;
  };
  /** Dragging to the left brings on the next games. */
  const steps = (by: number) => {
    const way = by > 0 ? 1 : -1;
    for (let i = 0; i < Math.abs(by); i++) move(way);
  };

  return {
    stop,
    down(point: SwipePoint) {
      // Touching a moving row only stops it.
      ignoreClick = timer !== undefined;
      stop();
      start = point;
      recent = [point];
      moved = 0;
      swiping = false;
    },
    /** True once this is a swipe and not a tap. */
    drag(point: SwipePoint): boolean {
      if (!start) return false;
      const dx = start.x - point.x;
      if (!swiping) {
        const dy = Math.abs(start.y - point.y);
        if (Math.max(Math.abs(dx), dy) < SLOP) return false;
        if (dy > Math.abs(dx)) return (start = undefined), false; // up or down: not for the row
        swiping = ignoreClick = true;
      }
      recent = [...recent.filter((old) => point.time - old.time < 100), point];
      const wanted = Math.round(dx / pitch());
      steps(wanted - moved);
      moved = wanted;
      return true;
    },
    up(point: SwipePoint) {
      if (!start || !swiping) return void (start = undefined);
      const dx = start.x - point.x;
      start = undefined;
      swiping = false;
      const from = recent.find((old) => point.time - old.time < 100);
      const speed = from && point.time > from.time ? (from.x - point.x) / (point.time - from.time) : 0;
      let left = Math.max(-GLIDE_MOST, Math.min(GLIDE_MOST, Math.round((speed * GLIDE) / pitch())));
      // A quick short flick still means one tile.
      if (!left && !moved && Math.abs(speed) > 0.15) left = Math.sign(dx);
      if (paged?.()) left = moved ? 0 : Math.sign(left);
      if (!left) return;
      const way = left > 0 ? 1 : -1;
      const step = () => {
        left -= way;
        if (!move(way) || !left) stop();
      };
      timer = setInterval(step, GLIDE_STEP);
      step();
    },
    cancel() {
      start = undefined;
      swiping = false;
    },
    /** The click that follows a swipe is not a press on whatever is under the finger. */
    takesClick(): boolean {
      const take = ignoreClick;
      ignoreClick = false;
      return take;
    },
  };
}
