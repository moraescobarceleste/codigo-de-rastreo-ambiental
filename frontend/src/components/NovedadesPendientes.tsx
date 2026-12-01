import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import { fechaHora } from "./AvisosPanel";
import { TIPOS_NOVEDAD, type Novedad } from "./NovedadesConductor";

// Para funcionario: incidencias y fallas que reportan los conductores
export default function NovedadesPendientes() {
  const [lista, setLista] = useState<Novedad[]>([]);
  const [error, setError] = useState("");
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    apiRequest<{ novedades: Novedad[] }>("/novedades")
      .then((r) => setLista(r.novedades.filter((n) => n.estado === "abierta")))
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar las novedades."))
      .finally(() => setCargado(true));
  }, []);

  async function atender(n: Novedad) {
    try {
      await apiRequest(`/novedades/${n.id_novedad}/estado`, { method: "PATCH", body: JSON.stringify({ estado: "atendida" }) });
      setLista((prev) => prev.filter((x) => x.id_novedad !== n.id_novedad));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo actualizar.");
    }
  }

  if (!cargado) return null;

  return (
    <div className="avisos">
      <h3 className="avisos-titulo">🚛 Incidencias y fallas reportadas por conductores</h3>
      {error && <p className="error-message">{error}</p>}
      {lista.length === 0 && !error && <div className="card"><p>✅ No hay incidencias ni fallas abiertas.</p></div>}
      <div className="stack">
        {lista.map((n) => (
          <div key={n.id_novedad} className={`reporte-card ${n.categoria === "falla" ? "prioridad-3" : "prioridad-2"}`}>
            <div className="reporte-top">
              <strong>{n.categoria === "falla" ? "Falla" : "Incidencia"}: {TIPOS_NOVEDAD[n.categoria][n.tipo] ?? n.tipo}</strong>
              <span className="badge badge-abierta">Abierta</span>
            </div>
            <p>{n.descripcion}</p>
            <small>
              {n.conductor ? `👤 ${n.conductor} · ` : ""}
              {n.ubicacion ? `📍 ${n.ubicacion} · ` : ""}
              {n.placa ? `🚛 ${n.placa} · ` : ""}
              {fechaHora(n.fecha_creacion)}
            </small>
            <div className="acciones-fila">
              <button className="btn btn-success btn-sm" onClick={() => atender(n)}>Marcar atendida</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
