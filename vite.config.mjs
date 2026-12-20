import {defineConfig} from 'vite';
// En GitHub Pages el sitio vive en /<repositorio>/; se define con la variable PAGES_BASE.
export default defineConfig({base: process.env.PAGES_BASE || '/'});
