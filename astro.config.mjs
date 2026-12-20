import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://potentiostat.wavecross.eu',
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
    // Mały arkusz CSS wklejony w <head>: bez dodatkowego zapytania,
    // które blokowałoby pierwsze wyrenderowanie (Lighthouse).
    inlineStylesheets: 'always',
  },
});
