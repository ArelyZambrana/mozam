import * as usuarios from '../models/usuarios.js';
import { HttpError } from '../utils/http-error.js';
import { leer } from '../utils/token.js';

export async function autenticar(req, _res, next) {
  const cabecera = req.get('authorization') ?? '';
  const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : '';
  const datos = token ? leer(token) : null;
  if (!datos) return next(new HttpError(401, 'no_autenticado', 'Inicia sesión para continuar.'));
  const usuario = await usuarios.porId(datos.id);
  if (!usuario || !usuario.activo) {
    return next(new HttpError(401, 'no_autenticado', 'Tu cuenta no está activa.'));
  }
  req.usuario = usuarios.aUsuario(usuario);
  next();
}

export const exigirAdmin = (req, _res, next) =>
  req.usuario?.rol === 'admin'
    ? next()
    : next(new HttpError(403, 'sin_permiso', 'Solo un administrador puede hacer esto.'));
