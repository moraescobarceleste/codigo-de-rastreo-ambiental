import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { formatearFecha, reportesApi, type EstadoReporte, type Reporte, type TipoReporte } from "../services/api";

type Accion = { estado: EstadoReporte; texto: string; clase?: string };

type Props = {
  titulo: string;
  back: string;
  descripcion?: string;
  filtro?: (r: Reporte) => boolean;
  ordenar?: (a: Reporte, b: Reporte) => number;
  vacio?: string;
  acciones?: (r: Reporte) => Accion[];
  mostrarCiudadano?: boolean;
  extra?: ReactNode;
};

export const TIPO: Record<TipoReporte, string> = {
  acumulacion: "Acumulación de residuos",
  recoleccion_omitida: "Recolección omitida",
  punto_critico: "Punto crítico",
  otro: "Otro",
};

export const ESTADO_REPORTE: Record<EstadoReporte, string> = {
  recibido: "Recibido",
  en_revision: "En revisión",
  resuelto: "Resuelto",
  descartado: "Descartado",
};

// Prioridad: más alto = más urgente
export const PRIORIDAD: Record<TipoReporte, number> = {
  punto_critico: 4,
  recoleccion_omitida: 3,
  acumulacion: 2,
  otro: 1,
};

export default function ListaReportes({
  titulo, back, descripcion, filtro = () => true,
  ordenar = (a, b) => new Date(b.fecha_creacion).getTime() - new Date(a.fecha_creacion).getTime(),
  vacio = "No hay reportes para mostrar.", acciones, mostrarCiudadano = false, extra,
}: Props) {
  const [todos, setTodos] = useState<Reporte[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    reportesApi
      .listar()
      .then(setTodos)
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar los reportes."))
      .finally(() => setCargando(false));
  }, []);

  async function cambiar(r: Reporte, estado: EstadoReporte) {
    setError("");
    try {
      const nuevo = await reportesApi.cambiarEstado(r.id_reporte, estado);
      setTodos((prev) => prev.map((x) => (x.id_reporte === r.id_reporte ? { ...x, ...nuevo } : x)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo actualizar el reporte.");
    }
  }

  const filas = useMemo(
    () => todos.filter(filtro).sort(ordenar),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [todos]
  );

  return (
    <div className="page-container">
      <Link to={back} className="btn btn-dark">Volver</Link>
      <h2 className="page-title">{titulo}</h2>
      {descripcion && <p className="descripcion">{descripcion}</p>}
      {extra}
      {error && <p className="error-message">{error}</p>}
      {cargando && <p>Cargando...</p>}
      {!cargando && !error && filas.length === 0 && <div className="card"><p>{vacio}</p></div>}

      <div className="stack">
        {filas.map((r) => (
          <div key={r.id_reporte} className={`reporte-card prioridad-${PRIORIDAD[r.tipo]}`}>
            <div className="reporte-top">
              <strong>{TIPO[r.tipo]}</strong>
              <span className={`badge badge-${r.estado}`}>{ESTADO_REPORTE[r.estado]}</span>
            </div>
            <p>{r.descripcion}</p>
            <small>
              📍 {r.direccion} · {formatearFecha(r.fecha_creacion)}
              {mostrarCiudadano && r.ciudadano ? ` · ${r.ciudadano}` : ""}
            </small>
            {acciones && acciones(r).length > 0 && (
              <div className="acciones-fila">
                {acciones(r).map((ac) => (
                  <button key={ac.estado} className={`btn btn-sm ${ac.clase ?? "btn-success"}`} onClick={() => cambiar(r, ac.estado)}>
                    {ac.texto}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
