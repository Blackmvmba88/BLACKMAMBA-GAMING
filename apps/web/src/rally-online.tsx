import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { finish, newRun } from "./rally-engine";
import type { Controls, Run } from "./rally-engine";
import type { RallyBuild } from "./rally-build";
import { createRallyScene } from "./rally-scene";
import { buttons, clock, keys } from "./rally-controls";

type Player = { id: string; name: string; run: Run; build: RallyBuild };
type Room = {
  code: string; you: string; host: string; phase: "lobby" | "countdown" | "race" | "results";
  countdown: number; players: Player[];
};
type Session = { code: string; key: string };

class RoomError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function request<T>(command: string, data: object, signal = AbortSignal.timeout(4000)): Promise<T> {
  const response = await fetch(`/rally-api/${command}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data), signal,
  });
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("El servidor multijugador no está disponible en este enlace.");
  }
  const result = await response.json();
  if (!response.ok) throw new RoomError(result.error, response.status);
  return result;
}

export function RallyOnline({ invite, build }: { invite: string; build: RallyBuild }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState(invite);
  const [session, setSession] = useState<Session | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [connectionLost, setConnectionLost] = useState(false);
  const [copied, setCopied] = useState(false);
  const keyboard = useRef(new Set<string>());
  const touch = useRef(new Map<number, keyof Controls>());
  const canvas = useRef<HTMLCanvasElement>(null);
  const local = room?.players.find(player => player.id === room.you);
  const phase = room?.phase;
  const playing = phase === "race" && !local?.run.finished;
  const display = useRef({ from: newRun(), to: newRun(), rivals: [] as Player[], received: 0 });

  useEffect(() => {
    if (!session) return;
    let active = true;
    let next = 0;
    let controller = new AbortController();
    const poll = async () => {
      const input: Partial<Controls> = {};
      for (const code of keyboard.current) {
        const action = keys.get(code);
        if (action) input[action] = true;
      }
      for (const action of touch.current.values()) input[action] = true;
      controller = new AbortController();
      try {
        const { room } = await request<{ room: Room }>("tick", { ...session, input },
          AbortSignal.any([controller.signal, AbortSignal.timeout(4000)]));
        if (!active) return;
        const run = room.players.find(player => player.id === room.you)?.run ?? newRun();
        const last = display.current;
        display.current = {
          from: run.z < last.to.z ? run : last.to,
          to: run, rivals: room.players.filter(player => player.id !== room.you), received: performance.now(),
        };
        setRoom(room);
        setConnectionLost(false);
      } catch (failure) {
        if (!active) return;
        if (failure instanceof RoomError && failure.status === 404) {
          setError(failure.message);
          setSession(null);
          setRoom(null);
          return;
        }
        setConnectionLost(true);
      }
      if (active) next = window.setTimeout(poll, 75);
    };
    void poll();
    return () => {
      active = false;
      window.clearTimeout(next);
      controller.abort();
      void request("leave", session).catch(() => {});
    };
  }, [session]);

  useEffect(() => {
    if (!session) return;
    if (!canvas.current) return;
    const view = createRallyScene(canvas.current, build);
    let frame = 0;
    const render = (now: number) => {
      const { from, to, rivals, received } = display.current;
      const blend = Math.max(0, Math.min(1, (now - received) / 95));
      view.render({ ...to, z: from.z + (to.z - from.z) * blend,
        lateral: from.lateral + (to.lateral - from.lateral) * blend,
        offset: from.offset + (to.offset - from.offset) * blend }, rivals);
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => { cancelAnimationFrame(frame); view.dispose(); };
  }, [build, session]);

  useEffect(() => {
    if (!playing) return;
    const clear = () => { keyboard.current.clear(); touch.current.clear(); };
    const down = (event: KeyboardEvent) => {
      if (!keys.has(event.code) || (event.code === "Space" && event.target instanceof HTMLElement &&
        event.target.closest("button, a"))) return;
      event.preventDefault();
      keyboard.current.add(event.code);
    };
    const up = (event: KeyboardEvent) => { keyboard.current.delete(event.code); };
    canvas.current?.focus({ preventScroll: true });
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
      clear();
    };
  }, [playing]);

  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const command = submitter instanceof HTMLButtonElement ? submitter.value : code ? "join" : "create";
    try {
      const { key, room } = await request<{ key: string; room: Room }>(command, { name, code: code.trim().toUpperCase(), build });
      display.current = { from: newRun(), to: newRun(), rivals: [], received: 0 };
      setCopied(false);
      setConnectionLost(false);
      setRoom(room);
      setSession({ code: room.code, key });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo entrar a la sala.");
    } finally {
      setBusy(false);
    }
  }

  async function start() {
    if (!session) return;
    setError("");
    try { await request("start", session); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "No se pudo iniciar."); }
  }

  async function share() {
    if (!room) return;
    const link = new URL(location.href);
    link.searchParams.set("juego", "rally");
    link.searchParams.set("sala", room.code);
    try {
      await navigator.clipboard.writeText(link.href);
      setCopied(true);
    } catch {
      setError(`Comparte este enlace: ${link.href}`);
    }
  }

  const ranking = [...(room?.players ?? [])].sort((a, b) =>
    Number(b.run.finished) - Number(a.run.finished) ||
    (a.run.finished && b.run.finished ? a.run.time - b.run.time : b.run.z - a.run.z));

  return <main className="rally">
    <div className="rally-heading"><div><p>MULTIJUGADOR EN LÍNEA</p><h1>Mamba Rally</h1></div>
      <p>Cañada del Cobre · 1,35 km · Tierra</p></div>
    {error && <p role="alert">{error}</p>}
    {!room ? <form className="rally-lobby" onSubmit={enter}>
      <label>Nombre de piloto<input required maxLength={20} value={name} onChange={e => setName(e.target.value)} /></label>
      <label>Código de sala<input maxLength={6} value={code} onChange={e => setCode(e.target.value.toUpperCase())} /></label>
      <div className="rally-actions">
        <button className="primary" disabled={busy || code.trim().length !== 6} value="join">Entrar a sala</button>
        <button disabled={busy} value="create">Crear sala</button>
      </div>
    </form> : <>
      <div className="rally-results">
        <strong>Sala {room.code}</strong>
        <span>{room.players.length}/8 pilotos</span>
        <button type="button" onClick={share}>{copied ? "Enlace copiado" : "Copiar invitación"}</button>
        <button type="button" onClick={() => { setSession(null); setRoom(null); setError(""); }}>Salir</button>
      </div>
      {connectionLost && <p role="status">Reconectando con la sala…</p>}
      <section className="rally-stage" aria-label="Tramo multijugador">
        <canvas ref={canvas} width="1024" height="576" tabIndex={0} aria-label="Vista del tramo" />
        {phase !== "lobby" && <div className="rally-hud">
          <span><strong>{Math.round((local?.run.speed ?? 0) * 3.6)}</strong> km/h</span>
          <span>{clock(local?.run.time ?? 0)}</span>
          <span>{Math.floor((local?.run.z ?? 0) / finish * 100)}%</span>
        </div>}
        {!playing && <div className="rally-overlay">
          {phase === "countdown" ? <h2 aria-live="polite">{room.countdown}</h2>
            : phase === "lobby" || phase === "results" ? <>
              {phase === "results" && <h2>Resultados</h2>}
              {room.you === room.host ? <button className="primary" type="button"
                disabled={room.players.length < 2} onClick={start}>
                {phase === "results" ? "Revancha" : "Iniciar carrera"}
              </button> : <p>Esperando al anfitrión</p>}
              {room.players.length < 2 && <p>Comparte la invitación para sumar otro piloto.</p>}
            </> : <h2>Meta · {clock(local?.run.time ?? 0)}</h2>}
        </div>}
      </section>
      <p className="rally-help">Flechas o WASD para conducir. Espacio para derrapar.</p>
      <div className="rally-controls" aria-label="Controles táctiles">
        {buttons.map(([action, label]) => <button key={action} type="button" disabled={!playing}
          onPointerDown={e => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            touch.current.set(e.pointerId, action);
          }}
          onPointerUp={e => touch.current.delete(e.pointerId)}
          onPointerCancel={e => touch.current.delete(e.pointerId)}
          onLostPointerCapture={e => touch.current.delete(e.pointerId)}
        >{label}</button>)}
      </div>
      <ol className="rally-ranking" aria-label="Clasificación de la sala">
        {ranking.map(player => <li key={player.id}>
          <span>{player.name}{player.id === room.you && " (tú)"}{player.id === room.host && " · anfitrión"}</span>
          {phase !== "lobby" && <strong>{player.run.finished ? clock(player.run.time)
            : phase === "results" ? "Sin terminar" : `${Math.floor(player.run.z / finish * 100)}%`}</strong>}
        </li>)}
      </ol>
    </>}
  </main>;
}
