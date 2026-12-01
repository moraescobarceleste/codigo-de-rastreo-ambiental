import * as service from "../services/notificaciones.service.js";
import { oneOf, parseId, requireText } from "../utils/validate.js";

export async function mias(req, res) {
  res.json({ notificaciones: await service.listarParaRol(req.session.user.tipo_usuario) });
}

export async function listar(_req, res) {
  res.json({ notificaciones: await service.listarTodas() });
}

export async function crear(req, res) {
  const notificacion = await service.crear({
    titulo: requireText(req.body.titulo, "titulo", { max: 120 }),
    mensaje: requireText(req.body.mensaje, "mensaje", { max: 500 }),
    nivel: oneOf(req.body.nivel ?? "informativa", ["informativa", "advertencia", "critica"], "nivel"),
    destinatario: oneOf(req.body.destinatario ?? "todos", ["todos", "ciudadano", "conductor", "funcionario"], "destinatario"),
    idUsuario: req.session.user.id_usuario,
  });
  res.status(201).json({ notificacion });
}

export async function eliminar(req, res) {
  await service.eliminar(parseId(req.params.id));
  res.json({ message: "Notificación eliminada." });
}
