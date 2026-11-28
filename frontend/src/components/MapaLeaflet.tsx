import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export type PuntoMapa = { lat: number; lon: number; titulo: string; emoji?: string };

type Props = {
  puntos?: PuntoMapa[];
  yo?: [number, number] | null;
  alto?: number;
};

// Mapa reutilizable (OpenStreetMap + Leaflet). Centrado en Bogotá por defecto.
export default function MapaLeaflet({ puntos = [], yo = null, alto = 420 }: Props) {
  const contenedor = useRef<HTMLDivElement | null>(null);
  const mapa = useRef<L.Map | null>(null);
  const capa = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!contenedor.current || mapa.current) return;
    mapa.current = L.map(contenedor.current).setView([4.711, -74.0721], 12);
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

  const clave = JSON.stringify([puntos, yo]);
  useEffect(() => {
    if (!mapa.current || !capa.current) return;
    capa.current.clearLayers();
    const limites: L.LatLngTuple[] = [];

    puntos.forEach((p) => {
      L.marker([p.lat, p.lon], {
        icon: L.divIcon({ className: "pin", html: p.emoji ?? "♻️", iconSize: [34, 34], iconAnchor: [17, 34] }),
      })
        .bindPopup(p.titulo)
        .addTo(capa.current!);
      limites.push([p.lat, p.lon]);
    });

    if (yo) {
      L.marker(yo, {
        icon: L.divIcon({ className: "pin pin-yo", html: "🚛", iconSize: [34, 34], iconAnchor: [17, 34] }),
      })
        .bindPopup("<b>Tu posición actual</b>")
        .addTo(capa.current);
      limites.push(yo);
    }

    if (limites.length === 1) mapa.current.setView(limites[0], 16);
    else if (limites.length > 1) mapa.current.fitBounds(L.latLngBounds(limites), { padding: [40, 40], maxZoom: 16 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  return <div ref={contenedor} className="mapa-box" style={{ height: alto }} />;
}
