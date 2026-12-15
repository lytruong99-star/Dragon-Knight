import '@fontsource/be-vietnam-pro/vietnamese-400.css';
import '@fontsource/be-vietnam-pro/vietnamese-600.css';
import '@fontsource/be-vietnam-pro/vietnamese-800.css';
import '@fontsource/be-vietnam-pro/latin-400.css';
import '@fontsource/be-vietnam-pro/latin-600.css';
import '@fontsource/be-vietnam-pro/latin-800.css';
import '@fontsource/cormorant-garamond/vietnamese-700.css';
import '@fontsource/cormorant-garamond/latin-700.css';
import './ui/styles.css';
import { registerServiceWorker } from './platform/pwa';
import { initHostCapabilities } from './platform/env';

registerServiceWorker();
initHostCapabilities();

const params = new URLSearchParams(location.search);
const root = document.getElementById('root')!;

function showFatalFallback(err: unknown) {
  const detail = err instanceof Error ? err.message : String(err);
  root.innerHTML = '<div class="webgl-fallback" role="alert"><div class="webgl-card ornate"><div class="webgl-badge">Lỗi khởi động</div><h1 class="logo">Tàn Lửa Long Vực</h1><h2>Không thể tải trò chơi</h2><p class="webgl-msg">Đã xảy ra lỗi khi khởi động ứng dụng. Hãy thử tải lại trang hoặc kiểm tra trình duyệt có hỗ trợ WebGL.</p><p class="webgl-detail small muted"></p><div class="row gap center webgl-actions"><button class="btn btn-primary" onclick="location.reload()">Tải lại trang</button></div></div></div>';
  root.querySelector('.webgl-detail')!.textContent = detail ? `Chi tiết kỹ thuật: ${detail}` : '';
}

if (params.get('harness') === 'battle') {
  import('./dev/harness').then((m) => m.runBattleHarness(root)).catch(showFatalFallback);
} else if (params.get('harness') === 'world') {
  import('./dev/harness').then((m) => m.runWorldHarness(root, params.get('zone') ?? 'thanh_gio_bac')).catch(showFatalFallback);
} else if (params.get('harness') === 'preview') {
  import('./dev/harness').then((m) => m.runPreviewHarness(root)).catch(showFatalFallback);
} else {
  Promise.all([import('./data/overrides-store'), import('./ui/boot')]).then(([o, m]) => {
    o.applyStoredDataOverrides();
    m.boot(root);
  }).catch(showFatalFallback);
}
