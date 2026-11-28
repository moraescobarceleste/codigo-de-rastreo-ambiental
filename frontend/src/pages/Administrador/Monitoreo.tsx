import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MapaLeaflet, { type PuntoMapa } from "../../components/MapaLeaflet";
import { apiRequest, asignacionesApi, formatearFecha, rutasApi, type Asignacion, type Ruta } from "../../services/api";

export default function Monitoreo() {
  const [puntos, setPuntos] = useState<PuntoMapa[]>([]);
  const [enCurso, setEnCurso] = useState<Asignacion[]>([]);
  const [sinCoord, setSinCoord] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [rutas, asignaciones] = await Promise.all([rutasApi.listar(), asignacionesApi.listar()]);
        setEnCurso(asignaciones.filter((a) => a.estado === "en_curso"));
        const detalle = await Promise.all(
          rutas.filter((r) => r.estado === "activa").map((r) => apiRequest<{ ruta: Ruta }>(`/rutas/${r.id_ruta}`).then((x) => x.ruta))
        );
        const lista: PuntoMapa[] = [];
        let sin = 0;
        detalle.forEach((r) => {
          const c = (r.puntos ?? []).filter((p) => p.latitud != null && p.longitud != null);
          if (c.length === 0) sin++;
          c.forEach((p) => lista.push({ lat: Number(p.latitud), lon: Number(p.longitud), titulo: `<b>${r.nombre}</b><br/>${p.direccion}`, emoji: "📌" }));
        });
        setPuntos(lista);
        setSinCoord(sin);
      } catch (e) {
        setError(e instanceof Error ? e.message : "No se pudo cargar el monitoreo.");
      }
    })();
  }, []);

  return (
    <div className="page-container">
      <Link to="/administrador/dashboard" className="btn btn-dark">Volver</Link>
      <h2 className="page-title">Monitoreo de rutas y camiones</h2>
      {error && <p className="error-message">{error}</p>}
      <MapaLeaflet puntos={puntos} />
      <p className="reciclaje-fuente">
        {puntos.length > 0
          ? `Puntos de las rutas activas: ${puntos.length}.`
          : sinCoord > 0
          ? "Las rutas activas aún no tienen coordenadas en sus puntos."
          : "No hay rutas activas con puntos para mostrar."}
      </p>

      <h3 className="page-title" style={{ fontSize: 20 }}>Rutas en curso ahora</h3>
      {enCurso.length === 0 ? (
        <div className="card"><p>No hay rutas en curso en este momento.</p></div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Fecha</th><th>Ruta</th><th>Camión</th><th>Conductor</th></tr></thead>
            <tbody>
              {enCurso.map((a) => (
                <tr key={a.id_asignacion}><td>{formatearFecha(a.fecha)}</td><td>{a.ruta}</td><td>{a.placa}</td><td>{a.conductor}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
