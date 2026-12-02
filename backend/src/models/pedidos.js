import { pool } from '../config/database.js';
import { HttpError, datosInvalidos } from '../utils/http-error.js';

export const ENTREGAS = ['delivery', 'correo', 'envio'];
export const ESTADOS = ['nuevo', 'confirmado', 'entregado', 'cancelado'];

const sinStock = (nombre, quedan) =>
  new HttpError(
    409,
    'sin_stock',
    quedan > 0 ? `De «${nombre}» quedan solo ${quedan}.` : `«${nombre}» está agotado.`,
  );

async function itemsDe(conexion, pedidoId) {
  const [items] = await conexion.query('SELECT producto_id, nombre, cantidad FROM pedido_items WHERE pedido_id = ?', [pedidoId]);
  return items;
}

async function descontarStock(conexion, items) {
  const porProducto = new Map();
  for (const i of items) porProducto.set(i.producto_id, (porProducto.get(i.producto_id) ?? 0) + i.cantidad);
  for (const [id, cantidad] of porProducto) {
    const [[producto]] = await conexion.query('SELECT nombre, stock FROM productos WHERE id = ? FOR UPDATE', [id]);
    if (!producto) continue;
    if (producto.stock < cantidad) throw sinStock(producto.nombre, producto.stock);
    await conexion.query('UPDATE productos SET stock = stock - ? WHERE id = ?', [cantidad, id]);
  }
}

async function devolverStock(conexion, items) {
  for (const i of items) {
    await conexion.query('UPDATE productos SET stock = stock + ? WHERE id = ?', [i.cantidad, i.producto_id]);
  }
}

export async function crear({ cliente, entrega, ciudad, notas, items }) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const ids = [...new Set(items.map((i) => i.producto_id))];
    const [filas] = await conexion.query('SELECT id, nombre, precio, colores FROM productos WHERE id IN (?) FOR UPDATE', [ids]);
    const catalogo = new Map(filas.map((f) => [f.id, f]));

    const lineas = items.map((item) => {
      const producto = catalogo.get(item.producto_id);
      if (!producto) throw datosInvalidos('Un producto del pedido ya no existe.');
      if (!JSON.parse(producto.colores).includes(item.color)) {
        throw datosInvalidos(`El color «${item.color}» no existe para ${producto.nombre}.`);
      }
      return { producto_id: producto.id, nombre: producto.nombre, color: item.color, cantidad: item.cantidad, precio: Number(producto.precio) };
    });
    const total = lineas.reduce((suma, l) => suma + l.cantidad * l.precio, 0);

    await descontarStock(conexion, lineas);

    const [resultado] = await conexion.query(
      'INSERT INTO pedidos (cliente, entrega, ciudad, notas, total) VALUES (?,?,?,?,?)',
      [cliente, entrega, ciudad, notas || null, total],
    );
    await conexion.query(
      'INSERT INTO pedido_items (pedido_id, producto_id, nombre, color, cantidad, precio_unitario) VALUES ?',
      [lineas.map((l) => [resultado.insertId, l.producto_id, l.nombre, l.color, l.cantidad, l.precio])],
    );
    await conexion.commit();
    return { id: resultado.insertId, total };
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

export async function listar() {
  const [lista] = await pool.query('SELECT * FROM pedidos ORDER BY id DESC LIMIT 300');
  if (!lista.length) return [];
  const [items] = await pool.query('SELECT * FROM pedido_items WHERE pedido_id IN (?)', [lista.map((p) => p.id)]);
  return lista.map((p) => ({
    id: p.id,
    cliente: p.cliente,
    entrega: p.entrega,
    ciudad: p.ciudad,
    notas: p.notas ?? '',
    total: Number(p.total),
    estado: p.estado,
    creado_en: p.creado_en,
    items: items
      .filter((i) => i.pedido_id === p.id)
      .map((i) => ({
        producto_id: i.producto_id,
        nombre: i.nombre,
        color: i.color,
        cantidad: i.cantidad,
        precio_unitario: Number(i.precio_unitario),
      })),
  }));
}

export async function cambiarEstado(id, estado) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const [[pedido]] = await conexion.query('SELECT estado FROM pedidos WHERE id = ? FOR UPDATE', [id]);
    if (!pedido) {
      await conexion.rollback();
      return false;
    }
    if (pedido.estado !== estado) {
      const items = await itemsDe(conexion, id);
      if (pedido.estado !== 'cancelado' && estado === 'cancelado') await devolverStock(conexion, items);
      if (pedido.estado === 'cancelado' && estado !== 'cancelado') await descontarStock(conexion, items);
      await conexion.query('UPDATE pedidos SET estado = ? WHERE id = ?', [estado, id]);
    }
    await conexion.commit();
    return true;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

export async function eliminar(id) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const [[pedido]] = await conexion.query('SELECT estado FROM pedidos WHERE id = ? FOR UPDATE', [id]);
    if (!pedido) {
      await conexion.rollback();
      return false;
    }
    if (pedido.estado === 'nuevo' || pedido.estado === 'confirmado') {
      await devolverStock(conexion, await itemsDe(conexion, id));
    }
    await conexion.query('DELETE FROM pedidos WHERE id = ?', [id]);
    await conexion.commit();
    return true;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}
