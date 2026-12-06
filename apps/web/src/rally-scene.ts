import * as THREE from "three";
import { center, draw, finish, roadWidth } from "./rally-engine";
import type { Run } from "./rally-engine";

type Rival = { id: string; name: string; run: Run };
type Car = { body: THREE.Group; wheels: THREE.Group[] };

function material(color: number) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.88, flatShading: true });
}

function course(width: (z: number) => number, height: number, colors: number[]) {
  const positions: number[] = [];
  const shades: number[] = [];
  const indices: number[] = [];
  for (let z = -24; z <= finish + 72; z += 3) {
    const half = width(z);
    positions.push(center(z) - half, height, -z, center(z) + half, height, -z);
    const color = new THREE.Color(colors[Math.floor((z + 24) / 3) % colors.length]);
    shades.push(color.r, color.g, color.b, color.r, color.g, color.b);
    const i = positions.length / 3 - 2;
    if (i > 0) indices.push(i - 2, i - 1, i, i - 1, i + 1, i);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
}

function createCar(paint: number) {
  const body = new THREE.Group();
  const shell = material(paint);
  const glass = material(0x203740);
  const trim = material(0x24272b);
  const gold = material(0xffc857);
  const red = material(0xff4d45);
  const alloy = material(0xb7c8c5);
  const add = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
    const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    part.position.set(x, y, z);
    body.add(part);
    return part;
  };

  add(1.88, 0.61, 3.82, 0, 0.69, 0, shell);
  add(1.94, 0.17, 0.32, 0, 0.46, 1.8, trim);
  add(1.91, 0.18, 0.27, 0, 0.49, -1.82, trim);
  add(1.43, 0.48, 1.65, 0, 1.17, 0.09, glass);
  add(1.48, 0.13, 1.57, 0, 1.46, 0.1, shell);
  add(0.22, 0.018, 3.68, 0.39, 1.003, 0, gold);
  add(0.22, 0.018, 1.54, 0.39, 1.528, 0.1, gold);
  add(1.7, 0.1, 0.4, 0, 1.34, 1.62, shell);
  for (const side of [-1, 1]) {
    add(0.13, 0.28, 0.13, side * 0.58, 1.17, 1.61, trim);
    add(0.42, 0.11, 0.06, side * 0.65, 0.82, 1.94, red);
    add(0.42, 0.13, 0.04, side * 0.65, 0.83, -1.93, gold);
    add(0.19, 0.1, 0.17, side * 0.85, 1.15, -0.48, shell);
  }
  add(0.35, 0.12, 0.05, 0, 0.63, 1.93, alloy);

  const wheels = [];
  const tireGeometry = new THREE.CylinderGeometry(0.39, 0.39, 0.29, 14).rotateZ(Math.PI / 2);
  const hubGeometry = new THREE.CylinderGeometry(0.23, 0.23, 0.032, 10).rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    for (const axle of [-1.21, 1.23]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.9, 0.39, axle);
      pivot.add(new THREE.Mesh(tireGeometry, trim));
      const hub = new THREE.Mesh(hubGeometry, alloy);
      hub.position.x = side * 0.154;
      pivot.add(hub);
      body.add(pivot);
      wheels.push(pivot);
    }
  }

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 20),
    new THREE.MeshBasicMaterial({ color: 0x492920, transparent: true, opacity: 0.42, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.34, 2.25, 1);
  shadow.position.y = 0.045;
  body.add(shadow);
  return { body, wheels };
}

function place(car: Car, run: Run, lane = 0) {
  const heading = Math.atan2(center(run.z + 2) - center(run.z - 2) + run.lateral * 0.12, 4);
  car.body.position.set(center(run.z) + run.offset + lane, 0.05, -run.z);
  car.body.rotation.y = -heading;
  for (const wheel of car.wheels) wheel.rotation.x = -run.z / 0.39;
}

