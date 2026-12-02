import * as usuarios from '../models/usuarios.js';
import { HttpError, datosInvalidos } from '../utils/http-error.js';
import { verificarPassword } from '../utils/password.js';
import { limpiar } from '../utils/texto.js';
import { firmar } from '../utils/token.js';

export async function login(req, res) {
  const email = limpiar(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const usuario = email ? await usuarios.porEmail(email) : null;
  if (!usuario || !usuario.activo || !verificarPassword(password, usuario.password_hash)) {
    throw new HttpError(401, 'credenciales_invalidas', 'Correo o contraseña incorrectos.');
  }
  res.json({ token: firmar(usuario), usuario: usuarios.aUsuario(usuario) });
}

export function yo(req, res) {
  res.json(req.usuario);
}

export async function cambiarPassword(req, res) {
  const actual = typeof req.body?.actual === 'string' ? req.body.actual : '';
  const nueva = typeof req.body?.nueva === 'string' ? req.body.nueva : '';
  const usuario = await usuarios.porId(req.usuario.id);
  if (!verificarPassword(actual, usuario.password_hash)) throw datosInvalidos('La contraseña actual no es correcta.');
  if (nueva.length < 8 || nueva.length > 100) throw datosInvalidos('La contraseña nueva debe tener al menos 8 caracteres.');
  await usuarios.cambiarPassword(req.usuario.id, nueva);
  res.json({ ok: true });
}
