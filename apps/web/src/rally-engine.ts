export const finish = 1350;
const fixedStep = 1 / 120;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
export const center = (z: number) => 43 * Math.sin(z / 62) + 62 * Math.sin(z / 125);
export const roadWidth = (z: number) => z > 480 && z < 760 ? 6 : 7;
const light = (z: number) => Math.floor(z / 10) % 2 === 0;

export const offRoad = (run: Run) => Math.abs(run.offset) > roadWidth(run.z);

export type Controls = { throttle: boolean; brake: boolean; left: boolean; right: boolean; drift: boolean };
export type Run = ReturnType<typeof newRun>;

export function newRun() {
  return { z: 0, offset: 0, speed: 0, lateral: 0, time: 0, split: 0, finished: false };
}

export function advance(run: Run, input: Controls, dt = fixedStep) {
  if (run.finished) return;
  const dirt = offRoad(run);
  const steering = Number(input.right) - Number(input.left);
  const acceleration = input.brake ? -33 : input.throttle ? 15 : -5;
  run.speed = clamp(run.speed + (acceleration - run.speed * 0.13 - (dirt ? run.speed * 1.1 : 0)) * dt, 0, 48);
  const grip = input.drift ? 2.1 : 7;
  run.lateral += (steering * run.speed * (input.drift ? 0.51 : 0.36) - run.lateral) * Math.min(1, grip * dt);
  const next = Math.min(finish, run.z + run.speed * dt);
  const tangent = (center(run.z + 1) - center(run.z - 1)) / 2;
  const inertia = center(run.z) + tangent * (next - run.z) - center(next);
  const bend = (center(next + 15) - center(next) - tangent * 15) * run.speed * 0.115;
  run.offset = clamp(run.offset + (run.lateral - bend) * dt + inertia, -23, 23);
  run.z = next;
  run.time += dt;
  if (run.z >= finish / 2 && !run.split) run.split = run.time;
  run.finished = run.z >= finish;
}

export function draw(ctx: CanvasRenderingContext2D, run: Run, rivals: { name: string; run: Run }[] = []) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const horizon = h * 0.39;
  const cameraHeight = 3.5;
  const focal = h * 0.7;
  const cameraZ = run.z - 6;
  const tangent = (center(run.z + 1) - center(run.z - 1)) / 2;
  const project = (z: number, offset = 0, height = 0) => {
    const scale = focal / (z - cameraZ);
    const relative = center(z) + offset - center(run.z) - run.offset - tangent * (z - run.z);
    return { x: w / 2 + relative * scale, y: horizon + (cameraHeight - height) * scale, scale };
  };

  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, "#162d42");
  sky.addColorStop(1, "#f4ab78");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon);
  ctx.fillStyle = "#ffd198";
  ctx.beginPath();
  ctx.arc(w * 0.76, horizon * 0.63, h * 0.067, 0, Math.PI * 2);
  ctx.fill();
  for (const [color, amplitude, phase] of [["#745864", 0.18, 0], ["#483e46", 0.11, 3]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, horizon + 1);
    for (let x = 0; x <= w + 16; x += 16) {
      const wave = Math.abs(Math.sin(x / w * 11 + phase + tangent * 0.45));
      ctx.lineTo(x, horizon - h * amplitude * (0.15 + 0.85 * wave));
    }
    ctx.lineTo(w, horizon + 1);
    ctx.fill();
  }
  ctx.fillStyle = "#905541";
  ctx.fillRect(0, horizon, w, h - horizon);

  const strip = (far: number, near: number, width: number, color: string) => {
    const a = project(far, -width);
    const b = project(far, width);
    const c = project(near, width);
    const d = project(near, -width);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 0.4);
    ctx.lineTo(b.x, b.y - 0.4);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.fill();
  };

  const first = Math.floor((cameraZ + 2) / 2) * 2 + 2;
  for (let far = first + 270; far > first; far -= 2) {
    const near = far - 2;
    const width = roadWidth(near);
    const a = project(far);
    const b = project(near);
    ctx.fillStyle = light(near) ? "#995b43" : "#925640";
    ctx.fillRect(0, a.y - 0.4, w, b.y - a.y + 0.4);
    strip(far, near, width + 0.65, light(near) ? "#e1a77a" : "#b87955");
    strip(far, near, width, light(near) ? "#c28a64" : "#bb815b");
    if (near % 14 === 0) {
      for (const side of [-1, 1]) {
        const plant = project(near, side * (10 + 12 * Math.abs(Math.sin(near * 23 + side))));
        ctx.fillStyle = "#594638";
        ctx.fillRect(plant.x - plant.scale * 0.24, plant.y - plant.scale * 0.65, plant.scale * 0.48, plant.scale * 0.65);
        ctx.fillStyle = "#696342";
        ctx.beginPath();
        ctx.ellipse(plant.x, plant.y - plant.scale * 0.6, plant.scale * 0.85, plant.scale * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (near === finish) {
      const left = project(finish, -width);
      const right = project(finish, width);
      ctx.fillStyle = "#29252c";
      for (const post of [left, right]) ctx.fillRect(post.x - a.scale * 0.2, post.y - a.scale * 4.7, a.scale * 0.4, a.scale * 4.7);
      ctx.fillStyle = "#ffd868";
      ctx.fillRect(left.x, left.y - a.scale * 4.7, right.x - left.x, a.scale * 1.2);
    }
  }

  for (const rival of rivals.filter(p => p.run.z > cameraZ + 4 && p.run.z < run.z + 180)
    .sort((a, b) => b.run.z - a.run.z)) {
    const { x, y, scale } = project(rival.run.z, rival.run.offset);
    ctx.fillStyle = "#cb474c";
    ctx.fillRect(x - scale * 0.85, y - scale * 0.8, scale * 1.7, scale * 0.8);
    ctx.fillStyle = "#362637";
    ctx.fillRect(x - scale * 0.55, y - scale * 1.2, scale * 1.1, scale * 0.5);
    ctx.fillStyle = "#fff1e2";
    ctx.textAlign = "center";
    ctx.font = `${clamp(scale * 0.32, 10, 20)}px system-ui`;
    ctx.fillText(rival.name, x, y - scale * 1.45);
  }

  ctx.save();
  ctx.translate(w / 2, h * 0.84);
  ctx.scale(h / 520, h / 520);
  ctx.rotate(clamp(run.lateral * 0.013, -0.2, 0.2));
  ctx.fillStyle = "#422e2c";
  ctx.beginPath();
  ctx.ellipse(0, 22, 52, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1c1b21";
  ctx.fillRect(-45, 7, 15, 22);
  ctx.fillRect(30, 7, 15, 22);
  ctx.fillStyle = "#1c8275";
  ctx.beginPath();
  ctx.moveTo(-43, 20);
  ctx.lineTo(-43, -3);
  ctx.lineTo(-27, -27);
  ctx.lineTo(27, -27);
  ctx.lineTo(43, -3);
  ctx.lineTo(43, 20);
  ctx.fill();
  ctx.fillStyle = "#213946";
  ctx.fillRect(-27, -20, 54, 14);
  ctx.fillStyle = "#ffd868";
  ctx.fillRect(-39, 1, 78, 5);
  ctx.fillStyle = "#ff6444";
  ctx.fillRect(-39, 10, 15, 6);
  ctx.fillRect(24, 10, 15, 6);
  ctx.restore();
}
