import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../services/api";
import { fechaHora } from "../../components/AvisosPanel";

type Nivel = "informativa" | "advertencia" | "critica";
type Destino = "todos" | "ciudadano" | "conductor" | "funcionario";
type Notificacion = {
  id_notificacion: number; titulo: string; mensaje: string;
  nivel: Nivel; destinatario: Destino; fecha_creacion: string;
};

const DESTINO: Record<Destino, string> = {
  todos: "Todos los usuarios", ciudadano: "Ciudadanos", conductor: "Conductores", funcionario: "Funcionarios",
};
const NIVEL: Record<Nivel, string> = { informativa: "Informativa", advertencia: "Advertencia", critica: "Crítica" };

export default function Notificaciones() {
  const [titulo, setTitulo] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [nivel, setNivel] = useState<Nivel>("informativa");
  const [destinatario, setDestinatario] = useState<Destino>("todos");
  const [historial, setHistorial] = useState<Notificacion[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  useEffect(() => {
    apiRequest<{ notificaciones: Notificacion[] }>("/notificaciones")
      .then((r) => setHistorial(r.notificaciones))
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudo cargar el historial."));
  }, []);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError("");
    setOk("");
    setEnviando(true);
    try {
      const r = await apiRequest<{ notificacion: Notificacion }>("/notificaciones", {
        method: "POST",
        body: JSON.stringify({ titulo, mensaje, nivel, destinatario }),
      });
      setHistorial((prev) => [r.notificacion, ...prev]);
      setTitulo("");
      setMensaje("");
      setOk(`Notificación enviada a: ${DESTINO[destinatario]}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar la notificación.");
    } finally {
      setEnviando(false);
    }
  }

  async function eliminar(n: Notificacion) {
    if (!window.confirm("¿Eliminar esta notificación? Dejará de verse para los usuarios.")) return;
    try {
      await apiRequest(`/notificaciones/${n.id_notificacion}`, { method: "DELETE" });
      setHistorial((prev) => prev.filter((x) => x.id_notificacion !== n.id_notificacion));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar.");
    }
  }

  return (
    <div className="page-container">
      <Link to="/administrador/dashboard" className="btn btn-dark">Volver</Link>
      <h2 className="page-title">Enviar notificación</h2>
      <p className="descripcion">El aviso aparece en el panel de los usuarios que elijas y se actualiza solo cada 30 segundos.</p>

      <form className="card form-card stack" onSubmit={enviar}>
        <input className="form-control" placeholder="Título (ej. Cambio de horario de recolección)" value={titulo}
          onChange={(e) => setTitulo(e.target.value)} maxLength={120} required />
        <textarea className="form-control" placeholder="Mensaje" value={mensaje}
          onChange={(e) => setMensaje(e.target.value)} maxLength={500} rows={3} required />
        <div className="acciones-fila" style={{ marginTop: 0 }}>
          <select className="form-control" style={{ flex: 1, minWidth: 180 }} value={destinatario}
            onChange={(e) => setDestinatario(e.target.value as Destino)}>
            {(Object.keys(DESTINO) as Destino[]).map((d) => <option key={d} value={d}>Para: {DESTINO[d]}</option>)}
          </select>
          <select className="form-control" style={{ flex: 1, minWidth: 180 }} value={nivel}
            onChange={(e) => setNivel(e.target.value as Nivel)}>
            {(Object.keys(NIVEL) as Nivel[]).map((n) => <option key={n} value={n}>Nivel: {NIVEL[n]}</option>)}
          </select>
        </div>
        <button className="btn btn-primary" disabled={enviando}>{enviando ? "Enviando..." : "Enviar notificación"}</button>
      </form>

      {ok && <p className="success-message">{ok}</p>}
      {error && <p className="error-message">{error}</p>}

      <h3 className="page-title" style={{ fontSize: 20 }}>Historial de envíos</h3>
      {historial.length === 0 ? (
        <div className="card"><p>Aún no has enviado notificaciones.</p></div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Fecha</th><th>Título</th><th>Mensaje</th><th>Para</th><th>Nivel</th><th></th></tr></thead>
            <tbody>
              {historial.map((n) => (
                <tr key={n.id_notificacion}>
                  <td>{fechaHora(n.fecha_creacion)}</td>
                  <td>{n.titulo}</td>
                  <td>{n.mensaje}</td>
                  <td>{DESTINO[n.destinatario]}</td>
                  <td><span className={`badge badge-nivel-${n.nivel}`}>{NIVEL[n.nivel]}</span></td>
                  <td><button className="btn btn-danger btn-sm" onClick={() => eliminar(n)}>Eliminar</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
