import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import MapaLeaflet, { type PuntoMapa } from "./MapaLeaflet";
import { apiRequest, rutasApi, type Ruta } from "../services/api";

type Props = { titulo: string; back: string };

// Control GPS: muestra la posición real del dispositivo y los puntos de las rutas activas
export default function GpsPagina({ titulo, back }: Props) {
  const [yo, setYo] = useState<[number, number] | null>(null);
  const [precision, setPrecision] = useState<number | null>(null);
  const [velocidad, setVelocidad] = useState<number | null>(null);
  const [activo, setActivo] = useState(false);
  const [error, setError] = useState("");
  const [puntos, setPuntos] = useState<PuntoMapa[]>([]);
  const [rutasSinCoord, setRutasSinCoord] = useState(0);
  const watchId = useRef<number | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const rutas = (await rutasApi.listar()).filter((r) => r.estado === "activa");
        const detalle = await Promise.all(
          rutas.map((r) => apiRequest<{ ruta: Ruta }>(`/rutas/${r.id_ruta}`).then((x) => x.ruta))
        );
        const lista: PuntoMapa[] = [];
        let sin = 0;
        detalle.forEach((r) => {
          const conCoord = (r.puntos ?? []).filter((p) => p.latitud != null && p.longitud != null);
          if (conCoord.length === 0) sin++;
          conCoord.forEach((p) =>
            lista.push({ lat: Number(p.latitud), lon: Number(p.longitud), titulo: `<b>${r.nombre}</b><br/>${p.direccion}`, emoji: "📌" })
          );
        });
        setPuntos(lista);
        setRutasSinCoord(sin);
      } catch {
        /* el mapa funciona igual sin las rutas */
      }
    })();
    return () => {
      if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    };
  }, []);

  function iniciar() {
    if (!navigator.geolocation) {
      setError("Tu navegador no permite usar el GPS.");
      return;
    }
    setError("");
    setActivo(true);
    watchId.current = navigator.geolocation.watchPosition(
      (p) => {
        setYo([p.coords.latitude, p.coords.longitude]);
        setPrecision(p.coords.accuracy);
        setVelocidad(p.coords.speed != null ? p.coords.speed * 3.6 : null);
      },
      () => {
        setError("No se pudo obtener la ubicación. Revisa el permiso de ubicación del navegador.");
        setActivo(false);
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 }
    );
  }

  function detener() {
    if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    setActivo(false);
  }

  return (
    <div className="page-container">
      <Link to={back} className="btn btn-dark">Volver</Link>
      <h2 className="page-title">{titulo}</h2>

      <div className="card form-card">
        <div className="acciones-fila">
          {!activo ? (
            <button className="btn btn-success" onClick={iniciar}>📡 Activar GPS</button>
          ) : (
            <button className="btn btn-danger" onClick={detener}>⏹ Detener GPS</button>
          )}
          {yo && (
            <span className="gps-datos">
              Lat {yo[0].toFixed(5)} · Lon {yo[1].toFixed(5)}
              {precision != null && ` · ±${Math.round(precision)} m`}
              {velocidad != null && ` · ${velocidad.toFixed(0)} km/h`}
            </span>
          )}
        </div>
        {error && <p className="error-message" style={{ marginTop: 12 }}>{error}</p>}
      </div>

      <MapaLeaflet puntos={puntos} yo={yo} />
      <p className="reciclaje-fuente">
        {puntos.length > 0
          ? `Se muestran ${puntos.length} puntos de las rutas activas.`
          : rutasSinCoord > 0
          ? "Las rutas activas aún no tienen coordenadas en sus puntos, por eso solo se muestra tu posición."
          : "No hay rutas activas con puntos para mostrar."}
      </p>
    </div>
  );
}
