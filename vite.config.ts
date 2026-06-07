import { defineConfig } from 'vite';
import fs from 'node:fs';

export default defineConfig({
    base: '/maplibre-flyto-minzoom-bug/',
    plugins: [
        {
            name: 'strip-maplibre-sourcemap',
            load(id) {
                if (id.endsWith('/maplibre-gl.mjs') && id.includes('/src/libs/')) {
                    const code = fs.readFileSync(id, 'utf-8');
                    return { code: code.replace(/\/\/# sourceMappingURL=\S+/g, ''), map: null };
                }
            },
        },
    ],
    optimizeDeps: {
        exclude: [
            './src/libs/before/maplibre-gl.mjs',
            './src/libs/after/maplibre-gl.mjs',
        ],
    },
});
