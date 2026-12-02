import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export function crearHash(password) {
  const sal = randomBytes(16).toString('hex');
  const hash = scryptSync(password, sal, 64).toString('hex');
  return `${sal}:${hash}`;
}

export function verificarPassword(password, guardado) {
  const [sal, hash] = String(guardado).split(':');
  if (!sal || !hash) return false;
  const esperado = Buffer.from(hash, 'hex');
  const actual = scryptSync(String(password), sal, 64);
  return esperado.length === actual.length && timingSafeEqual(esperado, actual);
}
