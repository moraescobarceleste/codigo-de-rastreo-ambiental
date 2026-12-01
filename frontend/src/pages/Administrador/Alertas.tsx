import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, asignacionesApi, camionesApi, formatearFecha, reportesApi } from "../../services/api";
import { TIPOS_NOVEDAD, type Novedad } from "../../components/NovedadesConductor";
import { TIPO } from "../../components/ListaReportes";

type Alerta = { id: string; nivel: "critica" | "advertencia" | "informativa"; texto: string };

export default function Alertas() {
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      reportesApi.listar(), camionesApi.listar(), asignacionesApi.listar(),
      apiRequest<{ novedades: Novedad[] }>("/novedades").then((r) => r.novedades).catch(() => [] as Novedad[]),
    ])
      .then(([reportes, camiones, asignaciones, novedades]) => {
        const lista: Alerta[] = [];
        reportes
          .filter((r) => r.estado === "recibido" || r.estado === "en_revision")
          .forEach((r) => {
            if (r.tipo === "punto_critico")
              lista.push({ id: `r${r.id_reporte}`, nivel: "critica", texto: `Punto crítico en ${r.direccion} (${formatearFecha(r.fecha_creacion)}): ${r.descripcion}` });
            else if (r.tipo === "recoleccion_omitida")
              lista.push({ id: `r${r.id_reporte}`, nivel: "advertencia", texto: `${TIPO[r.tipo]} en ${r.direccion} (${formatearFecha(r.fecha_creacion)})` });
          });
        camiones
          .filter((c) => c.estado !== "activo")
          .forEach((c) =>
            lista.push({ id: `c${c.id_camion}`, nivel: "informativa", texto: `Camión ${c.placa} fuera de servicio: ${c.estado}` })
          );
        asignaciones
          .filter((a) => a.estado === "en_curso")
          .forEach((a) =>
            lista.push({ id: `a${a.id_asignacion}`, nivel: "informativa", texto: `Ruta «${a.ruta}» en curso con ${a.conductor} (${a.placa})` })
          );
        novedades
          .filter((n) => n.estado === "abierta")
          .forEach((n) =>
            lista.push({
              id: `n${n.id_novedad}`,
              nivel: n.categoria === "falla" ? "advertencia" : "informativa",
              texto: `${n.categoria === "falla" ? "Falla de vehículo" : "Incidencia"} (${TIPOS_NOVEDAD[n.categoria][n.tipo] ?? n.tipo}) reportada por ${n.conductor ?? "un conductor"}${n.placa ? ` · camión ${n.placa}` : ""}: ${n.descripcion}`,
            })
          );
        setAlertas(lista);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar las alertas."))
      .finally(() => setCargando(false));
  }, []);

  return (
    <div className="page-container">
      <Link to="/administrador/dashboard" className="btn btn-dark">Volver</Link>
      <h2 className="page-title">Alertas del sistema</h2>
      <p className="descripcion">Se generan automáticamente a partir de los reportes, camiones y rutas.</p>
      {error && <p className="error-message">{error}</p>}
      {cargando && <p>Cargando...</p>}
      {!cargando && !error && alertas.length === 0 && <div className="card"><p>✅ No hay alertas activas.</p></div>}
      <div className="stack">
        {alertas.map((a) => (
          <div key={a.id} className={`alert alert-${a.nivel}`}>{a.texto}</div>
        ))}
      </div>
    </div>
  );
}
