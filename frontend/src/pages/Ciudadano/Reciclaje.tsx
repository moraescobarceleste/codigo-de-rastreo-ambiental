import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

type Punto = {
  id: number;
  nombre: string;
  lat: number;
  lon: number;
  materiales: string[];
  distancia: number; // metros
};

const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

const MATERIALES: Record<string, string> = {
  "recycling:glass": "Vidrio",
  "recycling:glass_bottles": "Vidrio",
  "recycling:paper": "Papel",
  "recycling:cardboard": "Cartón",
  "recycling:plastic": "Plástico",
  "recycling:plastic_bottles": "Plástico",
  "recycling:cans": "Latas",
  "recycling:metal": "Metal",
  "recycling:batteries": "Pilas",
  "recycling:clothes": "Ropa",
  "recycling:electrical_items": "Electrónicos",
  "recycling:small_appliances": "Electrónicos",
};

function distanciaMetros(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371000;
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function formatoDistancia(m: number) {
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`;
}

async function buscarPuntos(lat: number, lon: number, radio: number): Promise<Punto[]> {
  const consulta = `[out:json][timeout:25];
(
  node["amenity"="recycling"](around:${radio},${lat},${lon});
  way["amenity"="recycling"](around:${radio},${lat},${lon});
);
out center 60;`;

  let ultimoError: unknown = null;
  for (const url of ENDPOINTS) {
    try {
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "data=" + encodeURIComponent(consulta),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = await resp.json();
      const puntos: Punto[] = [];
      for (const el of json.elements ?? []) {
        const pLat = el.lat ?? el.center?.lat;
        const pLon = el.lon ?? el.center?.lon;
        if (pLat == null || pLon == null) continue;
        const tags = el.tags ?? {};
        const materiales = Array.from(
          new Set(
            Object.keys(MATERIALES)
              .filter((k) => tags[k] === "yes")
              .map((k) => MATERIALES[k])
          )
        );
        puntos.push({
          id: el.id,
          nombre: tags.name || tags.operator || "Punto de reciclaje",
          lat: pLat,
          lon: pLon,
          materiales,
          distancia: distanciaMetros(lat, lon, pLat, pLon),
        });
      }
      return puntos.sort((a, b) => a.distancia - b.distancia).slice(0, 15);
    } catch (e) {
      ultimoError = e;
    }
  }
  throw ultimoError ?? new Error("No se pudo consultar el servicio de mapas");
}

export default function Reciclaje() {
  const mapaRef = useRef<HTMLDivElement | null>(null);
  const mapa = useRef<L.Map | null>(null);
  const capa = useRef<L.LayerGroup | null>(null);

  const [estado, setEstado] = useState<"inicial" | "ubicando" | "buscando" | "listo" | "error">("inicial");
  const [mensaje, setMensaje] = useState("");
  const [puntos, setPuntos] = useState<Punto[]>([]);
  const [seleccionado, setSeleccionado] = useState<number | null>(null);

  useEffect(() => {
    if (!mapaRef.current || mapa.current) return;
    mapa.current = L.map(mapaRef.current).setView([4.711, -74.0721], 12); // Bogotá
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap",
      maxZoom: 19,
    }).addTo(mapa.current);
    capa.current = L.layerGroup().addTo(mapa.current);
    return () => {
      mapa.current?.remove();
      mapa.current = null;
    };
  }, []);

  function detectar() {
    if (!navigator.geolocation) {
      setEstado("error");
      setMensaje("Tu navegador no permite detectar la ubicación.");
      return;
    }
    setEstado("ubicando");
    setMensaje("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        setEstado("buscando");
        try {
          let encontrados = await buscarPuntos(lat, lon, 3000);
          if (encontrados.length === 0) encontrados = await buscarPuntos(lat, lon, 8000);
          setPuntos(encontrados);
          dibujar(lat, lon, encontrados);
          setEstado("listo");
          if (encontrados.length === 0) setMensaje("No hay puntos de reciclaje registrados en 8 km a tu alrededor.");
        } catch {
          setEstado("error");
          setMensaje("No se pudieron cargar los puntos de reciclaje. Intenta de nuevo en un momento.");
        }
      },
      () => {
        setEstado("error");
        setMensaje("No se pudo obtener tu ubicación. Revisa que el navegador tenga permiso de ubicación.");
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  function dibujar(lat: number, lon: number, lista: Punto[]) {
    if (!mapa.current || !capa.current) return;
    capa.current.clearLayers();

    L.marker([lat, lon], {
      icon: L.divIcon({ className: "pin pin-yo", html: "📍", iconSize: [34, 34], iconAnchor: [17, 34] }),
    })
      .bindPopup("<b>Tú estás aquí</b>")
      .addTo(capa.current);

    const limites: L.LatLngTuple[] = [[lat, lon]];
    lista.forEach((p) => {
      L.marker([p.lat, p.lon], {
        icon: L.divIcon({ className: "pin pin-reciclaje", html: "♻️", iconSize: [34, 34], iconAnchor: [17, 34] }),
      })
        .bindPopup(`<b>${p.nombre}</b><br/>${formatoDistancia(p.distancia)}`)
        .on("click", () => setSeleccionado(p.id))
        .addTo(capa.current!);
      limites.push([p.lat, p.lon]);
    });
    mapa.current.fitBounds(L.latLngBounds(limites), { padding: [40, 40], maxZoom: 16 });
  }

  function verEnMapa(p: Punto) {
    setSeleccionado(p.id);
    mapa.current?.setView([p.lat, p.lon], 17);
  }

  const ocupado = estado === "ubicando" || estado === "buscando";

  return (
    <div className="page-container">
      <Link to="/ciudadano/dashboard" className="btn btn-dark">Volver</Link>
      <h2 className="page-title">Punto de reciclaje cercano</h2>

      <div className="card form-card">
        <button className="btn btn-success btn-full" onClick={detectar} disabled={ocupado}>
          {estado === "ubicando" ? "Detectando tu ubicación..." : estado === "buscando" ? "Buscando puntos cercanos..." : "📍 Detectar mi ubicación y buscar puntos"}
        </button>
        {mensaje && <p className={estado === "error" ? "error-message" : "success-message"} style={{ marginTop: 12 }}>{mensaje}</p>}
      </div>

      <div ref={mapaRef} className="reciclaje-mapa" />

      {puntos.length > 0 && (
        <div className="reciclaje-lista">
          <h3>{puntos.length} puntos cerca de ti</h3>
          {puntos.map((p) => (
            <div key={p.id} className={`reciclaje-item ${seleccionado === p.id ? "activo" : ""}`}>
              <div className="reciclaje-info">
                <strong>♻️ {p.nombre}</strong>
                <span>{formatoDistancia(p.distancia)}{p.materiales.length > 0 && ` · ${p.materiales.join(", ")}`}</span>
              </div>
              <div className="reciclaje-acciones">
                <button className="btn btn-primary btn-sm" onClick={() => verEnMapa(p)}>Ver en el mapa</button>
                <a
                  className="btn btn-dark btn-sm"
                  href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Cómo llegar
                </a>
              </div>
            </div>
          ))}
          <p className="reciclaje-fuente">Datos de OpenStreetMap. Puede haber puntos que aún no estén registrados.</p>
        </div>
      )}
    </div>
  );
}
