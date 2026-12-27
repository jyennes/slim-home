// The "Moving background" setting: sharp art drifts, and blurred art flows. Off by default, because a screen that
// always moves keeps the Deck's graphics chip awake.
//
// Every movement is one leg out and the same leg back, slowest at both ends. So it can rest at the end of a leg
// without a jolt, once nobody has pressed anything for a while, and go on from there at the next press.
import { type RefObject, useCallback, useEffect, useRef } from "react";

const IDLE_MS = 45_000;

export const MOVING_CSS = `
/* The art grows past its box, and in some looks the box is not the whole screen. */
.sh-stage[data-moving] > .sh-back { overflow: hidden; }
.sh-stage[data-moving][data-covered=false] > .sh-back img { animation: sh-in .25s ease-out both, sh-drift 30s ease-in-out infinite alternate; }
@keyframes sh-drift { from { transform: none; } to { transform: scale(1.07) translate(-1.6%, -1.4%); } }
/* Two squares of the same blurred art, turning opposite ways about different points. Both are big enough to fill the screen at any angle. */
.sh-flow { position: absolute; inset: 0; animation: sh-in .25s ease-out both; }
.sh-back .sh-flow canvas { inset: auto; left: -25%; top: calc(50cqh - 75cqw); width: 150%; height: 150cqw; transform-origin: 55% 50%; animation: sh-flow 40s ease-in-out infinite alternate; }
.sh-back .sh-flow canvas + canvas { left: -35%; top: calc(50cqh - 85cqw); width: 170%; height: 170cqw; transform-origin: 44% 50%; opacity: .5; animation-name: sh-flow-back; }
@keyframes sh-flow { to { transform: rotate(150deg); } }
@keyframes sh-flow-back { from { transform: rotate(200deg); } to { transform: rotate(20deg); } }
.sh-stage[data-moving=paused] .sh-back :is(img, canvas) { animation-play-state: paused; }
`;

/** Lets the background rest when nobody has touched Home for a while. Returns what to call at every press. */
export function useRest(root: RefObject<HTMLElement | null>, moving: boolean): () => void {
  const last = useRef(0);
  const resting = useRef(new Set<HTMLElement>());
  const wake = useCallback(() => {
    last.current = Date.now();
    resting.current.forEach((el) => (el.style.animationPlayState = ""));
    resting.current.clear();
  }, []);
  useEffect(() => {
    const el = root.current;
    if (!el || !moving) return;
    wake();
    const turn = ({ target, animationName }: AnimationEvent) => {
      if (!/^sh-(drift|flow|turn)/.test(animationName) || Date.now() - last.current < IDLE_MS) return;
      const art = target as HTMLElement;
      art.style.animationPlayState = "paused";
      resting.current.add(art);
    };
    el.addEventListener("animationiteration", turn);
    el.addEventListener("pointerdown", wake);
    return () => {
      el.removeEventListener("animationiteration", turn);
      el.removeEventListener("pointerdown", wake);
    };
  }, [moving]);
  return wake;
}
