import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        m0: resolve(__dirname, 'm0.html'),
        m1: resolve(__dirname, 'm1.html'),
        m2: resolve(__dirname, 'm2.html'),
        m3: resolve(__dirname, 'm3.html'),
        grundlagen: resolve(__dirname, 'grundlagen.html'),
        quellen: resolve(__dirname, 'quellen.html'),
        pools: resolve(__dirname, 'pools.html'),
        glossar: resolve(__dirname, 'glossar.html'),
        ergebnisse: resolve(__dirname, 'ergebnisse.html'),
        labor: resolve(__dirname, 'labor.html'),
        impressum: resolve(__dirname, 'impressum.html'),
        datenschutz: resolve(__dirname, 'datenschutz.html'),
      },
    },
  },
});
