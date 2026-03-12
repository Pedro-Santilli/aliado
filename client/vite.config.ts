import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
    plugins: [vue()],
    server: {
        port: 5173,
        host: '0.0.0.0',
        proxy: {
            '/api': {
                target: 'http://localhost:3001',
                changeOrigin: true,
            },
        },
    },
    build: {
        // Split vendor chunks for better caching and performance
        rollupOptions: {
            output: {
                manualChunks: {
                    'vue-vendor': ['vue', 'vue-router', 'pinia'],
                    'chart-vendor': ['chart.js', 'vue-chartjs'],
                    'api-vendor': ['axios'],
                },
            },
        },
        // Optimize chunk size
        chunkSizeWarningLimit: 500,
        // Minify for production (esbuild is faster and included in Vite)
        minify: 'esbuild',
        // CSS code splitting
        cssCodeSplit: true,
    },
});
