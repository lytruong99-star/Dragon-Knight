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

if (params.get('harness') === 'battle') {
  import('./dev/harness').then((m) => m.runBattleHarness(root));
} else if (params.get('harness') === 'world') {
  import('./dev/harness').then((m) => m.runWorldHarness(root, params.get('zone') ?? 'thanh_gio_bac'));
} else {
  Promise.all([import('./data/overrides-store'), import('./ui/boot')]).then(([o, m]) => {
    o.applyStoredDataOverrides();
    m.boot(root);
  });
}
