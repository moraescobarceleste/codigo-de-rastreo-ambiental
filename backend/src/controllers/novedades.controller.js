import * as service from "../services/novedades.service.js";
import { HttpError } from "../middlewares/httpError.js";
import { oneOf, parseId, requireText } from "../utils/validate.js";

const TIPOS = {
  incidencia: ["trafico", "accidente", "via_bloqueada", "punto_inaccesible", "otro"],
  falla: ["motor", "llantas", "frenos", "combustible", "compactador", "otra"],
};

const textoOpcional = (v, max) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

export async function listar(req, res) {
  res.json({ novedades: await service.listar(req.session.user) });
}

export async function crear(req, res) {
  const categoria = oneOf(req.body.categoria, ["incidencia", "falla"], "categoria");
  const tipo = oneOf(req.body.tipo, TIPOS[categoria], "tipo");
  const placa = textoOpcional(req.body.placa, 10);
  const novedad = await service.crear({
    idUsuario: req.session.user.id_usuario,
    categoria,
    tipo,
    descripcion: requireText(req.body.descripcion, "descripcion", { max: 500 }),
    ubicacion: textoOpcional(req.body.ubicacion, 255),
    placa: placa ? placa.toUpperCase() : null,
  });
  res.status(201).json({ novedad });
}

export async function cambiarEstado(req, res) {
  const estado = oneOf(req.body.estado, ["abierta", "atendida"], "estado");
  if (!req.params.id) throw new HttpError(400, "Falta el id.");
  res.json({ novedad: await service.cambiarEstado(parseId(req.params.id), estado) });
}
