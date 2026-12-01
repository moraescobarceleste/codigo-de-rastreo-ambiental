import * as service from "../services/usuarios.service.js";
import { HttpError } from "../middlewares/httpError.js";
import { parseId } from "../utils/validate.js";

export async function listar(_req, res) {
  res.json({ usuarios: await service.listar() });
}

export async function eliminar(req, res) {
  const id = parseId(req.params.id);
  if (id === req.session.user.id_usuario) {
    throw new HttpError(400, "No puedes eliminar tu propia cuenta.");
  }
  await service.eliminar(id);
  res.json({ message: "Usuario eliminado." });
}
