import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Phục vụ thư mục `assets/` (kho tài nguyên gốc ở root repo) tại URL /assets/* khi dev,
 * và sao chép nguyên trạng vào dist/assets/ khi build. Bundle JS/CSS được đặt trong dist/build/.
 */
function gameAssets(): Plugin {
  const root = path.resolve(__dirname, 'assets');
  const mime: Record<string, string> = { '.glb': 'model/gltf-binary', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
  return {
    name: 'game-assets',
    configureServer(server) {
      server.middlewares.use('/assets', (req, res, next) => {
        const rel = decodeURIComponent((req.url || '/').split('?')[0]);
        const file = path.join(root, rel);
        if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return next();
        res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
        fs.createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      const out = path.resolve(__dirname, 'dist/assets');
      fs.cpSync(root, out, { recursive: true });
    },
  };
}

export default defineConfig({
  // Đường dẫn tương đối: bản build chạy được ở gốc tên miền, thư mục con (GitHub Pages) hay trang nhúng.
  base: './',
  plugins: [react(), gameAssets()],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  build: {
    assetsDir: 'build',
    target: 'es2020',
    chunkSizeWarningLimit: 1500,
    rollupOptions: { output: { manualChunks: { three: ['three'], react: ['react', 'react-dom'] } } },
  },
  server: { host: true, port: 5173 },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
} as any);
