import { pool } from "../config/db.js";
import { HttpError } from "../middlewares/httpError.js";

// La tabla se crea sola la primera vez que se usa.
let tablaLista = null;
function asegurarTabla() {
  if (!tablaLista) {
    tablaLista = pool
      .execute(
        `CREATE TABLE IF NOT EXISTS novedad_conductor (
           id_novedad INT AUTO_INCREMENT PRIMARY KEY,
           id_usuario INT NOT NULL,
           categoria ENUM('incidencia','falla') NOT NULL,
           tipo VARCHAR(40) NOT NULL,
           descripcion VARCHAR(500) NOT NULL,
           ubicacion VARCHAR(255) NULL,
           placa VARCHAR(10) NULL,
           estado ENUM('abierta','atendida') NOT NULL DEFAULT 'abierta',
           fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
         )`
      )
      .catch((e) => {
        tablaLista = null;
        throw e;
      });
  }
  return tablaLista;
}

const COLUMNAS = `n.id_novedad, n.categoria, n.tipo, n.descripcion, n.ubicacion, n.placa, n.estado, n.fecha_creacion,
                  CONCAT(u.nombre, ' ', u.apellido) AS conductor`;

// El conductor ve solo las suyas; funcionario y administrador ven todas.
export async function listar(usuario) {
  await asegurarTabla();
  const esConductor = usuario.tipo_usuario === "conductor";
  const [rows] = await pool.execute(
    `SELECT ${COLUMNAS}
       FROM novedad_conductor n
       LEFT JOIN usuario u ON u.id_usuario = n.id_usuario
      ${esConductor ? "WHERE n.id_usuario = ?" : ""}
      ORDER BY n.fecha_creacion DESC, n.id_novedad DESC
      LIMIT 100`,
    esConductor ? [usuario.id_usuario] : []
  );
  return rows;
}

async function obtener(id) {
  const [rows] = await pool.execute(
    `SELECT ${COLUMNAS}
       FROM novedad_conductor n
       LEFT JOIN usuario u ON u.id_usuario = n.id_usuario
      WHERE n.id_novedad = ?`,
    [id]
  );
  if (!rows[0]) throw new HttpError(404, "Novedad no encontrada.");
  return rows[0];
}

export async function crear({ idUsuario, categoria, tipo, descripcion, ubicacion, placa }) {
  await asegurarTabla();
  const [r] = await pool.execute(
    `INSERT INTO novedad_conductor (id_usuario, categoria, tipo, descripcion, ubicacion, placa)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [idUsuario, categoria, tipo, descripcion, ubicacion, placa]
  );
  return obtener(r.insertId);
}

export async function cambiarEstado(id, estado) {
  await asegurarTabla();
  const [r] = await pool.execute("UPDATE novedad_conductor SET estado = ? WHERE id_novedad = ?", [estado, id]);
  if (!r.affectedRows) throw new HttpError(404, "Novedad no encontrada.");
  return obtener(id);
}
