import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { cpSync, mkdirSync, existsSync } from 'node:fs';

const isExtensionBuild = process.env.EXTENSION_BUILD === '1';

function copyExtensionFiles() {
  return {
    name: 'copy-extension-files',
    closeBundle() {
      if (!isExtensionBuild) return;
      mkdirSync('dist-extension/icons', { recursive: true });
      cpSync('extension/manifest.json', 'dist-extension/manifest.json');
      cpSync('extension/background.js', 'dist-extension/background.js');
      cpSync('extension/icons', 'dist-extension/icons', { recursive: true });
      cpSync('dist/index.html', 'dist-extension/index.html');
      cpSync('dist/assets', 'dist-extension/assets', { recursive: true });
      if (!existsSync('dist-extension/icons')) {
        console.warn('\n[extension] No icons found in extension/icons — add icon16/48/128.png before loading unpacked.\n');
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), copyExtensionFiles()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: process.env.EXTENSION_BUILD === '1' ? 'dist-extension' : 'dist',
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
