import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";
import { fechaHora } from "./AvisosPanel";

export type Novedad = {
  id_novedad: number;
  categoria: "incidencia" | "falla";
  tipo: string;
  descripcion: string;
  ubicacion: string | null;
  placa: string | null;
  estado: "abierta" | "atendida";
  fecha_creacion: string;
  conductor?: string;
};

export const TIPOS_NOVEDAD: Record<"incidencia" | "falla", Record<string, string>> = {
  incidencia: {
    trafico: "Tráfico pesado",
    accidente: "Accidente",
    via_bloqueada: "Vía bloqueada",
    punto_inaccesible: "Punto de recolección inaccesible",
    otro: "Otro",
  },
  falla: {
    motor: "Motor",
    llantas: "Llantas",
    frenos: "Frenos",
    combustible: "Combustible",
    compactador: "Sistema compactador",
    otra: "Otra falla",
  },
};

type Props = { categoria: "incidencia" | "falla"; back: string };

// Pantalla del conductor: reporta y consulta sus incidencias o fallas del vehículo
export default function NovedadesConductor({ categoria, back }: Props) {
  const esFalla = categoria === "falla";
  const tipos = TIPOS_NOVEDAD[categoria];
  const [tipo, setTipo] = useState(Object.keys(tipos)[0]);
  const [descripcion, setDescripcion] = useState("");
  const [ubicacion, setUbicacion] = useState("");
  const [placa, setPlaca] = useState("");
  const [lista, setLista] = useState<Novedad[]>([]);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  useEffect(() => {
    apiRequest<{ novedades: Novedad[] }>("/novedades")
      .then((r) => setLista(r.novedades.filter((n) => n.categoria === categoria)))
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudo cargar el historial."))
      .finally(() => setCargando(false));
  }, [categoria]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError("");
    setOk("");
    setEnviando(true);
    try {
      const r = await apiRequest<{ novedad: Novedad }>("/novedades", {
        method: "POST",
        body: JSON.stringify({ categoria, tipo, descripcion, ubicacion, placa }),
      });
      setLista((prev) => [r.novedad, ...prev]);
      setDescripcion("");
      setUbicacion("");
      setOk(esFalla ? "Falla reportada. El equipo operativo ya puede verla." : "Incidencia reportada. El equipo operativo ya puede verla.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar el reporte.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="page-container">
      <Link to={back} className="btn btn-dark">Volver</Link>
      <h2 className="page-title">{esFalla ? "Reportar fallas del vehículo" : "Reportar tráfico o incidencias"}</h2>
      <p className="descripcion">
        {esFalla
          ? "Avisa de un daño en tu camión para que el equipo operativo lo atienda."
          : "Informa sobre tráfico, accidentes o vías bloqueadas que afecten tu ruta."}
      </p>

      <form className="card form-card stack" onSubmit={enviar}>
        <select className="form-control" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          {Object.entries(tipos).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <textarea className="form-control" rows={3} maxLength={500} required value={descripcion}
          placeholder={esFalla ? "Describe la falla (qué ocurre, desde cuándo)" : "Describe lo que ocurre en la vía"}
          onChange={(e) => setDescripcion(e.target.value)} />
        <input className="form-control" placeholder="Ubicación o dirección (opcional)" value={ubicacion}
          onChange={(e) => setUbicacion(e.target.value)} />
        {esFalla && (
          <input className="form-control" placeholder="Placa del camión (ej. ABC123)" value={placa} maxLength={10}
            onChange={(e) => setPlaca(e.target.value.toUpperCase())} />
        )}
        <button className="btn btn-primary" disabled={enviando}>{enviando ? "Enviando..." : "Enviar reporte"}</button>
      </form>

      {ok && <p className="success-message">{ok}</p>}
      {error && <p className="error-message">{error}</p>}

      <h3 className="page-title" style={{ fontSize: 20 }}>Mis reportes</h3>
      {cargando && <p>Cargando...</p>}
      {!cargando && lista.length === 0 && <div className="card"><p>Aún no has enviado reportes de este tipo.</p></div>}
      <div className="stack">
        {lista.map((n) => (
          <div key={n.id_novedad} className="reporte-card">
            <div className="reporte-top">
              <strong>{tipos[n.tipo] ?? n.tipo}</strong>
              <span className={`badge badge-${n.estado}`}>{n.estado === "abierta" ? "Abierta" : "Atendida"}</span>
            </div>
            <p>{n.descripcion}</p>
            <small>
              {n.ubicacion ? `📍 ${n.ubicacion} · ` : ""}
              {n.placa ? `🚛 ${n.placa} · ` : ""}
              {fechaHora(n.fecha_creacion)}
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}
