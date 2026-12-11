import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/lib/index.tsx',
    core: 'src/lib/core.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  treeshake: true,
  external: ['react'],
});
