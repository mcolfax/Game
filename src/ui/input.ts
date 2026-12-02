// Input-device sensing: keyboard hints only make sense where there is a keyboard.
// Touch-only devices (no hover, coarse pointer) start without them; a physical key press
// (not typing into a text field, which a phone's on-screen keyboard also triggers) brings them back.
const root = document.documentElement;

export function touchUI(): boolean {
  return root.classList.contains('no-kbd');
}

export function initInputSensing(onChange: () => void): void {
  if (!matchMedia('(hover: none) and (pointer: coarse)').matches) return;
  root.classList.add('no-kbd');
  const onKey = (e: KeyboardEvent) => {
    if (!e.isTrusted) return; // gamepad shortcuts are synthetic key presses
    const t = e.target as HTMLElement | null;
    if (t && (t.closest('input, textarea, select, [contenteditable]'))) return;
    root.classList.remove('no-kbd');
    removeEventListener('keydown', onKey, true);
    onChange();
  };
  addEventListener('keydown', onKey, true);
}
