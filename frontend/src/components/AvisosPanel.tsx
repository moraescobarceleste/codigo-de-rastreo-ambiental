import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";

type Aviso = {
  id_notificacion: number;
  titulo: string;
  mensaje: string;
  nivel: "informativa" | "advertencia" | "critica";
  fecha_creacion: string;
};

const ICONO = { informativa: "ℹ️", advertencia: "⚠️", critica: "🚨" };

export function fechaHora(valor: string) {
  const f = new Date(valor);
  return Number.isNaN(f.getTime()) ? valor : f.toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" });
}

// Avisos que el administrador envía; se actualizan solos cada 30 segundos
export default function AvisosPanel({ max = 5 }: { max?: number }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  useEffect(() => {
    let activo = true;
    const cargar = () =>
      apiRequest<{ notificaciones: Aviso[] }>("/notificaciones/mias")
        .then((r) => activo && setAvisos(r.notificaciones))
        .catch(() => {});
    cargar();
    const t = setInterval(cargar, 30000);
    return () => {
      activo = false;
      clearInterval(t);
    };
  }, []);

  if (avisos.length === 0) return null;

  return (
    <div className="avisos">
      <h3 className="avisos-titulo">🔔 Avisos del administrador</h3>
      {avisos.slice(0, max).map((a) => (
        <div key={a.id_notificacion} className={`alert alert-${a.nivel}`}>
          <strong>{ICONO[a.nivel]} {a.titulo}</strong>
          <div>{a.mensaje}</div>
          <small>{fechaHora(a.fecha_creacion)}</small>
        </div>
      ))}
    </div>
  );
}
