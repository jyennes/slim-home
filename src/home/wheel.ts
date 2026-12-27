// Going round a trackpad with a thumb, as on a click wheel, moves the selection. No React and no page, so tests/wheel.test.ts can check it.

interface WheelOptions {
  /** Moves the selection by one game. False when there is nothing further that way. */
  move: (by: 1 | -1) => boolean;
  /** A click that is felt, several to a game. */
  tick: () => void;
}

const DEGREES = Math.PI / 180;
/** Nine games in a full turn. */
const GAME = 40 * DEGREES;
const TICK = 5 * DEGREES;
/** Near the middle of the pad the angle means little. The pad's edge is at 1. */
const MIDDLE = 0.2;
/** Steam only tells of a finger while it is there and moving. After this long, it is a new touch. */
const GAP_MS = 150;
/** More than this at once is a jump, or a thumb going straight across, and not a turn. */
const JUMP = 90 * DEGREES;

export function createWheel({ move, tick }: WheelOptions) {
  let last: number | undefined;
  let seen = 0;
  /** Turned since the last game, and since the last click. Clockwise is on to the next one. */
  let turned = 0;
  let felt = 0;
  /** The way there is nothing more. The pad is still until the thumb turns back. */
  let end = 0;

  const lift = () => {
    last = undefined;
    turned = felt = end = 0;
  };

  return {
    lift,
    /** Where the finger is, from -1 to 1 each way, with up above 0. Exactly 0, 0 is no finger. */
    touch(x: number, y: number, time: number) {
      if ((!x && !y) || time - seen > GAP_MS) lift();
      seen = time;
      if (Math.hypot(x, y) < MIDDLE) return void (last = undefined);
      const angle = Math.atan2(y, x), before = last;
      last = angle;
      if (before === undefined) return;
      const by = Math.atan2(Math.sin(before - angle), Math.cos(before - angle));
      if (!by || Math.abs(by) > JUMP) return;
      const way = by > 0 ? 1 : -1;
      if (end === way) return;
      end = 0;
      felt += by;
      turned += by;
      while (Math.abs(turned) >= GAME) {
        const on = turned > 0 ? 1 : -1;
        turned -= on * GAME;
        if (!move(on)) return void ((end = on), (turned = felt = 0));
      }
      if (Math.abs(felt) >= TICK) {
        felt %= TICK;
        tick(); // once, however far: clicks at the same moment feel like one
      }
    },
  };
}
