const PARADAS = new Set([
  'que', 'cual', 'cuales', 'como', 'cuanto', 'cuanta', 'cuantos', 'tienen', 'tiene', 'hay', 'para', 'por', 'con', 'sin',
  'una', 'uno', 'unos', 'unas', 'los', 'las', 'del', 'que', 'quiero', 'quisiera', 'necesito', 'busco', 'ver', 'muestrame',
  'dime', 'precio', 'precios', 'cuesta', 'cuestan', 'costo', 'vale', 'valen', 'color', 'colores', 'talla', 'tallas',
  'hola', 'buenas', 'gracias', 'favor', 'algo', 'otro', 'otra', 'esta', 'este', 'esto', 'son', 'sus', 'mas', 'menos',
  'entre', 'hasta', 'desde', 'bs', 'bolivianos', 'tienda', 'mozam', 'ropa', 'tambien', 'solo', 'pero', 'muy', 'mismo',
]);

const SINONIMOS = {
  faldas: ['falda', 'faldas', 'pollera', 'polleras', 'minifalda'],
  vestidos: ['vestido', 'vestidos'],
  tops: ['top', 'tops', 'blusa', 'blusas', 'polera', 'poleras', 'camisa', 'camisas'],
  complementos: ['complemento', 'complementos', 'accesorio', 'accesorios', 'torera', 'toreras', 'chaleco', 'chalecos', 'guante', 'guantes'],
};

export function normalizar(texto) {
  return String(texto)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

function raiz(palabra) {
  return palabra.length > 4 && palabra.endsWith('s') ? palabra.slice(0, -1) : palabra;
}

export function extraerPrecio(texto) {
  const t = normalizar(texto);
  const entre = t.match(/entre\s+(\d{2,5})\s+y\s+(\d{2,5})/);
  if (entre) return { min: Math.min(+entre[1], +entre[2]), max: Math.max(+entre[1], +entre[2]) };
  const menos = t.match(/(?:menos de|hasta|maximo|max|no mas de|por debajo de|menor a)\s+(\d{2,5})/);
  if (menos) return { max: +menos[1] };
  const mas = t.match(/(?:mas de|desde|minimo|mayor a|por encima de)\s+(\d{2,5})/);
  if (mas) return { min: +mas[1] };
  return null;
}

export function buscarProductos(pregunta, productos, max = 10) {
  const t = normalizar(pregunta);
  const palabras = (t.match(/[a-z0-9ñ]+/g) ?? []).filter((p) => p.length >= 3 && !PARADAS.has(p) && !/^\d+$/.test(p));
  const categorias = new Set(
    Object.entries(SINONIMOS)
      .filter(([, lista]) => lista.some((s) => palabras.includes(s)))
      .map(([categoria]) => categoria),
  );
  const precio = extraerPrecio(pregunta);

  const puntuados = productos
    .map((p) => {
      const nombre = normalizar(p.nombre);
      const material = normalizar(p.material ?? '');
      const colores = p.colores.map(normalizar);
      let puntos = 0;
      for (const palabra of palabras) {
        const r = raiz(palabra);
        if (nombre.includes(r)) puntos += 3;
        if (material && material.includes(r)) puntos += 2;
        if (colores.some((c) => c.includes(r))) puntos += 2;
      }
      if (categorias.has(p.categoria)) puntos += 2;
      return { producto: p, puntos };
    })
    .filter(({ producto: p }) => !precio || ((precio.min === undefined || p.precio >= precio.min) && (precio.max === undefined || p.precio <= precio.max)));

  const hayCriterio = palabras.length > 0 || categorias.size > 0;
  const lista = puntuados
    .filter(({ puntos }) => (hayCriterio ? puntos > 0 : precio !== null))
    .sort((a, b) => b.puntos - a.puntos || Number(!!b.producto.destacado) - Number(!!a.producto.destacado));
  return lista.slice(0, max).map(({ producto }) => producto);
}
