import multer from 'multer';
import { HttpError } from '../utils/http-error.js';

const MAX_BYTES = 4 * 1024 * 1024;

const cargador = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES, files: 1 } }).single('imagen');

export function recibirImagen(req, res, next) {
  cargador(req, res, (error) => {
    if (!error) return next();
    if (error.code === 'LIMIT_FILE_SIZE') {
      return next(new HttpError(400, 'datos_invalidos', 'La foto pesa más de 4 MB.'));
    }
    next(new HttpError(400, 'datos_invalidos', 'No se pudo leer la foto.'));
  });
}
