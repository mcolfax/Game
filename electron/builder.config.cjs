// Packages the Steam test build: `npm run dist` here, or the "Steam test build" workflow for all three systems.
module.exports = {
  publish: null, // Steam updates its own copies, and test builds must never reach the released app's updater
  appId: 'com.debttothemoon.steamtest',
  productName: 'Debt to the Moon Steam Test',
  extraMetadata: { version: require('../package.json').version },
  artifactName: 'debt-to-the-moon-steam-test-${os}-${arch}.${ext}',
  directories: { output: 'out' },
  files: ['*.cjs', '!builder.config.cjs', { from: '../src-tauri/icons', to: '.', filter: ['icon.png'] }],
  extraResources: [{ from: '../dist', to: 'game' }],
  asarUnpack: ['node_modules/steamworks.js/**'], // the Steam library must be a real file on disk
  linux: { target: [{ target: 'AppImage', arch: 'x64' }], category: 'Game', icon: '../src-tauri/icons/icon.png', executableName: 'debt-to-the-moon-steam-test' },
  win: { target: [{ target: 'zip', arch: 'x64' }], icon: '../src-tauri/icons/icon.ico' },
  // Signed only for this machine ("-"), like the Tauri build: no Apple account needed, "Open Anyway" on first launch.
  mac: { target: [{ target: 'zip', arch: ['arm64', 'x64'] }], icon: '../src-tauri/icons/icon.icns', category: 'public.app-category.games', identity: '-', hardenedRuntime: false },
};
