// npm run preview: runs the real plugin code in a browser against a pretend Steam.
import { context } from "esbuild";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const ctx = await context({
  entryPoints: [resolve(here, "main.tsx")],
  outdir: resolve(here, "build"),
  bundle: true,
  jsx: "automatic",
  alias: { "@decky/ui": resolve(here, "decky-ui.tsx"), "@decky/api": resolve(here, "decky-api.ts") },
});
const { port } = await ctx.serve({ servedir: here, host: "127.0.0.1", port: Number(process.env.PORT ?? 5178) });
console.log(`Slim Home preview: http://127.0.0.1:${port}`);
