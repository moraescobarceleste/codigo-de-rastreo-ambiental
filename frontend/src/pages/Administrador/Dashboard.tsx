import { useEffect, useState } from "react";
import { asignacionesApi, camionesApi, conductoresApi, reportesApi, rutasApi } from "../../services/api";

type Datos = {
  camionesActivos: number; camionesTotal: number; conductores: number;
  rutasActivas: number; reportesPendientes: number; alertasCriticas: number; enCurso: number;
};

export default function Dashboard() {
  const [d, setD] = useState<Datos | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      camionesApi.listar(), conductoresApi.listar(), rutasApi.listar(),
      reportesApi.listar(), asignacionesApi.listar(),
    ])
      .then(([camiones, conductores, rutas, reportes, asignaciones]) => {
        const abiertos = reportes.filter((r) => r.estado === "recibido" || r.estado === "en_revision");
        setD({
          camionesActivos: camiones.filter((c) => c.estado === "activo").length,
          camionesTotal: camiones.length,
          conductores: conductores.length,
          rutasActivas: rutas.filter((r) => r.estado === "activa").length,
          reportesPendientes: abiertos.length,
          alertasCriticas: abiertos.filter((r) => r.tipo === "punto_critico" || r.tipo === "recoleccion_omitida").length,
          enCurso: asignaciones.filter((a) => a.estado === "en_curso").length,
        });
      })
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar los datos."));
  }, []);

  return (
    <>
      <h1>Panel de administración</h1>
      <p className="subtitle">Control general del sistema RASTREO AMBIENTAL · datos en vivo</p>
      {error && <p className="error-message">{error}</p>}
      {!d && !error && <p>Cargando datos...</p>}
      {d && (
        <div className="admin-cards">
          <div className="admin-card"><h3>🚛 Camiones activos</h3><span>{d.camionesActivos}</span><small>de {d.camionesTotal} registrados</small></div>
          <div className="admin-card"><h3>🧑‍✈️ Conductores</h3><span>{d.conductores}</span><small>registrados</small></div>
          <div className="admin-card"><h3>🗺️ Rutas activas</h3><span>{d.rutasActivas}</span><small>{d.enCurso} en curso ahora</small></div>
          <div className="admin-card"><h3>📝 Reportes pendientes</h3><span>{d.reportesPendientes}</span><small>{d.alertasCriticas} críticos</small></div>
        </div>
      )}
    </>
  );
}
