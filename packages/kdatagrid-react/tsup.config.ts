import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.tsx'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  // React lo aporta la app consumidora (via peerDependencies), no se empaqueta.
  external: ['react', 'react-dom'],
});
