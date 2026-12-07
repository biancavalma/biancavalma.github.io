import { defineConfig } from 'vite';
import { fileURLToPath } from 'url';

// every build gets a number; the page compares it with version.json to pick up updates at once
const BUILD = String(Date.now());

// `npx vite --mode mock` runs the app with made-up data, no database needed (for design checks)
// `npm run build -- --mode preview` makes the test version, served at /preview/
export default defineConfig(({ mode }) => ({
  base: mode === 'preview' ? '/preview/' : '/',
  // also runs on older iPhones (iOS 14 and later)
  build: { target: ['es2019', 'safari14'] },
  define: { __BUILD__: JSON.stringify(BUILD) },
  plugins: [{ name: 'version-file', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ v: BUILD }) }); } },
    // the test version ("Overlap Lab"): its own name and home screen icon that opens /preview/, and the new look in lab.css
    { name: 'lab', apply: () => mode === 'preview',
      transformIndexHtml: { order: 'pre', handler(html) {
        return html
          .replace('<title>Overlap</title>', '<title>Overlap Lab</title>')
          .replace('content="Overlap">', 'content="Overlap Lab">')
          .replace('href="/manifest.webmanifest"', 'href="/preview/manifest.webmanifest"')
          .replace('</head>', '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet"></head>');
      } },
      // lab.css right after style.css, so its rules win
      transform(code, id) { return id.endsWith('/src/main.js') ? code.replace("import './style.css';", "import './style.css';\nimport './lab.css';") : null; },
      generateBundle() { this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: JSON.stringify({ name: 'Overlap Lab', short_name: 'Overlap Lab', start_url: '/preview/', scope: '/preview/', display: 'standalone', orientation: 'portrait', background_color: '#FFFFFF', theme_color: '#FFFFFF', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }] }) }); } }],
  resolve: mode === 'mock' ? { alias: { './api.js': fileURLToPath(new URL('./test/api.mock.js', import.meta.url)) } } : {},
}));
