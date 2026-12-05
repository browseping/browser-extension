# BrowsePing

Screen time for your browser. Private by default: every number is computed on your device.

BrowsePing measures how long the tab in front of you stays in front of you, and turns that into a clear picture of your day, week and year. There is no account and no server. The extension contains no code that sends data anywhere.

## Features

- **Automatic tracking** of the active tab, per site. Pauses when you step away or lock the screen, keeps counting while a lecture or video plays.
- **Three ways to open it**: a popup for a quick look, a side panel that stays beside your work, and a full-tab dashboard with the details.
- **Today**: total time, a timeline of your day, top sites, categories and when you browsed.
- **Week, month and year**: daily bars by category, comparisons with the previous period, and a year heatmap.
- **Focus score and streaks**: time on learning and work versus social, video and shopping, with a daily focus goal.
- **Sites**: search, filter, change a site's category, stop tracking it or delete its data.
- **Your data, your control**: export to JSON or CSV, restore a backup, delete everything. Optional import of the last 90 days from browser history.
- **Light and dark** themes that follow your system.

## Privacy

- Only the site name is stored (`github.com`), never the page URL or title.
- Data lives in IndexedDB in your browser profile.
- Private windows are never tracked.
- Optional permissions (browser history) are only requested when you click the button that needs them.

## Browsers

| Browser | Build | Install |
| --- | --- | --- |
| Chrome, Edge, Brave, Opera, Vivaldi, Arc | `pnpm build` | Chrome Web Store, or load `.output/chrome-mv3` unpacked |
| Firefox 115+ | `pnpm build` | Load `.output/firefox-mv3` from `about:debugging` |
| Safari (macOS) | `pnpm build` | Convert with `xcrun safari-web-extension-packager .output/safari-mv3` and run from Xcode |

Release zips for every browser are attached to each [GitHub release](https://github.com/browseping/browser-extension/releases).

## Development

Requires Node 20+ and pnpm.

```bash
git clone https://github.com/browseping/browser-extension.git
cd browser-extension
pnpm install
pnpm dev            # Chrome with hot reload
pnpm dev:firefox    # Firefox with hot reload
```

| Script | What it does |
| --- | --- |
| `pnpm dev` / `pnpm dev:firefox` | Run in a fresh browser profile with hot reload |
| `pnpm build` | Production builds for Chrome, Firefox, Edge and Safari in `.output/` |
| `pnpm zip` | Store-ready zips for every browser |
| `pnpm typecheck` | TypeScript |

### Project structure

```
src/
  entrypoints/       background worker, popup, side panel, dashboard, welcome page
  core/              tracking, database, metrics, settings. No React.
  ui/                design tokens, shared components, charts
  views/             screens shared between the dashboard, popup and side panel
```

Built with [WXT](https://wxt.dev), React, TypeScript, Tailwind CSS, [Dexie](https://dexie.org) and [Lucide](https://lucide.dev) icons.

## Contributing

Read the [contributing guide](CONTRIBUTING.md). Join the [Discord](https://discord.gg/GdhXuEAZ) to discuss ideas.

## License

MIT. See [LICENSE](LICENSE).

## Contributors

Thanks to everyone who has contributed to BrowsePing.

<a href="https://github.com/browseping/browser-extension/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=browseping/browser-extension" />
</a>
