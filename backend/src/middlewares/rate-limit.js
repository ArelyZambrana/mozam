import { HttpError } from '../utils/http-error.js';

function crearLimite(maximo, codigo, mensaje) {
  const visitas = new Map();
  return (req, _res, next) => {
    const ahora = Date.now();
    const recientes = (visitas.get(req.ip) ?? []).filter((t) => ahora - t < 60_000);
    recientes.push(ahora);
    visitas.set(req.ip, recientes);
    if (recientes.length > maximo) return next(new HttpError(429, codigo, mensaje));
    next();
  };
}

export const limitarMensajes = crearLimite(20, 'demasiados_mensajes', 'Estás escribiendo muy rápido. Espera un momento.');
export const limitarLogin = crearLimite(10, 'demasiados_intentos', 'Demasiados intentos. Espera un minuto.');
