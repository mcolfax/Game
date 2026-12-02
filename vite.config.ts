import { defineConfig } from 'vite';
// base './' keeps asset paths relative so the build runs from file:// inside a Tauri/Electron wrapper later.
export default defineConfig({ base: './' });
