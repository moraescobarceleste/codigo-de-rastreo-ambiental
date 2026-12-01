import * as service from "../services/residuos.service.js";
import { HttpError } from "../middlewares/httpError.js";
import { oneOf, parseId } from "../utils/validate.js";

const TIPOS = ["organico", "reciclable", "no_reciclable", "peligroso", "escombros"];
const textoOpcional = (v, max) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

export async function listar(_req, res) {
  res.json(await service.listar());
}

export async function crear(req, res) {
  const cantidad = Number(req.body.cantidad_kg);
  if (!Number.isFinite(cantidad) || cantidad <= 0 || cantidad > 100000) {
    throw new HttpError(400, "La cantidad en kg debe ser un número mayor que 0.");
  }
  const registro = await service.crear({
    idUsuario: req.session.user.id_usuario,
    ruta: textoOpcional(req.body.ruta, 100),
    tipo_residuo: oneOf(req.body.tipo_residuo, TIPOS, "tipo_residuo"),
    cantidad_kg: Math.round(cantidad * 100) / 100,
    observacion: textoOpcional(req.body.observacion, 255),
  });
  res.status(201).json({ registro });
}

export async function eliminar(req, res) {
  await service.eliminar(parseId(req.params.id));
  res.json({ message: "Registro eliminado." });
}
