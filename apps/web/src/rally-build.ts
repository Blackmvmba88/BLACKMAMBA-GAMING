export const paints = {
  cobre: 0xaa2625,
  esmeralda: 0x087c69,
  grafito: 0x343a44,
  marfil: 0xded7c2,
};

export const partOptions = {
  model: ["Cobre 01", "Sierra 02"],
  wheels: ["grava", "asfalto"],
  wing: ["serie", "competición"],
  lamps: ["serie", "cuatro faros"],
  protection: ["serie", "cubre cárter"],
  mudflaps: ["sin faldillas", "faldillas"],
} as const;

export type RallyBuild = { paint: keyof typeof paints } & {
  [K in keyof typeof partOptions]: (typeof partOptions)[K][number];
};

export const stockBuild: RallyBuild = {
  paint: "cobre", model: "Cobre 01", wheels: "grava", wing: "serie", lamps: "serie",
  protection: "serie", mudflaps: "sin faldillas",
};

export function validBuild(value: unknown): RallyBuild {
  const source = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const result = { ...stockBuild };
  if (typeof source.paint === "string" && Object.hasOwn(paints, source.paint)) result.paint = source.paint as RallyBuild["paint"];
  for (const [slot, options] of Object.entries(partOptions)) {
    const selected = source[slot];
    if (typeof selected === "string" && (options as readonly string[]).includes(selected)) {
      Object.assign(result, { [slot]: selected });
    }
  }
  return result;
}

const key = "mamba-rally:garaje:v1";

export function loadBuild() {
  try { return validBuild(JSON.parse(localStorage.getItem(key) ?? "null")); }
  catch { return { ...stockBuild }; }
}

export function saveBuild(build: RallyBuild) {
  try { localStorage.setItem(key, JSON.stringify(build)); }
  catch { /* The current session still retains the setup. */ }
}
