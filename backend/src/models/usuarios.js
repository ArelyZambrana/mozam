import { pool } from '../config/database.js';
import { crearHash } from '../utils/password.js';

export const ROLES = ['admin', 'editor'];

export const aUsuario = (f) => ({
  id: f.id,
  nombre: f.nombre,
  email: f.email,
  rol: f.rol,
  activo: !!f.activo,
  creado_en: f.creado_en,
});

export async function porEmail(email) {
  const [filas] = await pool.query('SELECT * FROM usuarios WHERE email = ?', [email]);
  return filas[0] ?? null;
}

export async function porId(id) {
  const [filas] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [id]);
  return filas[0] ?? null;
}

export async function listar() {
  const [filas] = await pool.query('SELECT * FROM usuarios ORDER BY id');
  return filas.map(aUsuario);
}

export async function crear({ nombre, email, password, rol }) {
  const [resultado] = await pool.query(
    'INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES (?,?,?,?)',
    [nombre, email, crearHash(password), rol],
  );
  return aUsuario(await porId(resultado.insertId));
}

export async function actualizar(id, { nombre, email, rol, activo }) {
  const [resultado] = await pool.query('UPDATE usuarios SET nombre=?, email=?, rol=?, activo=? WHERE id=?', [
    nombre,
    email,
    rol,
    activo,
    id,
  ]);
  return resultado.affectedRows ? aUsuario(await porId(id)) : null;
}

export async function cambiarPassword(id, password) {
  await pool.query('UPDATE usuarios SET password_hash = ? WHERE id = ?', [crearHash(password), id]);
}

export async function contarAdminsActivos(exceptoId) {
  const [[{ n }]] = await pool.query(
    "SELECT COUNT(*) AS n FROM usuarios WHERE rol = 'admin' AND activo = 1 AND id <> ?",
    [exceptoId ?? 0],
  );
  return n;
}

export async function eliminar(id) {
  const [resultado] = await pool.query('DELETE FROM usuarios WHERE id = ?', [id]);
  return resultado.affectedRows > 0;
}
