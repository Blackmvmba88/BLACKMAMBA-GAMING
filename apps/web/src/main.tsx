import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { api, roundLabel } from "./api";
import "./style.css";

const Rally = lazy(() => import("./rally").then(({ Rally }) => ({ default: Rally })));

type Profile = { user: string; admin: boolean };
type Game = { id: string; name: string; category: string };
type Run = { id: string; round: number; rounds: number; score: number; finished: boolean;
  target: number | null; remaining_ms: number; reward: number };
type Credit = { id: string; reason: string; delta: number; created_at: string };
type Standing = { user: string; score: number };
type Metrics = { started: number; finished: number; credits: number };
const screens = ["Inicio", "Catálogo", "Clasificación", "Perfil", "Créditos", "Socios"] as const;
type Screen = typeof screens[number] | "Administración";

function App() {
  const [view, setView] = useState<Screen>("Inicio");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [game, setGame] = useState<Game | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [history, setHistory] = useState<Credit[]>([]);
  const [ranking, setRanking] = useState<Standing[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);

  useEffect(() => {
    api<Profile>("/v1/me").then(p => {
      setProfile(p);
      const saved = sessionStorage.getItem(`partida:${p.user}`);
      if (saved) api<Run>(`/v1/game-sessions/${saved}`).then(setRun).catch(() => {
        sessionStorage.removeItem(`partida:${p.user}`);
      });
    }).catch(() => {});
    api<Game[]>("/v1/games").then(setGames).catch(e => setError(e.message));
  }, []);

  useEffect(() => {
    let active = true;
    const report = (e: Error) => { if (active) setError(e.message); };
    if (profile) {
      api<{ balance: number }>("/v1/me/credits").then(r => { if (active) setCredits(r.balance); }).catch(report);
      if (view === "Créditos") api<Credit[]>("/v1/me/credit-events")
        .then(r => { if (active) setHistory(r); }).catch(report);
      if (view === "Administración" && profile.admin) api<Metrics>("/v1/admin/metrics")
        .then(r => { if (active) setMetrics(r); }).catch(report);
    }
    if (view === "Clasificación") api<Standing[]>("/v1/leaderboards/mamba-reflex")
      .then(r => { if (active) setRanking(r); }).catch(report);
    return () => { active = false; };
  }, [view, profile, run?.finished]);

  const perform = useCallback(async (action: () => Promise<void>) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try { await action(); }
    catch (e) { setError(e instanceof Error ? e.message : "Ocurrió un error"); }
    finally { pending.current = false; setBusy(false); }
  }, []);

  const submit = useCallback(async (active: Run, tile: number | null) => {
    await perform(async () => {
      const next = await api<Run>(`/v1/game-sessions/${active.id}/actions`, { round: active.round, tile });
      setRun(next);
    });
  }, [perform]);

  useEffect(() => {
    if (view !== "Catálogo" || !game || !run || run.finished || busy || error) return;
    const timer = window.setTimeout(() => { void submit(run, null); }, run.remaining_ms + 150);
    return () => window.clearTimeout(timer);
  }, [view, game, run, busy, error, submit]);

  function navigate(screen: Screen) {
    setError("");
    setView(screen);
    if (screen === "Catálogo") setGame(null);
  }

  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void perform(async () => {
      const next = await api<Profile>("/v1/login", { user: form.get("user"), password: form.get("password") });
      setProfile(next);
      const saved = sessionStorage.getItem(`partida:${next.user}`);
      if (saved) setRun(await api<Run>(`/v1/game-sessions/${saved}`));
    });
  }

  function openGame(selected: Game) {
    setView("Catálogo");
    setGame(selected);
    if (run && !run.finished) {
      void perform(async () => setRun(await api<Run>(`/v1/game-sessions/${run.id}`)));
    }
  }

  function start() {
    void perform(async () => {
      if (!profile) return;
      const next = await api<Run>("/v1/game-sessions", {});
      sessionStorage.setItem(`partida:${profile.user}`, next.id);
      setRun(next);
    });
  }

  function signOut() {
    void perform(async () => {
      await api("/v1/logout", {});
      setProfile(null);
      setRun(null);
      setCredits(null);
      setHistory([]);
      setMetrics(null);
      setView("Inicio");
    });
  }

  return <>
    <a className="skip" href="#contenido">Saltar al contenido</a>
    <header>
      <button className="brand" onClick={() => navigate("Inicio")}>BLACKMAMBA <strong>GAMING</strong></button>
      <nav aria-label="Principal">
        {([...screens, ...(profile?.admin ? ["Administración" as const] : [])]).map(screen =>
          <button key={screen} aria-current={view === screen ? "page" : undefined}
            onClick={() => navigate(screen)}>{screen}</button>)}
      </nav>
      <p className="currency">{credits === null ? "Créditos gratuitos" : `${credits} créditos`} · Sin valor monetario</p>
    </header>
    <main id="contenido">
      {error && <p role="alert" className="error">{error}</p>}
      {view === "Inicio" && <section className="hero">
        <div>
          <p className="category">GENESIS / JUEGOS ORIGINALES</p>
          <h1>Mamba<br />Reflex</h1>
          <p>Localiza el objetivo y acierta antes de que termine la ronda. Cinco oportunidades. Cada milisegundo cuenta.</p>
          <button className="primary" disabled={!games[0]} onClick={() => openGame(games[0])}>Abrir Mamba Reflex</button>
        </div>
        <div className="motif" aria-hidden="true">{Array.from({length: 9}, (_, i) => <span key={i} />)}</div>
      </section>}
      {view === "Catálogo" && !game && <section>
        <h1>Catálogo</h1>
        <article className="card">
          <p className="category">Carreras · Contrarreloj</p><h2>Mamba Rally</h2>
          <a href="?juego=rally">Jugar Mamba Rally</a>
        </article>
        {games.map(item => <article className="card" key={item.id}>
          <p className="category">{item.category}</p><h2>{item.name}</h2>
          <button className="primary" onClick={() => openGame(item)}>Ver juego</button>
        </article>)}
      </section>}
      {view === "Catálogo" && game && <section>
        <h1>{game.name}</h1>
        <p>Pulsa la casilla iluminada. Puedes navegar con Tab y activarla con Enter o Espacio.</p>
        {!profile && <button className="primary" onClick={() => navigate("Perfil")}>Iniciar sesión</button>}
        {profile && (!run || run.finished) && <button className="primary" disabled={busy} onClick={start}>
          {run?.finished ? "Jugar otra vez" : "Iniciar partida"}
        </button>}
        {profile && run && <>
          <p role="status">{run.finished ? `Resultado: ${run.score} puntos · +${run.reward} créditos` :
            `${roundLabel(run.round, run.rounds)} · ${run.score} puntos · Objetivo: casilla ${(run.target ?? 0) + 1}`}</p>
          {!run.finished && <div className="board" role="group" aria-label="Tablero">
            {Array.from({length: 9}, (_, i) => <button key={i} disabled={busy}
              className={run.target === i ? "target" : ""} aria-label={`Casilla ${i + 1}`}
              onClick={() => void submit(run, i)}>{i + 1}</button>)}
          </div>}
          {!run.finished && error && <button disabled={busy} onClick={() => openGame(game)}>Recuperar ronda</button>}
          {run.finished && <button onClick={() => navigate("Créditos")}>Ver historial de créditos</button>}
        </>}
      </section>}
      {view === "Perfil" && <section>
        <h1>Perfil</h1>
        {profile ? <><p>Sesión de {profile.user}</p><button disabled={busy} onClick={signOut}>Cerrar sesión</button></> :
          <form onSubmit={signIn}>
            <label>Usuario <input name="user" autoComplete="username" required maxLength={32} /></label>
            <label>Contraseña <input name="password" type="password" autoComplete="current-password" required maxLength={128} /></label>
            <button className="primary" disabled={busy}>Entrar</button>
            <p>Cuenta de demo <code>jugador</code> / <code>reflejos-demo</code></p>
          </form>}
      </section>}
      {view === "Créditos" && <section>
        <h1>Historial de créditos</h1>
        {!profile ? <button onClick={() => navigate("Perfil")}>Iniciar sesión</button> : <>
          <p>Saldo: {credits ?? "…"} créditos</p>
          {history.length === 0 ? <p>Aún no hay movimientos.</p> : <ul>{history.map(event =>
            <li key={event.id}>+{event.delta} · {event.reason} · {new Date(event.created_at).toLocaleString("es-MX")}</li>)}</ul>}
        </>}
      </section>}
      {view === "Clasificación" && <section>
        <h1>Clasificación</h1><h2>Mamba Reflex</h2>
        {ranking.length === 0 ? <p>Aún no hay resultados.</p> :
          <ol>{ranking.map(row => <li key={row.user}>{row.user} · {row.score} puntos</li>)}</ol>}
      </section>}
      {view === "Socios" && <section>
        <h1>Socios</h1><p>Programa de licencias de juegos y tecnología para empresas. Registro y atribución pendientes.</p>
      </section>}
      {view === "Administración" && profile?.admin && <section>
        <h1>Administración</h1>
        {metrics && <dl>
          <div><dt>Partidas iniciadas</dt><dd>{metrics.started}</dd></div>
          <div><dt>Partidas completadas</dt><dd>{metrics.finished}</dd></div>
          <div><dt>Créditos emitidos</dt><dd>{metrics.credits}</dd></div>
        </dl>}
      </section>}
    </main>
  </>;
}

const playRally = new URLSearchParams(location.search).get("juego") === "rally";
createRoot(document.getElementById("root")!).render(
  playRally ? <Suspense fallback={<p>Cargando Mamba Rally…</p>}><Rally /></Suspense> : <App />,
);
