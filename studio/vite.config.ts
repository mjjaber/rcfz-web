import { defineConfig } from 'vite';
export default defineConfig({ root: 'studio', server: { port: 5199, fs: { allow: ['..'] } } });
