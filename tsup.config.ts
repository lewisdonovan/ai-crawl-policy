import { defineConfig } from 'tsup';
export default defineConfig([
  { entry: ['src/index.ts', 'src/bots.ts'], format: ['esm', 'cjs'], dts: true, clean: true, sourcemap: true, target: 'node20' },
  { entry: ['src/cli.ts'], format: ['esm'], dts: false, banner: { js: '#!/usr/bin/env node' }, target: 'node20' },
]);
