// The Gallery look's rounded bar in the other looks: a pill at the top right, or the dock as one pill.
import { BAR_CSS } from "./gallery";
import { u } from "./styles";

/** After the look's own styles. */
export const FLOAT_BAR_CSS = `
${BAR_CSS}
/* Games and Media, in the PS5 bar. */
.sh-top.fl-tabs { left: ${u(20)}; right: auto; }
.fl-tabs .sh-tab { padding: 0 ${u(16)}; border-radius: ${u(18)}; font-size: ${u(19)}; line-height: ${u(36)}; font-weight: 600; opacity: .7; }
.fl-tabs .sh-tab[data-current=true] { opacity: 1; background: rgba(255,255,255,.16); }
.fl-tabs .sh-tab[data-focus=true] { opacity: 1; background: var(--sh-focus); color: var(--sh-on-focus); box-shadow: none; }
`;

const light = ".sh-stage:is([data-theme=light], [data-background=light])";
export const FLOAT_DOCK_CSS = `
.sh-stage .dk-dock { gap: ${u(6)}; padding: 0 ${u(7)}; height: ${u(58)}; align-items: center; border-radius: ${u(29)}; background: rgba(var(--sh-shade), .58); box-shadow: inset 0 0 0 ${u(1)} rgba(255,255,255,.14), 0 ${u(4)} ${u(16)} rgba(0,0,0,.22); }
${light} .dk-dock { background: rgba(255,255,255,.86); box-shadow: inset 0 0 0 ${u(1)} rgba(0,0,0,.1), 0 ${u(2)} ${u(10)} rgba(0,0,0,.1); }
.sh-stage .dk-dock .dk-icon { width: ${u(46)}; height: ${u(46)}; border-radius: 50%; box-shadow: none; }
.sh-stage .dk-dock .dk-icon svg { width: ${u(28)}; height: ${u(28)}; stroke-width: 2; }
.sh-stage .dk-dock .dk-icon:not([data-focus=true]):nth-child(n) { background: none; color: inherit; }
.sh-stage .dk-dock .dk-icon[data-focus=true] { transform: none; }
`;
