// What every full screen of ours shares: controller buttons, touch, and starting a game.
import { GamepadButton } from "@decky/ui";
import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { play, playSound } from "../steam/actions";
import type { Game } from "../steam/library";
import { closeCover, showCover } from "./cover";
import type { Button } from "./nav";
import { createSwipe } from "./swipe";

const BUTTONS: Partial<Record<GamepadButton, Button>> = {
  [GamepadButton.DIR_UP]: "up",
  [GamepadButton.DIR_DOWN]: "down",
  [GamepadButton.DIR_LEFT]: "left",
  [GamepadButton.DIR_RIGHT]: "right",
  [GamepadButton.CANCEL]: "b",
  [GamepadButton.BUMPER_LEFT]: "l1",
  [GamepadButton.BUMPER_RIGHT]: "r1",
  [GamepadButton.TRIGGER_LEFT]: "l2",
  [GamepadButton.TRIGGER_RIGHT]: "r2",
  [GamepadButton.REAR_LEFT_UPPER]: "backLeft",
  [GamepadButton.REAR_LEFT_LOWER]: "backLeft",
  [GamepadButton.REAR_RIGHT_UPPER]: "backRight",
  [GamepadButton.REAR_RIGHT_LOWER]: "backRight",
};

/** Handlers for Steam's Focusable. It may hold on to its first ones, so these never change. `press` returns false to leave a button to Steam. */
export function useButtons(press: (button: Button) => boolean) {
  const latest = useRef(press);
  latest.current = press;
  return useMemo(() => {
    const on = (find: (event: any) => Button | undefined) => (event: any) => {
      const button = find(event);
      if (!button || !latest.current(button)) return;
      event?.preventDefault?.();
      event?.stopPropagation?.();
    };
    const mapped = on((event) => BUTTONS[event?.detail?.button as GamepadButton]);
    return {
      onGamepadDirection: mapped,
      onButtonDown: mapped,
      onOKButton: on(() => "a"),
      onSecondaryButton: on(() => "x"),
      onOptionsButton: on(() => "y"),
      onMenuButton: on(() => "menu"),
    };
  }, []);
}

interface SwipeWay {
  /** Units from one step to the next. */
  pitch: number;
  paged?: boolean;
  /** Up and down, and not left and right. */
  vertical?: boolean;
  move: (by: 1 | -1) => boolean;
}

/** Touch scrolling, on our own element, because Steam's Focusable may not pass these on. */
export function useSwipe(root: RefObject<HTMLElement | null>, way: SwipeWay) {
  const latest = useRef(way);
  latest.current = way;
  const swipe = useRef<ReturnType<typeof createSwipe>>(undefined);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const control = (swipe.current = createSwipe({
      pitch: () => (latest.current.pitch * el.clientWidth) / 1280,
      move: (by) => latest.current.move(by),
      paged: () => !!latest.current.paged,
    }));
    const point = (event: PointerEvent) => {
      const [x, y] = latest.current.vertical ? [event.clientY, event.clientX] : [event.clientX, event.clientY];
      return { x, y, time: event.timeStamp };
    };
    const on = <K extends keyof HTMLElementEventMap>(name: K, run: (event: HTMLElementEventMap[K]) => void, capture = false) => {
      el.addEventListener(name, run, capture);
      return () => el.removeEventListener(name, run, capture);
    };
    const off = [
      on("pointerdown", (event) => event.isPrimary && event.button === 0 && control.down(point(event))),
      // Holding the pointer keeps the swipe going when the tile it began on leaves the page.
      on("pointermove", (event) => event.isPrimary && control.drag(point(event)) && !el.hasPointerCapture(event.pointerId) && el.setPointerCapture(event.pointerId)),
      on("pointerup", (event) => event.isPrimary && control.up(point(event))),
      on("pointercancel", () => control.cancel()),
      on("click", (event) => control.takesClick() && (event.stopPropagation(), event.preventDefault()), true),
    ];
    return () => {
      control.stop();
      off.forEach((remove) => remove());
    };
  }, []);
  return swipe;
}

/** Starting the selected game, with its art kept above Steam's own pages. `onPage` tells whether our screen is still the one showing. */
export function useLaunch(root: RefObject<HTMLElement | null>, game: Game | undefined, visible: boolean, onPage: () => boolean) {
  const [starting, setStarting] = useState<number>();
  useEffect(() => {
    if (starting === undefined) return;
    // Once Steam has left for its own pages, get ready for coming back. If it never comes, the launch failed or was cancelled.
    const timer = setTimeout(() => setStarting(undefined), visible ? 5000 : 2000);
    return () => clearTimeout(timer);
  }, [starting, visible]);
  /** Only the art and the name are on screen. Games that are not installed open Steam's install dialog instead. */
  const launching = !!game?.installed && starting === game.appid;
  // Steam opens its game page and then a loading circle at once, so keep this picture above them.
  useLayoutEffect(() => {
    if (launching && root.current) showCover(root.current, game, onPage);
  }, [launching]);
  const launch = (target: Game) => {
    if (starting === target.appid) return; // already on its way
    setStarting(target.appid);
    playSound("launch");
    void play(target).then((asked) => asked || closeCover());
  };
  return { starting, launching, launch, cancel: () => setStarting(undefined) };
}
