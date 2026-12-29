import {defineConfig} from 'vite';
// Keep installation exclusive to the live application, not the public GitHub Pages mirror.
const base=process.env.PAGES_BASE||'/';
export default defineConfig({base,plugins:[{name:'mimetic-app-manifest',transformIndexHtml(html){return html.replace('<!-- PWA_MANIFEST -->',base==='/'?'<link rel="manifest" href="/manifest.webmanifest"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black">':'')}}]});
