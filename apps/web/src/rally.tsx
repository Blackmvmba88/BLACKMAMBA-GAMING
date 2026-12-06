import { useEffect, useRef, useState } from "react";
import { advance, finish, newRun, offRoad } from "./rally-engine";
import type { Controls } from "./rally-engine";
import "./rally.css";
import { createRallyScene } from "./rally-scene";
import { buttons, clock, keys } from "./rally-controls";
import { RallyOnline } from "./rally-online";
import { RallyGarage } from "./rally-garage";
import { loadBuild, saveBuild } from "./rally-build";
import type { RallyBuild } from "./rally-build";

function readBest() {
  try {
    const value = Number(localStorage.getItem("mamba-rally:canada:v1"));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function Rally() {
  const params = new URLSearchParams(location.search);
  const invite = params.get("sala") ?? "";
  const [mode, setMode] = useState(invite ? "online" : params.get("modo") === "garaje" ? "garage" : "solo");
  const [build, setBuild] = useState(loadBuild);
  function applyBuild(next: RallyBuild) {
    setBuild(next);
    saveBuild(next);
  }
  return <>
    <nav className="rally-modes" aria-label="Modo de juego">
      <button type="button" aria-pressed={mode === "solo"} onClick={() => setMode("solo")}>Contrarreloj</button>
      <button type="button" aria-pressed={mode === "online"} onClick={() => setMode("online")}>Multijugador en línea</button>
      <button type="button" aria-pressed={mode === "garage"} onClick={() => setMode("garage")}>Garaje 3D</button>
    </nav>
    {mode === "garage" ? <RallyGarage build={build} onChange={applyBuild} onDrive={() => setMode("solo")} />
      : mode === "online" ? <RallyOnline invite={invite} build={build} /> : <RallySolo build={build} />}
  </>;
}

function RallySolo({ build }: { build: RallyBuild }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createRallyScene> | null>(null);
  const run = useRef(newRun());
  const keyboard = useRef(new Set<string>());
  const touch = useRef(new Map<number, keyof Controls>());
  const [status, setStatus] = useState<"ready" | "driving" | "finished">("ready");
  const [hud, setHud] = useState(newRun);
  const [best, setBest] = useState(readBest);

  useEffect(() => {
    if (!canvas.current) return;
    const view = createRallyScene(canvas.current, build);
    scene.current = view;
    return () => { view.dispose(); scene.current = null; };
  }, [build]);

  useEffect(() => {
    const clear = () => {
      keyboard.current.clear();
      touch.current.clear();
    };
    const keydown = (event: KeyboardEvent) => {
      if (status !== "driving" || !keys.has(event.code)) return;
      if (event.code === "Space" && event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      keyboard.current.add(event.code);
    };
    const keyup = (event: KeyboardEvent) => { keyboard.current.delete(event.code); };
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    const step = 1 / 120;
    let frame = 0;
    let previous = performance.now();
    let lastHud = 0;
    let accumulated = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(0.1, (now - previous) / 1000);
      previous = now;
      if (status === "driving" && !document.hidden) {
        accumulated += elapsed;
        const input: Controls = { throttle: false, brake: false, left: false, right: false, drift: false };
        for (const code of keyboard.current) {
          const action = keys.get(code);
          if (action) input[action] = true;
        }
        for (const action of touch.current.values()) input[action] = true;
        while (accumulated >= step && !run.current.finished) {
          advance(run.current, input, step);
          accumulated -= step;
        }
        if (now - lastHud > 75 || run.current.finished) {
          setHud({ ...run.current });
          lastHud = now;
        }
        if (run.current.finished) {
          const elapsed = run.current.time;
          const previousBest = readBest();
          const record = Math.min(previousBest ?? Infinity, elapsed);
          setBest(record);
          try { localStorage.setItem("mamba-rally:canada:v1", String(record)); } catch { /* Storage is optional. */ }
          setStatus("finished");
        }
      } else {
        accumulated = 0;
      }
      scene.current?.render(run.current);
      if (status === "driving" && !run.current.finished) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
      clear();
    };
  }, [status]);

  function start() {
    keyboard.current.clear();
    touch.current.clear();
    run.current = newRun();
    setHud(newRun());
    setStatus("driving");
    canvas.current?.focus();
  }

  return <main className="rally">
    <a href="./">← BlackMamba Gaming</a>
    <div className="rally-heading">
      <div><p>BLACKMAMBA GAMING / CONTRARRELOJ</p><h1>Mamba Rally</h1></div>
      <p>Cañada del Cobre · 1,35 km · Tierra</p>
    </div>
    <section aria-label="Tramo Cañada del Cobre" className="rally-stage">
      <canvas ref={canvas} width="1024" height="576" tabIndex={0} aria-label="Vista del tramo de rally" />
      <div className="rally-hud">
        <span><strong>{Math.round(hud.speed * 3.6)}</strong> km/h</span>
        <span aria-label="Tiempo">{clock(hud.time)}</span>
        <span>{Math.min(100, Math.floor(hud.z / finish * 100))}%</span>
      </div>
      {status !== "driving" && <div className="rally-overlay">
        {status === "finished" && <h2>Meta · {clock(hud.time)}</h2>}
        <button type="button" className="primary" onClick={start}>{status === "ready" ? "Iniciar tramo" : "Volver a correr"}</button>
      </div>}
    </section>
    <div className="rally-results">
      {status === "driving" && offRoad(hud) && <span className="rally-warning">Fuera de pista</span>}
      <span>Parcial · {hud.split ? clock(hud.split) : "—"}</span>
      <span>Récord local · {best ? clock(best) : "—"}</span>
      {status === "driving" && <button type="button" onClick={start}>Reiniciar</button>}
    </div>
    <p className="rally-help">Flechas o WASD para conducir. Espacio para derrapar.</p>
    <div className="rally-controls" aria-label="Controles táctiles">
      {buttons.map(([action, label]) => <button key={action} type="button" disabled={status !== "driving"}
        onPointerDown={event => {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          touch.current.set(event.pointerId, action);
        }}
        onLostPointerCapture={event => touch.current.delete(event.pointerId)}
        onPointerUp={event => touch.current.delete(event.pointerId)}
        onPointerCancel={event => touch.current.delete(event.pointerId)}
      >{label}</button>)}
    </div>
  </main>;
}
