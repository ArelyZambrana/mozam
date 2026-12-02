import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config/env.js';
import { datosInvalidos } from '../utils/http-error.js';

function tipoDe(buffer) {
  if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buffer.length > 12 && buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}

export async function subir(req, res) {
  if (!req.file) throw datosInvalidos('Elige una foto.');
  const extension = tipoDe(req.file.buffer);
  if (!extension) throw datosInvalidos('La foto debe ser JPG, PNG o WEBP.');
  const carpeta = path.join(config.uploads, 'products');
  await mkdir(carpeta, { recursive: true });
  const nombre = `${Date.now()}-${randomBytes(5).toString('hex')}.${extension}`;
  await writeFile(path.join(carpeta, nombre), req.file.buffer);
  res.status(201).json({ ruta: `uploads/products/${nombre}` });
}
