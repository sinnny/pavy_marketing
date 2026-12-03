// Rebuild the local sample using the installed dependencies of the official product checkout.
// From pavy-marketing, with Node 24 and pavy_frontend at 104ab19e55b227b22075eae0310a2b355e45487b:
//   pnpm --dir /path/to/pavy_frontend install --frozen-lockfile
//   pnpm --dir /path/to/pavy_frontend exec turbo run build --filter='@pavy/widget^...'
//   node apps/site/scripts/sample-widget/build.mjs /path/to/pavy_frontend
//   node --test apps/site/scripts/sample-widget/answers.test.mjs
// The checked-in JS and CSS run without a product checkout or a store key.
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

if (!process.argv[2]) throw new Error('Pass the path to pavy_frontend.')
const here = dirname(fileURLToPath(import.meta.url))
const product = resolve(process.argv[2], 'apps/widget')
const { build } = await import(pathToFileURL(resolve(product, 'node_modules/vite/dist/node/index.js')))
process.chdir(product)
await build({
  root: product,
  configFile: false,
  publicDir: false,
  resolve: { alias: { '@': resolve(product, 'src') }, dedupe: ['react', 'react-dom'] },
  define: { __APP_VERSION__: '"sample"', 'process.env.NODE_ENV': '"production"' },
  esbuild: { jsx: 'automatic' },
  build: {
    outDir: resolve(here, '../../public/sample-widget'),
    emptyOutDir: false,
    minify: 'esbuild',
    cssCodeSplit: false,
    rollupOptions: {
      input: resolve(here, 'sample.tsx'),
      output: { inlineDynamicImports: true, entryFileNames: 'widget.js', assetFileNames: 'widget.[ext]' },
      onwarn(warning, warn) {
        if (warning.code !== 'MODULE_LEVEL_DIRECTIVE') warn(warning)
      },
    },
  },
})
