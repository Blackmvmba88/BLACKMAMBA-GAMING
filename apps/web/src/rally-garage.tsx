import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createCar, disposeMeshes } from "./rally-car";
import { stockBuild, partOptions, paints } from "./rally-build";
import type { RallyBuild } from "./rally-build";

const views = {
  Frontal: [-3.8, 2.35, -5.3],
  Lateral: [-6.25, 1.88, -0.1],
  Trasera: [-3.65, 2.18, 5.15],
  Bajos: [-4.55, -1.92, -4.15],
} as const;

const labels: Record<keyof typeof partOptions, string> = {
  model: "Carrocería", wheels: "Ruedas", wing: "Alerón trasero", lamps: "Faros auxiliares",
  protection: "Protección inferior", mudflaps: "Faldillas",
};

function garageViewport(canvas: HTMLCanvasElement, startingBuild: RallyBuild) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x141b23);
  const environment = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const reflections = pmrem.fromScene(environment, 0.045);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.88;
  environment.dispose();
  pmrem.dispose();
  const car = createCar(startingBuild);
  scene.add(car.body, new THREE.HemisphereLight(0xe7f4ff, 0x643822, 1.45));
  const key = new THREE.DirectionalLight(0xffe7d0, 2.7);
  key.position.set(-4, 7, -4);
  const rim = new THREE.DirectionalLight(0x8fd4ff, 1.9);
  rim.position.set(5, 4, 6);
  scene.add(key, rim);
  const grid = new THREE.GridHelper(28, 28, 0x546372, 0x29343e);
  grid.position.y = 0.008;
  scene.add(grid);
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.055, 75);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.target.set(0, 0.73, 0);
  controls.minDistance = 2.2;
  controls.maxDistance = 13;

  function showView(view: keyof typeof views) {
    const [x, y, z] = views[view];
    camera.position.set(x, y, z);
    controls.update();
  }
  showView("Frontal");
  const size = new ResizeObserver(() => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.fov = width < height * 1.15 ? 48 : 38;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  });
  size.observe(canvas);
  renderer.setAnimationLoop(() => {
    controls.update();
    grid.visible = camera.position.y >= 0;
    renderer.render(scene, camera);
  });
  return {
    showView,
    zoom(factor: number) {
      const delta = camera.position.clone().sub(controls.target).multiplyScalar(factor);
      camera.position.copy(controls.target).add(delta);
      controls.update();
    },
    update: car.update,
    dispose() {
      renderer.setAnimationLoop(null);
      size.disconnect();
      controls.dispose();
      grid.dispose();
      reflections.dispose();
      disposeMeshes(scene);
      renderer.dispose();
    },
  };
}

export function RallyGarage({ build, onChange, onDrive }: {
  build: RallyBuild;
  onChange: (build: RallyBuild) => void;
  onDrive: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewport = useRef<ReturnType<typeof garageViewport> | null>(null);
  const [initial] = useState(build);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!canvas.current) return;
    let view: ReturnType<typeof garageViewport>;
    try {
      view = garageViewport(canvas.current, initial);
    } catch {
      const frame = requestAnimationFrame(() => setFailed(true));
      return () => cancelAnimationFrame(frame);
    }
    viewport.current = view;
    return () => { viewport.current = null; view.dispose(); };
  }, [initial]);

  useEffect(() => { viewport.current?.update(build); }, [build]);

  return <main className="rally rally-garage">
    <div className="rally-heading">
      <div><p>GARAJE</p><h1>Mamba {build.model}</h1></div>
      <button type="button" className="primary" onClick={onDrive}>Probar en pista</button>
    </div>
    <div className="garage-layout">
      <section className="garage-inspector" aria-label="Inspección del auto">
        {failed && <p role="alert">La vista del garaje necesita WebGL. Puedes guardar las piezas desde este panel.</p>}
        <canvas ref={canvas} width="1024" height="630" aria-label="Auto de rally personalizable en 3D" />
        <div className="garage-camera">
          {Object.keys(views).map(view => <button key={view} type="button" disabled={failed}
            onClick={() => viewport.current?.showView(view as keyof typeof views)}>{view}</button>)}
          <button type="button" aria-label="Alejar" disabled={failed} onClick={() => viewport.current?.zoom(1.25)}>−</button>
          <button type="button" aria-label="Acercar" disabled={failed} onClick={() => viewport.current?.zoom(0.8)}>+</button>
        </div>
        <p className="rally-help">Arrastra para girar. Usa la rueda del ratón o pellizca para acercarte.</p>
      </section>
      <section className="garage-parts" aria-label="Piezas y pintura">
        <label>Pintura
          <select value={build.paint} onChange={e => onChange({ ...build, paint: e.target.value as RallyBuild["paint"] })}>
            {Object.keys(paints).map(paint => <option key={paint}>{paint}</option>)}
          </select>
        </label>
        {(Object.keys(partOptions) as (keyof typeof partOptions)[]).map(slot => <label key={slot}>{labels[slot]}
          <select value={build[slot]} onChange={e => onChange({ ...build, [slot]: e.target.value })}>
            {partOptions[slot].map(choice => <option key={choice}>{choice}</option>)}
          </select>
        </label>)}
        <button type="button" onClick={() => onChange({ ...stockBuild })}>Restaurar piezas de serie</button>
        <p className="rally-help">Configuración guardada en este navegador.</p>
      </section>
    </div>
  </main>;
}
