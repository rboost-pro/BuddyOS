// Minimal Apache-2.0-backed MCP client wrapper (replaces @kenkaiiii/ggcoder/mcp to remove the transitive
// @anthropic-ai/claude-agent-sdk dependency). Uses @modelcontextprotocol/client directly.
import { Client } from '@modelcontextprotocol/client';

const PREFIX = (server) => `mcp__${server}__`;

export class MCPClientManager {
  #clients = new Map();

  async #open(cfg) {
    const client = new Client({ name: 'buddyos', version: '0.3.0' });
    let transport;
    if (cfg.url) {
      const mod = await import('@modelcontextprotocol/client');
      const HttpTransport = cfg.transport === 'sse' && mod.SSEClientTransport
        ? mod.SSEClientTransport
        : mod.StreamableHTTPClientTransport || mod.SSEClientTransport;
      if (!HttpTransport) throw new Error('HTTP/SSE MCP transport is not available in @modelcontextprotocol/client.');
      transport = new HttpTransport(new URL(cfg.url), cfg.headers ? { requestInit: { headers: cfg.headers } } : undefined);
    } else if (cfg.command) {
      const mod = await import('@modelcontextprotocol/client');
      if (!mod.StdioClientTransport) throw new Error('Stdio MCP transport is not available in @modelcontextprotocol/client.');
      transport = new mod.StdioClientTransport({
        command: cfg.command,
        args: Array.isArray(cfg.args) ? cfg.args : [],
        ...(cfg.env ? { env: { ...process.env, ...cfg.env } } : {}),
      });
    } else {
      throw new Error('MCP server must specify either url or command.');
    }
    await client.connect(transport);
    const listed = await client.listTools();
    const rawTools = Array.isArray(listed?.tools) ? listed.tools : [];
    const tools = rawTools.map((t) => ({
      name: `${PREFIX(cfg.name)}${t.name}`,
      description: t.description ?? '',
      rawInputSchema: t.inputSchema ?? null,
      annotations: t.annotations ?? null,
      execute: async (args) => {
        const res = await client.callTool({ name: t.name, arguments: args ?? {} });
        return res;
      },
    }));
    return { client, tools };
  }

  async connectAllDetailed(configs = []) {
    const results = [];
    for (const cfg of configs) {
      try {
        await this.disconnect(cfg.name);
        const { client, tools } = await this.#open(cfg);
        this.#clients.set(cfg.name, client);
        results.push({ name: cfg.name, ok: true, tools, toolCount: tools.length, error: null, requiresAuth: false });
      } catch (err) {
        const msg = String(err?.message ?? err);
        const requiresAuth = /\b(401|unauthorized|oauth|auth)\b/i.test(msg);
        results.push({ name: cfg.name, ok: false, tools: [], toolCount: 0, error: msg, requiresAuth });
      }
    }
    return results;
  }

  async probe(cfg) {
    let client = null;
    try {
      const opened = await this.#open(cfg);
      client = opened.client;
      return { ok: true, toolCount: opened.tools.length, error: null, requiresAuth: false };
    } catch (err) {
      const msg = String(err?.message ?? err);
      const requiresAuth = /\b(401|unauthorized|oauth|auth)\b/i.test(msg);
      return { ok: false, toolCount: 0, error: msg, requiresAuth };
    } finally {
      await client?.close?.().catch(() => {});
    }
  }

  async disconnect(name) {
    const c = this.#clients.get(name);
    if (!c) return;
    this.#clients.delete(name);
    await c.close?.().catch(() => {});
  }

  async login() {
    return { ok: false, error: 'Interactive OAuth MCP sign-in is not bundled in this SDK-free build; use a bearer token header key instead.' };
  }

  async dispose() {
    const names = [...this.#clients.keys()];
    await Promise.all(names.map((n) => this.disconnect(n)));
  }
}
