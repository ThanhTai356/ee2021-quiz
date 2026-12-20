import { defineConfig, type Plugin } from 'vite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Injects:
 * 1) All built JS, CSS, and local KaTeX woff2 font paths from dist/assets/ into dist/sw.js.
 * 2) A deterministic content-hashed CACHE_VERSION so every new deployment automatically
 *    invalidates old caches while keeping localStorage student progress completely intact.
 */
function injectSwPrecachePlugin(): Plugin {
  return {
    name: 'ee2021-inject-sw-precache',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const swPath = path.join(distDir, 'sw.js');
      const assetsDir = path.join(distDir, 'assets');
      const dataDir = path.join(distDir, 'data');
      if (!fs.existsSync(swPath) || !fs.existsSync(assetsDir)) return;

      const assetFiles = fs
        .readdirSync(assetsDir)
        .filter((f) => /\.(js|css|woff2)$/.test(f))
        .sort()
        .map((f) => `./assets/${f}`);

      // Compute deterministic build hash from sw.js, index.html, built asset names, and core data files
      const swSrc = fs.readFileSync(swPath, 'utf8');
      const indexPath = path.join(distDir, 'index.html');
      const hash = crypto.createHash('sha256');
      hash.update(swSrc);
      if (fs.existsSync(indexPath)) {
        hash.update('|idx:');
        hash.update(fs.readFileSync(indexPath, 'utf8'));
      }
      hash.update('|assets:');
      hash.update(assetFiles.join('|'));
      if (fs.existsSync(dataDir)) {
        const dataFiles = fs.readdirSync(dataDir).filter((f) => f.endsWith('.json')).sort();
        for (const df of dataFiles) {
          const st = fs.statSync(path.join(dataDir, df));
          hash.update(`|${df}:${st.size}`);
        }
      }
      const cacheVersion = `v5-${hash.digest('hex').slice(0, 8)}`;

      const injected = swSrc
        .replace("'/*__CACHE_VERSION__*/'", `'${cacheVersion}'`)
        .replace('/*__BUILD_ASSETS__*/', assetFiles.map((p) => `  '${p}',`).join('\n'));
      fs.writeFileSync(swPath, injected, 'utf8');

      // Ensure .nojekyll exists in dist for GitHub Pages
      fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf8');
    },
  };
}

export default defineConfig({
  base: '/ee2021-quiz/',
  plugins: [injectSwPrecachePlugin()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    target: 'es2022',
  },
});
