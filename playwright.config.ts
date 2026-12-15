import { defineConfig } from '@playwright/test';

/**
 * E2E chạy trên Chromium headless với WebGL phần mềm (SwiftShader).
 * LƯU Ý: đây KHÔNG phải Safari/iPad thật — kết quả không chứng minh hiệu năng hay tương thích Safari.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 20 * 60_000,
  expect: { timeout: 30_000 },
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5173',
    viewport: { width: 1180, height: 820 }, // iPad Air 11" ngang (điểm CSS)
    hasTouch: true,
    deviceScaleFactor: 1,
    trace: 'off',
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
    launchOptions: {
      ...(process.env.CHROME_EXECUTABLE ? { executablePath: process.env.CHROME_EXECUTABLE } : {}),
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  webServer: { command: 'npx vite --port 5173 --strictPort', url: 'http://localhost:5173', reuseExistingServer: true, timeout: 120_000 },
});
