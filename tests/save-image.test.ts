// "Save image" in the desktop app (saveInApp in src/ui/native.ts): the app is handed the picture and a name, never a
// path, and whatever happens the player is told. The app's side has its own tests (src-tauri/src/save_image.rs).
import { beforeEach, expect, it, vi } from 'vitest';

const invoke = vi.hoisted(() => vi.fn());
vi.mock('@tauri-apps/api/core', async (real) => ({ ...await real<object>(), invoke }));
import { saveInApp } from '../src/ui/native';

const save = () => saveInApp(new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' }), 'moon.png');
beforeEach(() => { invoke.mockReset(); }); // braces: a returned function would be run as a clean-up

it('hands over the bytes and a suggested name, and says where the file went', async () => {
  invoke.mockResolvedValue({ file: 'my moon.png', folder: 'Pictures' });
  expect(await save()).toBe('Saved as my moon.png in Pictures.');
  expect(invoke).toHaveBeenCalledWith('save_image', new Uint8Array([137, 80, 78, 71]), { headers: { 'file-name': 'moon.png' } });
  invoke.mockResolvedValue({ file: 'moon.png', folder: '' }); // the top of a drive has no folder name
  expect(await save()).toBe('Saved as moon.png.');
});

it('never claims a save that did not happen', async () => {
  invoke.mockResolvedValue(null);
  expect(await save()).toBe('Not saved.');
  invoke.mockRejectedValue('the disk is full');
  expect(await save()).toBe('Could not save the picture: the disk is full. Try again, or try Copy.');
  invoke.mockRejectedValue(new Error('internal detail'));
  expect(await save()).toBe('Could not save the picture. Try again, or try Copy.');
});
