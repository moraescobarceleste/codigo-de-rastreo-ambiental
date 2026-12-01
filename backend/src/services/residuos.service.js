import { pool } from "../config/db.js";
import { HttpError } from "../middlewares/httpError.js";

let tablaLista = null;
function asegurarTabla() {
  if (!tablaLista) {
    tablaLista = pool
      .execute(
        `CREATE TABLE IF NOT EXISTS registro_residuo (
           id_registro INT AUTO_INCREMENT PRIMARY KEY,
           id_usuario INT NOT NULL,
           ruta VARCHAR(100) NULL,
           tipo_residuo ENUM('organico','reciclable','no_reciclable','peligroso','escombros') NOT NULL,
           cantidad_kg DECIMAL(10,2) NOT NULL,
           observacion VARCHAR(255) NULL,
           fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
         )`
      )
      .catch((e) => {
        tablaLista = null;
        throw e;
      });
  }
  return tablaLista;
}

export async function listar() {
  await asegurarTabla();
  const [registros] = await pool.execute(
    `SELECT r.id_registro, r.ruta, r.tipo_residuo, r.cantidad_kg, r.observacion, r.fecha_registro,
            CONCAT(u.nombre, ' ', u.apellido) AS registrado_por
       FROM registro_residuo r
       LEFT JOIN usuario u ON u.id_usuario = r.id_usuario
      ORDER BY r.fecha_registro DESC, r.id_registro DESC
      LIMIT 100`
  );
  const [resumen] = await pool.execute(
    `SELECT tipo_residuo, SUM(cantidad_kg) AS total_kg
       FROM registro_residuo
      GROUP BY tipo_residuo
      ORDER BY total_kg DESC`
  );
  return { registros, resumen };
}

export async function crear({ idUsuario, ruta, tipo_residuo, cantidad_kg, observacion }) {
  await asegurarTabla();
  const [r] = await pool.execute(
    `INSERT INTO registro_residuo (id_usuario, ruta, tipo_residuo, cantidad_kg, observacion)
     VALUES (?, ?, ?, ?, ?)`,
    [idUsuario, ruta, tipo_residuo, cantidad_kg, observacion]
  );
  const [rows] = await pool.execute(
    `SELECT r.id_registro, r.ruta, r.tipo_residuo, r.cantidad_kg, r.observacion, r.fecha_registro,
            CONCAT(u.nombre, ' ', u.apellido) AS registrado_por
       FROM registro_residuo r
       LEFT JOIN usuario u ON u.id_usuario = r.id_usuario
      WHERE r.id_registro = ?`,
    [r.insertId]
  );
  return rows[0];
}

export async function eliminar(id) {
  await asegurarTabla();
  const [r] = await pool.execute("DELETE FROM registro_residuo WHERE id_registro = ?", [id]);
  if (!r.affectedRows) throw new HttpError(404, "Registro no encontrado.");
}
