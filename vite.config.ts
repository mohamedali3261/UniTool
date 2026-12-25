import { siteCursorsPlugin } from "./scripts/siteCursorsPlugin";
import { sitePreloaderPlugin } from "./scripts/sitePreloaderPlugin";
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), sitePreloaderPlugin(), siteCursorsPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    publicDir: 'public',
    optimizeDeps: {
      exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'],
    },
    build: {
      rollupOptions: {
        input: {
          storage: path.resolve(__dirname, 'storage.html'),
          landing: path.resolve(__dirname, 'index.html'),
          logoDesigner: path.resolve(__dirname, 'logo-designer/index.html'),
          excelStudio: path.resolve(__dirname, 'excel-studio/index.html'),
          cvStudio: path.resolve(__dirname, 'cv-studio/index.html'),
          elements: path.resolve(__dirname, 'elements.html'),
          main: path.resolve(__dirname, 'app.html'),
          designcraft: path.resolve(__dirname, 'designcraft.html'),
          colors: path.resolve(__dirname, 'colors.html'),
          palettePreview: path.resolve(__dirname, 'palette-preview.html'),
          mohamedAli: path.resolve(__dirname, 'mohamed-ali.html'),
          audioreader: path.resolve(__dirname, 'the-audio-reader.html'),
          unitoolSvg: path.resolve(__dirname, 'unitool-svg.html'),
          videoStudio: path.resolve(__dirname, 'video-studio.html'),
          teacherBoard: path.resolve(__dirname, 'teacher-board/index.html'),
          productStudio: path.resolve(__dirname, 'product-studio/index.html'),
          fontLab: path.resolve(__dirname, 'font-lab/index.html'),
        },
      },
    },
    server: {
      host: '0.0.0.0',
      allowedHosts: ['.e2b.app'],
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
