import { defineConfig } from 'vite';
// Schriften werden eingebettet, damit das Spiel auch in eingeschränkten Umgebungen läuft.
export default defineConfig({ base: './', build: { assetsInlineLimit: (f) => f.endsWith('.woff2'), chunkSizeWarningLimit: 900 } });
