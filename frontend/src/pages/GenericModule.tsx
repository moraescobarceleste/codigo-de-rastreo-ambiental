import SimplePage from "../components/SimplePage";
import GpsPagina from "../components/GpsPagina";
import ListaAsignaciones from "../components/ListaAsignaciones";
import ListaReportes, { PRIORIDAD } from "../components/ListaReportes";
import AvisosPanel from "../components/AvisosPanel";
import NovedadesConductor from "../components/NovedadesConductor";
import NovedadesPendientes from "../components/NovedadesPendientes";
import RegistroResiduos from "./Funcionario/RegistroResiduos";

type Props = { title: string; back: string };

const porPrioridad = (a: { tipo: keyof typeof PRIORIDAD; fecha_creacion: string }, b: { tipo: keyof typeof PRIORIDAD; fecha_creacion: string }) =>
  PRIORIDAD[b.tipo] - PRIORIDAD[a.tipo] || new Date(a.fecha_creacion).getTime() - new Date(b.fecha_creacion).getTime();

// Antes todas estas pantallas mostraban un texto de relleno.
// Ahora cada una (según rol + título) carga datos reales del backend.
export default function GenericModule({ title, back }: Props) {
  const rol = back.split("/")[1]; // "ciudadano" | "conductor" | "funcionario"
  const clave = `${rol}:${title}`;

  switch (clave) {
    /* ---------- CIUDADANO ---------- */
    case "ciudadano:Novedades del sistema":
      return (
        <ListaReportes
          titulo="Novedades del sistema"
          back={back}
          extra={<AvisosPanel max={10} />}
          descripcion="Avisos del administrador y el estado de los reportes que enviaste."
          vacio="Todavía no has enviado reportes. Cuando reportes un incidente, aquí verás su avance."
        />
      );

    /* ---------- CONDUCTOR ---------- */
    case "conductor:GPS":
      return <GpsPagina titulo="Control GPS" back={back} />;

    case "conductor:Reportes":
      return <NovedadesConductor categoria="incidencia" back={back} />;

    case "conductor:Fallas":
      return <NovedadesConductor categoria="falla" back={back} />;

    case "conductor:Historial":
      return (
        <ListaAsignaciones
          titulo="Historial de desempeño"
          back={back}
          descripcion="Resumen de tus rutas y su resultado."
          resumen
          filtro={(a) => a.estado === "completada" || a.estado === "cancelada"}
          vacio="Aún no tienes rutas finalizadas."
        />
      );

    case "conductor:Recolección":
      return (
        <ListaAsignaciones
          titulo="Registrar recolección"
          back={back}
          descripcion="Marca cuando termines la recolección de una ruta en curso."
          filtro={(a) => a.estado === "en_curso"}
          orden="asc"
          vacio="No tienes rutas en curso. Inicia una desde «Gestionar ruta asignada»."
          acciones={() => [{ estado: "completada", texto: "Registrar recolección completada" }]}
        />
      );

    case "conductor:Validación":
      return (
        <ListaAsignaciones
          titulo="Validar recolección"
          back={back}
          descripcion="Rutas que ya finalizaste, listas para su validación."
          filtro={(a) => a.estado === "completada"}
          vacio="Aún no hay recolecciones finalizadas para validar."
        />
      );

    case "conductor:Prioridad":
      return (
        <ListaReportes
          titulo="Reportes ciudadanos por prioridad"
          back={back}
          descripcion="Los más urgentes aparecen primero."
          filtro={(r) => r.estado === "recibido" || r.estado === "en_revision"}
          ordenar={porPrioridad}
          vacio="No hay reportes pendientes."
        />
      );

    case "conductor:Horario":
      return (
        <ListaAsignaciones
          titulo="Horario laboral"
          back={back}
          descripcion="Tus próximas rutas, de la más cercana a la más lejana."
          filtro={(a) => a.estado === "programada" || a.estado === "en_curso"}
          orden="asc"
          vacio="No tienes rutas programadas."
        />
      );

    /* ---------- FUNCIONARIO ---------- */
    case "funcionario:Reportes":
      return (
        <ListaReportes
          titulo="Reportes de la operación"
          back={back}
          descripcion="Todos los reportes de los ciudadanos. Cambia su estado según avance la gestión."
          extra={<NovedadesPendientes />}
          mostrarCiudadano
          acciones={(r) => [
            ...(r.estado === "recibido" ? [{ estado: "en_revision" as const, texto: "Pasar a revisión", clase: "btn-primary" }] : []),
            ...(r.estado !== "resuelto" ? [{ estado: "resuelto" as const, texto: "Marcar resuelto" }] : []),
            ...(r.estado !== "descartado" && r.estado !== "resuelto" ? [{ estado: "descartado" as const, texto: "Descartar", clase: "btn-danger" }] : []),
          ]}
        />
      );

    case "funcionario:Basura":
      return <RegistroResiduos back={back} />;

    case "funcionario:Prioridad":
      return (
        <ListaReportes
          titulo="Priorizar reportes"
          back={back}
          descripcion="Pendientes ordenados por urgencia: punto crítico, recolección omitida, acumulación y otros."
          mostrarCiudadano
          filtro={(r) => r.estado === "recibido" || r.estado === "en_revision"}
          ordenar={porPrioridad}
          vacio="No hay reportes pendientes."
          acciones={(r) => (r.estado === "recibido" ? [{ estado: "en_revision" as const, texto: "Atender ahora", clase: "btn-primary" }] : [])}
        />
      );

    case "funcionario:Validación":
      return (
        <ListaReportes
          titulo="Validar recolección"
          back={back}
          descripcion="Confirma si el problema reportado ya quedó resuelto."
          mostrarCiudadano
          filtro={(r) => r.estado === "en_revision"}
          vacio="No hay reportes en revisión para validar."
          acciones={() => [
            { estado: "resuelto", texto: "Validar: resuelto" },
            { estado: "descartado", texto: "Descartar", clase: "btn-danger" },
          ]}
        />
      );

    case "funcionario:Rutas":
      return (
        <ListaAsignaciones
          titulo="Gestionar rutas"
          back={back}
          descripcion="Todas las asignaciones de ruta, camión y conductor."
          resumen
          orden="desc"
          acciones={(a) => [
            ...(a.estado === "programada" ? [{ estado: "en_curso" as const, texto: "Iniciar", clase: "btn-primary" }] : []),
            ...(a.estado === "en_curso" ? [{ estado: "completada" as const, texto: "Completar" }] : []),
            ...(a.estado === "programada" || a.estado === "en_curso" ? [{ estado: "cancelada" as const, texto: "Cancelar", clase: "btn-danger" }] : []),
          ]}
        />
      );

    case "funcionario:Historial":
      return (
        <ListaAsignaciones
          titulo="Historial de desempeño"
          back={back}
          descripcion="Resultado de las rutas del sistema."
          resumen
          filtro={(a) => a.estado === "completada" || a.estado === "cancelada"}
          vacio="Aún no hay rutas finalizadas."
        />
      );

    case "funcionario:Horario":
      return (
        <ListaAsignaciones
          titulo="Horario laboral"
          back={back}
          descripcion="Rutas programadas y en curso, por fecha."
          filtro={(a) => a.estado === "programada" || a.estado === "en_curso"}
          orden="asc"
          vacio="No hay rutas programadas."
        />
      );

    default:
      return (
        <SimplePage title={title} back={back}>
          <div className="card"><p>Este módulo está en desarrollo.</p></div>
        </SimplePage>
      );
  }
}
