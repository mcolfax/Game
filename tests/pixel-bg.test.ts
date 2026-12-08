import { describe, expect, it } from 'vitest';
import { gpuName } from '../src/ui/pixel-bg';

// Settings > Display names the graphics card drawing the backgrounds, in one short line: these are the names browsers
// and web views really report (WebView2 on Windows, WebKit on Mac and the Steam Deck, Chromium).
describe('graphics card names in Settings', () => {
  it('keeps the card and drops the driver details', () => {
    expect(gpuName('ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 (0x00002484) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('NVIDIA GeForce RTX 3070');
    expect(gpuName('ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('Intel UHD Graphics 620');
    expect(gpuName('ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Pro, Unspecified Version)')).toBe('Apple M1 Pro');
    expect(gpuName('AMD Custom GPU 0405 (radeonsi, vangogh, LLVM 15.0.7, DRM 3.54, 6.1.52-valve9-1-neptune-61)')).toBe('AMD Custom GPU 0405');
    expect(gpuName('ANGLE (AMD, Vulkan 1.3.246 (AMD Radeon RX 6800 (RADV NAVI21) (0x000073BF)), radv)')).toBe('AMD Radeon RX 6800');
    expect(gpuName('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)')).toBe('SwiftShader Device');
    expect(gpuName('Apple GPU')).toBe('Apple GPU');
    expect(gpuName('Mesa Intel(R) UHD Graphics 620 (KBL GT2)')).toBe('Mesa Intel UHD Graphics 620');
  });
  it('never comes out empty or long', () => {
    expect(gpuName('')).toBe('unnamed');
    expect(gpuName('(weird)')).toBe('(weird)');
    expect(gpuName('X'.repeat(80)).length).toBe(40);
  });
});
