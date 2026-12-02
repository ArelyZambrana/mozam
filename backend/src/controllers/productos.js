import * as modelo from '../models/productos.js';
import { datosInvalidos, noEncontrado } from '../utils/http-error.js';
import { limpiar } from '../utils/texto.js';

const RUTA_IMAGEN = /^(images|uploads)\/[\w\-./]+$/;

function entero(valor, minimo, maximo, mensaje) {
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero < minimo || numero > maximo) throw datosInvalidos(mensaje);
  return numero;
}

const validarPrecio = (v) => entero(v, 1, 100000, 'El precio debe ser un número entero mayor a 0.');
const validarStock = (v) => entero(v, 0, 100000, 'El stock debe ser un número entero, 0 o más.');

function validar(cuerpo) {
  const b = cuerpo ?? {};
  const nombre = limpiar(b.nombre);
  if (nombre.length < 3 || nombre.length > 150) throw datosInvalidos('El nombre debe tener entre 3 y 150 letras.');
  if (!modelo.CATEGORIAS.includes(b.categoria)) throw datosInvalidos('Elige una categoría.');
  const talla = limpiar(b.talla);
  if (!talla || talla.length > 40) throw datosInvalidos('Indica la talla (máximo 40 letras).');
  const material = limpiar(b.material);
  if (material.length > 80) throw datosInvalidos('El material es demasiado largo.');
  if (!Array.isArray(b.colores)) throw datosInvalidos('Los colores deben ser una lista.');
  const colores = b.colores.map(limpiar).filter(Boolean);
  if (colores.length < 1 || colores.length > 20 || colores.some((c) => c.length > 60)) {
    throw datosInvalidos('Indica entre 1 y 20 colores.');
  }
  const imagen = limpiar(b.imagen);
  if (!RUTA_IMAGEN.test(imagen) || imagen.includes('..') || imagen.length > 255) {
    throw datosInvalidos('Sube una foto para el producto.');
  }
  const nota = limpiar(b.nota);
  if (nota.length > 255) throw datosInvalidos('La nota es demasiado larga.');
  return {
    nombre,
    categoria: b.categoria,
    precio: validarPrecio(b.precio),
    stock: validarStock(b.stock ?? 0),
    talla,
    material: material || null,
    colores,
    imagen,
    destacado: b.destacado ? 1 : 0,
    nota: nota || null,
  };
}

export async function listar(req, res) {
  res.json(await modelo.listar(req.query.categoria));
}

export async function obtener(req, res) {
  const producto = await modelo.obtener(req.params.id);
  if (!producto) throw noEncontrado('Producto no encontrado.');
  res.json(producto);
}

export async function crear(req, res) {
  res.status(201).json(await modelo.crear(validar(req.body)));
}

export async function actualizar(req, res) {
  const producto = await modelo.actualizar(req.params.id, validar(req.body));
  if (!producto) throw noEncontrado('Producto no encontrado.');
  res.json(producto);
}

export async function cambiarCampos(req, res) {
  const b = req.body ?? {};
  const campos = {};
  if ('precio' in b) campos.precio = validarPrecio(b.precio);
  if ('stock' in b) campos.stock = validarStock(b.stock);
  if ('destacado' in b) campos.destacado = b.destacado ? 1 : 0;
  if (!Object.keys(campos).length) throw datosInvalidos('No hay nada que cambiar.');
  const producto = await modelo.actualizarCampos(req.params.id, campos);
  if (!producto) throw noEncontrado('Producto no encontrado.');
  res.json(producto);
}

export async function eliminar(req, res) {
  if (!(await modelo.eliminar(req.params.id))) throw noEncontrado('Producto no encontrado.');
  res.status(204).end();
}
