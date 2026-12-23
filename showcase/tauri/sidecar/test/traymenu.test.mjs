// Tests for Stage F tray menu builder.
import assert from 'node:assert/strict';
import { menuItems } from '../traymenu.mjs';

const ids = (items) => items.filter((i) => i.id).map((i) => i.id);

// Idle: Stop is hidden, status shows model and active personality
const idle = menuItems({ look: 'JARVIS', model: 'gemini-3.5-flash-lite', snap: true, keys: { snap: 'Ctrl+Shift+A', summon: 'Ctrl+Shift+S' } });
assert.ok(!ids(idle).includes('stop'), 'Stop hidden when idle');
assert.equal(idle[0].label, 'JARVIS is ready · gemini-3.5-flash-lite');
assert.equal(new Set(ids(idle)).size, ids(idle).length, 'no duplicate menu ids');
assert.ok(idle.some((i) => i.id === 'ask' && i.enabled === true));

// Busy: Stop appears, Ask disabled
const busy = menuItems({ look: 'ULTRON', busy: true, workspace: 'my-app' });
assert.ok(ids(busy).includes('stop'), 'Stop visible while working');
assert.equal(busy[0].label, 'ULTRON is working… [my-app]');
assert.ok(busy.some((i) => i.id === 'ask' && i.enabled === false));

// Update available
const upd = menuItems({ look: 'FRIDAY', update: { available: '0.2.0' } });
assert.ok(upd.some((i) => i.id === 'install_update' && i.label === 'Update to 0.2.0 and Restart'));

// macOS accelerators
const mac = menuItems({ look: 'JARVIS', mac: true });
assert.ok(mac.some((i) => i.id === 'panel' && i.accel === 'CmdOrCtrl+,'));
assert.ok(mac.some((i) => i.id === 'quit' && i.accel === 'CmdOrCtrl+Q'));

console.log('traymenu tests: passed');
