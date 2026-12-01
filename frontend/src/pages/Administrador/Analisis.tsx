import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, asignacionesApi, reportesApi, type Asignacion, type Reporte } from "../../services/api";
import { TIPO_RESIDUO } from "../Funcionario/RegistroResiduos";
import { ESTADO_REPORTE, TIPO } from "../../components/ListaReportes";

function Barras({ datos }: { datos: [string, number][] }) {
  const max = Math.max(1, ...datos.map(([, n]) => n));
  return (
    <div className="barras">
      {datos.map(([etiqueta, n]) => (
        <div className="barra-fila" key={etiqueta}>
          <span className="barra-etiqueta">{etiqueta}</span>
          <div className="barra-pista"><div className="barra-relleno" style={{ width: `${(n / max) * 100}%` }} /></div>
          <strong>{n}</strong>
        </div>
      ))}
    </div>
  );
}

export default function Analisis() {
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [asignaciones, setAsignaciones] = useState<Asignacion[]>([]);
  const [residuos, setResiduos] = useState<[string, number][]>([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    Promise.all([
      reportesApi.listar(), asignacionesApi.listar(),
      apiRequest<{ resumen: { tipo_residuo: string; total_kg: string | number }[] }>("/residuos").then((x) => x.resumen).catch(() => []),
    ])
      .then(([r, a, res]) => {
        setReportes(r); setAsignaciones(a);
        setResiduos(res.map((x) => [TIPO_RESIDUO[x.tipo_residuo] ?? x.tipo_residuo, Number(x.total_kg)] as [string, number]));
      })
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar los datos."))
      .finally(() => setCargando(false));
  }, []);

  const porTipo = useMemo(() => {
    const m = new Map<string, number>();
    reportes.forEach((r) => m.set(TIPO[r.tipo], (m.get(TIPO[r.tipo]) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [reportes]);

  const porEstado = useMemo(() => {
    const m = new Map<string, number>();
    reportes.forEach((r) => m.set(ESTADO_REPORTE[r.estado], (m.get(ESTADO_REPORTE[r.estado]) ?? 0) + 1));
    return [...m.entries()];
  }, [reportes]);

  const puntosCriticos = useMemo(() => {
    const m = new Map<string, number>();
    reportes
      .filter((r) => r.estado !== "resuelto" && r.estado !== "descartado")
      .forEach((r) => { const k = r.direccion.trim(); m.set(k, (m.get(k) ?? 0) + 1); });
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [reportes]);

  const porEstadoRuta = useMemo(() => {
    const m = new Map<string, number>();
    asignaciones.forEach((a) => m.set(a.estado.replace("_", " "), (m.get(a.estado.replace("_", " ")) ?? 0) + 1));
    return [...m.entries()];
  }, [asignaciones]);

  const resueltos = reportes.filter((r) => r.estado === "resuelto").length;
  const tasa = reportes.length ? Math.round((resueltos / reportes.length) * 100) : 0;

  return (
    <div className="page-container">
      <Link to="/administrador/dashboard" className="btn btn-dark">Volver</Link>
      <h2 className="page-title">Análisis y puntos críticos</h2>
      {error && <p className="error-message">{error}</p>}
      {cargando && <p>Cargando...</p>}
      {!cargando && !error && (
        <>
          <div className="admin-cards resumen">
            <div className="admin-card"><h3>Reportes totales</h3><span>{reportes.length}</span></div>
            <div className="admin-card"><h3>Resueltos</h3><span>{resueltos}</span></div>
            <div className="admin-card"><h3>Tasa de resolución</h3><span>{tasa}%</span></div>
            <div className="admin-card"><h3>Rutas asignadas</h3><span>{asignaciones.length}</span></div>
          </div>

          <div className="card"><h3>Reportes por tipo</h3>{porTipo.length ? <Barras datos={porTipo} /> : <p>Sin datos todavía.</p>}</div>
          <div className="card"><h3>Reportes por estado</h3>{porEstado.length ? <Barras datos={porEstado} /> : <p>Sin datos todavía.</p>}</div>
          <div className="card"><h3>Zonas con más reportes pendientes</h3>{puntosCriticos.length ? <Barras datos={puntosCriticos} /> : <p>No hay reportes pendientes.</p>}</div>
          <div className="card"><h3>Residuos recolectados (kg)</h3>{residuos.length ? <Barras datos={residuos} /> : <p>Aún no hay registros de residuos.</p>}</div>
          <div className="card"><h3>Rutas por estado</h3>{porEstadoRuta.length ? <Barras datos={porEstadoRuta} /> : <p>Sin rutas asignadas.</p>}</div>
        </>
      )}
    </div>
  );
}
