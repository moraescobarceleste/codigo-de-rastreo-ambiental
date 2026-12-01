import { pool } from "../config/db.js";
import { HttpError } from "../middlewares/httpError.js";

// Nunca se devuelve la contraseña
export async function listar() {
  const [rows] = await pool.execute(
    `SELECT id_usuario, nombre, apellido, correo, telefono, direccion, tipo_usuario, fecha_registro
       FROM usuario
      ORDER BY fecha_registro DESC, id_usuario DESC`
  );
  return rows;
}

export async function eliminar(id) {
  const [r] = await pool.execute("DELETE FROM usuario WHERE id_usuario = ?", [id]);
  if (!r.affectedRows) throw new HttpError(404, "Usuario no encontrado.");
}
