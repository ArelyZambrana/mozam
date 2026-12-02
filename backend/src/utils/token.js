import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export function firmar(usuario) {
  return jwt.sign({ id: usuario.id, rol: usuario.rol }, config.jwt.secreto, { expiresIn: `${config.jwt.horas}h` });
}

export function leer(token) {
  try {
    return jwt.verify(token, config.jwt.secreto);
  } catch {
    return null;
  }
}
