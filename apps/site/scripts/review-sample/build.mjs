// Regenerate with node apps/site/scripts/review-sample/build.mjs <pavy_frontend checkout>.
import { createRequire } from "node:module";
import { readFile, readdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const directory = path.dirname(fileURLToPath(import.meta.url));
const frontend = path.resolve(process.argv[2]);
const admin = path.join(frontend, "apps/admin");
const productModules = path.join(frontend, "node_modules/.pnpm/node_modules");
const require = createRequire(path.join(admin, "package.json"));
const { build } = require(path.join(productModules, "esbuild"));
const out = path.resolve(directory, "../../public/samples/reviews");
const base = {
  bundle: true,
  jsx: "automatic",
  alias: {
    "@": path.join(admin, "src"),
    "@pavy/i18n": path.join(frontend, "packages/i18n/src/index.ts"),
    react: path.join(admin, "node_modules/react"),
    "react-dom": path.join(admin, "node_modules/react-dom"),
    "react-router-dom": path.join(admin, "node_modules/react-router-dom"),
  },
  absWorkingDir: admin,
  nodePaths: [path.join(admin, "node_modules"), productModules],
};
const fixture = await build({
  ...base,
  platform: "node",
  format: "esm",
  write: false,
  entryPoints: [path.join(directory, "select-reviews.mjs")],
});
const { default: signals, monthly } = await import(
  "data:text/javascript;base64," +
    Buffer.from(fixture.outputFiles[0].contents).toString("base64")
);
await writeFile(
  path.resolve(directory, "../../src/concepts/linen-signals.json"),
  JSON.stringify(signals, null, 2) + "\n",
);

await writeFile(
  path.resolve(directory, "../../src/concepts/linen-monthly.json"),
  JSON.stringify(monthly, null, 2) + "\n",
);

const result = await build({
  ...base,
  alias: {
    ...base.alias,
    "product-locales": path.join(frontend, "packages/i18n/src/locales"),
  },
  entryPoints: [path.join(directory, "start.jsx")],
  outdir: out,
  format: "esm",
  splitting: true,
  minify: true,
  charset: "utf8",
  metafile: true,
  define: { "process.env.NODE_ENV": '"production"' },
  entryNames: "start",
  chunkNames: "[name]-[hash]",
});
const tailwind = require("tailwindcss");
const loadConfig = require("tailwindcss/loadConfig");
const postcss = require("postcss");
const config = loadConfig(path.join(admin, "tailwind.config.ts"));
config.content = Object.keys(result.metafile.inputs)
  .filter((file) => /\.[jt]sx?$/.test(file) && !file.includes("node_modules/"))
  .map((file) => path.resolve(admin, file));
const cssSources = [
  path.join(frontend, "packages/ui/src/styles/tokens.css"),
  path.join(admin, "src/pages/review-insights/intelligence/console.css"),
  path.join(directory, "sample.css"),
];
const css = await Promise.all(cssSources.map((file) => readFile(file, "utf8")));
const { css: productCss } = await postcss([tailwind(config)]).process(
  "@tailwind base; @tailwind components; @tailwind utilities;\n" +
    css.join("\n"),
  { from: undefined },
);
const { transform } = require(path.join(productModules, "esbuild"));
await writeFile(
  path.join(out, "product.css"),
  (await transform(productCss, { loader: "css", minify: true })).code,
);
for (const [page, title] of [
  ["map", "리뷰 지도"],
  ["crm", "개선 기록"],
  ["source", "구매 후기 원문"],
]) {
  await writeFile(
    path.join(out, page + ".html"),
    `<!DOCTYPE html>
<html lang="ko" data-pavy-theme="dark">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pavy 스마트 CRM · ${title} 샘플</title><link rel="stylesheet" href="./product.css"></head>
<body><main id="root"></main><script type="module" src="./start.js"></script></body></html>\n`,
  );
}

const currentChunks = new Set(
  Object.keys(result.metafile.outputs).map((file) => path.basename(file)),
);
for (const file of await readdir(out)) {
  if (
    /^(?:chunk|map|crm|source)-[A-Z0-9]{8}\.js$/.test(file) &&
    !currentChunks.has(file)
  ) {
    await unlink(path.join(out, file));
  }
}
