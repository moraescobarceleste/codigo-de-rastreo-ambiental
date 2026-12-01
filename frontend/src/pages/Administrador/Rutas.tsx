import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, rutasApi, type PuntoRuta, type Ruta } from "../../services/api";
import { completarCoordenadas } from "../../services/geocodificar";

export default function Rutas() {
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [puntos, setPuntos] = useState<PuntoRuta[]>([{ direccion: "" }]);
  const [rutas, setRutas] = useState<Ruta[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [ubicando, setUbicando] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function cargar() {
    try {
      setRutas(await rutasApi.listar());
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron cargar las rutas.");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  function cambiarPunto(i: number, direccion: string) {
    // Si cambia la dirección, las coordenadas anteriores ya no sirven
    setPuntos((prev) => prev.map((p, idx) => (idx === i ? { direccion, latitud: null, longitud: null } : p)));
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError("");
    setOk("");
    setGuardando(true);
    try {
      const llenos = puntos.filter((p) => p.direccion.trim());
      // Busca automáticamente las coordenadas de cada dirección
      const { puntos: conCoord, fallidos } = await completarCoordenadas(llenos);
      await rutasApi.crear({ nombre, descripcion, puntos: conCoord });
      setNombre("");
      setDescripcion("");
      setPuntos([{ direccion: "" }]);
      setOk(
        fallidos === 0
          ? "Ruta guardada y ubicada en el mapa."
          : `Ruta guardada. ${fallidos} dirección(es) no se pudieron ubicar en el mapa; escríbelas con más detalle (ej. «Calle 80 # 69-10»).`
      );
      await cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar la ruta.");
    } finally {
      setGuardando(false);
    }
  }

  // Para rutas ya creadas sin coordenadas
  async function ubicar(r: Ruta) {
    setError("");
    setOk("");
    setUbicando(r.id_ruta);
    try {
      const { ruta } = await apiRequest<{ ruta: Ruta }>(`/rutas/${r.id_ruta}`);
      const { puntos: nuevos, fallidos } = await completarCoordenadas(ruta.puntos ?? []);
      await apiRequest(`/rutas/${r.id_ruta}`, {
        method: "PUT",
        body: JSON.stringify({
          nombre: ruta.nombre,
          descripcion: ruta.descripcion ?? "",
          estado: ruta.estado,
          puntos: nuevos.map((p) => ({
            direccion: p.direccion,
            latitud: p.latitud != null ? Number(p.latitud) : null,
            longitud: p.longitud != null ? Number(p.longitud) : null,
          })),
        }),
      });
      setOk(
        fallidos === 0
          ? `Puntos de «${r.nombre}» ubicados en el mapa.`
          : `«${r.nombre}»: ${fallidos} punto(s) no se pudieron ubicar. Revisa que la dirección sea completa.`
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron ubicar los puntos.");
    } finally {
      setUbicando(null);
    }
  }

  async function eliminar(r: Ruta) {
    if (!window.confirm(`¿Eliminar la ruta "${r.nombre}"?`)) return;
    setError("");
    try {
      await rutasApi.eliminar(r.id_ruta);
      setRutas((prev) => prev.filter((x) => x.id_ruta !== r.id_ruta));
    } catch (e) {
      // Ej.: la ruta tiene asignaciones y la BD no permite borrarla
      setError(e instanceof Error ? e.message : "No se pudo eliminar la ruta.");
    }
  }

  return (
    <div className="page-container">
      <Link to="/administrador/dashboard" className="btn btn-dark">Volver</Link>
      <h2 className="page-title">Gestión de rutas</h2>

      <form className="card form-card" onSubmit={guardar}>
        <input className="form-control" placeholder="Nombre de la ruta" value={nombre}
          onChange={(e) => setNombre(e.target.value)} required />
        <textarea className="form-control" placeholder="Descripción / trayecto" value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)} />

        <strong>Puntos de recolección (en orden)</strong>
        <p className="descripcion" style={{ margin: 0 }}>
          Escribe la dirección completa, por ejemplo «Calle 80 # 69-10». Al guardar, el sistema la ubica en el mapa automáticamente.
        </p>
        {puntos.map((p, i) => (
          <input key={i} className="form-control" placeholder={`Dirección del punto ${i + 1}`} value={p.direccion}
            onChange={(e) => cambiarPunto(i, e.target.value)} />
        ))}
        <button type="button" className="btn btn-dark btn-sm" onClick={() => setPuntos((p) => [...p, { direccion: "" }])}>
          + Agregar punto
        </button>

        <button className="btn btn-success" type="submit" disabled={guardando}>
          {guardando ? "Guardando y ubicando en el mapa..." : "Guardar ruta"}
        </button>
      </form>

      {ok && <p className="success-message">{ok}</p>}
      {error && <p className="error-message">{error}</p>}
      {cargando && <p>Cargando rutas...</p>}
      {!cargando && rutas.length === 0 && !error && <p>Aún no hay rutas registradas.</p>}

      {rutas.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Nombre</th><th>Descripción</th><th>Puntos</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {rutas.map((r) => (
                <tr key={r.id_ruta}>
                  <td>{r.nombre}</td>
                  <td>{r.descripcion ?? "—"}</td>
                  <td>{r.total_puntos ?? 0}</td>
                  <td>{r.estado}</td>
                  <td>
                    <div className="acciones-fila">
                      <button className="btn btn-primary btn-sm" disabled={ubicando === r.id_ruta} onClick={() => ubicar(r)}>
                        {ubicando === r.id_ruta ? "Ubicando..." : "📍 Ubicar en mapa"}
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => eliminar(r)}>Eliminar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
