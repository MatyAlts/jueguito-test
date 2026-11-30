import { createConnection, createServer, type Socket } from "node:net";
import { once } from "node:events";
import type { Page } from "@playwright/test";

export async function impairedLink(serverAddress: string, seed: number) {
  const target = new URL(serverAddress);
  let random = seed >>> 0;
  const sockets = new Set<Socket>();
  const delayed = new Set<NodeJS.Timeout>();
  const delays = { up: [] as number[], down: [] as number[] };
  let bytes = 0, connections = 0, resumed = false, compressed = false;
  const proxy = createServer(incoming => {
    connections++;
    const outgoing = createConnection({ host: target.hostname, port: Number(target.port) });
    sockets.add(incoming); sockets.add(outgoing);
    incoming.setNoDelay(true); outgoing.setNoDelay(true);
    function connect(from: Socket, to: Socket, direction: keyof typeof delays) {
      let previous = 0, handshake = "";
      const queue: { data:Buffer; sent:number; due:number }[] = [];
      let scheduled=false;
      function drain() {
        const first=queue[0];
        if(!first) { scheduled=false; return; }
        const wait=Math.ceil(first.due-performance.now());
        if(wait>0) {
          scheduled=true;
          const timer=setTimeout(()=>{delayed.delete(timer); drain();},wait);
          delayed.add(timer);
          return;
        }
        queue.shift();
        if (!to.destroyed) { to.write(first.data); delays[direction].push(performance.now()-first.sent); }
        drain();
      }
      from.on("data", (chunk: Buffer) => {
        if (direction === "down") bytes += chunk.byteLength;
        if (!handshake.includes("\r\n\r\n") && handshake.length < 8192) {
          handshake += chunk.toString("ascii");
          if (direction === "down" && /sec-websocket-extensions:[^\r\n]*permessage-deflate/i.test(handshake)) compressed = true;
          if (direction === "up" && /reconnectionToken=[^&\s]+/.test(handshake)) resumed = true;
        }
        random = (Math.imul(1664525, random) + 1013904223) >>> 0;
        const sent = performance.now();
        // 75 ± 25 ms per leg, with TCP ordering preserved.
        previous = Math.max(previous, sent + 50 + (random / 4294967296) * 50);
        queue.push({data:chunk,sent,due:previous});
        if(!scheduled) drain();
      });
      from.on("error", () => to.destroy());
      from.on("close", () => { sockets.delete(from); to.destroy(); });
    }
    connect(incoming, outgoing, "up");
    connect(outgoing, incoming, "down");
  });
  proxy.listen(0, "127.0.0.1");
  await once(proxy, "listening");
  const bound = proxy.address();
  if (!bound || typeof bound === "string") throw Error("Missing port");
  return {
    async route(page: Page) {
      await page.addInitScript(({ original, replacement }) => {
        const originalSocket = window.WebSocket;
        window.WebSocket = class extends originalSocket {
          constructor(url: string | URL, protocols?: string | string[]) {
            const endpoint = new URL(url);
            if (endpoint.origin === original) endpoint.port = replacement;
            super(endpoint, protocols);
          }
        };
      }, { original: target.origin, replacement: String(bound.port) });
    },
    cut() { for (const socket of sockets) socket.destroy(); },
    stop() {
      for (const timer of delayed) clearTimeout(timer);
      for (const socket of sockets) socket.destroy();
      proxy.close();
    },
    stats() {
      const avg = (items: number[]) => items.reduce((sum, n) => sum + n, 0) / items.length;
      return { bytes, connections, resumed, compressed, upMs: avg(delays.up), downMs: avg(delays.down),
        minUp: Math.min(...delays.up), maxUp: Math.max(...delays.up) };
    },
  };
}


