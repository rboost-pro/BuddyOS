// Tray (menu bar) menu builder adapted from official Roamies 0.1.64 (AGPL-3.0).
// Hides Stop when no task is running, shows meaningful status including active model,
// and avoids duplicate menu entries.
export function menuItems({
  look,
  busy = false,
  loggingIn = null,
  model = null,
  workspace = null,
  snap = false,
  keys = null,
  update = {},
  diagnosing = false,
  mac = false,
}) {
  const wsSuffix = workspace && workspace !== 'default' ? ` [${workspace}]` : '';
  const status = busy
    ? `${look} is working…${wsSuffix}`
    : loggingIn
      ? `Signing in to ${loggingIn}…`
      : model
        ? `${look} is ready · ${model}${wsSuffix}`
        : `Not signed in${wsSuffix}`;
  const v = update?.available;
  const updateLabel = update?.page ? `Get BuddyOS ${v}…` : update?.installing ? `Updating to ${v}…` : `Update to ${v} and Restart`;
  return [
    { id: 'status', label: status, enabled: false },
    { sep: true },
    { id: 'ask', label: `Ask ${look}…`, enabled: !busy },
    ...(snap ? [{ id: 'snap', label: 'Ask About an Area…', ...(keys?.snap ? { accel: keys.snap } : {}) }] : []),
    { id: 'show', label: `Show ${look}`, ...(keys?.summon ? { accel: keys.summon } : {}) },
    ...(busy ? [{ id: 'stop', label: 'Stop' }] : []),
    { sep: true },
    { id: 'panel', label: 'Open Panel…', ...(mac ? { accel: 'CmdOrCtrl+,' } : {}) },
    ...(v ? [{ id: 'install_update', label: updateLabel, enabled: !update.installing }] : []),
    { sep: true },
    { id: 'diagnostics', label: 'Save Diagnostics…', enabled: !diagnosing },
    { id: 'quit', label: 'Quit BuddyOS', ...(mac ? { accel: 'CmdOrCtrl+Q' } : {}) },
  ];
}
