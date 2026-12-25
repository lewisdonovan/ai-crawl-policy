import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['test/**/*.test.ts'], coverage: { provider: 'v8', reporter: ['text', 'html'], include: ['src/**/*.ts'], exclude: ['src/cli.ts', 'src/index.ts', 'src/types.ts'], thresholds: { lines: 85, functions: 85, branches: 70, statements: 85 } } } });
