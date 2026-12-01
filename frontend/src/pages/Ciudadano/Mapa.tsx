import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MapaLeaflet, { type PuntoMapa } from "../../components/MapaLeaflet";
import { apiRequest, rutasApi, type Ruta } from "../../services/api";

export default function Mapa() {
  const [detalle, setDetalle] = useState<Ruta[]>([]);
  const [puntos, setPuntos] = useState<PuntoMapa[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const rutas = (await rutasApi.listar()).filter((r) => r.estado === "activa");
        const completas = await Promise.all(rutas.map((r) => apiRequest<{ ruta: Ruta }>(`/rutas/${r.id_ruta}`).then((x) => x.ruta)));
        setDetalle(completas);
        const lista: PuntoMapa[] = [];
        completas.forEach((r) =>
          (r.puntos ?? []).forEach((p) => {
            if (p.latitud != null && p.longitud != null)
              lista.push({ lat: Number(p.latitud), lon: Number(p.longitud), titulo: `<b>${r.nombre}</b><br/>${p.direccion}`, emoji: "🚛" });
          })
        );
        setPuntos(lista);
      } catch (e) {
        setError(e instanceof Error ? e.message : "No se pudieron cargar las rutas.");
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  return (
    <div className="page-container">
      <Link to="/ciudadano/dashboard" className="btn btn-dark">Volver</Link>
      <h2 className="page-title">Rutas de recolección</h2>
      <p className="descripcion">Mira por dónde pasa el servicio de recolección. Cada marcador 🚛 es un punto de una ruta activa.</p>

      {error && <p className="error-message">{error}</p>}
      <MapaLeaflet puntos={puntos} />
      {cargando && <p>Cargando rutas...</p>}
      {!cargando && !error && detalle.length === 0 && <div className="card"><p>Por ahora no hay rutas activas publicadas.</p></div>}

      <div className="stack">
        {detalle.map((r) => (
          <div key={r.id_ruta} className="card">
            <h3>{r.nombre}</h3>
            {r.descripcion && <p className="descripcion" style={{ margin: "4px 0 10px" }}>{r.descripcion}</p>}
            <ol className="lista-puntos">
              {(r.puntos ?? []).map((p, i) => <li key={i}>{p.direccion}</li>)}
            </ol>
          </div>
        ))}
      </div>
    </div>
  );
}
