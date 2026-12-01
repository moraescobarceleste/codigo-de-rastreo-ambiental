import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, formatearFecha } from "../../services/api";

type Rol = "ciudadano" | "funcionario" | "administrador" | "conductor";
type Usuario = {
  id_usuario: number;
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string | null;
  tipo_usuario: Rol;
  fecha_registro: string;
};

const ROLES: Rol[] = ["ciudadano", "conductor", "funcionario", "administrador"];
const ETIQUETA: Record<Rol, string> = {
  ciudadano: "Ciudadano", conductor: "Conductor", funcionario: "Funcionario", administrador: "Administrador",
};

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [filtro, setFiltro] = useState<Rol | "todos">("todos");
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  useEffect(() => {
    apiRequest<{ usuarios: Usuario[] }>("/usuarios")
      .then((r) => setUsuarios(r.usuarios))
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar los usuarios."))
      .finally(() => setCargando(false));
  }, []);

  async function eliminar(u: Usuario) {
    if (!window.confirm(`¿Eliminar a ${u.nombre} ${u.apellido}? Esta acción no se puede deshacer.`)) return;
    setError("");
    setOk("");
    try {
      await apiRequest(`/usuarios/${u.id_usuario}`, { method: "DELETE" });
      setUsuarios((prev) => prev.filter((x) => x.id_usuario !== u.id_usuario));
      setOk("Usuario eliminado.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo eliminar el usuario.");
    }
  }

  const cuenta = (r: Rol) => usuarios.filter((u) => u.tipo_usuario === r).length;

  const filas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return usuarios.filter(
      (u) =>
        (filtro === "todos" || u.tipo_usuario === filtro) &&
        (!q || `${u.nombre} ${u.apellido} ${u.correo}`.toLowerCase().includes(q))
    );
  }, [usuarios, filtro, busqueda]);

  return (
    <div className="page-container">
      <Link to="/administrador/dashboard" className="btn btn-dark">Volver</Link>
      <h2 className="page-title">Gestión de usuarios</h2>
      <p className="descripcion">Todas las cuentas registradas en el sistema. Los ciudadanos aparecen aquí cuando se registran.</p>

      {!cargando && !error && (
        <div className="admin-cards resumen">
          {ROLES.map((r) => (
            <div className="admin-card" key={r}><h3>{ETIQUETA[r]}s</h3><span>{cuenta(r)}</span></div>
          ))}
        </div>
      )}

      <div className="card form-card">
        <div className="acciones-fila" style={{ marginTop: 0 }}>
          <input className="form-control" style={{ flex: 1, minWidth: 200 }} placeholder="Buscar por nombre o correo"
            value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          <select className="form-control" style={{ width: 190 }} value={filtro} onChange={(e) => setFiltro(e.target.value as Rol | "todos")}>
            <option value="todos">Todos los roles</option>
            {ROLES.map((r) => <option key={r} value={r}>{ETIQUETA[r]}</option>)}
          </select>
        </div>
      </div>

      {ok && <p className="success-message">{ok}</p>}
      {error && <p className="error-message">{error}</p>}
      {cargando && <p>Cargando usuarios...</p>}
      {!cargando && !error && filas.length === 0 && <div className="card"><p>No hay usuarios que coincidan.</p></div>}

      {filas.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Nombre</th><th>Correo</th><th>Teléfono</th><th>Rol</th><th>Registro</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {filas.map((u) => (
                <tr key={u.id_usuario}>
                  <td>{u.nombre} {u.apellido}</td>
                  <td>{u.correo}</td>
                  <td>{u.telefono ?? "—"}</td>
                  <td><span className={`badge badge-rol-${u.tipo_usuario}`}>{ETIQUETA[u.tipo_usuario]}</span></td>
                  <td>{formatearFecha(u.fecha_registro)}</td>
                  <td><button className="btn btn-danger btn-sm" onClick={() => eliminar(u)}>Eliminar</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
