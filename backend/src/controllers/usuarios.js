import * as modelo from '../models/usuarios.js';
import { HttpError, datosInvalidos, noEncontrado } from '../utils/http-error.js';
import { limpiar } from '../utils/texto.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validar(cuerpo, { conPassword }) {
  const b = cuerpo ?? {};
  const nombre = limpiar(b.nombre);
  const email = limpiar(b.email).toLowerCase();
  if (nombre.length < 2 || nombre.length > 80) throw datosInvalidos('Escribe el nombre de la persona.');
  if (!EMAIL.test(email) || email.length > 120) throw datosInvalidos('El correo no es válido.');
  if (!modelo.ROLES.includes(b.rol)) throw datosInvalidos('Elige un rol.');
  const datos = { nombre, email, rol: b.rol, activo: b.activo === false ? 0 : 1 };
  if (conPassword) {
    const password = typeof b.password === 'string' ? b.password : '';
    if (password.length < 8 || password.length > 100) throw datosInvalidos('La contraseña debe tener al menos 8 caracteres.');
    datos.password = password;
  }
  return datos;
}

const correoRepetido = (e) => (e.code === 'ER_DUP_ENTRY' ? datosInvalidos('Ya existe una cuenta con ese correo.') : e);

export async function listar(_req, res) {
  res.json(await modelo.listar());
}

export async function crear(req, res) {
  try {
    res.status(201).json(await modelo.crear(validar(req.body, { conPassword: true })));
  } catch (e) {
    throw correoRepetido(e);
  }
}

export async function actualizar(req, res) {
  const id = Number(req.params.id);
  const datos = validar(req.body, { conPassword: false });
  const actual = await modelo.porId(id);
  if (!actual) throw noEncontrado('Usuario no encontrado.');
  const dejaDeSerAdmin = actual.rol === 'admin' && (datos.rol !== 'admin' || !datos.activo);
  if (dejaDeSerAdmin && (await modelo.contarAdminsActivos(id)) === 0) {
    throw new HttpError(409, 'ultimo_admin', 'Tiene que quedar al menos un administrador activo.');
  }
  try {
    const usuario = await modelo.actualizar(id, datos);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password) {
      if (password.length < 8 || password.length > 100) throw datosInvalidos('La contraseña debe tener al menos 8 caracteres.');
      await modelo.cambiarPassword(id, password);
    }
    res.json(usuario);
  } catch (e) {
    throw correoRepetido(e);
  }
}

export async function eliminar(req, res) {
  const id = Number(req.params.id);
  if (id === req.usuario.id) throw new HttpError(409, 'no_permitido', 'No puedes eliminar tu propia cuenta.');
  const actual = await modelo.porId(id);
  if (!actual) throw noEncontrado('Usuario no encontrado.');
  if (actual.rol === 'admin' && (await modelo.contarAdminsActivos(id)) === 0) {
    throw new HttpError(409, 'ultimo_admin', 'Tiene que quedar al menos un administrador activo.');
  }
  await modelo.eliminar(id);
  res.status(204).end();
}