function decorate(scene: THREE.Scene) {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1500, 2450), material(0xa96245));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.02, -finish / 2);
  scene.add(ground, course(z => roadWidth(z) + 0.75, 0.015, [0xe4ad76, 0xd49a69]),
    course(roadWidth, 0.029, [0xc98e60, 0xc58b5d, 0xc78d60, 0xc48a5c]));

  const seed = (index: number) => {
    const n = Math.sin(index * 127.1 + 21.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const object = new THREE.Object3D();
  const stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), material(0xc77e55), 360);
  for (let i = 0; i < stones.count; i++) {
    const z = i * 4 - 15;
    const sign = i % 2 === 0 ? -1 : 1;
    const size = 0.3 + seed(i) * 1.35;
    object.position.set(center(z) + sign * (9 + seed(i + 10) * 36), size * 0.26, -z);
    object.rotation.set(0, seed(i - 10) * 6.28, 0);
    object.scale.set(size * 1.35, size * 0.6, size);
    object.updateMatrix();
    stones.setMatrixAt(i, object.matrix);
  }
  scene.add(stones);

  const brush = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), material(0x717951), 270);
  for (let i = 0; i < brush.count; i++) {
    const z = i * 5.4 - 12;
    const sign = i % 2 === 0 ? -1 : 1;
    const size = 0.42 + seed(i + 150) * 0.85;
    object.position.set(center(z) + sign * (8.5 + seed(i + 2) * 28), size * 0.42, -z);
    object.scale.set(size, size * 0.7, size * 0.84);
    object.updateMatrix();
    brush.setMatrixAt(i, object.matrix);
  }
  scene.add(brush);

  const cliffs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.59, 1, 1, 6, 1), material(0x9f573f), 42);
  for (let i = 0; i < cliffs.count; i++) {
    const z = (i - 3) * 39;
    const sign = i % 2 === 0 ? -1 : 1;
    const height = 12 + seed(i + 34) * 34;
    object.position.set(center(z) + sign * (66 + seed(i + 11) * 72), height / 2 - 0.5, -z);
    object.rotation.set(0, seed(i + 25) * 6.28, 0);
    object.scale.set(16 + seed(i + 6) * 43, height, 17 + seed(i) * 35);
    object.updateMatrix();
    cliffs.setMatrixAt(i, object.matrix);
  }
  scene.add(cliffs);

  const marker = material(0xffd268);
  const dark = material(0x323640);
  for (const z of [6, finish / 2, finish]) {
    const gantry = new THREE.Group();
    const half = roadWidth(z) + 0.45;
    for (const sign of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.6, 0.42), dark);
      post.position.set(sign * half, 2.3, 0);
      gantry.add(post);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 0.42, 0.85, 0.52), marker);
    beam.position.y = 4.45;
    gantry.add(beam);
    for (let i = 0; i < 12; i += 2) {
      const tile = new THREE.Mesh(new THREE.BoxGeometry(half / 6, 0.32, 0.015), dark);
      tile.position.set(-half + (i + 0.5) * half / 6, 4.45, 0.27);
      gantry.add(tile);
    }
    gantry.position.set(center(z), 0, -z);
    scene.add(gantry);
  }
}

export function createRallyScene(canvas: HTMLCanvasElement) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch {
    const ctx = canvas.getContext("2d");
    canvas.dataset.renderer = ctx ? "canvas2d" : "unavailable";
    return { render: (run: Run, rivals: Rival[] = []) => { if (ctx) draw(ctx, run, rivals); }, dispose() {} };
  }
  canvas.dataset.renderer = "webgl";
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe4a080);
  scene.fog = new THREE.FogExp2(0xe4a080, 0.0055);
  const camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.2, 490);
  scene.add(new THREE.HemisphereLight(0xffefdc, 0x8a5348, 2.1));
  const sun = new THREE.DirectionalLight(0xffdda2, 2.05);
  sun.position.set(-70, 55, 25);
  scene.add(sun);
  decorate(scene);
  const player = createCar(0x168976);
  const others = Array.from({ length: 7 }, (_, i) => createCar(
    [0xe24c46, 0xf2b946, 0x537bd5, 0xc86cab, 0xe87f4e, 0x9eae48, 0xdad5cf][i]));
  scene.add(player.body, ...others.map(car => car.body));
  let width = 0;
  let height = 0;

  return {
    render(run: Run, rivals: Rival[] = []) {
      const w = canvas.clientWidth || 1024;
      const h = canvas.clientHeight || 576;
      if (w !== width || h !== height) {
        width = w;
        height = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
      place(player, run);
      others.forEach((car, i) => {
        const rival = rivals[i];
        car.body.visible = Boolean(rival);
        if (rival) place(car, rival.run, Math.max(0, 1 - rival.run.z / 12) * (i % 2 ? -1 : 1) * (2.2 + Math.floor(i / 2) * 1.1));
      });
      const heading = Math.atan2(center(run.z + 4) - center(run.z - 4), 8);
      const x = center(run.z) + run.offset;
      camera.position.set(x - Math.sin(heading) * 8.7, 4.2, -run.z + Math.cos(heading) * 8.7);
      camera.lookAt(x + Math.sin(heading) * 14, 1.5, -run.z - Math.cos(heading) * 14);
      renderer.render(scene, camera);
    },
    dispose() {
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      scene.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        geometries.add(object.geometry);
        for (const item of Array.isArray(object.material) ? object.material : [object.material]) materials.add(item);
        if (object instanceof THREE.InstancedMesh) object.dispose();
      });
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(item => item.dispose());
      renderer.dispose();
    },
  };
}
