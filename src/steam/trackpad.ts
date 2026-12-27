// Where a finger is on a Deck's trackpads. Steam's pages are not told, except in the mode its own on-screen keyboard and chat wheel use, so this
// takes that mode while our screen is in front, and gives it back at once. In it Steam also reports a touch as a button press, which must not
// be left to Steam (`PAD_BUTTONS`), and the right trackpad does not move the pointer. Nothing is saved, so a restart of Steam clears it too.
// The idea, and how long to wait, are from Spindeck by justinca92.
import { GamepadButton } from "@decky/ui";
import { attempt, steam } from "./globals";
import { watchSideMenus } from "./shell";

export type Side = "left" | "right";
/** Steam's numbers for the messages (GAMEPAD_ANALOG_LEFT_KEYBOARD_CURSOR and RIGHT), and for the place of a haptic in this mode. */
const SIDES: Record<number, Side> = { 48: "left", 49: "right" };
const PLACES: Record<Side, number> = { left: 0, right: 1 };

/** Taking the mode while a button is still held, as B is when it closes the Steam menu, made Steam open that menu again. */
const SETTLE_MS = 800;
/** Steam drops the mode by itself unless it is asked for again, as its own keyboard does every second. */
const RENEW_MS = 1000;
const LOOK_MS = 250;

let taken = false;
export const PAD_BUTTONS: number[] = [GamepadButton.LPAD_TOUCH, GamepadButton.LPAD_CLICK, GamepadButton.RPAD_TOUCH, GamepadButton.RPAD_CLICK];
/** The trackpads are ours now. */
export const padsTaken = () => taken;

/** `may` tells whether they can be taken, and is asked all the time. `touch` gets the finger's place, -1 to 1 each way, and 0, 0 once it is gone. */
export function watchTrackpads(doc: Document, may: () => boolean, touch: (side: Side, x: number, y: number, controller: number) => void): () => void {
  const input = attempt(() => steam.client.Input);
  if (typeof input?.SetKeyboardActionset !== "function" || typeof input.RegisterForControllerAnalogInputMessages !== "function") return () => {};
  let listening: { unregister?: () => void } | undefined;
  let mine = false;
  let since = 0;
  let renewed = 0;

  const giveBack = () => {
    if (!mine) return;
    mine = taken = false;
    attempt(() => listening?.unregister?.());
    listening = undefined;
    attempt(() => input.SetKeyboardActionset(false, false));
    attempt(() => input.EnableControllerAnalogInputMessages?.(false));
  };
  const look = () => {
    if (!attempt(may)) return (since = 0), giveBack();
    const now = performance.now();
    since ||= now;
    if (now - since < SETTLE_MS || (mine && now - renewed < RENEW_MS)) return;
    renewed = now;
    try {
      if (!mine) {
        mine = taken = true;
        listening = input.RegisterForControllerAnalogInputMessages((controller: number, type: number, _: unknown, x: number, y: number) => {
          if (mine && SIDES[type] && may()) touch(SIDES[type], x, y, controller);
        });
        input.EnableControllerAnalogInputMessages?.(true);
      }
      input.SetKeyboardActionset(true, false);
    } catch (error) {
      console.error("[Slim Home] could not read the trackpads", error);
      stop();
    }
  };

  const view = doc.defaultView;
  const timer = setInterval(look, LOOK_MS);
  // Leaving is not to wait for the next look.
  const stopMenus = watchSideMenus(look);
  view?.addEventListener("blur", look);
  const stop = () => {
    clearInterval(timer);
    stopMenus();
    view?.removeEventListener("blur", look);
    giveBack();
  };
  return stop;
}

/** The light click that Steam's own chat wheel makes, under that finger. */
export const padClick = (side: Side, controller: number) => void attempt(() => steam.client.Input.TriggerSimpleHapticEvent(controller, PLACES[side], 1, 1, -6));
