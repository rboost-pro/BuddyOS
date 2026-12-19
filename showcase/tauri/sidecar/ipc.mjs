// BuddyOS local control IPC: Windows Named Pipe (\\.\pipe\buddyos-ctl) or POSIX domain socket.
// Used by `buddyos` CLI to talk to the running desktop sidecar without duplicating state.
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

export function defaultPipePath(env = process.env) {
  if (env.BUDDYOS_IPC_PATH) return env.BUDDYOS_IPC_PATH;
  return process.platform === 'win32'
    ? '\\\\.\\pipe\\buddyos-ctl'
    : path.join(os.tmpdir(), `buddyos-ctl-${process.getuid?.() ?? 'user'}.sock`);
}

const MAX_LINE_BYTES = 256 * 1024;

/** Starts a newline-delimited JSON IPC server. Returns { close(), pipePath }. */
export function startIpcServer(handler, pipePath = defaultPipePath()) {
  const server = net.createServer((socket) => {
    let buf = '';
    socket.on('error', () => {});
    socket.on('data', async (chunk) => {
      buf += chunk.toString('utf8');
      if (buf.length > MAX_LINE_BYTES) {
        socket.end(`${JSON.stringify({ id: null, ok: false, error: 'request too large' })}\n`);
        buf = '';
        return;
      }
      for (;;) {
        const nl = buf.indexOf('\n');
        if (nl < 0) break;
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        let req;
        try { req = JSON.parse(line); } catch {
          socket.write(`${JSON.stringify({ id: null, ok: false, error: 'invalid json' })}\n`);
          continue;
        }
        try {
          const data = await handler(req.cmd, req.args ?? {});
          socket.write(`${JSON.stringify({ id: req.id ?? null, ok: true, data })}\n`);
        } catch (e) {
          socket.write(`${JSON.stringify({ id: req.id ?? null, ok: false, error: e?.message ?? String(e) })}\n`);
        }
      }
    });
  });
  server.unref();
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(pipePath, () => {
      server.removeListener('error', reject);
      resolve({
        pipePath,
        close: () => new Promise((res) => server.close(() => res())),
      });
    });
  });
}

/** Sends a single command to a running BuddyOS sidecar. Never throws on connection absence. */
export function sendIpc(cmd, args = {}, { pipePath = defaultPipePath(), timeoutMs = 450 } = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      resolve(res);
    };
    const socket = net.createConnection(pipePath);
    const timer = setTimeout(() => done({ connected: false, reason: 'timeout' }), timeoutMs);
    let buf = '';
    socket.once('connect', () => {
      socket.write(`${JSON.stringify({ id: 1, cmd, args })}\n`);
    });
    socket.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      const nl = buf.indexOf('\n');
      if (nl < 0) return;
      try {
        const msg = JSON.parse(buf.slice(0, nl));
        done({ connected: true, ok: !!msg.ok, data: msg.data, error: msg.error });
      } catch (e) {
        done({ connected: true, ok: false, error: e.message });
      }
    });
    socket.once('error', (e) => {
      if (e.code === 'ENOENT' || e.code === 'ECONNREFUSED') done({ connected: false, reason: e.code });
      else done({ connected: false, reason: e.message });
    });
  });
}
