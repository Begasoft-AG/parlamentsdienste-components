import vue from '@vitejs/plugin-vue';
import * as path from 'path';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

export default defineConfig(() => ({
    root: import.meta.dirname,
    cacheDir: '../../node_modules/.vite/packages/vue',
    plugins: [
        vue(),
        dts({
            entryRoot: path.join(import.meta.dirname, 'src'),
            tsconfigPath: path.join(import.meta.dirname, 'tsconfig.lib.json'),
            pathsToAliases: false,
        }),
    ],
    // Configuration for building your library.
    // See: https://vitejs.dev/guide/build.html#library-mode
    build: {
        outDir: './dist',
        emptyOutDir: true,
        reportCompressedSize: true,
        lib: {
            // Could also be a dictionary or array of multiple entry points.
            entry: 'src/index.ts',
            name: 'vue',
            fileName: 'index',
            // Change this to the formats you want to support.
            // Don't forget to update your package.json as well.
            formats: ['es' as const],
        },
        rolldownOptions: {
            external: id => {
                return ['@parlamentsdienste/pdcomponents-core', '@stencil/vue-output-target/runtime'].some(
                    pkg => id === pkg || id.startsWith(`${pkg}/`),
                );
            },
        },
    },
}));
