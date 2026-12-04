export async function api<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(path, body === undefined ? undefined : {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(typeof result.detail === "string" ? result.detail : "La solicitud falló");
  }
  return result as T;
}

export function roundLabel(round: number, rounds: number) {
  return `Ronda ${Math.min(round + 1, rounds)} de ${rounds}`;
}
