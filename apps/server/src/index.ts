import express from "express";
import {fileURLToPath} from "node:url";
import {galleryRoutes} from "./gallery.js";
import { createEndpoint, createRouter, defineRoom, defineServer } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { PROTOCOL_VERSION } from "../../../packages/shared/src/protocol.js";
import { NeighborhoodRoom } from "./room.js";

const production = process.env.NODE_ENV === "production";
const clientRoot = fileURLToPath(new URL("../../client/dist/", import.meta.url));
const port = Number(process.env.PORT ?? (production ? 5173 : 2567));
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535");
}

const server = defineServer({
  greet: false,
  express: production ? app => { app.use(express.static(clientRoot)); } : undefined,
  transport: new WebSocketTransport({ maxPayload: 8192, perMessageDeflate: { threshold: 256, zlibDeflateOptions: { level: 3 } } }),
  rooms: { barrio: defineRoom(NeighborhoodRoom) },
  routes: createRouter({
    ...galleryRoutes,
    health: createEndpoint("/health", { method: "GET" }, async (ctx) =>
      ctx.json({ status: "ok", protocol: PROTOCOL_VERSION })
    ),
  }),
});

await server.listen(port, "0.0.0.0");
console.log(`Vecinos en Obra escucha en el puerto ${port}.`);



