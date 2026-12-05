import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  // MV3 everywhere, including Firefox (109+).
  manifestVersion: 3,
  // Explicit imports, no auto-imports.
  imports: false,
  vite: () => ({
    plugins: [tailwindcss()],
    build: {
      // The module-preload polyfill uses fetch(); chunks load eagerly anyway.
      modulePreload: false,
    },
  }),
  manifest: ({ browser }) => {
    const chromium = browser !== 'firefox' && browser !== 'safari';
    return {
      name: 'BrowsePing',
      short_name: 'BrowsePing',
      description:
        'See where your browsing time goes. Simple screen time for your browser, no sign-up.',
      permissions: [
        'tabs',
        'storage',
        'unlimitedStorage',
        'idle',
        'alarms',
        // Browser favicon cache; no network request, no install warning.
        ...(chromium ? ['favicon'] : []),
      ],
      // Requested only for the optional history import.
      optional_permissions: ['history'],
      // Private windows are never tracked.
      incognito: 'not_allowed',
      action: { default_title: 'BrowsePing' },
      // The dashboard doubles as the options page.
      options_ui: { page: 'dashboard.html', open_in_tab: true },
      commands: {
        'open-dashboard': {
          suggested_key: { default: 'Alt+Shift+B' },
          description: 'Open the BrowsePing dashboard',
        },
      },
      ...(browser === 'firefox'
        ? {
            browser_specific_settings: {
              gecko: {
                id: 'browseping@browseping.com',
                strict_min_version: '115.0',
                data_collection_permissions: { required: ['none'] },
              },
            },
          }
        : {}),
    };
  },
});
