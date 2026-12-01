import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, rutasApi, type Ruta } from "../../services/api";
import { fechaHora } from "../../components/AvisosPanel";

export const TIPO_RESIDUO: Record<string, string> = {
  organico: "Orgánico",
  reciclable: "Reciclable",
  no_reciclable: "No reciclable",
  peligroso: "Peligroso",
  escombros: "Escombros",
};

type Registro = {
  id_registro: number; ruta: string | null; tipo_residuo: string; cantidad_kg: string | number;
  observacion: string | null; fecha_registro: string; registrado_por: string | null;
};
type Resumen = { tipo_residuo: string; total_kg: string | number };

export default function RegistroResiduos({ back }: { back: string }) {
  const [rutas, setRutas] = useState<Ruta[]>([]);
  const [ruta, setRuta] = useState("");
  const [tipo, setTipo] = useState("organico");
  const [kg, setKg] = useState("");
  const [obs, setObs] = useState("");
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [resumen, setResumen] = useState<Resumen[]>([]);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function cargar() {
    const r = await apiRequest<{ registros: Registro[]; resumen: Resumen[] }>("/residuos");
    setRegistros(r.registros);
    setResumen(r.resumen);
  }

  useEffect(() => {
    rutasApi.listar().then(setRutas).catch(() => {});
    cargar()
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudieron cargar los registros."))
      .finally(() => setCargando(false));
  }, []);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError("");
    setOk("");
    setEnviando(true);
    try {
      await apiRequest("/residuos", {
        method: "POST",
        body: JSON.stringify({ ruta, tipo_residuo: tipo, cantidad_kg: Number(kg), observacion: obs }),
      });
      setKg("");
      setObs("");
      setOk("Registro guardado.");
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el registro.");
    } finally {
      setEnviando(false);
    }
  }

  async function eliminar(r: Registro) {
    if (!window.confirm("¿Eliminar este registro?")) return;
    try {
      await apiRequest(`/residuos/${r.id_registro}`, { method: "DELETE" });
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar.");
    }
  }

  const max = Math.max(1, ...resumen.map((x) => Number(x.total_kg)));
  const total = resumen.reduce((s, x) => s + Number(x.total_kg), 0);

  return (
    <div className="page-container">
      <Link to={back} className="btn btn-dark">Volver</Link>
      <h2 className="page-title">Registrar residuos recolectados</h2>
      <p className="descripcion">Anota cuántos kilos se recolectaron por tipo. El administrador los ve en el análisis.</p>

      <form className="card form-card stack" onSubmit={guardar}>
        <select className="form-control" value={ruta} onChange={(e) => setRuta(e.target.value)}>
          <option value="">Ruta (opcional)</option>
          {rutas.map((r) => <option key={r.id_ruta} value={r.nombre}>{r.nombre}</option>)}
        </select>
        <div className="acciones-fila" style={{ marginTop: 0 }}>
          <select className="form-control" style={{ flex: 1, minWidth: 180 }} value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {Object.entries(TIPO_RESIDUO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input className="form-control" style={{ flex: 1, minWidth: 180 }} type="number" step="0.01" min="0.01"
            placeholder="Cantidad (kg)" value={kg} onChange={(e) => setKg(e.target.value)} required />
        </div>
        <input className="form-control" placeholder="Observación (opcional)" value={obs} maxLength={255}
          onChange={(e) => setObs(e.target.value)} />
        <button className="btn btn-success" disabled={enviando}>{enviando ? "Guardando..." : "Guardar registro"}</button>
      </form>

      {ok && <p className="success-message">{ok}</p>}
      {error && <p className="error-message">{error}</p>}
      {cargando && <p>Cargando...</p>}

      {resumen.length > 0 && (
        <div className="card">
          <h3>Total recolectado: {total.toLocaleString("es-CO", { maximumFractionDigits: 1 })} kg</h3>
          <div className="barras">
            {resumen.map((x) => (
              <div className="barra-fila" key={x.tipo_residuo}>
                <span className="barra-etiqueta">{TIPO_RESIDUO[x.tipo_residuo] ?? x.tipo_residuo}</span>
                <div className="barra-pista"><div className="barra-relleno" style={{ width: `${(Number(x.total_kg) / max) * 100}%` }} /></div>
                <strong>{Number(x.total_kg).toLocaleString("es-CO", { maximumFractionDigits: 1 })}</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {registros.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Fecha</th><th>Ruta</th><th>Tipo</th><th>Kg</th><th>Registró</th><th></th></tr></thead>
            <tbody>
              {registros.map((r) => (
                <tr key={r.id_registro}>
                  <td>{fechaHora(r.fecha_registro)}</td>
                  <td>{r.ruta ?? "—"}</td>
                  <td>{TIPO_RESIDUO[r.tipo_residuo] ?? r.tipo_residuo}</td>
                  <td>{Number(r.cantidad_kg).toLocaleString("es-CO")}</td>
                  <td>{r.registrado_por ?? "—"}</td>
                  <td><button className="btn btn-danger btn-sm" onClick={() => eliminar(r)}>Eliminar</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
