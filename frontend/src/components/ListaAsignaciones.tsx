import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { asignacionesApi, formatearFecha, type Asignacion, type EstadoAsignacion } from "../services/api";

type Accion = { estado: EstadoAsignacion; texto: string; clase?: string };

type Props = {
  titulo: string;
  back: string;
  descripcion?: string;
  filtro?: (a: Asignacion) => boolean;
  orden?: "asc" | "desc";
  vacio?: string;
  resumen?: boolean;
  acciones?: (a: Asignacion) => Accion[];
};

const ETIQUETA: Record<EstadoAsignacion, string> = {
  programada: "Programada",
  en_curso: "En curso",
  completada: "Completada",
  cancelada: "Cancelada",
};

export default function ListaAsignaciones({
  titulo, back, descripcion, filtro = () => true, orden = "desc",
  vacio = "No hay registros para mostrar.", resumen = false, acciones,
}: Props) {
  const [todas, setTodas] = useState<Asignacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    asignacionesApi
      .listar()
      .then(setTodas)
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar los datos."))
      .finally(() => setCargando(false));
  }, []);

  async function cambiar(a: Asignacion, estado: EstadoAsignacion) {
    setError("");
    try {
      const nueva = await asignacionesApi.cambiarEstado(a.id_asignacion, estado);
      setTodas((prev) => prev.map((x) => (x.id_asignacion === a.id_asignacion ? nueva : x)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo actualizar.");
    }
  }

  const filas = useMemo(() => {
    const f = todas.filter(filtro);
    return f.sort((x, y) => {
      const d = new Date(x.fecha).getTime() - new Date(y.fecha).getTime();
      return orden === "asc" ? d : -d;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todas, orden]);

  const cuenta = (e: EstadoAsignacion) => todas.filter((a) => a.estado === e).length;

  return (
    <div className="page-container">
      <Link to={back} className="btn btn-dark">Volver</Link>
      <h2 className="page-title">{titulo}</h2>
      {descripcion && <p className="descripcion">{descripcion}</p>}

      {resumen && !cargando && (
        <div className="admin-cards resumen">
          <div className="admin-card"><h3>Completadas</h3><span>{cuenta("completada")}</span></div>
          <div className="admin-card"><h3>En curso</h3><span>{cuenta("en_curso")}</span></div>
          <div className="admin-card"><h3>Programadas</h3><span>{cuenta("programada")}</span></div>
          <div className="admin-card"><h3>Canceladas</h3><span>{cuenta("cancelada")}</span></div>
        </div>
      )}

      {error && <p className="error-message">{error}</p>}
      {cargando && <p>Cargando...</p>}
      {!cargando && !error && filas.length === 0 && <div className="card"><p>{vacio}</p></div>}

      {filas.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Fecha</th><th>Ruta</th><th>Camión</th><th>Conductor</th><th>Estado</th>{acciones && <th>Acción</th>}</tr>
            </thead>
            <tbody>
              {filas.map((a) => (
                <tr key={a.id_asignacion}>
                  <td>{formatearFecha(a.fecha)}</td>
                  <td>{a.ruta}</td>
                  <td>{a.placa}</td>
                  <td>{a.conductor}</td>
                  <td><span className={`badge badge-${a.estado}`}>{ETIQUETA[a.estado]}</span></td>
                  {acciones && (
                    <td>
                      <div className="acciones-fila">
                        {acciones(a).map((ac) => (
                          <button key={ac.estado} className={`btn btn-sm ${ac.clase ?? "btn-success"}`} onClick={() => cambiar(a, ac.estado)}>
                            {ac.texto}
                          </button>
                        ))}
                        {acciones(a).length === 0 && "—"}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
