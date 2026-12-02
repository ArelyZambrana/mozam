import * as modelo from '../models/estadisticas.js';

export async function resumen(_req, res) {
  res.json(await modelo.resumen());
}
