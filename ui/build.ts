import { cp, readdir, rm, stat } from "node:fs/promises";
import { join } from "node:path";

const ROOT = import.meta.dir;
const OUT = join(ROOT, "dist");
const PKG_ASSETS = join(ROOT, "..", "ashell", "siboot", "assets");

await rm(OUT, { recursive: true, force: true });

const result = await Bun.build({
  entrypoints: [join(ROOT, "src", "main.tsx")],
  outdir: OUT,
  target: "browser",
  minify: true,
  sourcemap: "none",
  splitting: false,
  define: { "process.env.NODE_ENV": '"production"' },
  naming: { entry: "app.[ext]", chunk: "chunk.[ext]", asset: "app.[ext]" },
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

const files = (await readdir(OUT)).sort();
const sizes: string[] = [];
for (const file of files) {
  const s = await stat(join(OUT, file));
  sizes.push(`${file} ${(s.size / 1024).toFixed(1)} KiB`);
}

for (const name of ["app.js", "app.css"]) {
  await cp(join(OUT, name), join(PKG_ASSETS, name));
}

console.log(`ui/dist: ${sizes.join(", ")}`);
