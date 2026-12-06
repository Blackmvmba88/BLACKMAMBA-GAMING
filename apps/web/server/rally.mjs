import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { validBuild } from "../src/rally-build.ts";
import { advance, newRun } from "../src/rally-engine.ts";

const rooms = new Map();
const actions = ["throttle", "brake", "left", "right", "drift"];
const step = 1 / 120;
const idle = 15_000;
const raceLimit = 180_000;
const maxPlayers = 8;
const dist = new URL("../dist/", import.meta.url);
const token = bytes => randomBytes(bytes).toString("hex");

function phase(room, now) {
  if (!room.starts) return "lobby";
  if (now < room.starts) return "countdown";
  room.ended ||= now >= room.starts + raceLimit || [...room.players.values()].every(p => p.run.finished);
  if (room.ended) return "results";
  return "race";
}

const sweep = setInterval(() => {
  const now = performance.now();
  for (const [code, room] of rooms) {
    for (const [id, player] of room.players) {
      if (now - player.seen > idle) room.players.delete(id);
    }
    if (!room.players.size) rooms.delete(code);
  }
}, 2000);
sweep.unref();

const simulation = setInterval(() => {
  const now = performance.now();
  for (const room of rooms.values()) {
    if (phase(room, now) !== "race") continue;
    while (room.tick + step * 1000 <= now) {
      room.tick += step * 1000;
      for (const player of room.players.values()) {
        advance(player.run, room.tick - player.seen < 500 ? player.input : {}, step);
      }
    }
  }
}, 16);
simulation.unref();

function json(res, status, payload) {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(payload));
}

async function body(req) {
  const parts = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 2048) return null;
    parts.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(parts).toString());
    return data && typeof data === "object" && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

function snapshot(room, id, now) {
  return {
    code: room.code,
    you: id,
    host: room.players.values().next().value?.id,
    phase: phase(room, now),
    countdown: Math.max(0, Math.ceil((room.starts - now) / 1000)),
    players: [...room.players.values()].map(({ id, name, run, build }) => ({ id, name, run, build })),
  };
}

async function api(req, res, path) {
  const match = /^\/rally-api\/(create|join|tick|start|leave)$/.exec(path);
  if (!match || req.method !== "POST") return json(res, 404, { error: "Ruta inválida." });
  const data = await body(req);
  if (!data) return json(res, 400, { error: "Solicitud inválida." });
  const command = match[1];
  const now = performance.now();
  let room = rooms.get(data.code);
  if (command === "create" || command === "join") {
    const name = typeof data.name === "string" ? data.name.trim().replace(/\s+/g, " ") : "";
    if (!name || name.length > 20) return json(res, 400, { error: "Escribe un nombre de 1 a 20 caracteres." });
    if (command === "create") {
      if (rooms.size >= 100) return json(res, 503, { error: "Servidor lleno. Intenta más tarde." });
      let code;
      do { code = token(3).toUpperCase(); } while (rooms.has(code));
      room = { code, starts: 0, tick: 0, players: new Map() };
      rooms.set(code, room);
    }
    if (!room) return json(res, 404, { error: "No se encontró la sala." });
    if (!["lobby", "results"].includes(phase(room, now))) return json(res, 409, { error: "Hay una carrera en curso." });
    if (room.players.size >= maxPlayers) return json(res, 409, { error: "La sala está llena." });
    const key = token(18);
    const player = { id: token(6), name, build: validBuild(data.build), seen: now, run: newRun(), input: {} };
    room.players.set(key, player);
    return json(res, 200, { key, room: snapshot(room, player.id, now) });
  }
  const player = room?.players.get(data.key);
  if (!player) return json(res, 404, { error: "La sesión de la sala terminó." });
  player.seen = now;
  if (command === "leave") {
    room.players.delete(data.key);
    if (!room.players.size) rooms.delete(room.code);
    return json(res, 200, {});
  }
  if (command === "start") {
    const host = room.players.keys().next().value === data.key;
    if (!host || room.players.size < 2 || !["lobby", "results"].includes(phase(room, now))) {
      return json(res, 409, { error: "El anfitrión puede iniciar con al menos dos pilotos." });
    }
    for (const member of room.players.values()) {
      member.run = newRun();
      member.input = {};
    }
    room.ended = false;
    room.starts = now + 3000;
    room.tick = room.starts;
  }
  if (command === "tick") {
    player.input = Object.fromEntries(actions.map(action => [action, data.input?.[action] === true]));
  }
  return json(res, 200, { room: snapshot(room, player.id, now) });
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname.startsWith("/rally-api/")) return await api(req, res, url.pathname);
    if (req.method !== "GET") return json(res, 405, { error: "Método inválido." });
    if (url.pathname === "/" && url.searchParams.get("juego") !== "rally") {
      res.writeHead(302, { location: "/?juego=rally" });
      return res.end();
    }
    const asset = /^\/assets\/[a-zA-Z0-9_-]+\.(js|css)$/.exec(url.pathname);
    if (url.pathname !== "/" && !asset) return json(res, 404, { error: "Ruta inválida." });
    const content = await readFile(new URL(asset ? url.pathname.slice(1) : "index.html", dist));
    const type = asset ? { js: "text/javascript", css: "text/css" }[asset[1]] : "text/html";
    res.writeHead(200, { "content-type": `${type}; charset=utf-8` });
    res.end(content);
  } catch (error) {
    if (!res.headersSent && !res.destroyed) {
      json(res, error.code === "ENOENT" ? 404 : 500, { error: "El servidor no pudo responder." });
    }
  }
}).listen(Number(process.env.RALLY_PORT ?? 4188), "127.0.0.1", () => {
  console.log(`Mamba Rally en http://127.0.0.1:${process.env.RALLY_PORT ?? 4188}`);
});
