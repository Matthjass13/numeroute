import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Chemin du site sur GitHub Pages : https://matthjass13.github.io/numeroute/
  base: '/numeroute/',
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
