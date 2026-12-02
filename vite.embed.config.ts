import { defineConfig } from 'vite';
export default defineConfig({
  build: {
    emptyOutDir: false,
    lib: { entry: 'src/embed.ts', name: 'Drawlens', formats: ['iife'], fileName: () => 'drawlens.iife.js' },
    rollupOptions: { output: { inlineDynamicImports: true, exports: 'named' } },
    minify: 'esbuild'
  }
});
