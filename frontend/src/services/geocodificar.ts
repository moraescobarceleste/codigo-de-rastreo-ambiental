// Convierte una dirección en coordenadas usando Nominatim (OpenStreetMap), gratis y sin clave.
// Límite del servicio: 1 consulta por segundo, por eso se espera entre consultas.
export type Coordenadas = { latitud: number; longitud: number };

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function geocodificar(direccion: string): Promise<Coordenadas | null> {
  const url =
    "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=co" +
    "&q=" + encodeURIComponent(`${direccion}, Bogotá, Colombia`);
  try {
    const resp = await fetch(url, { headers: { "Accept-Language": "es" } });
    if (!resp.ok) return null;
    const datos = await resp.json();
    if (!Array.isArray(datos) || datos.length === 0) return null;
    return { latitud: Number(datos[0].lat), longitud: Number(datos[0].lon) };
  } catch {
    return null;
  }
}

// Completa las coordenadas que falten. Devuelve los puntos y cuántos no se pudieron ubicar.
export async function completarCoordenadas<T extends { direccion: string; latitud?: number | null; longitud?: number | null }>(
  puntos: T[]
): Promise<{ puntos: T[]; fallidos: number }> {
  const salida: T[] = [];
  let fallidos = 0;
  let consultas = 0;
  for (const p of puntos) {
    if (p.latitud != null && p.longitud != null) {
      salida.push(p);
      continue;
    }
    if (consultas > 0) await espera(1100);
    consultas++;
    const c = await geocodificar(p.direccion);
    if (c) salida.push({ ...p, ...c });
    else {
      fallidos++;
      salida.push(p);
    }
  }
  return { puntos: salida, fallidos };
}
