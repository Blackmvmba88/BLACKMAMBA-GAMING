import * as THREE from "three";
import { paints, stockBuild } from "./rally-build";
import type { RallyBuild } from "./rally-build";

type Dimensions = [number, number, number];

export function createCar(initial = stockBuild) {
  const body = new THREE.Group();
  body.name = "Mamba Cobre 01";
  const rubber = new THREE.MeshStandardMaterial({ color: 0x222426, roughness: 0.97 });
  const carbon = new THREE.MeshStandardMaterial({ color: 0x292d32, roughness: 0.55 });
  const shell = new THREE.MeshPhysicalMaterial({ color: paints[initial.paint], metalness: 0.33,
    roughness: 0.31, clearcoat: 0.86, clearcoatRoughness: 0.21 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x263e4d, metalness: 0.37,
    roughness: 0.19, clearcoat: 1, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ color: 0xa5acb2, metalness: 0.56, roughness: 0.43 });
  const rimMetal = new THREE.MeshStandardMaterial({ color: 0xcac3ae, metalness: 0.48, roughness: 0.36 });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xe7ddc4, roughness: 0.57 });
  const red = new THREE.MeshStandardMaterial({ color: 0xf22b1f, emissive: 0x9c0a06, emissiveIntensity: 0.4 });
  const white = new THREE.MeshStandardMaterial({ color: 0xffeee0, emissive: 0xffce8a, emissiveIntensity: 0.39 });
  const accent = new THREE.MeshStandardMaterial({ color: 0xd98731, roughness: 0.52 });
  const add = (parent: THREE.Group, name: string, shape: THREE.BufferGeometry,
    position: Dimensions, mat: THREE.Material) => {
    const mesh = new THREE.Mesh(shape, mat);
    mesh.name = name;
    mesh.position.set(...position);
    parent.add(mesh);
    return mesh;
  };
  const box = (parent: THREE.Group, name: string, size: Dimensions, position: Dimensions, mat: THREE.Material) =>
    add(parent, name, new THREE.BoxGeometry(...size), position, mat);
  const group = (name: string) => {
    const part = new THREE.Group();
    part.name = name;
    body.add(part);
    return part;
  };

  // Side profile in meters. Wheel-arch arcs are cut into the lower silhouette.
  const side = new THREE.Shape();
  side.moveTo(-2.04, 0.42);
  side.lineTo(-2.11, 0.65);
  side.quadraticCurveTo(-2.05, 0.81, -1.86, 0.87);
  side.lineTo(-0.83, 1.02);
  side.lineTo(1.62, 0.98);
  side.quadraticCurveTo(1.94, 0.98, 2.05, 0.8);
  side.lineTo(2.02, 0.42);
  for (const axle of [1.24, -1.28]) {
    side.lineTo(axle + 0.51, 0.42);
    side.absarc(axle, 0.42, 0.51, 0, Math.PI, false);
  }
  side.closePath();
  const shellGeometry = new THREE.ExtrudeGeometry(side, {
    depth: 1.73, bevelEnabled: true, bevelThickness: 0.073, bevelSize: 0.065,
    bevelSegments: 3, curveSegments: 13,
  });
  shellGeometry.rotateY(-Math.PI / 2);
  shellGeometry.translate(0.865, 0, 0);
  add(body, "Carrocería", shellGeometry, [0, 0, 0], shell);

  function makeCabin(coupe: boolean) {
    const cabin = group(coupe ? "Cabina Sierra" : "Cabina Cobre");
    const rings = coupe ? [
      [-0.89, 0.98, 0.78], [-0.23, 1.37, 0.61], [0.48, 1.38, 0.64], [1.55, 0.97, 0.81],
    ] : [
      [-0.99, 0.98, 0.78], [-0.51, 1.49, 0.61], [0.65, 1.5, 0.64], [1.31, 0.97, 0.81],
    ];
    const [front, a, b, rear] = rings;
    const positions = rings.flatMap(([z, y, half]) => [-half, y, z, half, y, z]);
    const windows = new THREE.BufferGeometry();
    windows.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    windows.setIndex([0, 2, 1, 1, 2, 3, 4, 6, 5, 5, 6, 7, 0, 6, 4, 0, 4, 2, 1, 3, 5, 1, 5, 7]);
    windows.computeVertexNormals();
    add(cabin, "Parabrisas y cristales", windows, [0, 0, 0], glass);
    const roofDepth = b[0] - a[0] + 0.04;
    const roofCenter = (a[0] + b[0]) / 2;
    const roofHeight = (a[1] + b[1]) / 2;
    box(cabin, "Techo", [1.29, 0.082, roofDepth], [0, roofHeight, roofCenter], shell);
    box(cabin, "Franja de techo", [0.25, 0.012, roofDepth - 0.02], [0.35, roofHeight + 0.046, roofCenter], ivory);
    box(cabin, "Toma de aire", [0.41, 0.054, 0.32], [0, roofHeight + 0.06, roofCenter - 0.2], carbon);
    for (const sign of [-1, 1]) for (const [lower, upper] of [[front, a], [rear, b]]) {
      const start = new THREE.Vector3(sign * lower[2], lower[1], lower[0]);
      const end = new THREE.Vector3(sign * upper[2], upper[1], upper[0]);
      const length = start.distanceTo(end);
      const middle = start.clone().add(end).multiplyScalar(0.5);
      const post = box(cabin, "Pilar", [0.075, length + 0.04, 0.065], [middle.x, middle.y, middle.z], shell);
      post.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.sub(start).normalize());
    }
    return cabin;
  }
  const hatch = makeCabin(false);
  const coupe = makeCabin(true);
  for (const side of [-1, 1]) {
    box(body, "Retrovisor", [0.24, 0.1, 0.17], [side * 0.89, 1.15, -0.49], shell);
    box(body, "Manija", [0.03, 0.045, 0.18], [side * 0.94, 0.92, 0.15], carbon);
    box(body, "Franja lateral", [0.025, 0.13, 1.17], [side * 0.94, 0.75, 0], ivory);
    box(body, "Faldón", [0.12, 0.09, 1.48], [side * 0.871, 0.43, -0.02], carbon);
    box(body, "Faro", [0.48, 0.15, 0.08], [side * 0.58, 0.73, -2], white);
    box(body, "Calavera", [0.48, 0.135, 0.055], [side * 0.59, 0.795, 2.06], red);
  }
  box(body, "Parrilla", [0.65, 0.15, 0.076], [0, 0.727, -2.088], carbon);
  for (let i = 0; i < 4; i++) box(body, "Lama de parrilla", [0.6, 0.013, 0.019], [0, 0.679 + i * 0.032, -2.13], metal);
  box(body, "Defensa frontal", [1.86, 0.18, 0.15], [0, 0.51, -2.055], carbon);
  box(body, "Defensa trasera", [1.86, 0.17, 0.16], [0, 0.51, 2.028], carbon);
  box(body, "Matrícula de competición", [0.27, 0.105, 0.023], [0, 0.742, 2.111], ivory);
  add(body, "Salida de escape", new THREE.CylinderGeometry(0.065, 0.065, 0.23, 16).rotateX(Math.PI / 2),
    [0.64, 0.38, 1.99], metal);

  const wing = group("Kit · Alerón de competición");
  box(wing, "Plano principal", [1.86, 0.085, 0.42], [0, 1.47, 1.68], carbon).rotation.x = -0.11;
  for (const direction of [-1, 1]) {
    box(wing, "Anclaje", [0.09, 0.5, 0.14], [direction * 0.55, 1.23, 1.58], metal).rotation.x = -0.16;
    box(wing, "Placa lateral", [0.055, 0.25, 0.43], [direction * 0.94, 1.44, 1.68], shell);
  }
  const seriesWing = group("Alerón de serie");
  box(seriesWing, "Labio", [1.62, 0.082, 0.24], [0, 1.045, 1.72], shell);

  const lamps = group("Kit · Parrilla de cuatro faros");
  box(lamps, "Soporte de la parrilla", [1.31, 0.095, 0.21], [0, 0.7, -2.17], metal);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.32;
    add(lamps, "Carcasa", new THREE.CylinderGeometry(0.151, 0.13, 0.155, 24).rotateX(Math.PI / 2),
      [x, 0.91, -2.18], carbon);
    add(lamps, "Óptica", new THREE.SphereGeometry(0.132, 20, 12).scale(1, 1, 0.15),
      [x, 0.91, -2.26], white);
  }

  const skid = group("Kit · Cubre cárter");
  box(skid, "Placa antimpacto", [1.35, 0.095, 0.74], [0, 0.31, -1.79], metal).rotation.x = -0.15;
  const flaps = group("Kit · Faldillas");
  for (const x of [-0.94, 0.94]) for (const z of [-0.83, 1.69]) {
    box(flaps, "Faldilla flexible", [0.31, 0.37, 0.047], [x, 0.37, z], rubber).rotation.x = -0.13;
    box(flaps, "Pletina", [0.25, 0.045, 0.055], [x, 0.51, z + 0.025], accent);
  }

  const wheels: THREE.Group[] = [];
  const gravel: THREE.Group[] = [];
  const asphalt: THREE.Group[] = [];
  const cylinder = (radius: number, depth: number) =>
    new THREE.CylinderGeometry(radius, radius, depth, 24).rotateZ(Math.PI / 2);
  for (const direction of [-1, 1]) for (const z of [-1.28, 1.24]) {
    const pivot = new THREE.Group();
    pivot.name = "Rueda";
    pivot.position.set(direction * 0.912, 0.415, z);
    for (const mode of ["grava", "asfalto"] as const) {
      const assembly = new THREE.Group();
      assembly.name = `Rueda · ${mode}`;
      const dirt = mode === "grava";
      const width = dirt ? 0.29 : 0.34;
      const radius = dirt ? 0.399 : 0.406;
      const rim = dirt ? 0.231 : 0.277;
      const outer = direction * (width / 2 + 0.02);
      const shoulder = width / 2;
      const tireProfile = [
        [rim - 0.012, -shoulder], [radius - 0.047, -shoulder],
        [radius - 0.013, -shoulder * 0.78], [radius, -shoulder * 0.48],
        [radius, shoulder * 0.48], [radius - 0.013, shoulder * 0.78],
        [radius - 0.047, shoulder], [rim - 0.012, shoulder], [rim - 0.012, -shoulder],
      ].map(([r, y]) => new THREE.Vector2(r, y));
      add(assembly, "Neumático", new THREE.LatheGeometry(tireProfile, 36).rotateZ(Math.PI / 2),
        [0, 0, 0], rubber);
      add(assembly, "Aro", new THREE.TorusGeometry(rim, 0.023, 8, 24).rotateY(Math.PI / 2), [outer, 0, 0], rimMetal);
      add(assembly, "Disco de freno", cylinder(rim * 0.88, 0.03), [outer * 0.77, 0, 0], metal);
      add(assembly, "Cubo", cylinder(0.064, 0.048), [outer, 0, 0], rimMetal);
      for (let i = 0; i < (dirt ? 6 : 9); i++) {
        const angle = i * Math.PI * 2 / (dirt ? 6 : 9);
        const spoke = box(assembly, "Radio", [0.03, rim * 0.83, dirt ? 0.035 : 0.023],
          [outer, Math.cos(angle) * rim * 0.57, Math.sin(angle) * rim * 0.57], rimMetal);
        spoke.rotation.x = angle;
      }
      if (dirt) {
        const tread = new THREE.InstancedMesh(new THREE.BoxGeometry(0.115, 0.031, 0.079), rubber, 48);
        const transform = new THREE.Object3D();
        for (let i = 0; i < 48; i++) {
          const angle = i * Math.PI / 24 + (i % 2) * 0.12;
          transform.position.set(i % 2 ? -0.079 : 0.079, Math.cos(angle) * 0.398, Math.sin(angle) * 0.398);
          transform.rotation.x = angle;
          transform.updateMatrix();
          tread.setMatrixAt(i, transform.matrix);
        }
        assembly.add(tread);
      }
      pivot.add(assembly);
      (dirt ? gravel : asphalt).push(assembly);
    }
    wheels.push(pivot);
    body.add(pivot);
  }

  const shadow = add(body, "Sombra", new THREE.CircleGeometry(1, 32), [0, 0.026, 0],
    new THREE.MeshBasicMaterial({ color: 0x151011, transparent: true, opacity: 0.35, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.34, 2.28, 1);

  function update(build: RallyBuild) {
    body.name = `Mamba ${build.model}`;
    hatch.visible = build.model !== "Sierra 02";
    coupe.visible = !hatch.visible;
    shell.color.setHex(paints[build.paint]);
    wing.visible = build.wing === "competición";
    seriesWing.visible = !wing.visible;
    lamps.visible = build.lamps === "cuatro faros";
    skid.visible = build.protection === "cubre cárter";
    flaps.visible = build.mudflaps === "faldillas";
    for (const item of gravel) item.visible = build.wheels === "grava";
    for (const item of asphalt) item.visible = build.wheels === "asfalto";
  }
  update(initial);
  return { body, wheels, update };
}

export function disposeMeshes(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    for (const item of Array.isArray(object.material) ? object.material : [object.material]) materials.add(item);
    if (object instanceof THREE.InstancedMesh) object.dispose();
  });
  geometries.forEach(geometry => geometry.dispose());
  materials.forEach(item => item.dispose());
}
