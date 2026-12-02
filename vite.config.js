import { defineConfig } from 'vite';

export default defineConfig({
  // Rutas relativas para poder publicar el build en GitHub Pages.
  base: './',
  test: {
    environment: 'happy-dom',
  },
});
