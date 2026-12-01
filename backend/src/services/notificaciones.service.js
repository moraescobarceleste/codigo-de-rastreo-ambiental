import { pool } from "../config/db.js";
import { HttpError } from "../middlewares/httpError.js";

// La tabla se crea sola la primera vez que se usa (no hay que ejecutar SQL a mano).
let tablaLista = null;
function asegurarTabla() {
  if (!tablaLista) {
    tablaLista = pool
      .execute(
        `CREATE TABLE IF NOT EXISTS notificacion (
           id_notificacion INT AUTO_INCREMENT PRIMARY KEY,
           titulo VARCHAR(120) NOT NULL,
           mensaje VARCHAR(500) NOT NULL,
           nivel ENUM('informativa','advertencia','critica') NOT NULL DEFAULT 'informativa',
           destinatario ENUM('todos','ciudadano','conductor','funcionario') NOT NULL DEFAULT 'todos',
           id_usuario_envia INT NULL,
           fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
         )`
      )
      .catch((e) => {
        tablaLista = null; // reintenta en la próxima petición
        throw e;
      });
  }
  return tablaLista;
}

// Avisos que le corresponden a un rol (los enviados a "todos" o a su rol)
export async function listarParaRol(rol) {
  await asegurarTabla();
  const [rows] = await pool.execute(
    `SELECT id_notificacion, titulo, mensaje, nivel, destinatario, fecha_creacion
       FROM notificacion
      WHERE destinatario = 'todos' OR destinatario = ?
      ORDER BY fecha_creacion DESC, id_notificacion DESC
      LIMIT 10`,
    [rol]
  );
  return rows;
}

// Historial completo (administrador)
export async function listarTodas() {
  await asegurarTabla();
  const [rows] = await pool.execute(
    `SELECT id_notificacion, titulo, mensaje, nivel, destinatario, fecha_creacion
       FROM notificacion
      ORDER BY fecha_creacion DESC, id_notificacion DESC
      LIMIT 100`
  );
  return rows;
}

export async function crear({ titulo, mensaje, nivel, destinatario, idUsuario }) {
  await asegurarTabla();
  const [r] = await pool.execute(
    "INSERT INTO notificacion (titulo, mensaje, nivel, destinatario, id_usuario_envia) VALUES (?, ?, ?, ?, ?)",
    [titulo, mensaje, nivel, destinatario, idUsuario ?? null]
  );
  const [rows] = await pool.execute(
    `SELECT id_notificacion, titulo, mensaje, nivel, destinatario, fecha_creacion
       FROM notificacion WHERE id_notificacion = ?`,
    [r.insertId]
  );
  return rows[0];
}

export async function eliminar(id) {
  await asegurarTabla();
  const [r] = await pool.execute("DELETE FROM notificacion WHERE id_notificacion = ?", [id]);
  if (!r.affectedRows) throw new HttpError(404, "Notificación no encontrada.");
}
