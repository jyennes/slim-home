# Slim Home

A fast, minimal console-style home screen for Steam Deck. It is a [Decky Loader](https://decky.xyz) plugin that replaces Steam's Home and gives Steam's game page full-screen art. Choose between a PS5 look and an Xbox look in Quick Access. Everything else opens Steam's own pages.

## Install

1. In Quick Access → Decky → settings, turn on **Developer mode**.
2. In the **Developer** tab, choose **Install plugin from URL** and enter the link to `SlimHome-v….zip` from the [latest release](https://github.com/jyennes/slim-home/releases/latest). You can also download it and choose **Install plugin from ZIP file**.
3. Turn off other plugins that replace Home, such as ThemeHub. Only one can show at a time.

To go back, turn off **Use Slim Home** in Quick Access. If the plugin fails, Steam's Home appears by itself.

## Updates

Slim Home asks GitHub for a newer release every 6 hours and shows Decky's update prompt once per version, only on Home with no game running. Turn this off with **Offer updates automatically**, or use **Check for updates** in Quick Access.

## Controls

| Button | Action |
|---|---|
| D-pad / stick | Move |
| A | Play or open. Turn off **Launch games instantly** to see the game page first |
| Y or Menu | Steam's game menu, plus Game page and Show Steam's home |
| L1 / R1 | Games / Media, in the PS5 look, unless Media is hidden in PS5 options |
| L1 / R1 on a game page | Previous or next game, in the same order as Home |

## Support

Slim Home is free. If you enjoy it, you can [leave a tip on Ko-fi](https://ko-fi.com/checkpointdb).

## Develop

- `npm run preview` runs the real plugin code in a browser with a pretend Steam and made-up games.
- `npm test` runs the navigation and library tests.
- `npm run package` checks, builds and makes the ZIP in `out/`.

| Folder | What is in it |
|---|---|
| `src/steam/` | Everything that touches Steam. If a Steam update breaks something, look here. |
| `src/home/` | The screen. Layout is in `Home.tsx` and `styles.ts`; the Xbox look is in `xbox.tsx`; colour sets are in `palettes.ts`. |
| `src/home/nav.ts` | Controller navigation, separate from drawing. |

To release, raise the version in `package.json` and push to `main`.

It uses Steam's own sounds and your library's artwork. No PlayStation or Xbox logos, sounds or fonts are included. Not affiliated with Valve, Sony or Microsoft.
